// AI 聽聲睇片自動上字幕引擎：整合時間軸多軌混音（口播片段＋配音／音效層）＋ 關鍵幀視覺線索，
// 支援 Gemini 多模態聽聲睇片與本機 Whisper（faster-whisper）離線辨識雙引擎。
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';
import { getAsrStatus } from './asr-engine.mjs';
import { loadDecisionCreds } from './decision-engine.mjs';
import { placement } from './edit-geometry.mjs';
import { splitLongCue, keepWords } from './caption-words.mjs';

const execFile = promisify(execFileCb);

export const WHISPER_PY = `
import json, sys, wave, numpy as np
from faster_whisper import WhisperModel
audio_path, model_path, lang = sys.argv[1], sys.argv[2], sys.argv[3]
with wave.open(audio_path, "rb") as wf:
    pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16)
    ch = wf.getnchannels()
    if ch > 1:
        pcm = pcm.reshape(-1, ch).mean(axis=1)
audio_np = pcm.astype(np.float32) / 32768.0
kw = {"vad_filter": True, "beam_size": 3, "word_timestamps": True}
if lang and lang != "auto":
    kw["language"] = "zh" if lang.startswith("zh") else lang
if lang in ("zh-HK", "zh-Hant", "auto"):
    kw["initial_prompt"] = "以下是繁體中文短片字幕。"
model = WhisperModel(model_path, device="cpu", compute_type="int8")
segs, info = model.transcribe(audio_np, **kw)
# 停頓之後第一個字成日標得太早：用實際音量將起點推去開聲嗰刻
n = len(audio_np) // 160
level = 20 * np.log10(np.sqrt(np.mean(audio_np[:n * 160].reshape(-1, 160) ** 2, axis=1)) + 1e-7) if n else np.zeros(0)
quiet = level < (np.sort(level)[int(n * 0.9)] - 30 if n else 0)
def onset(a, b):
    i, stop = int(a * 100), min(n, int((b - 0.06) * 100))
    if i >= stop or not quiet[i:min(stop, i + 5)].any():
        return a
    loud = np.flatnonzero(~quiet[i:stop])
    runs = [k for k in loud if quiet[i + k:min(n, i + k + 4)].sum() == 0]
    return max(a, (i + runs[0]) / 100) if runs else a
out = []
for s in segs:
    txt = (s.text or "").strip()
    if txt:
        out.append({"start": round(float(s.start), 2), "end": round(float(s.end), 2), "text": txt, "words": [[w.word, round(float(onset(w.start, w.end)), 3), round(float(w.end), 3)] for w in (s.words or [])]})
print(json.dumps({"language": getattr(info, "language", ""), "cues": out}, ensure_ascii=False))
`;

export function clampCueList(input = [], maxDur = 600, style = 'pill', idPrefix = 'ai') {
  // 長句按停頓分開，唔會切走句尾
  const rawCues = input.flatMap((c) => splitLongCue(c)), out = [];
  for (let i = 0; i < rawCues.length; i++) {
    const c = rawCues[i];
    const start = Math.max(0, Math.round((Number(c.start) || 0) * 100) / 100);
    const rawEnd = Math.max(start + 0.25, Math.round((Number(c.end) || start + 1.5) * 100) / 100);
    const end = Math.min(Math.max(start + 0.25, maxDur + 0.5), rawEnd);
    const text = String(c.text || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!text) continue;
    out.push({
      id: `cue-${idPrefix}-${Date.now().toString(36)}-${out.length}`,
      start,
      end,
      text,
      style,
      ...keepWords(c.words, text, start, end),
    });
    if (out.length >= 600) break;
  }
  return out.sort((a, b) => a.start - b.start);
}

function collectAudioInputs({ p, assets, resolveFile, scope = 'timeline', clipIndex = null, layerId = '' }) {
  const inputs = [];
  const entries = placement(p || { clips: [] });
  const totalClipEnd = entries.reduce((mx, e) => Math.max(mx, e.at + e.duration), 0);
  const layers = Array.isArray(p?.layers) ? p.layers : [];
  const totalLayerEnd = layers.filter((l) => l.kind === 'sfx').reduce((mx, l) => Math.max(mx, (Number(l.start) || 0) + (Number(l.duration) || 0)), 0);
  const trackStates = p?.trackStates || {};

  if (scope === 'layer' && layerId) {
    const l = layers.find((x) => x.id === layerId);
    const f = l ? resolveFile(l.sourceMedia || l.presetId || l.filename || l.audioUrl) : '';
    if (l && f && fs.existsSync(f)) {
      const rate = Math.max(0.25, Math.min(4, Number(l.sourceRate) || 1));
      const srcIn = Math.max(0, Number(l.sourceIn) || 0);
      const dur = Math.max(0.2, Number(l.duration) || 3);
      inputs.push({ file: f, startSec: Math.max(0, Number(l.start) || 0), srcIn, srcEnd: srcIn + dur * rate, rate });
    }
    return { inputs, maxDur: Math.max(1, totalClipEnd, totalLayerEnd) };
  }

  if (scope !== 'layer') {
    for (const e of entries) {
      if (scope === 'clip' && Number.isInteger(clipIndex) && e.idx !== clipIndex) continue;
      if (e.clip.muted || e.clip.hidden || e.clip.detached) continue;
      if (trackStates[`V${e.track}`]?.muted || trackStates[`A${e.clip.audioTrack || e.track}`]?.muted) continue;
      const asset = assets.get(e.clip.id);
      if (!asset?.file || asset.audio === false || !fs.existsSync(asset.file)) continue;
      const rate = Math.max(0.25, Math.min(4, Number(e.rate) || 1));
      inputs.push({
        file: asset.file,
        startSec: Math.max(0, e.at),
        srcIn: Math.max(0, Number(e.clip.start) || 0),
        srcEnd: Math.max((Number(e.clip.start) || 0) + 0.2, Number(e.clip.end) || asset.duration || 5),
        rate,
      });
    }
  }

  if (scope === 'timeline') {
    for (const l of layers) {
      if (l.kind !== 'sfx' || l.muted || l.hidden) continue;
      if (trackStates[l.track || 'A1']?.muted) continue;
      const f = resolveFile(l.sourceMedia || l.presetId || l.filename || l.audioUrl);
      if (!f || !fs.existsSync(f)) continue;
      const rate = Math.max(0.25, Math.min(4, Number(l.sourceRate) || 1));
      const srcIn = Math.max(0, Number(l.sourceIn) || 0);
      const dur = Math.max(0.2, Number(l.duration) || 3);
      inputs.push({
        file: f,
        startSec: Math.max(0, Number(l.start) || 0),
        srcIn,
        srcEnd: srcIn + dur * rate,
        rate,
      });
    }
  }

  const maxDur = Math.max(
    1,
    totalClipEnd,
    totalLayerEnd,
    ...inputs.map((x) => x.startSec + (x.srcEnd - x.srcIn) / x.rate)
  );
  return { inputs, maxDur };
}

async function renderMixWavAndMp3(inputs, tmpDir) {
  const wavPath = path.join(tmpDir, 'mix.wav');
  const mp3Path = path.join(tmpDir, 'mix.mp3');
  const args = ['-nostdin', '-loglevel', 'error'];
  const limited = inputs.slice(0, 16);
  const filters = [];
  for (let i = 0; i < limited.length; i++) {
    const it = limited[i];
    args.push('-i', it.file);
    const delayMs = Math.max(0, Math.round(it.startSec * 1000));
    const atempo = Math.abs(it.rate - 1) > 0.02 ? `,atempo=${Math.max(0.5, Math.min(2, it.rate)).toFixed(3)}` : '';
    const delay = delayMs > 0 ? `,adelay=${delayMs}|${delayMs}` : '';
    filters.push(`[${i}:a]atrim=start=${it.srcIn.toFixed(3)}:end=${it.srcEnd.toFixed(3)},asetpts=PTS-STARTPTS,aresample=16000,aformat=channel_layouts=mono${atempo}${delay}[a${i}]`);
  }
  const mixInputs = limited.map((_, i) => `[a${i}]`).join('');
  if (limited.length === 1) {
    filters[0] = filters[0].replace(/\[a0\]$/, '[aout]');
  } else {
    filters.push(`${mixInputs}amix=inputs=${limited.length}:duration=longest:normalize=0[aout]`);
  }
  args.push('-filter_complex', filters.join(';'), '-map', '[aout]', '-ac', '1', '-ar', '16000', '-y', wavPath);
  await execFile('ffmpeg', args, { timeout: 45000 });
  await execFile('ffmpeg', ['-nostdin', '-loglevel', 'error', '-i', wavPath, '-c:a', 'libmp3lame', '-b:a', '48k', '-y', mp3Path], { timeout: 25000 });
  return { wavPath, mp3Path };
}

async function sampleContextFrames(p, assets) {
  const entries = placement(p || { clips: [] }).filter((e) => !e.clip.hidden);
  if (!entries.length) return [];
  const chosen = [entries[0], entries[Math.floor(entries.length / 2)], entries[entries.length - 1]];
  const seen = new Set();
  const framesOut = [];
  for (const e of chosen) {
    const key = `${e.clip.id}:${e.idx}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const asset = assets.get(e.clip.id);
    if (!asset?.file || !fs.existsSync(asset.file)) continue;
    const atSec = Math.max(0, Math.min(Number(asset.duration) || 10, Number(e.clip.start) + ((Number(e.clip.end) - Number(e.clip.start)) * 0.4)));
    try {
      const { stdout } = await execFile('ffmpeg', [
        '-nostdin', '-loglevel', 'error',
        '-ss', atSec.toFixed(2),
        '-i', asset.file,
        '-frames:v', '1',
        '-vf', 'scale=320:-2',
        '-q:v', '7',
        '-f', 'image2pipe',
        '-vcodec', 'mjpeg',
        'pipe:1',
      ], { encoding: 'buffer', timeout: 5000, maxBuffer: 1024 * 1024 });
      if (Buffer.isBuffer(stdout) && stdout.length > 100) {
        framesOut.push({ atSec: e.at, b64: stdout.toString('base64') });
      }
    } catch {}
    if (framesOut.length >= 3) break;
  }
  return framesOut;
}

async function transcribeWithGemini({ geminiKey, mp3Path, frames, language, maxDur, style }) {
  const audioBuf = await fsp.readFile(mp3Path);
  if (audioBuf.length > 14 * 1024 * 1024) {
    throw Object.assign(new Error('音訊檔案超過 14MB，自動改用本機辨識'), { code: 'TOO_LARGE' });
  }
  const langRule = {
    'zh-HK': '請用自然流暢的香港繁體粵語口語書寫字幕（保留日常詞彙與名詞正確用字）。',
    'zh-Hant': '請用繁體中文書寫自然斷句的短片字幕。',
    en: 'Write concise, natural English subtitles.',
    ja: '自然な日本語のショート動画字幕を作成してください。',
    ko: '자연스러운 한국어 숏폼 자막을 작성하세요.',
    auto: '請按說話語言輸出最自然準確的字幕（中文請務必用繁體中文）。',
  }[language] || '請按說話語言輸出準確字幕（中文務必使用繁體中文）。';

  const parts = [
    {
      text: [
        '你係專業短片字幕師，請細聽以下完整時間軸音訊，並參考附帶影片畫面內容（幫助辨識專有名詞、畫面產品與情境），為全部說話／歌詞／旁白產生精準同步字幕。',
        langRule,
        `音訊總長約 ${maxDur.toFixed(1)} 秒；每句字幕建議 4–18 字、時間碼精準對齊說話起訖。如果完全沒有任何可辨識的人聲或歌詞，請回傳 {"cues":[]}。`,
        '必須只輸出純 JSON：{"cues":[{"start":0.0,"end":2.1,"text":"字幕內容"}]}',
      ].join('\n'),
    },
    { inlineData: { mimeType: 'audio/mp3', data: audioBuf.toString('base64') } },
    ...frames.map((f) => ({ inlineData: { mimeType: 'image/jpeg', data: f.b64 } })),
  ];

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 35000);
  try {
    const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiKey,
      },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseMimeType: 'application/json',
          maxOutputTokens: 4096,
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
      signal: ctrl.signal,
    });
    const text = await resp.text();
    if (!resp.ok) {
      throw Object.assign(new Error(`Gemini 字幕辨識失敗（HTTP ${resp.status}）`), { code: 'GEMINI_FAILED', detail: text.slice(0, 200) });
    }
    const payload = JSON.parse(text);
    const raw = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(raw);
    const cues = clampCueList(Array.isArray(parsed?.cues) ? parsed.cues : [], maxDur, style, 'ai');
    return { ok: true, engine: 'gemini-multimodal', engineLabel: 'AI 聽聲看片 (Gemini)', cues };
  } finally {
    clearTimeout(timer);
  }
}

async function transcribeWithWhisper({ stateDir, wavPath, language, maxDur, style }) {
  const asr = await getAsrStatus(stateDir, 'large-v3-turbo');
  if (!asr?.ready || !asr.pythonBin || !asr.activeModelPath) {
    throw Object.assign(new Error('本機離線語音辨識環境尚未就緒'), { code: 'ASR_NOT_READY' });
  }
  const { stdout } = await execFile(
    asr.pythonBin,
    ['-c', WHISPER_PY, wavPath, asr.activeModelPath, language || 'auto'],
    { timeout: 90000, maxBuffer: 4 * 1024 * 1024 }
  );
  const parsed = JSON.parse(stdout || '{}');
  const cues = clampCueList(Array.isArray(parsed?.cues) ? parsed.cues : [], maxDur, style, 'asr');
  return { ok: true, engine: 'whisper-local', engineLabel: '本機離線語音辨識', cues };
}

export async function autoTranscribeTimeline({
  p,
  assets,
  resolveFile,
  stateDir,
  decisionDir,
  language = 'auto',
  engine = 'auto',
  scope = 'timeline',
  clipIndex = null,
  layerId = '',
}) {
  const { inputs, maxDur } = collectAudioInputs({ p, assets, resolveFile, scope, clipIndex, layerId });
  if (!inputs.length) {
    throw Object.assign(
      new Error('時間軸目前沒有包含聲音的片段或配音軌；請先加入含聲影片／音訊，或直接匯入 .SRT 字幕檔。'),
      { code: 'NO_AUDIO' }
    );
  }

  const style = p?.captionStyle?.style || 'pill';
  const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'ac-cap-'));
  try {
    const { wavPath, mp3Path } = await renderMixWavAndMp3(inputs, tmpDir);
    const creds = await loadDecisionCreds(decisionDir).catch(() => ({}));
    const hasGemini = Boolean(creds?.geminiKey);

    if (engine === 'whisper') {
      return await transcribeWithWhisper({ stateDir, wavPath, language, maxDur, style });
    }

    if (hasGemini && (engine === 'auto' || engine === 'gemini')) {
      const frames = await sampleContextFrames(p, assets);
      try {
        return await transcribeWithGemini({
          geminiKey: creds.geminiKey,
          mp3Path,
          frames,
          language,
          maxDur,
          style,
        });
      } catch (err) {
        if (engine === 'gemini') {
          try {
            return await transcribeWithWhisper({ stateDir, wavPath, language, maxDur, style });
          } catch {
            throw err;
          }
        }
        // Fallback to local Whisper in auto mode
      }
    }

    return await transcribeWithWhisper({ stateDir, wavPath, language, maxDur, style });
  } finally {
    await fsp.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}
