// AI 分鏡審批工作台後端（v6.6.0）
// 1. 草稿獨立存放於 <stateDir>/storyboards/<projectId>.json，未批准前絕不改動專案時間軸。
// 2. 支援兩種模式：preview_first（先預覽）與 auto_director（自動導演，仍尊重鎖定分鏡與版本衝突檢查）。
// 3. 每個分鏡產生 A/B/C 三款真實畫面合成預覽圖（實際抽幀 + 調色 + 字卡／字幕膠囊 SVG 合成）。
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { normalizeLayers, normalizeCaptionCues, lengthOf, FPS } from './model.mjs';
import { placement } from './edit-geometry.mjs';

const run = promisify(execFile);

export const storyboardsDirOf = (stateDir) => path.join(stateDir, 'storyboards');
const draftPathOf = (stateDir, projectId) => path.join(storyboardsDirOf(stateDir), `${projectId}.json`);
const previewDirOf = (stateDir, projectId) => path.join(storyboardsDirOf(stateDir), 'previews', projectId);

const safeKey = (k) => (['A', 'B', 'C'].includes(String(k || '').toUpperCase()) ? String(k).toUpperCase() : 'A');
const safeStr = (v, max = 300) => String(v ?? '').trim().slice(0, max);
const safeNum = (v, lo, hi, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};

const escXml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const FILTER_FFMPEG = {
  none: '',
  warm: 'hue=s=1.12,colorbalance=rm=0.06:bm=-0.05',
  mono: 'hue=s=0,colorbalance=rh=0.06:gh=0.06:bh=0.06:rs=-0.06:gs=-0.06:bs=-0.06',
  noir: 'hue=s=0,curves=m=0/0 0.25/0.16 0.75/0.86 1/1',
  'warm-cinematic': 'hue=s=1.10,colorbalance=rm=0.07:gm=0.02:bm=-0.06',
  'cool-crisp': 'hue=s=0.95,colorbalance=rm=-0.04:bm=0.07',
  amber: 'hue=s=1.10,colorbalance=rm=0.07:gm=0.02:bm=-0.06',
  'arctic-blue': 'hue=s=0.95,colorbalance=rm=-0.04:bm=0.07',
  'deep-glow': 'hue=s=1.14,curves=m=0/0.02 0.5/0.54 1/1',
  halation: 'hue=s=1.08,colorbalance=rh=0.06:bh=-0.03',
  'vintage-film': 'hue=s=0.84,colorbalance=rs=0.04:bm=-0.04,curves=m=0/0.04 1/0.96',
};

export async function readStoryboardDraft(stateDir, projectId) {
  const f = draftPathOf(stateDir, projectId);
  if (!existsSync(f)) return null;
  try {
    return JSON.parse(await fs.readFile(f, 'utf8'));
  } catch {
    return null;
  }
}

async function writeStoryboardDraft(stateDir, draft) {
  const dir = storyboardsDirOf(stateDir);
  await fs.mkdir(dir, { recursive: true });
  const f = draftPathOf(stateDir, draft.projectId);
  const tmp = `${f}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(draft, null, 2));
  await fs.rename(tmp, f);
  return draft;
}

function normalizeVariant(v, key, shotDur, fallbackClip, projectId, shotId, stamp) {
  const k = safeKey(key || v?.key);
  const clip = v?.clip && typeof v.clip === 'object' ? {
    id: safeStr(v.clip.id || fallbackClip?.id || '', 80),
    start: safeNum(v.clip.start ?? fallbackClip?.start, 0, 36000, 0),
    end: safeNum(v.clip.end ?? fallbackClip?.end, 0.2, 36000, Math.max(0.5, shotDur)),
    fit: ['cover', 'contain'].includes(v.clip.fit) ? v.clip.fit : 'cover',
    zoom: safeNum(v.clip.zoom, 0.5, 4, 1),
    panX: safeNum(v.clip.panX, -100, 100, 0),
    panY: safeNum(v.clip.panY, -100, 100, 0),
    filter: safeStr(v.clip.filter || 'none', 48),
    transition: safeStr(v.clip.transition || 'cut', 48),
  } : (fallbackClip || { id: '', start: 0, end: shotDur, fit: 'cover', zoom: 1, panX: 0, panY: 0, filter: 'none', transition: 'cut' });
  const layers = Array.isArray(v?.layers) ? normalizeLayers(v.layers.slice(0, 12)) : [];
  const captions = Array.isArray(v?.captions) ? normalizeCaptionCues(v.captions.slice(0, 16)) : [];
  return {
    key: k,
    name: safeStr(v?.name || `方案 ${k}`, 80),
    why: safeStr(v?.why || '', 300),
    watch: safeStr(v?.watch || '', 240),
    badgeText: safeStr(v?.badgeText || '', 48),
    headline: safeStr(v?.headline || '', 80),
    accentColor: /^#[0-9a-f]{6}$/i.test(String(v?.accentColor || '')) ? String(v.accentColor) : (k === 'A' ? '#4f46e5' : k === 'B' ? '#0f766e' : '#b45309'),
    clip,
    layers,
    captions,
    previewUrl: `/api/storyboard/preview/${encodeURIComponent(projectId)}/${encodeURIComponent(shotId)}/${k}.jpg?v=${stamp}`,
  };
}

function buildDefaultVariants(shot, fallbackClip, projectId, stamp) {
  const baseDur = Math.max(0.5, Number(shot.duration) || 3);
  const title = safeStr(shot.title || '重點畫面', 42);
  const note = safeStr(shot.subtitle || '', 120);
  const cueText = safeStr(shot.captionText || title, 48);
  const c0 = {
    id: fallbackClip?.id || '',
    start: safeNum(fallbackClip?.start, 0, 36000, 0),
    end: safeNum(fallbackClip?.end, 0.2, 36000, Math.max(0.5, (Number(fallbackClip?.start) || 0) + baseDur)),
    fit: 'cover',
    zoom: 1,
    panX: 0,
    panY: 0,
    filter: 'none',
    transition: 'cut',
  };
  return [
    normalizeVariant({
      key: 'A',
      name: '俐落口播版',
      why: '維持原構圖與乾淨膠囊字幕，重點清晰、不搶人臉表情。',
      watch: '留意字卡位置與眼睛視線是否留足距離。',
      headline: title,
      badgeText: '清晰穩定',
      accentColor: '#4f46e5',
      clip: { ...c0, zoom: 1, filter: 'none', transition: 'cut' },
      layers: [{
        id: `${shot.shotId}-fx-a`, kind: 'ac', track: 'FX', presetId: 'ac-person-lower-third',
        label: `${title} · 名牌`, start: 0, duration: Math.min(baseDur, 3.2),
        props: { ac: { dock: 'top-left', fields: { title, subtitle: note, variant: 'lower-third', accentColor: '#4f46e5' } } },
      }],
      captions: [{ id: `${shot.shotId}-cap-a`, track: 'T', start: 0, end: baseDur, text: cueText, style: 'pill' }],
    }, 'A', baseDur, c0, projectId, shot.shotId, stamp),
    normalizeVariant({
      key: 'B',
      name: '暖金推近版',
      why: '輕微放大 1.12 倍並加暖金調色與推鏡節奏，強化開頭停留感。',
      watch: '留意放大後頭部上方是否仍保留安全留白。',
      headline: title,
      badgeText: '重點推進',
      accentColor: '#b45309',
      clip: { ...c0, zoom: 1.12, panY: -2, filter: 'amber', transition: 'whip-push' },
      layers: [{
        id: `${shot.shotId}-fx-b`, kind: 'ac', track: 'FX', presetId: 'ac-custom-mg',
        label: `${title} · 重點卡`, start: 0, duration: Math.min(baseDur, 3.0),
        props: { ac: { dock: 'top', fields: { title, subtitle: note, badge: 'KEY POINT', accentColor: '#b45309' } } },
      }],
      captions: [{ id: `${shot.shotId}-cap-b`, track: 'T', start: 0, end: baseDur, text: cueText, style: 'karaoke' }],
    }, 'B', baseDur, c0, projectId, shot.shotId, stamp),
    normalizeVariant({
      key: 'C',
      name: '高對比標題版',
      why: '冷清銳利色調配高對比無底框大字，適合教學重點與觀點轉折。',
      watch: '留意背景明亮處的文字邊緣是否清楚可讀。',
      headline: title,
      badgeText: '觀點強調',
      accentColor: '#0f766e',
      clip: { ...c0, zoom: 1.06, panY: 0, filter: 'arctic-blue', transition: 'flash-cut' },
      layers: [{
        id: `${shot.shotId}-fx-c`, kind: 'ac', track: 'FX', presetId: 'ac-custom-mg',
        label: `${title} · 觀點標題`, start: 0, duration: Math.min(baseDur, 3.0),
        props: { ac: { dock: 'center', fields: { title, subtitle: note, badge: 'FOCUS', accentColor: '#0f766e' } } },
      }],
      captions: [{ id: `${shot.shotId}-cap-c`, track: 'T', start: 0, end: baseDur, text: cueText, style: 'editorial' }],
    }, 'C', baseDur, c0, projectId, shot.shotId, stamp),
  ];
}

export async function saveStoryboardDraft(stateDir, projectDoc, input = {}) {
  const projectId = projectDoc.id;
  const p = projectDoc.p || {};
  const existing = await readStoryboardDraft(stateDir, projectId);
  const stamp = Date.now();
  const mode = input.mode === 'auto_director' ? 'auto_director' : (input.mode === 'preview_first' ? 'preview_first' : (existing?.mode || 'preview_first'));
  const lockedById = new Map((existing?.shots || []).filter((s) => s.status === 'locked').map((s) => [s.shotId, s]));

  let rawShots = Array.isArray(input.shots) && input.shots.length ? input.shots : null;
  if (!rawShots) {
    const entries = placement(p);
    const cues = Array.isArray(p.captionCues) ? p.captionCues : [];
    if (entries.length) {
      rawShots = entries.slice(0, 12).map((e, i) => {
        const hitCue = cues.find((c) => c.start < e.at + e.duration && c.end > e.at);
        return {
          shotId: `shot-${i + 1}`,
          index: i,
          start: +e.at.toFixed(3),
          duration: +Math.max(0.5, e.duration).toFixed(3),
          title: hitCue ? hitCue.text.slice(0, 26) : `分鏡 ${i + 1}`,
          captionText: hitCue?.text || '',
          instruction: '',
          recommendedVariant: i === 0 ? 'B' : i % 3 === 1 ? 'A' : 'C',
          fallbackClip: { id: e.clip.id, start: e.clip.start, end: e.clip.end },
        };
      });
    } else {
      rawShots = [{
        shotId: 'shot-1', index: 0, start: 0, duration: 3, title: p.name || '開場分鏡',
        captionText: '開場重點提示', instruction: '', recommendedVariant: 'A', fallbackClip: { id: '', start: 0, end: 3 },
      }];
    }
  }

  const shots = rawShots.slice(0, 24).map((s, i) => {
    const shotId = safeStr(s.shotId || `shot-${i + 1}`, 48);
    if (lockedById.has(shotId)) return lockedById.get(shotId);
    const dur = safeNum(s.duration, 0.4, 120, 3);
    const rec = safeKey(s.recommendedVariant || 'A');
    const chosen = safeKey(s.chosenVariant || (mode === 'auto_director' ? rec : 'A'));
    const fb = s.fallbackClip || s.variants?.[0]?.clip || { id: '', start: 0, end: dur };
    const variants = Array.isArray(s.variants) && s.variants.length >= 3
      ? ['A', 'B', 'C'].map((k, vi) => normalizeVariant(s.variants.find((x) => safeKey(x?.key) === k) || s.variants[vi], k, dur, fb, projectId, shotId, stamp))
      : buildDefaultVariants({ ...s, shotId, duration: dur }, fb, projectId, stamp);
    const status = s.status === 'locked' ? 'locked' : (s.status === 'approved' ? 'approved' : 'pending');
    return {
      shotId,
      index: Number.isInteger(s.index) ? s.index : i,
      start: safeNum(s.start, 0, 36000, i * 3),
      duration: dur,
      title: safeStr(s.title || `分鏡 ${i + 1}`, 80),
      instruction: safeStr(s.instruction || '', 400),
      recommendedVariant: rec,
      chosenVariant: chosen,
      status,
      variants,
    };
  });

  const draft = {
    draftId: existing?.draftId || `sb-${randomUUID().slice(0, 8)}`,
    projectId,
    title: safeStr(input.title || existing?.title || `${p.name || projectId} · AI 分鏡草稿`, 120),
    mode,
    baseRevision: Number(projectDoc.revision || 1),
    createdAt: existing?.createdAt || stamp,
    updatedAt: stamp,
    shots,
  };
  await invalidatePreviews(stateDir, projectId);
  return writeStoryboardDraft(stateDir, draft);
}

export async function invalidatePreviews(stateDir, projectId, shotId = '') {
  const dir = previewDirOf(stateDir, projectId);
  if (!existsSync(dir)) return;
  if (!shotId) {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    return;
  }
  for (const k of ['A', 'B', 'C']) {
    await fs.rm(path.join(dir, `${shotId}-${k}.jpg`), { force: true }).catch(() => {});
  }
}

export async function updateShotVariants(stateDir, projectId, shotId, variantsInput, { force = false } = {}) {
  const draft = await readStoryboardDraft(stateDir, projectId);
  if (!draft) throw Object.assign(new Error('找不到分鏡草稿。'), { code: 'NOT_FOUND' });
  const shot = draft.shots.find((s) => s.shotId === shotId);
  if (!shot) throw Object.assign(new Error('找不到指定分鏡。'), { code: 'NOT_FOUND' });
  if (shot.status === 'locked' && !force) throw Object.assign(new Error('該分鏡已鎖定，請先解鎖再更新版本。'), { code: 'SHOT_LOCKED' });
  const stamp = Date.now();
  const fb = shot.variants[0]?.clip || { id: '', start: 0, end: shot.duration };
  shot.variants = ['A', 'B', 'C'].map((k, vi) => normalizeVariant(variantsInput.find((x) => safeKey(x?.key) === k) || variantsInput[vi] || shot.variants[vi], k, shot.duration, fb, projectId, shotId, stamp));
  draft.updatedAt = stamp;
  await invalidatePreviews(stateDir, projectId, shotId);
  return writeStoryboardDraft(stateDir, draft);
}

export async function selectShotOption(stateDir, projectId, input = {}) {
  const draft = await readStoryboardDraft(stateDir, projectId);
  if (!draft) throw Object.assign(new Error('找不到分鏡草稿。'), { code: 'NOT_FOUND' });
  if (input.mode === 'auto_director' || input.mode === 'preview_first') {
    draft.mode = input.mode;
    if (input.mode === 'auto_director') {
      for (const s of draft.shots) {
        if (s.status !== 'locked') s.chosenVariant = s.recommendedVariant || 'A';
      }
    }
  }
  if (input.shotId) {
    const shot = draft.shots.find((s) => s.shotId === input.shotId);
    if (!shot) throw Object.assign(new Error('找不到指定分鏡。'), { code: 'NOT_FOUND' });
    if (typeof input.locked === 'boolean') {
      shot.status = input.locked ? 'locked' : 'approved';
    }
    if (shot.status === 'locked' && (input.chosenVariant || input.mediaId || input.instruction !== undefined || input.captionText !== undefined)) {
      throw Object.assign(new Error('該分鏡已鎖定，請先解鎖再修改。'), { code: 'SHOT_LOCKED' });
    }
    if (input.chosenVariant) shot.chosenVariant = safeKey(input.chosenVariant);
    if (input.instruction !== undefined) {
      shot.instruction = safeStr(input.instruction, 400);
    }
    if (input.captionText !== undefined) {
      const text=safeStr(input.captionText,400)
      for(const v of shot.variants){
        if(v.captions.length)v.captions[0]={...v.captions[0],text}
        else if(text)v.captions.push({id:`${shot.shotId}-${v.key}-cue`,track:'T',start:0,end:shot.duration,text})
      }
      shot.status='pending'
    }
    if (input.mediaId) {
      const targetKey = input.applyToAllVariants ? null : safeKey(input.variantKey || shot.chosenVariant);
      for (const v of shot.variants) {
        if (targetKey && v.key !== targetKey) continue;
        v.clip = {
          ...v.clip,
          id: safeStr(input.mediaId, 80),
          start: safeNum(input.clipStart ?? 0, 0, 36000, 0),
          end: safeNum(input.clipEnd ?? shot.duration, 0.2, 36000, shot.duration),
        };
      }
    }
    const stamp = Date.now();
    for (const v of shot.variants) {
      v.previewUrl = `/api/storyboard/preview/${encodeURIComponent(projectId)}/${encodeURIComponent(shot.shotId)}/${v.key}.jpg?v=${stamp}`;
    }
    await invalidatePreviews(stateDir, projectId, shot.shotId);
  }
  draft.updatedAt = Date.now();
  return writeStoryboardDraft(stateDir, draft);
}

export async function approveStoryboardShots(stateDir, projectId, { shotIds = [], approveAll = false } = {}) {
  const draft = await readStoryboardDraft(stateDir, projectId);
  if (!draft) throw Object.assign(new Error('找不到分鏡草稿。'), { code: 'NOT_FOUND' });
  const ids = new Set(Array.isArray(shotIds) ? shotIds : []);
  let count = 0;
  for (const s of draft.shots) {
    if (s.status === 'locked') continue;
    if (approveAll || ids.has(s.shotId)) {
      s.status = 'approved';
      count++;
    }
  }
  draft.updatedAt = Date.now();
  await writeStoryboardDraft(stateDir, draft);
  return { draft, approvedCount: count };
}

export async function rebaseStoryboardDraft(stateDir, projectDoc) {
  const draft = await readStoryboardDraft(stateDir, projectDoc.id);
  if (!draft) throw Object.assign(new Error('找不到分鏡草稿。'), { code: 'NOT_FOUND' });
  draft.baseRevision = Number(projectDoc.revision || 1);
  draft.updatedAt = Date.now();
  return writeStoryboardDraft(stateDir, draft);
}

export function applyDraftToProject(draft, projectDoc, { expectedRevision, shotIds = null } = {}) {
  const targetRev = Number.isFinite(Number(expectedRevision)) ? Number(expectedRevision) : Number(draft.baseRevision);
  const currentRev = Number(projectDoc.revision || 1);
  if (currentRev !== targetRev) {
    throw Object.assign(
      new Error('時間軸已有新改動，請先核對並同步最新版本後再套用，以免覆蓋你的修改。'),
      { code: 'REVISION_CONFLICT', status: 409, draftBaseRevision: draft.baseRevision, expectedRevision: targetRev, currentRevision: currentRev }
    );
  }
  const targets = Array.isArray(shotIds) && shotIds.length
    ? draft.shots.filter((s) => shotIds.includes(s.shotId))
    : draft.shots;
  const pendingShotIds = targets.filter((s) => !['approved', 'locked'].includes(s.status)).map((s) => s.shotId);
  if (pendingShotIds.length > 0) {
    throw Object.assign(
      new Error('尚有未批准的分鏡，草稿批准前不會修改時間軸。'),
      { code: 'DRAFT_NOT_APPROVED', status: 409, pendingShotIds }
    );
  }

  const nextP = structuredClone(projectDoc.p || {});
  const nextClips = Array.isArray(nextP.clips) ? [...nextP.clips] : [];
  let nextLayers = Array.isArray(nextP.layers) ? [...nextP.layers] : [];
  let nextCues = Array.isArray(nextP.captionCues) ? [...nextP.captionCues] : [];

  for (const s of targets) {
    const v = s.variants.find((x) => x.key === s.chosenVariant) || s.variants[0];
    if (!v) continue;
    const tagPrefix = `sb-${s.shotId}-`;
    nextLayers = nextLayers.filter((l) => !String(l.id || '').startsWith(tagPrefix));
    nextCues = nextCues.filter((c) => !String(c.id || '').startsWith(tagPrefix));

    if (v.clip?.id) {
      const clipObj = {
        id: v.clip.id,
        track: 1,
        at: s.start,
        start: v.clip.start,
        end: Math.max(v.clip.start + 0.2, v.clip.end),
        fit: v.clip.fit || 'cover',
        zoom: v.clip.zoom ?? 1,
        panX: v.clip.panX ?? 0,
        panY: v.clip.panY ?? 0,
        filter: v.clip.filter || 'none',
        transition: v.clip.transition || 'cut',
      };
      if (Number.isInteger(s.index) && s.index >= 0 && s.index < nextClips.length) {
        nextClips[s.index] = { ...nextClips[s.index], ...clipObj };
      } else {
        nextClips.push(clipObj);
      }
    }

    for (const [li, l] of (v.layers || []).entries()) {
      nextLayers.push({
        ...structuredClone(l),
        id: `${tagPrefix}fx-${li + 1}`,
        start: +(Number(s.start) + Number(l.start || 0)).toFixed(3),
        duration: Math.max(0.3, Number(l.duration) || s.duration),
      });
    }
    for (const [ci, c] of (v.captions || []).entries()) {
      nextCues.push({
        ...structuredClone(c),
        id: `${tagPrefix}cap-${ci + 1}`,
        start: +(Number(s.start) + Number(c.start || 0)).toFixed(3),
        end: +(Number(s.start) + Math.min(s.duration, Number(c.end) || s.duration)).toFixed(3),
      });
    }
  }

  return {
    ...nextP,
    clips: nextClips,
    layers: normalizeLayers(nextLayers, nextP.trackStates || {}),
    captionCues: normalizeCaptionCues(nextCues),
  };
}

// 產生真實畫面預覽（影片實際抽幀 + 調色 + 方案標題／徽章／字幕視覺層）
export async function renderVariantPreviewJpeg(stateDir, projectDoc, shotId, variantKey, assetsMap) {
  const draft = await readStoryboardDraft(stateDir, projectDoc.id);
  if (!draft) throw Object.assign(new Error('找不到分鏡草稿。'), { code: 'NOT_FOUND' });
  const shot = draft.shots.find((s) => s.shotId === shotId);
  const k = safeKey(variantKey);
  const v = shot?.variants?.find((x) => x.key === k);
  if (!shot || !v) throw Object.assign(new Error('找不到指定分鏡版本。'), { code: 'NOT_FOUND' });

  const dir = previewDirOf(stateDir, projectDoc.id);
  await fs.mkdir(dir, { recursive: true });
  const outJpg = path.join(dir, `${shotId}-${k}.jpg`);
  if (existsSync(outJpg)) return outJpg;

  const isPortrait = ['tall', 'portrait', 'classicTall'].includes(projectDoc.p?.size || 'tall');
  const tw = isPortrait ? 360 : 640;
  const th = isPortrait ? 640 : 360;
  const asset = v.clip?.id ? assetsMap.get(v.clip.id) : null;
  const srcFile = asset?.file && existsSync(asset.file) ? asset.file : '';
  const sampleT = Math.max(0, (Number(v.clip?.start) || 0) + Math.min(1.2, Math.max(0.1, Number(shot.duration || 2) * 0.3)));

  // Use clean SVG badge + headline + caption overlay composited on the real video frame
  const bg = v.accentColor || '#4f46e5';
  const zoom = safeNum(v.clip?.zoom, 0.8, 2.2, 1);
  const filterExpr = FILTER_FFMPEG[v.clip?.filter] || '';
  const scaleW = Math.round(tw * zoom);
  const scaleH = Math.round(th * zoom);
  const caption = safeStr(v.captions?.[0]?.text ?? '', 26);
  const headline = safeStr(v.headline || shot.title, 20);
  const badge = safeStr(v.badgeText || `方案 ${k}`, 12);

  const fontFile = [
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',
    '/System/Library/Fonts/PingFang.ttc',
    '/System/Library/Fonts/STHeiti Medium.ttc',
    '/System/Library/Fonts/Supplemental/Arial Unicode.ttf',
    'C:/Windows/Fonts/msjhbd.ttc','C:/Windows/Fonts/msyhbd.ttc',
    'C:/Windows/Fonts/YuGothB.ttc','C:/Windows/Fonts/malgunbd.ttf',
  ].find(file=>existsSync(file))?.replace(':','\\:') || '';

  const baseVf = [
    `scale=${scaleW}:${scaleH}:force_original_aspect_ratio=increase`,
    `crop=${tw}:${th}`,
    filterExpr,
    `drawbox=x=16:y=16:w=112:h=34:color=${bg}@0.94:t=fill`,
    `drawbox=x=18:y=${th - 76}:w=${tw - 36}:h=54:color=#0f172a@0.78:t=fill`,
    fontFile ? `drawtext=fontfile='${fontFile}':text='${escDrawtext(k + ' · ' + badge)}':fontcolor=white:fontsize=16:x=28:y=25` : '',
    fontFile ? `drawtext=fontfile='${fontFile}':text='${escDrawtext(caption)}':fontcolor=white:fontsize=${isPortrait ? 18 : 20}:x=(w-text_w)/2:y=${th - 58}` : '',
    k === 'C' && fontFile ? `drawbox=x=${Math.round(tw * 0.1)}:y=${Math.round(th * 0.24)}:w=${Math.round(tw * 0.8)}:h=58:color=${bg}@0.86:t=fill,drawtext=fontfile='${fontFile}':text='${escDrawtext(headline)}':fontcolor=white:fontsize=24:x=(w-text_w)/2:y=${Math.round(th * 0.24 + 16)}` : '',
    k === 'B' && fontFile ? `drawbox=x=24:y=66:w=${Math.min(tw - 48, 220)}:h=40:color=#111827@0.82:t=fill,drawtext=fontfile='${fontFile}':text='${escDrawtext(headline)}':fontcolor=#fde68a:fontsize=18:x=36:y=76` : '',
  ].filter(Boolean).join(',');

  if (srcFile) {
    await run('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-ss', sampleT.toFixed(3), '-i', srcFile, '-frames:v', '1', '-vf', baseVf, '-q:v', '3', outJpg], { timeout: 20000 });
  } else {
    await run('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-f', 'lavfi', '-i', `color=c=#1e293b:s=${tw}x${th}:d=1`, '-frames:v', '1', '-vf', baseVf, '-q:v', '3', outJpg], { timeout: 15000 });
  }
  return outJpg;
}

function escDrawtext(s) {
  return String(s ?? '').replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'").replace(/%/g, '\\%').replace(/\n/g, ' ');
}

export function searchStoryboardAssets({ assetsList = [], query = '', orientation = 'any', minDuration = 0 }) {
  const q = safeStr(query, 80).toLowerCase();
  const minD = Math.max(0, Number(minDuration) || 0);
  return assetsList
    .filter((a) => !a.showcase)
    .filter((a) => {
      if (minD && Number(a.duration || 0) < minD) return false;
      if (orientation === 'portrait' && !(Number(a.height) > Number(a.width))) return false;
      if (orientation === 'landscape' && !(Number(a.width) >= Number(a.height))) return false;
      if (q && !`${a.name || ''} ${a.folder || ''} ${a.id || ''}`.toLowerCase().includes(q)) return false;
      return true;
    })
    .slice(0, 40)
    .map((a) => ({
      id: a.id, name: a.name, folder: a.folder || '', duration: a.duration,
      width: a.width, height: a.height, poster: a.poster, url: a.url,
    }));
}
