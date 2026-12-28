// FFmpeg + libass/drawtext 原生時間軸後備渲染器。
// 當執行環境（例如 Meta Muse 雲端沙盒）受瀏覽器／WebGL 政策限制無法跑 Chromium/HyperFrames 時使用。
// 絕對不修改原片、不將字幕永久燒入素材，並誠實列出所有未能重現的進階特效。
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { placement } from './edit-geometry.mjs';
import { canvasSize, clipSpeedOf, filterIds } from './model.mjs';

const run = promisify(execFile);

const FILTER_EXPR = {
  none: '',
  warm: 'hue=s=1.12,colorbalance=rm=0.06:bm=-0.05',
  mono: 'hue=s=0,colorbalance=rh=0.06:gh=0.06:bh=0.06:rs=-0.06:gs=-0.06:bs=-0.06',
  noir: 'hue=s=0,curves=m=0/0 0.25/0.16 0.75/0.86 1/1',
  'warm-cinematic': 'hue=s=1.10,colorbalance=rm=0.07:gm=0.02:bm=-0.06',
  'cool-crisp': 'hue=s=0.95,colorbalance=rm=-0.04:bm=0.07',
  'deep-glow': 'hue=s=1.14,curves=m=0/0.02 0.5/0.54 1/1',
  halation: 'hue=s=1.08,colorbalance=rh=0.06:bh=-0.03',
  'vintage-film': 'hue=s=0.84,colorbalance=rs=0.04:bm=-0.04,curves=m=0/0.04 1/0.96',
};

function findFont(rootDir = '') {
  const candidates = [
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
    '/System/Library/Fonts/PingFang.ttc',
    '/System/Library/Fonts/STHeiti Medium.ttc',
    rootDir ? path.join(rootDir, 'public/assets/Inter.ttf') : '',
  ].filter(Boolean);
  return candidates.find((f) => existsSync(f)) || '';
}

function assTime(sec) {
  const t = Math.max(0, Number(sec) || 0);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = Math.floor(t % 60);
  const cs = Math.min(99, Math.round((t - Math.floor(t)) * 100));
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function escAssText(s) {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\{/g, '(')
    .replace(/\}/g, ')')
    .replace(/\r?\n/g, '\\N')
    .replace(/\*([^*]+)\*/g, '$1');
}

function escDrawtext(s) {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/%/g, '\\%')
    .replace(/\r?\n/g, ' ')
    .replace(/\*([^*]+)\*/g, '$1');
}

function assColorFromHex(hex, alpha = 0) {
  const m = String(hex || '#FFFFFF').trim().match(/^#?([0-9a-f]{6})$/i);
  const rgb = m ? m[1] : 'FFFFFF';
  const r = rgb.slice(0, 2);
  const g = rgb.slice(2, 4);
  const b = rgb.slice(4, 6);
  const aa = Math.max(0, Math.min(255, Math.round(alpha))).toString(16).padStart(2, '0').toUpperCase();
  return `&H${aa}${b}${g}${r}`;
}

function buildAssContent(p, w, h) {
  const tracks = Array.isArray(p.captionTracks) && p.captionTracks.length ? p.captionTracks : [{ id: 'T', style: p.captionStyle || {} }];
  const cues = (Array.isArray(p.captionCues) ? p.captionCues : []).filter((c) => c && c.text && Number(c.end) > Number(c.start));
  const lines = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${w}`,
    `PlayResY: ${h}`,
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
  ];
  const styleMap = new Map();
  for (const tr of tracks) {
    const st = { ...(p.captionStyle || {}), ...(tr.style || {}) };
    const isT2 = tr.id === 'T2';
    const rawSz = Number(st.sizePct);
    const basePct = isT2 ? 3.0 : 4.2;
    const effPct = Number.isFinite(rawSz) && rawSz > 0 ? (rawSz > 18 ? basePct * (rawSz / 100) : rawSz) : basePct;
    const fontSize = Math.max(20, Math.min(Math.round(h * 0.085), Math.round(effPct * h / 100)));
    const yPct = Number.isFinite(Number(st.yPct)) ? Number(st.yPct) : (isT2 ? 90 : 81);
    const marginV = Math.max(16, Math.round(((100 - yPct) / 100) * h));
    const primary = assColorFromHex(st.color || (isT2 ? '#E2E8F0' : '#FFFFFF'), 0);
    const back = assColorFromHex('#0F172A', 96);
    const outline = assColorFromHex('#0F172A', 40);
    const name = String(tr.id || 'T').replace(/[^a-zA-Z0-9_]/g, '_');
    styleMap.set(tr.id || 'T', name);
    lines.push(`Style: ${name},Noto Sans CJK TC,${fontSize},${primary},${primary},${outline},${back},1,0,0,0,100,100,0,0,1,3,1,2,36,36,${marginV},1`);
  }
  lines.push('', '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text');
  for (const c of cues) {
    const tid = c.track || 'T';
    const sname = styleMap.get(tid) || styleMap.get('T') || 'T';
    lines.push(`Dialogue: 0,${assTime(c.start)},${assTime(c.end)},${sname},,0,0,0,,${escAssText(c.text)}`);
  }
  return lines.join('\n') + '\n';
}

export function auditFallbackUnsupported(p) {
  const unsupported = [];
  const layers = (Array.isArray(p?.layers) ? p.layers : []).filter((l) => !l.hidden);
  const mgLayers = layers.filter((l) => ['ac', 'motion', 'mofast', 'fx', 'extra'].includes(l.kind) || String(l.presetId || '').startsWith('ac-'));
  if (mgLayers.length) unsupported.push(`${mgLayers.length} 個原生動態／字卡／圖形圖層（FX／ac-*）無法由純 FFmpeg 渲染`);
  const mockups = layers.filter((l) => l.props?.mockup) .length + (p?.clips || []).filter((c) => c.mockup).length;
  if (mockups) unsupported.push(`${mockups} 個 3D 裝置外框需要 HyperFrames 渲染`);
  const atmos = layers.filter((l) => l.props?.atmosphere).length;
  if (atmos) unsupported.push(`${atmos} 個粒子氛圍圖層需要 HyperFrames 渲染`);
  const behind = layers.filter((l) => l.behindPerson).length;
  if (behind) unsupported.push(`${behind} 個 Behind:Person 遮擋圖層需要 HyperFrames 渲染`);
  const pinned = (p?.clips || []).filter((c) => c.pin?.on !== false && c.pin?.q).length;
  if (pinned) unsupported.push(`${pinned} 段片的四角拉伸需要 HyperFrames 渲染`);
  const cropped = (p?.clips || []).filter((c) => Array.isArray(c.crop) && c.crop.some(Boolean)).length;
  if (cropped) unsupported.push(`${cropped} 段片的裁剪需要 HyperFrames 渲染`);
  const cutouts = (p?.clips || []).filter((c) => c.cutout?.on !== false && c.cutout?.file).length;
  if (cutouts) unsupported.push(`${cutouts} 段片的移除背景需要 HyperFrames 渲染`);
  const trans = (p?.clips || []).filter((c) => c.transition && c.transition !== 'cut');
  if (trans.length) unsupported.push(`${trans.length} 個進階轉場已退回直切（cut）`);
  const speedCurves = (p?.clips || []).filter((c) => c.speedCurve?.enabled);
  if (speedCurves.length) unsupported.push(`${speedCurves.length} 個變速曲線已退回等速剪輯`);
  if (p?.screenKit && (p.screenKit.cameraBubble?.enabled || p.screenKit.zoomRegions?.length || p.screenKit.clickEffects?.enabled)) {
    unsupported.push('螢幕錄影鏡頭氣泡／自動縮放／點擊效果需要 HyperFrames 渲染');
  }
  if (p?.captionStyle?.roundedBox || p?.captionStyle?.wordHighlight) {
    unsupported.push('圓角字幕膠囊／逐字卡拉 OK 高亮改以 libass 基礎字幕呈現');
  }
  return unsupported;
}

export async function renderProjectWithFfmpegFallback({
  project,
  assetsMap,
  audioFiles = {},
  outFile,
  rootDir = '',
  maxWidth = 0,
}) {
  const p = project?.p || project || {};
  const entries = placement(p).filter((e) => !e.clip.hidden);
  if (!entries.length) throw Object.assign(new Error('工程沒有可輸出的影片片段。'), { code: 'EMPTY_TIMELINE' });

  const { stdout: encOut } = await run('ffmpeg', ['-hide_banner', '-encoders'], { timeout: 8000 });
  const vCodec = /\blibx264\b/.test(encOut)
    ? ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p']
    : (/\blibopenh264\b/.test(encOut) ? ['-c:v', 'libopenh264', '-pix_fmt', 'yuv420p', '-b:v', '3M'] : null);
  if (!vCodec) throw Object.assign(new Error('FFmpeg 缺少 libx264 或 libopenh264 編碼器。'), { code: 'ENCODER_MISSING' });

  const { stdout: filtOut } = await run('ffmpeg', ['-hide_banner', '-filters'], { timeout: 8000 });
  const hasAss = /\bass\s+V->V/.test(filtOut);
  const hasDrawtext = /\bdrawtext\s+V->V/.test(filtOut);

  let [w, h] = canvasSize(p);
  if (maxWidth > 0 && w > maxWidth) {
    const scale = maxWidth / w;
    w = Math.round((w * scale) / 2) * 2;
    h = Math.round((h * scale) / 2) * 2;
  } else {
    w = Math.round(w / 2) * 2;
    h = Math.round(h / 2) * 2;
  }
  const fps = Number(p.fps) || 30;
  const unsupportedFeatures = auditFallbackUnsupported(p);

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'altercut-ff-'));
  try {
    const args = ['-nostdin', '-v', 'error', '-y'];
    const inputIdxByPath = new Map();
    const addInput = (filePath) => {
      if (!inputIdxByPath.has(filePath)) {
        inputIdxByPath.set(filePath, inputIdxByPath.size);
        args.push('-i', filePath);
      }
      return inputIdxByPath.get(filePath);
    };

    const segLabels = [];
    const audLabels = [];
    const fc = [];
    const wantAudio = p.includeAudio !== false && !p.muted;
    let totalDur = 0;

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const asset = assetsMap.get(e.clip.id);
      if (!asset?.file || !existsSync(asset.file)) {
        throw Object.assign(new Error(`找不到素材檔：${e.clip.id}`), { code: 'MISSING_MEDIA' });
      }
      const idx = addInput(asset.file);
      const s0 = Math.max(0, Number(e.clip.start) || 0);
      const s1 = Math.max(s0 + 0.05, Number(e.clip.end) || asset.duration || s0 + 1);
      const spd = Math.max(0.25, Math.min(4, Number(clipSpeedOf(p, e.clip)) || 1));
      const clipDur = (s1 - s0) / spd;
      totalDur += clipDur;

      const filterKey = String(e.clip.filter || p.filter || 'none');
      const fExpr = (filterIds.includes(filterKey) && FILTER_EXPR[filterKey]) ? FILTER_EXPR[filterKey] : '';
      const z = Math.max(1, Math.min(2.5, Number(e.clip.zoom) || 1));
      const sw = Math.round(w * z / 2) * 2;
      const sh = Math.round(h * z / 2) * 2;
      const vChain = [
        `trim=start=${s0.toFixed(3)}:end=${s1.toFixed(3)}`,
        `setpts=(PTS-STARTPTS)/${spd.toFixed(4)}`,
        `fps=${fps}`,
        `scale=${sw}:${sh}:force_original_aspect_ratio=increase`,
        `crop=${w}:${h}`,
        'setsar=1',
        fExpr,
      ].filter(Boolean).join(',');
      fc.push(`[${idx}:v]${vChain}[v${i}]`);
      segLabels.push(`[v${i}]`);

      if (wantAudio) {
        const hasAud = Boolean(asset.audio || asset.hasAudio);
        const clipMuted = Boolean(e.clip.muted);
        if (hasAud && !clipMuted) {
          const gainDb = Math.max(-24, Math.min(6, Number(e.clip.gainDb) || 0));
          const vol = Math.pow(10, gainDb / 20);
          const atChain = spd === 1 ? '' : (spd <= 2 ? `,atempo=${spd.toFixed(4)}` : `,atempo=2,atempo=${(spd / 2).toFixed(4)}`);
          fc.push(`[${idx}:a]atrim=start=${s0.toFixed(3)}:end=${s1.toFixed(3)},asetpts=PTS-STARTPTS${atChain},volume=${vol.toFixed(3)},aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[a${i}]`);
        } else {
          fc.push(`anullsrc=r=48000:cl=stereo:d=${clipDur.toFixed(3)}[a${i}]`);
        }
        audLabels.push(`[a${i}]`);
      }
    }

    const vConcatIn = segLabels.join('');
    fc.push(`${vConcatIn}concat=n=${segLabels.length}:v=1:a=0[vbase]`);

    let finalV = 'vbase';
    const cues = (Array.isArray(p.captionCues) ? p.captionCues : []).filter((c) => c && c.text && Number(c.end) > Number(c.start));
    if (cues.length) {
      if (hasAss) {
        const assPath = path.join(tmpDir, 'captions.ass');
        await fs.writeFile(assPath, buildAssContent(p, w, h), 'utf8');
        const safeAss = assPath.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'");
        fc.push(`[vbase]ass='${safeAss}'[vsub]`);
        finalV = 'vsub';
      } else if (hasDrawtext) {
        const fontFile = findFont(rootDir);
        const dtParts = cues.slice(0, 80).map((c) => {
          const yPct = c.track === 'T2' ? 88 : 80;
          const fsPx = Math.max(20, Math.round(h * (c.track === 'T2' ? 0.03 : 0.04)));
          return `drawtext=${fontFile ? `fontfile='${fontFile}':` : ''}text='${escDrawtext(c.text)}':fontcolor=white:fontsize=${fsPx}:box=1:boxcolor=black@0.65:boxborderw=8:x=(w-text_w)/2:y=h*${(yPct / 100).toFixed(2)}:enable='between(t,${Number(c.start).toFixed(3)},${Number(c.end).toFixed(3)})'`;
        });
        fc.push(`[vbase]${dtParts.join(',')}[vsub]`);
        finalV = 'vsub';
      } else {
        unsupportedFeatures.push('此環境 FFmpeg 缺少 libass 與 drawtext，無法渲染字幕');
      }
    }

    let finalA = '';
    if (wantAudio) {
      fc.push(`${audLabels.join('')}concat=n=${audLabels.length}:v=0:a=1[abase]`);
      const sfxLayers = (Array.isArray(p.layers) ? p.layers : []).filter((l) => !l.hidden && l.kind === 'sfx' && audioFiles[l.presetId || l.audioId]);
      if (sfxLayers.length) {
        const mixInputs = ['[abase]'];
        for (let j = 0; j < sfxLayers.length; j++) {
          const l = sfxLayers[j];
          const sf = audioFiles[l.presetId || l.audioId];
          if (!sf || !existsSync(sf)) continue;
          const idx = addInput(sf);
          const delayMs = Math.max(0, Math.round((Number(l.start) || 0) * 1000));
          const dur = Math.max(0.1, Number(l.duration) || 2);
          const vol = Math.pow(10, Math.max(-24, Math.min(6, Number(l.gainDb) || 0)) / 20);
          fc.push(`[${idx}:a]atrim=0:${dur.toFixed(3)},asetpts=PTS-STARTPTS,volume=${vol.toFixed(3)},aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=${delayMs}|${delayMs}[sfx${j}]`);
          mixInputs.push(`[sfx${j}]`);
        }
        if (mixInputs.length > 1) {
          fc.push(`${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=first:normalize=0[aout]`);
          finalA = 'aout';
        } else {
          finalA = 'abase';
        }
      } else {
        finalA = 'abase';
      }
    }

    await fs.mkdir(path.dirname(outFile), { recursive: true });
    args.push('-filter_complex', fc.join(';'), '-map', `[${finalV}]`);
    if (finalA) args.push('-map', `[${finalA}]`, '-c:a', 'aac', '-b:a', '160k', '-ar', '48000');
    else args.push('-an');
    args.push(...vCodec, '-movflags', '+faststart', outFile);
    await run('ffmpeg', args, { timeout: 300000 });

    const { stdout: probeOut } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', outFile], { timeout: 15000 });
    const info = JSON.parse(probeOut);
    return {
      ok: true,
      renderEngine: hasAss && cues.length ? 'ffmpeg-libass' : (cues.length && hasDrawtext ? 'ffmpeg-drawtext' : 'ffmpeg-cut'),
      outFile,
      width: info.streams?.find((s) => s.codec_type === 'video')?.width || w,
      height: info.streams?.find((s) => s.codec_type === 'video')?.height || h,
      duration: Number(info.format?.duration || totalDur),
      hasAudio: Boolean(info.streams?.some((s) => s.codec_type === 'audio')),
      unsupportedFeatures,
    };
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}
