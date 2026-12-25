import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { initial, choices, filterIds, FPS } from './model.mjs';
import { dropClip, frameTime, placeSound } from './edit-geometry.mjs';
import { placePackAsset } from './extra-packs.mjs';
import { autoMatchTimelineAudio } from './audio-library.mjs';

const execFile = promisify(execFileCb);

export function resolveAlterCreatorDir(studioRoot) {
  const candidates = [
    path.resolve(studioRoot, '..', 'skills', 'alter-creator'),
    path.join(os.homedir(), '.codex', 'skills', 'alter-creator'),
    path.join(os.homedir(), '.gemini', 'config', 'skills', 'alter-creator'),
  ];
  return candidates.find((d) => fs.existsSync(path.join(d, 'scripts', 'storyboard.py'))) || '';
}

export async function listReferences(stateDir) {
  const dir = path.join(stateDir, 'references');
  await fsp.mkdir(dir, { recursive: true });
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  const out = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const jf = path.join(dir, e.name, 'analysis.json');
    if (!fs.existsSync(jf)) continue;
    try {
      out.push(JSON.parse(await fsp.readFile(jf, 'utf8')));
    } catch {}
  }
  return out.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function readReference(stateDir, refId) {
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(String(refId || ''))) throw Error('missing');
  const jf = path.join(stateDir, 'references', refId, 'analysis.json');
  if (!fs.existsSync(jf)) throw Error('missing');
  return JSON.parse(await fsp.readFile(jf, 'utf8'));
}

export async function analyzeReferenceVideo({ filePath, name = '參考影片', stateDir, studioRoot, asrPython = '', asrModelPath = '', language = '', preserveSource = false, onStep }) {
  if (!filePath || !fs.existsSync(filePath)) throw Error('找不到參考影片檔案');
  const refId = `ref-${Date.now().toString(36)}-${randomUUID().slice(0, 6)}`;
  const outDir = path.join(stateDir, 'references', refId);
  await fsp.mkdir(outDir, { recursive: true });

  let sourceFile = filePath;
  if (preserveSource) {
    const ext = path.extname(filePath) || '.mp4';
    const stored = path.join(outDir, `source${ext}`);
    await fsp.copyFile(filePath, stored);
    sourceFile = stored;
  }

  onStep?.(1, 3, '正在拆解參考片鏡頭切換、畫面比例與運鏡…');
  const scriptPath = path.join(studioRoot, 'scripts', 'analyze_reference.py');
  const acDir = resolveAlterCreatorDir(studioRoot);
  const args = [scriptPath, '--video', sourceFile, '--out-dir', outDir, '--title', String(name).slice(0, 80)];
  if (acDir) args.push('--alter-creator-dir', acDir);
  if (asrPython && fs.existsSync(asrPython)) {
    args.push('--asr-python', asrPython);
    if (asrModelPath) args.push('--asr-model', asrModelPath);
    if (language) args.push('--asr-language', language);
  }

  await execFile('python3', args, { timeout: 240000, maxBuffer: 8 * 1024 * 1024 });

  onStep?.(2, 3, '正在整理字幕位置、對白逐字稿、色調與音樂重音拍點…');
  const analysisPath = path.join(outDir, 'analysis.json');
  const data = JSON.parse(await fsp.readFile(analysisPath, 'utf8'));
  data.createdAt = Date.now();
  data.sourceFile = sourceFile;
  data.reportUrl = `/api/reference/report/${refId}.html`;
  for (const s of data.shots || []) {
    if (s.frameFile) s.frameUrl = `/api/reference/frame/${refId}/${s.frameFile}`;
  }
  await fsp.writeFile(analysisPath, JSON.stringify(data, null, 2));
  onStep?.(3, 3, `完成解構「${data.title}」：共 ${data.shots?.length || 0} 段鏡頭`);
  return data;
}

export async function retranscribeReferenceVideo({ refId, stateDir, studioRoot, asrPython = '', asrModelPath = '', language = '', onStep }) {
  const existing = await readReference(stateDir, refId);
  const sourceFile = existing.sourceFile;
  if (!sourceFile || !fs.existsSync(sourceFile)) {
    throw Error('找不到原參考片檔案，請重新匯入該參考片。');
  }
  if (!asrPython || !fs.existsSync(asrPython)) {
    throw Error('本機對白辨識模型尚未準備好，請先執行一鍵準備。');
  }
  const outDir = path.join(stateDir, 'references', refId);
  onStep?.(1, 2, '正在用本機離線語音模型轉寫對白逐字稿…');
  const scriptPath = path.join(studioRoot, 'scripts', 'analyze_reference.py');
  const acDir = resolveAlterCreatorDir(studioRoot);
  const args = [
    scriptPath,
    '--video', sourceFile,
    '--out-dir', outDir,
    '--title', String(existing.title || '參考影片').slice(0, 80),
    '--asr-python', asrPython,
    '--retranscribe',
  ];
  if (acDir) args.push('--alter-creator-dir', acDir);
  if (asrModelPath) args.push('--asr-model', asrModelPath);
  if (language) args.push('--asr-language', language);

  await execFile('python3', args, { timeout: 240000, maxBuffer: 8 * 1024 * 1024 });
  const updated = JSON.parse(await fsp.readFile(path.join(outDir, 'analysis.json'), 'utf8'));
  onStep?.(2, 2, `已完成對白轉寫：共 ${updated.dialogueProfile?.segments?.length || 0} 句`);
  return updated;
}

export function checkFootageSufficiency({ reference, candidateAssets = [], project = null }) {
  const shots = reference?.shots || [];
  const refDur = Number(reference?.meta?.duration || shots.reduce((s, x) => s + (x.duration || 0), 0) || 4);

  // Build usable clip pool: prefer project clips' underlying assets or provided assets
  const usable = candidateAssets.filter((a) => a && a.duration > 0.3 && a.personalKind !== 'overlay' && a.personalKind !== 'seam');
  const totalUserDur = usable.reduce((s, a) => s + Number(a.duration || 0), 0);
  const talkingPool = usable.filter((a) => a.audio || /talk|presenter|口播|人像/i.test(`${a.id} ${a.name}`));
  const brollPool = usable.filter((a) => !talkingPool.includes(a));

  const shotPlan = [];
  const cursors = new Map();
  let matchedDistinct = 0;
  let smartSplitCount = 0;
  let missingCount = 0;
  const usedIds = new Set();

  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    const needDur = Math.max(0.5, Number(s.duration) || 1.5);
    const wantsPerson = String(s.role || '').startsWith('person');
    const preferredList = wantsPerson
      ? [...talkingPool, ...brollPool]
      : [...brollPool, ...talkingPool];

    // Prefer an unused asset first so each cut looks distinct
    let picked = preferredList.find((a) => !usedIds.has(a.id) && (a.duration - (cursors.get(a.id) || 0)) >= Math.min(needDur, 0.6));
    let isSmartSplit = false;
    if (!picked) {
      picked = preferredList.find((a) => (a.duration - (cursors.get(a.id) || 0)) >= Math.min(needDur, 0.5)) || preferredList[i % Math.max(1, preferredList.length)];
      isSmartSplit = Boolean(picked);
    }

    if (picked && totalUserDur >= Math.min(1.5, refDur * 0.35)) {
      let cur = cursors.get(picked.id) || 0;
      if (cur + 0.5 > picked.duration) cur = 0;
      const takeDur = Math.min(needDur, Math.max(0.4, picked.duration - cur));
      const inSec = Number(cur.toFixed(2));
      const outSec = Number((cur + takeDur).toFixed(2));
      cursors.set(picked.id, outSec >= picked.duration - 0.15 ? 0 : outSec);

      const firstTime = !usedIds.has(picked.id);
      usedIds.add(picked.id);
      if (firstTime && !isSmartSplit && takeDur >= needDur * 0.75) {
        matchedDistinct++;
        shotPlan.push({
          shotId: s.id,
          neededDur: needDur,
          neededRole: s.roleLabel,
          status: 'matched',
          assetId: picked.id,
          assetName: picked.name,
          inSec,
          outSec,
          zoom: s.motion === 'push' ? 1.06 : 1.0,
          note: `已配對「${picked.name}」（${inSec}s–${outSec}s）`,
        });
      } else {
        smartSplitCount++;
        shotPlan.push({
          shotId: s.id,
          neededDur: needDur,
          neededRole: s.roleLabel,
          status: 'smart-split',
          assetId: picked.id,
          assetName: picked.name,
          inSec,
          outSec,
          zoom: i % 2 === 1 ? 1.14 : 1.0,
          note: `素材較少：由「${picked.name}」截取 ${inSec}s–${outSec}s 並${i % 2 === 1 ? '推鏡放大特寫' : '保持原構圖'}作切換`,
          shootGuide: `若想更貼近原片，建議補拍一段 ${needDur.toFixed(1)} 秒「${s.roleLabel}」`,
          aiVideoPrompt: `直幅 ${reference?.meta?.aspect === 'wide' ? '16:9 橫片' : '9:16 短片'}，${s.roleLabel}，鏡頭節奏 ${s.motion === 'push' ? '緩慢推進特寫' : '穩定對焦'}，自然柔和光線，約 ${needDur.toFixed(1)} 秒，無文字無水印。`,
        });
      }
    } else {
      missingCount++;
      shotPlan.push({
        shotId: s.id,
        neededDur: needDur,
        neededRole: s.roleLabel,
        status: 'missing',
        note: `缺少約 ${needDur.toFixed(1)} 秒「${s.roleLabel}」畫面`,
        shootGuide: `請拍攝或匯入一段 ${needDur.toFixed(1)} 秒「${s.roleLabel}」（建議手機穩定直拍，主體放畫面中央）。`,
        aiVideoPrompt: `直幅 ${reference?.meta?.aspect === 'wide' ? '16:9 橫片' : '9:16 短片'}，${s.roleLabel}，${s.motion === 'push' ? '緩慢推進特寫' : '穩定構圖'}，乾淨質感背景，時長約 ${needDur.toFixed(1)} 秒，不要任何文字。`,
      });
    }
  }

  let status = 'sufficient';
  let headline = '素材充足：可直接 1:1 對位剪出同款節奏、轉場與字幕';
  if (!usable.length || missingCount > 0) {
    status = 'insufficient';
    headline = `目前素材不足（尚缺 ${missingCount} 段畫面／總長度不足），請先匯入或補拍以下鏡頭`;
  } else if (smartSplitCount > 0 || totalUserDur < refDur * 0.85 || usable.length < Math.min(2, shots.length)) {
    status = 'partial';
    headline = `現有 ${usable.length} 段素材共 ${totalUserDur.toFixed(1)} 秒：AI 可先用「智慧分鏡＋推拉特寫」即時剪出同款初版；若補拍多 ${Math.max(1, shots.length - usable.length)} 個不同景別會更還原`;
  }

  return {
    referenceId: reference.id,
    status,
    headline,
    requiredShotsCount: shots.length,
    requiredDuration: Number(refDur.toFixed(2)),
    availableClipCount: usable.length,
    availableDuration: Number(totalUserDur.toFixed(2)),
    matchedDistinct,
    smartSplitCount,
    missingCount,
    shotPlan,
    nonFootageCloneable: [
      '鏡頭切換時間點與節奏比例（AI 自動對齊切點）',
      '開場搶眼動態標題與重點標籤（AI 獨立產生，可隨時改字）',
      `同款字幕位置與高亮風格（Y=${reference?.captionProfile?.yPct || 84}% · ${reference?.captionProfile?.styleLabel || '高亮重點'}）`,
      `色調濾鏡（${reference?.colorProfile?.filterLabel || '原色'}）與轉場動畫（推甩／閃白／推進）`,
      '轉場氣流／彈出／重音卡點音效（從本機音效庫或 CPU 合成自動配齊）',
    ],
  };
}

export async function cloneReferenceToProject({
  reference,
  baseProject,
  candidateAssets = [],
  options = {},
  shelfEntries,
  audioCatalog = [],
  audioDir,
  customTitleTexts,
  customCaptions,
  onStep,
}) {
  const gapReport = checkFootageSufficiency({ reference, candidateAssets, project: baseProject });
  const usablePlan = gapReport.shotPlan.filter((s) => s.assetId);
  if (!usablePlan.length) {
    throw Error('目前沒有任何可用影片素材，請先在左側「素材」上傳或匯入一段短片。');
  }

  let next = structuredClone(baseProject && baseProject.schema === 'alter.cut/1' ? baseProject : initial());
  const fps = next.fps || FPS;

  // Step 1: Canvas aspect & Color filter
  const targetSize = options.keepAspect ? next.size : (reference.meta?.aspect || 'tall');
  next.size = targetSize;
  const filterId = options.applyColor !== false && filterIds.includes(reference.colorProfile?.filterId)
    ? reference.colorProfile.filterId
    : 'none';
  await onStep?.(1, 5, `步驟 1/5：對齊畫幅 (${targetSize}) 與同款色調（${reference.colorProfile?.filterLabel || '原色'}）`, {
    focusTimeSec: 0,
  });

  // Step 2: Shot rhythm cuts, zoom & transitions
  const newClips = [];
  const shots = reference.shots || [];
  for (let i = 0; i < usablePlan.length; i++) {
    const slot = usablePlan[i];
    const refShot = shots[i] || {};
    const trans = i === 0 ? 'cut' : (options.applyTransitions !== false && choices.transition.includes(refShot.transitionIn) ? refShot.transitionIn : 'cut');
    const motion = choices.motion.includes(refShot.motion) ? refShot.motion : 'still';
    newClips.push({
      id: slot.assetId,
      uid: `clone-${i + 1}-${randomUUID().slice(0, 6)}`,
      track: 1,
      start: slot.inSec,
      end: Math.max(slot.inSec + 0.4, slot.outSec),
      fit: 'cover',
      panX: 0,
      panY: 0,
      zoom: Number(slot.zoom || 1),
      motion,
      transition: trans,
      filter: filterId,
      clipSpeed: 1,
      muted: Boolean(next.muted),
    });
  }
  next.clips = newClips;
  const midCutSec = newClips[0] ? Number((newClips[0].end - newClips[0].start).toFixed(2)) : 1.2;
  await onStep?.(2, 5, `步驟 2/5：按原片節奏切分 ${newClips.length} 段鏡頭，套用推拉運鏡與轉場`, {
    focusTimeSec: midCutSec,
    focusClipIndex: Math.min(1, newClips.length - 1),
  });

  // Step 3: Opening hook dynamic title & subtle atmosphere (non-footage generative layer)
  next.layers = [];
  let hookLayerId = '';
  if (options.applyFx !== false) {
    const titleLines = Array.isArray(customTitleTexts) && customTitleTexts.length
      ? customTitleTexts
      : ['爆款同款開頭', reference.title || next.name || '重點吸睛主標題', '3 秒抓緊觀眾目光'];
    const titlePackItem = shelfEntries
      ? [...shelfEntries.values()].find((e) => e.kind === 'title' && /box|lower|modern|title/i.test(`${e.key} ${e.name}`))
        || [...shelfEntries.values()].find((e) => e.kind === 'title')
      : null;

    if (titlePackItem) {
      next = placePackAsset(next, titlePackItem, 0.15, 0, { texts: titleLines });
      hookLayerId = next.layers.at(-1)?.id || '';
    } else {
      hookLayerId = `ly-hook-${Date.now().toString(36)}`;
      next.layers.push({
        id: hookLayerId,
        track: 'FX',
        kind: 'mofast',
        presetId: 'tm-line-reveal',
        label: '同款開場重點標題',
        start: 0.15,
        duration: Math.min(3.2, Math.max(1.8, midCutSec + 0.8)),
        x: 0,
        y: -12,
        scale: 0.92,
        rotate: 0,
        opacity: 1,
        inDur: 0.35,
        outDur: 0.25,
        ease: 'back.out(1.4)',
        props: { items: titleLines.slice(0, 2), theme: 'dark' },
      });
    }
  }
  await onStep?.(3, 5, '步驟 3/5：獨立產生開場動態標題效果（支援右側即時改字）', {
    focusTimeSec: 0.5,
    focusLayerId: hookLayerId,
  });

  // Step 4: Caption style & time-aligned cues (prefer transcribed dialogue when available)
  if (options.applyCaptions !== false) {
    const capP = reference.captionProfile || {};
    const dlgSegs = Array.isArray(reference.dialogueProfile?.segments) ? reference.dialogueProfile.segments : [];
    next.captionStyle = {
      font: 'sans',
      sizePct: 106,
      yPct: Number(capP.yPct) || 84,
      style: ['pill', 'karaoke', 'outline', 'glass', 'editorial'].includes(capP.style) ? capP.style : 'karaoke',
      bgOpacity: 78,
      accentColor: '#facc15',
      textColor: '#ffffff',
    };
    const customLines = Array.isArray(customCaptions) ? customCaptions : [];
    if (dlgSegs.length && !customLines.length) {
      next.captionCues = dlgSegs.slice(0, 24).map((seg, idx) => ({
        id: `cue-clone-${idx + 1}`,
        start: Number(seg.start),
        end: Math.max(Number(seg.start) + 0.35, Number(seg.end)),
        text: seg.text,
        style: next.captionStyle.style,
      }));
    } else {
      const rawWins = Array.isArray(capP.windows) ? capP.windows : [];
      const windows = rawWins.length >= Math.max(2, newClips.length) || (rawWins.length > 0 && newClips.length <= 1 && customLines.length <= 1)
        ? rawWins
        : (() => {
            const out = [];
            let t = 0;
            for (const c of newClips) {
              const d = c.end - c.start;
              out.push({ start: Number((t + 0.1).toFixed(2)), end: Number((t + Math.max(0.6, d - 0.1)).toFixed(2)) });
              t += d;
            }
            return out;
          })();
      next.captionCues = windows.slice(0, 12).map((w, idx) => ({
        id: `cue-clone-${idx + 1}`,
        start: Number(w.start),
        end: Math.max(Number(w.start) + 0.35, Number(w.end)),
        text: customLines[idx] || (idx === 0 ? '同款*黃金三秒*開場字幕（點我改字）' : `重點節奏第 ${idx + 1} 段 · *自動對齊*`),
        style: next.captionStyle.style,
      }));
    }
  }
  const capFocusT = next.captionCues?.[0]?.start ?? 0.3;
  await onStep?.(4, 5, `步驟 4/5：套用同款字幕位置（Y=${next.captionStyle.yPct}%）與重點高亮時間軸`, {
    focusTimeSec: capFocusT,
    focusCueId: next.captionCues?.[0]?.id || '',
  });

  // Step 5: Beat markers & cut-aligned SFX on A2
  next.beatMarkers = (reference.audioProfile?.beatMarkers || []).slice(0, 24);
  if (options.applyAudio !== false) {
    next.audioTracks = Math.max(2, next.audioTracks || 1);
    const totalDur = newClips.reduce((s, c) => s + (c.end - c.start), 0);
    const recs = reference.audioProfile?.sfxRecommendations || [];
    const whooshItem = audioCatalog.find((a) => /whoosh/i.test(`${a.id} ${a.filename}`)) || { id: 'whoosh', name: '轉場氣流 Whoosh', url: '/assets/whoosh.wav', filename: 'whoosh.wav', duration: 0.45 };
    const popItem = audioCatalog.find((a) => /pop/i.test(`${a.id} ${a.filename}`)) || { id: 'pop', name: '彈出氣泡 Pop', url: '/assets/pop.wav', filename: 'pop.wav', duration: 0.16 };

    const sfxLayers = [];
    for (let i = 0; i < recs.length; i++) {
      const rec = recs[i];
      if (rec.at >= Math.max(0.5, totalDur - 0.15)) continue;
      const picked = rec.kind === 'pop' ? popItem : whooshItem;
      const startAt = Number(Math.max(0, rec.at - 0.1).toFixed(2));
      if (sfxLayers.some((l) => Math.abs(l.start - startAt) < 0.35)) continue;
      sfxLayers.push({
        id: `sfx-clone-${i + 1}-${randomUUID().slice(0, 4)}`,
        track: 'A2',
        kind: 'sfx',
        presetId: picked.id,
        sourceMedia: picked.id,
        label: rec.reason || picked.name,
        audioUrl: picked.url,
        filename: picked.filename,
        start: startAt,
        duration: Math.max(0.25, Math.min(1.2, Number(picked.duration) || 0.45)),
        gainDb: -3,
      });
    }
    if (!sfxLayers.length && audioDir && audioCatalog.length) {
      const auto = await autoMatchTimelineAudio({ prompt: '轉場氣流與彈出音效', project: next, catalog: audioCatalog, audioDir }).catch(() => null);
      if (auto?.createdLayers?.length) {
        for (const l of auto.createdLayers.slice(0, 3)) {
          sfxLayers.push({ ...l, track: 'A2' });
        }
      }
    }
    for (const sl of sfxLayers) {
      next = placeSound(next, sl) || next;
    }
  }
  const sfxFocusLayer = next.layers?.find((l) => l.kind === 'sfx' && l.start > 0.2) || next.layers?.find((l) => l.kind === 'sfx');
  const sfxFocusT = sfxFocusLayer?.start ?? midCutSec;
  await onStep?.(5, 5, '步驟 5/5：完成音樂節拍標記與轉場卡點音效配置', {
    focusTimeSec: sfxFocusT,
    focusLayerId: sfxFocusLayer?.id || hookLayerId,
  });

  return {
    p: next,
    gapReport,
    summary: `已按「${reference.title}」完成 5 步解構套用：${newClips.length} 段鏡頭節奏、${reference.colorProfile?.filterLabel || '自然'}色調、${next.captionCues?.length || 0} 句同款字幕與節拍音效。`,
  };
}
