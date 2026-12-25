import http from 'node:http';
import { organizeTracks, setComponent } from './src/timeline/effects.mjs';
import { assignCatalogCodes, sortNewestFirst, mergeWeeklyDropMeta, isRecentItem } from './src/catalog-registry.mjs';
import { fontMeta, FONT_COUNT } from './src/creative-fonts.mjs';
import { STICKER_SVG_PRESETS, GIF_MOTION_PRESETS, STICKER_CATEGORIES, GIF_CATEGORIES } from './src/stickers-svg-catalog.mjs';
import { detectBakedElements } from './src/baked-detector.mjs';
import { readStoryboardDraft, saveStoryboardDraft, updateShotVariants, selectShotOption, approveStoryboardShots, rebaseStoryboardDraft, applyDraftToProject, renderVariantPreviewJpeg, searchStoryboardAssets } from './src/storyboard-workbench.mjs';
import {brandStore} from './src/brand-store.mjs';
import {projectLibrary} from './src/project-library.mjs';
import {openExtra,createPackShelf,placePackAsset} from './src/extra-packs.mjs';
import {createEffectShelf,isEffectPack,openEffectPack,MANIFEST as EFFECT_MANIFEST} from './src/effect-packs.mjs';
import { readPackZip, packRoot, writePack, PACK_LIMIT } from './src/pack-zip.mjs';
import {PACK_PICTURES} from './src/effect-registry.mjs';
import {validPackSeam,cleanReveal} from './src/visual-seam.mjs';
import {version as appVersion,updateState} from './src/update-channel.mjs';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import { timingSafeEqual } from 'node:crypto';
import { packAiEffects } from './src/timeline/ai-effects.mjs';
import { fileURLToPath } from 'node:url';
import { execFile as execFileCb, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import {
  choices,
  sizes,
  lengthOf,
  frames,
  initial,
  FPS,
  clipSpeedOf,
  stylePacks,
  mofastIds,
  filterIds,
  normalizeCaptionCues,
  normalizeCaptionStyle,
  normalizeCaptionTracks,
  normalizeRhythmMarkers,
  detectModelCapWarnings,
  roundMs,
  normalizeLayers,
  normalizeBeatMarkers,
  normalizeTrackStates,
  normalizeClipMockup,
  normalizeKeyframeTrack,
  normalizeSpeedCurve,
  normalizeVolumeCurve,
  normalizeColorAdjust,
  normalizeBookmarks,
  normalizeExportConfig,
  normalizeAiAnnotations,
  normalizeTemplateSlots,
  isVagueAnnotationComment,
  canvasSize, withClipIds } from './src/model.mjs';
import { diffProjectOps } from './src/project-diff-ops.mjs';
import { normalizeReviewDoc, reviewForAgent } from './src/review-marks.mjs';
import { getAsrStatus, setupAsrRuntime } from './src/asr-engine.mjs';
import { voiceStatus, saveVoiceSettings, synthesize, voiceDirOf, keyNeverLeaves, elevenSfx, elevenMusic, elevenIsolate, elevenChangeVoice, elevenTranscribe, previewLocalVoice } from './src/voice-studio.mjs';
import { decisionDirOf, decisionKeyNeverLeaves, decisionStatus, saveDecisionSettings, testDecisionConnection, scoreClips, auditTimeline, evaluateCustomDecision } from './src/decision-engine.mjs';
import { mofastPresets, showcaseMediaMeta, mediaSlotSpec, defaultItemsSpec, cleanFxLabels, igFilters, igTransitions } from './src/presets-taxonomy.mjs';
import { unlocked } from './src/unlocks.mjs';
import { derive, keyOf } from './derived.mjs';
import { kindsFor } from './src/fx-data.mjs';
import { compileCompositionDirectory } from './src/composition.mjs';
import { captionPlan, buildLiveStageHtml } from './src/stage.mjs';
import { captureStage } from './src/stage-frame.mjs';
import { maskPeople, maskTools } from './src/person-mask.mjs';
import { quadOk } from './src/corner-pin.mjs';
import { upsertKeyframeAt, baseValuesForLayer, baseValuesForClip } from './src/keyframes.mjs';
import { placement as clipPlacement } from './src/edit-geometry.mjs';
import { cuesToSrt, srtToCues } from './src/srt.mjs';
import { autoTranscribeTimeline } from './src/captions-ai.mjs';
import { generateEarshotFile, earshotRecipes } from './src/earshot-synth.mjs';
import { searchList } from './src/search.mjs';
import { loadAudioCatalog as readAudioCatalog, searchAudioCatalog, searchOpenverseAudio, downloadOpenverseAudio, autoMatchTimelineAudio, catalogCustomSound, planTimelineSoundCues } from './src/audio-library.mjs';
import { listReferences, readReference, analyzeReferenceVideo, retranscribeReferenceVideo, checkFootageSufficiency, cloneReferenceToProject } from './src/reference-engine.mjs';
import { placement, freezePositions } from './src/edit-geometry.mjs';
import { buildAutoDuckVolumeCurve } from './src/volume-curve.mjs';
import { createLiveTheatre } from './src/live-theatre-server.mjs';
import { isKeychainAvailable } from './src/keychain.mjs';
import { collectLicenseAudit } from './scripts/audit-licenses.mjs';
import { EDITION, isOwnerEdition } from './src/edition-runtime.mjs';
import { detectEnvironment, findChromiumPath } from './src/env-detect.mjs';
import { renderProjectWithFfmpegFallback } from './src/ffmpeg-fallback-render.mjs';

const enabled = () => (process.env.ALTER_QA === '1' ? (process.env.ALTER_QA_IDS || '').split(',').filter(Boolean) : unlocked);
const run = promisify(execFileCb);
const root = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(root, 'public');
const state = process.env.ALTER_DATA_DIR || path.join(root, 'local-data');
const prefFile=path.join(root,'studio-port');
const preferred=fs.existsSync(prefFile)?fs.readFileSync(prefFile,'utf8').trim():'';
const port = Number(process.env.ALTER_PORT || (/^[1-5]\d{4}$/.test(preferred)?preferred:48173));
const base = `http://127.0.0.1:${port}`;
const imports = path.join(state, 'media');
const exportsDir = path.join(state, 'exports');
const projectsDir = path.join(state, 'projects');
const library=await projectLibrary(state,projectsDir);
const readSecretFile = (filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) return '';
    return fs.readFileSync(filePath, 'utf8').trim();
  } catch { return ''; }
};
const safeBearerMatch = (authHeader, expectedToken) => {
  if (!expectedToken) return false;
  const got = Buffer.from(String(authHeader || ''));
  const exp = Buffer.from(`Bearer ${expectedToken}`);
  return got.length === exp.length && timingSafeEqual(got, exp);
};
const nasRootCfg = isOwnerEdition() ? (process.env.ALTER_NAS_ROOT || '') : '';
const hubUrlCfg = isOwnerEdition() ? (process.env.ALTER_HUB_URL || '') : '';
const hubTokenFileCfg = isOwnerEdition() ? (process.env.ALTER_HUB_TOKEN_FILE || '') : '';
const hubTokenCfg = isOwnerEdition() ? (readSecretFile(hubTokenFileCfg) || process.env.ALTER_HUB_TOKEN || '') : '';
const hubOnlyMode = isOwnerEdition() && process.env.ALTER_HUB_ONLY === '1';
const nasWorkspaceCfg = isOwnerEdition() ? (process.env.ALTER_NAS_WORKSPACE || 'AlterCut-general') : '';
const nasViewAllCfg = isOwnerEdition() && process.env.ALTER_NAS_VIEW_ALL === '1';
const nasEgoIdCfg = isOwnerEdition() ? (process.env.ALTER_PROJECT_TAG || 'AlterCut') : '';
const nasBackend = isOwnerEdition() && (nasRootCfg || hubUrlCfg)
  ? (await import('./src/nas-canonical-store.mjs')).createNasClient({ nasRoot: nasRootCfg, hubUrl: hubUrlCfg, hubToken: hubTokenCfg })
  : { mode: 'disabled' };
const aceMusicUrlCfg = isOwnerEdition() ? (process.env.ALTER_ACE_MUSIC_URL || '') : '';
const aceMusicBridge = isOwnerEdition() && aceMusicUrlCfg
  ? (await import('./src/ace-music-bridge.mjs')).createAceMusicBridge({ baseUrl: aceMusicUrlCfg, audioDir: path.join(state, 'audio'), broadcast: (...a) => { try { broadcast(...a); } catch {} } })
  : null;
const { createHotCacheManager } = await import('./src/hot-cache-manager.mjs');
const hotCache = createHotCacheManager({ dataDir: state, nasBackend, broadcast: (...a) => { try { broadcast(...a); } catch {} } });
if (!hubOnlyMode && isOwnerEdition() && nasBackend.mode !== 'disabled') {
  setTimeout(() => hotCache.slimCache({ mode: 'idle' }).catch(() => {}), 45000);
  setInterval(() => hotCache.slimCache({ mode: 'idle' }).catch(() => {}), 30 * 60 * 1000).unref?.();
}
const nasWriteThrough = async (doc, { baseRevision = undefined } = {}) => {
  if (!isOwnerEdition() || !doc?.id) return null;
  if (nasBackend.mode === 'direct-fs') {
    return nasBackend.store.pushFromLocalWorkspace(doc.id, state, {
      workspaceId: nasWorkspaceCfg,
      egoProjectId: nasEgoIdCfg,
      baseRevision,
      lastEditor: doc.lastEditor || 'studio',
      notes: doc.notes || '',
    });
  }
  if (nasBackend.mode === 'hub-http') {
    return nasBackend.client.pushViaHttp(doc.id, state, {
      workspaceId: nasWorkspaceCfg,
      egoProjectId: nasEgoIdCfg,
      baseRevision,
      lastEditor: doc.lastEditor || 'studio',
      notes: doc.notes || '',
    });
  }
  return null;
};
const nasArchiveExport = async (projectId, outFile, fileName = '') => {
  if (!isOwnerEdition() || !projectId || !outFile || !fs.existsSync(outFile)) return null;
  try {
    if (nasBackend.mode === 'direct-fs') {
      return await nasBackend.store.saveExportArtifact(projectId, outFile, fileName);
    }
    if (nasBackend.mode === 'hub-http') {
      return await nasBackend.client.uploadExport(projectId, outFile, fileName);
    }
  } catch (err) {
    console.warn('[nas-sync] export archive skipped:', err?.message || err);
  }
  return null;
};
const nasPullProject = async (id) => {
  if (!isOwnerEdition() || !id || nasBackend.mode === 'disabled') return null;
  try {
    const res = nasBackend.mode === 'direct-fs'
      ? await nasBackend.store.pullIntoLocalWorkspace(id, state)
      : await nasBackend.client.pullViaHttp(id, state);
    if (res?.entry?.mediaShas) {
      for (const [mid, info] of Object.entries(res.entry.mediaShas)) {
        if (mid.endsWith('-still') || info?.dir === 'fxmedia' || /^[a-f0-9]{24}-cut$/.test(mid)) continue; // 原圖同去背檔跟住主素材行，唔係另一個素材
        const ext = info?.ext || '.mp4';
        const bin = path.join(imports, `${mid}${ext}`);
        const meta = info?.meta || {};
        if (fs.existsSync(bin) && !assets.has(mid)) {
          assets.set(mid, { id: mid, name: meta.name || mid, duration: Number(meta.duration || 0), width: Number(meta.width || 0), height: Number(meta.height || 0), audio: !!meta.audio, ...stillFields(meta), file: bin });
        }
      }
    }
    return res?.doc || null;
  } catch (err) {
    if (err?.code !== 'NOT_FOUND') console.warn('[nas-sync] pull skipped:', err?.message || err);
    return null;
  }
};
const brands=brandStore(state,p=>{
  if(!/^[\w-]{1,90}$/.test(p.presetId))return false;
  switch(p.kind){
    case 'filter':return filterIds.includes(p.presetId);
    case 'transition':return igTransitions.some(t=>t.id===p.presetId);
    case 'fx':return enabled().includes(p.presetId);
    case 'mofast':return mofastIds.includes(p.presetId)||!!p.props?.mockup||!!p.props?.atmosphere||!!p.props?.titleSpec;
    case 'extra':return shelf.entries.has(p.presetId);
    default:return false;
  }
});
const fxMediaDir = path.join(state, 'fxmedia');
const packsDir = path.join(state, 'packs');
const audioDir = path.join(state, 'audio');
const annThumbDir = path.join(state, 'annotation-thumbs');
const collabStripsDir = path.join(state, 'collab-strips');
const styleProfilesFile = path.join(state, 'style-profiles.json');

for (const p of [imports, exportsDir, projectsDir, fxMediaDir, packsDir, audioDir, annThumbDir, collabStripsDir]) {
  fs.mkdirSync(p, { recursive: true });
}

// 預設調色 LUT 係 Alter Cut 原創（程序化生成），唔依賴任何第三方素材。
const lut = process.env.ALTER_LOOK_FILE || path.join(root, 'public', 'luts', 'alter-warm-film-01.cube');
const assets = new Map();
const jobs = new Map();
const sseClients = new Set();
const agentActivityLog = [];
const aiQueueFile = path.join(state, 'ai-queue.json');
let aiQueueItems = [];
try {
  if (fs.existsSync(aiQueueFile)) {
    const parsedQ = JSON.parse(fs.readFileSync(aiQueueFile, 'utf8'));
    if (Array.isArray(parsedQ)) aiQueueItems = parsedQ.slice(0, 30);
  }
} catch {}
let active = false;
let ingesting = false;

function emitAgentActivity(evt = {}) {
  const rawTime = evt.focusTimeSec ?? evt.cursor?.timeSec;
  const parsedTime = rawTime != null && rawTime !== '' && Number.isFinite(Number(rawTime)) ? Number(rawTime) : undefined;
  const entry = {
    id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    ts: Date.now(),
    actor: evt.actor || 'AI 剪輯助手',
    phase: evt.phase || 'step',
    stepIndex: evt.stepIndex || 0,
    totalSteps: evt.totalSteps || 0,
    step: String(evt.step || evt.actionLabel || '正在同步工作台').slice(0, 180),
    detail: String(evt.detail || '').slice(0, 240),
    projectId: evt.projectId || '',
    track: String(evt.track || evt.cursor?.track || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 6),
    focusTimeSec: parsedTime,
    focusLayerId: evt.focusLayerId || '',
    focusClipIndex: Number.isInteger(evt.focusClipIndex) ? evt.focusClipIndex : undefined,
    focusCueId: evt.focusCueId || '',
  };
  agentActivityLog.unshift(entry);
  if (agentActivityLog.length > 30) agentActivityLog.length = 30;
  broadcast('agent-activity', entry);
  return entry;
}

const showcaseIds = new Set(showcaseMediaMeta.map((m) => m.id));
import {fpsOptions,qualities,formats,blurOf,colorOf,patterns} from './src/workspace-options.mjs';
import { normalizeScreenKit, syncMicToRecording } from './src/screen-kit.mjs';
import { CLIP_RATES } from './src/model.mjs';
import { createScreenKitRoutes } from './src/screen-kit-server.mjs';
import {personalRoot,readPersonalAsync} from './src/personal-media.mjs';
let personal=[];
const shelf=createPackShelf(state);
const effectShelf=createEffectShelf(state);
// 素材包留喺客人自己部機：state/extra-packs-imported
const packError = (e) => (/invalid zip|unexpected EOF|invalid (block|length|distance)/i.test(e?.message || '') ? '壓縮檔損壞或未下載完整' : e?.message || '匯入失敗');
const packHome = path.join(state, 'extra-packs-imported');
async function installPackZip(bytes) {
  const files = readPackZip(new Uint8Array(bytes)), top = packRoot(Object.keys(files), [EFFECT_MANIFEST, 'altercut-pack.json']);
  if (top === null) throw Error('這個壓縮檔不是 Alter Cut 素材包');
  return keepPack((tmp) => writePack(files, tmp), top);
}
// 先放喺暫存位置核對，啱晒先搬去正式位置
async function keepPack(fill, top = '') {
  await packsReady;
  const home = packHome, tmp = path.join(home, `.incoming-${randomUUID().slice(0, 8)}`);
  try {
    await fill(tmp);
    const from = path.join(tmp, ...top.split('/').filter(Boolean)), effect = await isEffectPack(from);
    // 有簽名嘅效果包：驗到簽名同每個檔案都啱，先准郁正式位置，壞包唔會冚走已安裝嘅好包
    const m = effect ? await openEffectPack(from) : await openExtra(from), key = `${m.id}@${m.version}`, kept = effect ? '' : shelf.dirOf(key);
    // 資料夾名跟包本身嘅代號同版本。用檔名嘅話，兩個同名檔案會互相冚走
    const slug = `${m.id}-${m.version}`.replace(/[^\p{L}\p{N}_.-]+/gu, '-');
    if (kept && kept !== await fsp.realpath(path.join(home, slug)).catch(() => '') && fs.existsSync(kept)) return { ...packResult(key), already: true };
    const dest = path.join(home, slug), old = `${dest}.old-${randomUUID().slice(0, 6)}`, had = fs.existsSync(dest);
    if (had) await fsp.rename(dest, old);
    try { await fsp.rename(from, dest); const out = await installPackFolder(dest); if (had) await fsp.rm(old, { recursive: true, force: true }); return out; }
    catch (e) { await fsp.rm(dest, { recursive: true, force: true }); if (had) await fsp.rename(old, dest); throw e; }
  } finally { await fsp.rm(tmp, { recursive: true, force: true }).catch(() => {}); }
}
const packResult = (key) => { const pk = shelf.list().packs.find((x) => `${x.id}@${x.version}` === key); return { ok: true, key, name: pk?.name || key, count: pk?.items?.length || 0, installedAt: Date.now() }; };
async function installPackFolder(dir) {
  await packsReady;
  if (await isEffectPack(dir)) {
    const key = await effectShelf.install(dir), p = effectShelf.list().packs.find((x) => x.key === key);
    broadcast('effect-packs-changed', { key });
    return { ok: true, key, name: p.names[0], names: p.names, version: p.version, count: p.effects.length, effects: p.effects, reload: true, installedAt: Date.now() };
  }
  const key = await shelf.install(dir);
  registerExtras(); broadcast('assets-changed', { assets: listAssets() }); broadcast('audio-changed', {}); broadcast('extra-packs-changed', { key });
  return packResult(key);
}
// 資料夾有幾大、有冇捷徑檔；太大或者有捷徑就唔抄，直接用原位
async function folderSize(dir, max) {
  let bytes = 0;
  for (const e of await fsp.readdir(dir, { withFileTypes: true, recursive: true })) {
    if (e.isSymbolicLink()) return Infinity;
    if (e.isFile()) bytes += (await fsp.stat(path.join(e.parentPath, e.name))).size;
    if (bytes > max) return Infinity;
  }
  return bytes;
}
// AI 安裝：俾一個壓縮檔或者資料夾嘅路徑就得
async function installPackPath(target) {
  const f = path.resolve(String(target || '')), st = target ? await fsp.stat(f).catch(() => null) : null;
  if (!st) throw Error('找不到這個檔案，請檢查路徑');
  if (st.isDirectory()) {
    const real = await fsp.realpath(f), pack = await isEffectPack(real) || fs.existsSync(path.join(real, 'altercut-pack.json'));
    if (!pack) throw Error('這個資料夾不是 Alter Cut 素材包');
    if (real.startsWith((await fsp.realpath(packHome).catch(() => packHome)) + path.sep)) return installPackFolder(real);
    // 抄入 Alter Cut 自己嘅資料夾，之後清走「下載項目」都唔會冇咗
    if (await folderSize(real, 1024 ** 3) === Infinity) return { ...(await installPackFolder(real)), inPlace: true };
    return keepPack((tmp) => fsp.cp(real, tmp, { recursive: true }));
  }
  if (!/\.(acpack|zip)$/i.test(f)) throw Error('請提供 .acpack 或 .zip 檔案');
  if (st.size > PACK_LIMIT) throw Error('檔案超過 250MB 上限');
  return installPackZip(await fsp.readFile(f));
}
let loadingPacks=true;
function registerExtras(){for(const e of shelf.entries.values())if(['overlay','seam','media'].includes(e.kind))assets.set(e.id,{id:e.id,name:e.name,role:'personal',personalKind:e.kind,duration:e.duration,width:e.width,height:e.height,audio:e.kind==='media',file:e.files.asset})}
const loadAudioCatalog=async(rootDir,dir)=>[...await readAudioCatalog(rootDir,dir,personal),...[...shelf.entries.values()].filter(e=>e.kind==='sound').map(e=>({id:e.id,name:e.name,source:'extra-pack',category:e.category,url:`/extra/${e.id}/asset`,duration:e.duration,installed:true,filename:path.basename(e.files.asset)}))];
// Owner-supplied excerpts are private runtime assets, outside the course pack and user media library.
import {effectBehind} from './src/depth-scenes.mjs';
const cardPreviewDir=process.env.ALTER_CARD_PREVIEWS||[path.join(root,'private-previews','portrait-2'),path.join(root,'..','Shared Assets','private-previews','portrait-2')].find(d=>fs.existsSync(d))||path.join(root,'private-previews','portrait-2');
const cardPreviewDirEn=process.env.ALTER_CARD_PREVIEWS_EN||[path.join(root,'private-previews','portrait-2-en')].find(d=>fs.existsSync(d))||'';
const ownedDir=process.env.ALTER_OWNED_PREVIEWS||path.join(root,'private-previews','owned');
const ownedKeys=new Set(fs.existsSync(ownedDir)?fs.readdirSync(ownedDir).filter(f=>/^pack-[0-9a-f]{28}\.mp4$/.test(f)).map(f=>f.slice(0,-4)):[]);
const LEGACY_ASSET_ALIAS = { dance: 'girl-talk-sofa' };
const resolveAssetId = (id) => LEGACY_ASSET_ALIAS[id] || id;
const urlOf = (id) => {
  const rid = resolveAssetId(id);
  return shelf.entries.has(rid)?`/extra/${rid}/asset`:
  personal.some(a=>a.id===rid)?`/personal/${rid}`:
  ['talk', 'food'].includes(rid)
    ? `/assets/${rid}.mp4`
    : showcaseIds.has(rid)
      ? `/showcase-media/${rid}.mp4`
      : `/media/${rid}.mp4${assets.get(rid)?.still ? '#' + assets.get(rid).still : ''}`;
};

function broadcast(event, payload) {
  const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try { res.write(frame); } catch { sseClients.delete(res); }
  }
}

setInterval(() => {
  for (const res of sseClients) {
    try { res.write(': ping\n\n'); } catch { sseClients.delete(res); }
  }
}, 20000).unref();

function parseFpsFraction(str) {
  if (!str || typeof str !== 'string') return 0;
  const m = /^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(str.trim());
  if (m) {
    const den = Number(m[2]);
    return den > 0 ? Number(m[1]) / den : 0;
  }
  const n = Number(str);
  return Number.isFinite(n) ? n : 0;
}

async function probe(file) {
  const { stdout } = await run(
    'ffprobe',
    ['-v', 'error', '-protocol_whitelist', 'file,pipe', '-format_whitelist', 'mov,matroska,avi,mpegts,mpeg,flv,ogg', '-show_entries', 'stream=codec_type,width,height,r_frame_rate,avg_frame_rate:format=duration', '-of', 'json', file],
    { timeout: 20000 }
  );
  const d = JSON.parse(stdout);
  const v = d.streams.find((x) => x.codec_type === 'video');
  if (!v || !Number.isFinite(+d.format.duration) || +d.format.duration <= 0) throw Error('format');
  const avgR = parseFpsFraction(v.avg_frame_rate);
  const rawR = parseFpsFraction(v.r_frame_rate);
  const picked = (avgR > 0 && avgR <= 240) ? avgR : (rawR > 0 && rawR <= 240 ? rawR : 0);
  return {
    duration: +d.format.duration,
    width: v.width,
    height: v.height,
    ...(picked ? { fps: Number(picked.toFixed(3)) } : {}),
    audio: d.streams.some((x) => x.codec_type === 'audio'),
  };
}

for (const id of ['talk', 'food']) {
  const file = path.join(pub, 'assets', `${id}.mp4`);
  if (fs.existsSync(file)) assets.set(id, { id, name: id, file, ...(await probe(file)) });
}
for (const m of showcaseMediaMeta) {
  const file = path.join(pub, 'showcase-media', `${m.id}.mp4`);
  if (fs.existsSync(file)) {
    assets.set(m.id, {
      id: m.id, name: m.labels[0], nameEn: m.labels[1], region: m.region, role: m.role, showcase: true, file,
      ...(await probe(file)),
    });
  }
}
for (const f of await fsp.readdir(imports)) {
  if (/^[a-f0-9-]{36}\.json$/.test(f)) {
    const m = JSON.parse(await fsp.readFile(path.join(imports, f), 'utf8'));
    const file = path.join(imports, `${m.id}.mp4`);
    if (fs.existsSync(file)) assets.set(m.id, { ...m, file });
  }
}

async function stageFrame(p, time, { grid = false, picture = true } = {}) {
  const list = Array.from(assets.values()), urls = Object.fromEntries(list.map((a) => [a.id, base + urlOf(a.id)])), ratios = Object.fromEntries(list.filter((a) => a.width && a.height).map((a) => [a.id, a.width / a.height]));
  const people = Object.fromEntries((p.clips || []).filter((c) => c.person).map((c) => [c.id, `/fxmedia/${c.person}`])), [w, h] = canvasSize(p);
  const shot = await captureStage({ html: buildLiveStageHtml(p, urls, people, ratios, { initialTimeSec: time }), p, base, browserPath: findChromiumPath(), time, w, h, grid, picture });
  return { items: shot.items, ...(picture ? { image: { mimeType: 'image/jpeg', data: shot.image }, imageSize: [shot.width, shot.height] } : {}) };
}
// 改動已經儲存，之後影唔到畫面都唔可以當失敗
const lookAt = (p, time, data) => (data.preview === false ? {} : stageFrame(p, time, { grid: false }).catch((e) => ({ previewMissing: `已儲存，但未能提供畫面：${e.public ? e.message : '瀏覽器沒有回應'}` })));
const listAssets = () => Array.from(assets.values(), ({ file, ...m }) => ({ ...m, url: urlOf(m.id) }));

import { clipTransform, frameTime, trackNo, freezeMediaAt, freezeClipVisuals, splitClipForFreeze } from './src/edit-geometry.mjs';
import { normalizePin, normalizeShadow } from './src/corner-pin.mjs';
import { cropPoint, normalizeCrop } from './src/crop.mjs';
import { importStill, pictureKind, stillName } from './src/still-import.mjs';
import { stillFields } from './src/still-url.mjs';
import { makeCutout, cutoutName } from './src/cutout.mjs';
import { normalizeCutout, CUTOUT_FILE } from './src/cutout-clip.mjs';
import { findUnavailableEffects, unavailableMessage } from './src/unavailable-effects.mjs';
function checked(p) {
  if (!p || p.schema !== 'alter.cut/1' || !Object.hasOwn(sizes, p.size) || !Array.isArray(p.clips) || p.clips.length > 256) {
    throw Error('recipe');
  }
  p = withClipIds(p);
  const v = initial();
  for (const [k, vs] of Object.entries(choices)) {
    v[k] = vs.includes(p[k]) ? p[k] : v[k];
  }
  for (const k of ['text', 'name', 'comment']) {
    if (typeof p[k] === 'string') v[k] = p[k].slice(0, 160);
  }
  v.muted = p.muted === true;
  v.ultraHD = p.ultraHD === true && ['wide', 'tall'].includes(p.size);
  v.fullHD = !v.ultraHD && (p.fullHD !== false);
  v.musicLock = Boolean(p.musicLock);
  v.syncSubtitleTracks = Boolean(p.syncSubtitleTracks);
  v.outputFormat=formats.includes(p.outputFormat)?p.outputFormat:'mp4';
  v.quality=qualities.includes(p.quality)?p.quality:'high';
  v.includeAudio=p.includeAudio!==false;
  v.fps=fpsOptions.includes(p.fps)?p.fps:30;
  if(Array.isArray(p.customCanvas)&&p.customCanvas.length===2&&p.customCanvas.every(n=>Number.isInteger(n)&&n>=64&&n<=3840&&n%2===0)){v.customCanvas=p.customCanvas;v.fullHD=false;v.ultraHD=false}
  v.backgroundColor=colorOf(p);v.backgroundBlur=blurOf(p);v.backgroundPattern=Object.hasOwn(patterns,p.backgroundPattern)?p.backgroundPattern:'';
  v.bookmarks=[...new Set((Array.isArray(p.bookmarks)?p.bookmarks:[]).filter(n=>Number.isFinite(n)&&n>=0&&n<=36000))].slice(0,512);
  v.mediaIds=[...new Set((Array.isArray(p.mediaIds)?p.mediaIds:[]).map(resolveAssetId).filter(id=>assets.has(id)))].slice(0,4096);
  v.hiddenAssets=(Array.isArray(p.hiddenAssets)?p.hiddenAssets:[]).map(resolveAssetId).filter(id=>assets.has(id)).slice(0,4096);
  v.ripple=!!p.ripple;
  v.size = p.size;
  v.videoTracks = trackNo(p.videoTracks);
  v.audioTracks = trackNo(p.audioTracks);
  v.captionStyle = normalizeCaptionStyle(p.captionStyle);
  v.captionTracks = normalizeCaptionTracks(p.captionTracks, v.captionStyle);
  v.captionCues = normalizeCaptionCues(p.captionCues);
  v.layers = normalizeLayers(p.layers,p.trackStates);
  v.beatMarkers = normalizeBeatMarkers(p.beatMarkers);
  v.rhythmMarkers = normalizeRhythmMarkers(p.rhythmMarkers);
  v.trackStates = normalizeTrackStates(p.trackStates);
  v.aiAnnotations = normalizeAiAnnotations(p.aiAnnotations);
  if (typeof p.templateId === 'string' && p.templateId.trim()) v.templateId = p.templateId.trim().slice(0, 80);
  { const tSlots = normalizeTemplateSlots(p.templateSlots); if (tSlots.length) v.templateSlots = tSlots; }
  { const sk = normalizeScreenKit(p.screenKit); if (sk) v.screenKit = sk; }

  v.clips = p.clips.map((c) => {
    const cid = resolveAssetId(c?.id);
    const a = assets.get(cid);
    if (!a) throw Error('missing');
    if (cid !== c.id) c = { ...c, id: cid };
    if (!Number.isFinite(c.start) || !Number.isFinite(c.end) || c.start < 0 || c.end > a.duration + 0.04 || c.end - c.start < 1 / v.fps-1e-7) {
      throw Error('range');
    }
    // 舊工程用咗呢個版本冇嘅效果（例如學生版／免費版開舊檔）唔可以拒絕儲存，保留原代號再由介面提示
    const safePresetId = (val) => (typeof val === 'string' && /^[\w-]{1,80}$/.test(val.trim()) ? val.trim() : '');
    const normMockup = normalizeClipMockup(c.mockup);
    const spdVal = Number(c.clipSpeed);
    const clipSpeed = Number.isFinite(spdVal) && spdVal >= 0.1 && spdVal <= 8 ? Math.round(spdVal * 100) / 100 : undefined;
    const normSc = normalizeSpeedCurve(c.speedCurve);
    const normVc = normalizeVolumeCurve(c.volumeCurve);
    const normAdj = normalizeColorAdjust(c.adjust);
    const rawDur = Math.max(0.1, Number(c.end) - Number(c.start));
    const estDur = rawDur / (clipSpeed || v.speed || 1);
    const normKf = normalizeKeyframeTrack(c.keyframes, {}, estDur);
    const tdVal = Number(c.transitionDuration);
    const transDur = Number.isFinite(tdVal) && tdVal >= 0.15 && tdVal <= 2.0 ? Math.round(tdVal * 100) / 100 : undefined;
    const gainDbVal = Number(c.gainDb);
    const cleanGainDb = Number.isFinite(gainDbVal) ? Math.max(-24, Math.min(6, Math.round(gainDbVal * 4) / 4)) : undefined;
    const blendMode = ['normal', 'screen', 'multiply', 'overlay', 'lighten'].includes(c.blendMode) ? c.blendMode : (c.blend === 'screen' ? 'screen' : 'normal');
    const cleanBookmarks = normalizeBookmarks(c.bookmarks, a.duration + 0.05);
    const cleanClip = {
      id: c.id,
      ...clipTransform(c), ...(normalizePin(c.pin) ? { pin: normalizePin(c.pin) } : {}), ...(normalizeShadow(c.shadow) ? { shadow: normalizeShadow(c.shadow) } : {}), track:trackNo(c.track), detached:c.detached === true,
      ...(c.audioTrack?{audioTrack:trackNo(c.audioTrack)}:{}),
      ...(c.blend==='screen'?{blend:'screen'}:{}),
      ...(blendMode !== 'normal' ? { blendMode } : {}),
      ...(normAdj ? { adjust: normAdj } : {}),
      ...(Number.isFinite(Number(c.fadeIn)) && Number(c.fadeIn) > 0 ? { fadeIn: Math.round(Math.max(0, Math.min(5, Number(c.fadeIn))) * 100) / 100 } : {}),
      ...(Number.isFinite(Number(c.fadeOut)) && Number(c.fadeOut) > 0 ? { fadeOut: Math.round(Math.max(0, Math.min(5, Number(c.fadeOut))) * 100) / 100 } : {}),
      ...(c.audioDenoise ? { audioDenoise: true } : {}),
      ...(['clarity', 'warm', 'radio'].includes(c.voiceEq) ? { voiceEq: c.voiceEq } : {}),
      ...(Number.isFinite(Number(c.freezeDur)) && Number(c.freezeDur) > 0 ? { freezeDur: Math.round(Math.max(0, Math.min(30, Number(c.freezeDur))) * 100) / 100 } : {}),
      ...(typeof c.reversedFrom === 'string' && c.reversedFrom.trim() ? { reversedFrom: c.reversedFrom.trim().slice(0, 80) } : {}),
      ...(cleanBookmarks.length ? { bookmarks: cleanBookmarks } : {}),
      ...(Number.isFinite(c.packStrength)?{packStrength:Math.max(0,Math.min(1,c.packStrength))}:{}),
      ...(Number.isFinite(c.at) ? {at:frameTime(c.at,v.fps)} : {}),hidden:!!c.hidden,
      ...(typeof c.gradeLabel==='string'?{gradeLabel:c.gradeLabel.slice(0,80)}:{}),
      ...(Number.isFinite(Number(c.borderRadius)) && Number(c.borderRadius) >= 0 ? { borderRadius: Math.min(200, Math.max(0, Math.round(Number(c.borderRadius)))) } : {}),
      ...(Number.isFinite(Number(c.opacity)) ? { opacity: Math.max(0, Math.min(1, Math.round(Number(c.opacity) * 100) / 100)) } : {}),
      ...(cleanGainDb !== undefined && cleanGainDb !== 0 ? { gainDb: cleanGainDb } : {}),
      ...(transDur !== undefined ? { transitionDuration: transDur } : {}),
      ...(normKf ? { keyframes: normKf } : {}),
      ...(normSc ? { speedCurve: normSc } : {}),
      ...(normVc ? { volumeCurve: normVc } : {}),
      ...(normMockup?{mockup:normMockup}:{}),
      ...(validPackSeam(c.packSeam)?{packSeam:{id:c.packSeam.id,label:String(c.packSeam.label||'').slice(0,80),reveal:cleanReveal(c.packSeam.reveal)}}:{}),
      ...(typeof c.uid === 'string' && c.uid.length <= 64 ? { uid: c.uid } : {}),
      start: roundMs(c.start),
      end: roundMs(Math.min(c.end, a.duration)),
      ...(safePresetId(c.fx) ? { fx: safePresetId(c.fx) } : {}),
      ...(safePresetId(c.mofast) ? { mofast: safePresetId(c.mofast) } : {}),
      ...(safePresetId(c.filter) ? { filter: safePresetId(c.filter) } : {}),
    };
    for (const key of ['look', 'motion', 'transition', 'caption', 'chat', 'overlay', 'cue', 'font']) {
      if (c[key] !== undefined && c[key] !== '') {
        if (choices[key].includes(c[key])) cleanClip[key] = c[key];
        else if (['look', 'transition'].includes(key) && safePresetId(c[key])) cleanClip[key] = safePresetId(c[key]);
      }
    }
    if (clipSpeed !== undefined) cleanClip.clipSpeed = clipSpeed;
    if (typeof c.muted === 'boolean') cleanClip.muted = c.muted;
    for (const tKey of ['text', 'comment']) {
      if (typeof c[tKey] === 'string' && c[tKey].length > 0) cleanClip[tKey] = c[tKey].slice(0, 160);
    }
    return cleanClip;
  });
  { const ec = normalizeExportConfig(p.exportConfig); if (ec) v.exportConfig = ec; }

  v.clips.forEach((c, i) => {
    const srcClip = p.clips[i];
    if (srcClip.compare && assets.has(srcClip.compare)) {
      c.compare = srcClip.compare;
      c.compareDuration = assets.get(srcClip.compare).duration;
    }
    // 去背檔要對得上同一條素材、同一段；檔案未由另一部機同步到之前唔好刪走去背設定
    { const cut = normalizeCutout(srcClip.cutout, c), a = assets.get(c.id); if (cut && a && cut.file === cutoutName(a, cut.from, cut.to)) c.cutout = cut; }
    for (const k of ['person', 'sheet']) {
      if (typeof srcClip[k] === 'string') {
        const f = keyOf(c.id, c.start, c.end, k) + (k === 'sheet' ? '.jpg' : '.webm');
        if (srcClip[k] === f && fs.existsSync(path.join(fxMediaDir, f))) {
          c[k] = f;
        }
      }
    }
  });

  if (lengthOf(v) > v.fps * 180) throw Error('length');
  return v.screenKit ? syncMicToRecording(v) : v;
}

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp4': 'video/mp4',
  '.mov':'video/quicktime',
  '.gif': 'image/gif',
  '.srt': 'text/plain; charset=utf-8',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.md': 'text/plain; charset=utf-8',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.zip': 'application/zip',
};

async function fileResponse(req, res, file, download, customName = '') {
  // Async stat avoids blocking the event loop on slow storage
  const info = file ? await fsp.stat(file).catch(() => null) : null;
  if (!info || !info.isFile()) {
    if (!res.headersSent) res.writeHead(404).end();
    return;
  }
  if (res.destroyed) return;
  const size = info.size;
  const ext = path.extname(file);
  const h = {
    'Content-Type': mime[ext] || 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'X-Content-Type-Options': 'nosniff',
  };
  if (download) {
    const cleanBase = String(customName || '').replace(/[\\/:*?"<>|\r\n]+/g, '').trim();
    const dlName = cleanBase ? (cleanBase.toLowerCase().endsWith(ext) ? cleanBase : `${cleanBase}${ext}`) : `alter-cut${ext}`;
    const ascii = dlName.replace(/[^\x20-\x7e]+/g, '_') || `alter-cut${ext}`;
    h['Content-Disposition'] = `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(dlName)}`;
  }
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  let start = 0;
  let end = size - 1;
  let status = 200;
  if (m) {
    if (m[1]) {
      start = Number(m[1]);
      end = m[2] ? Math.min(end, Number(m[2])) : end;
    } else {
      start = Math.max(0, size - Number(m[2]));
    }
    if (start > end || !size) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
      return;
    }
    status = 206;
    h['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  res.writeHead(status, { ...h, 'Content-Length': end - start + 1 });
  if (req.method === 'HEAD') res.end();
  else {
    const stream = fs.createReadStream(file, { start, end });
    res.on('close', () => stream.destroy());
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  }
}

function json(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Alter-Origin': 'alter.ai' }).end(JSON.stringify(data));
}

async function body(req, limitBytes = 256000) {
  let n = 0;
  const ch = [];
  for await (const c of req) {
    n += c.length;
    if (n > limitBytes) throw Error('limit');
    ch.push(c);
  }
  return JSON.parse(Buffer.concat(ch).toString('utf8') || '{}');
}

function isOverlayIpv4(ip) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(ip || '').trim());
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  const c = Number(m[3]);
  const d = Number(m[4]);
  return a === 100 && b >= 64 && b <= 127 && c <= 255 && d <= 255;
}

function isPrivateLanIpv4(ip) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(ip || '').trim());
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  const c = Number(m[3]);
  const d = Number(m[4]);
  if (c > 255 || d > 255) return false;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

function detectOverlayIp() {
  try {
    const ifaces = os.networkInterfaces();
    for (const list of Object.values(ifaces)) {
      for (const info of list || []) {
        if (info && info.family === 'IPv4' && !info.internal && isOverlayIpv4(info.address)) {
          return info.address;
        }
      }
    }
  } catch {}
  return null;
}

function detectLanIp() {
  try {
    const ifaces = os.networkInterfaces();
    for (const list of Object.values(ifaces)) {
      for (const info of list || []) {
        if (info && info.family === 'IPv4' && !info.internal && isPrivateLanIpv4(info.address)) {
          return info.address;
        }
      }
    }
  } catch {}
  return null;
}

function isTrustedRemoteIp(rawAddr) {
  const addr = String(rawAddr || '').trim().replace(/^::ffff:/, '');
  if (!addr) return false;
  if (addr === '127.0.0.1' || addr === '::1') return true;
  if (isOverlayIpv4(addr) || isPrivateLanIpv4(addr)) return true;
  if (/^(?:fd7a:115c:a1e0:|fe80:|fc[0-9a-f]{2}:|fd[0-9a-f]{2}:)/i.test(addr)) return true;
  return false;
}

function isTrustedHostName(hostname) {
  const h = String(hostname || '').trim().replace(/^\[|\]$/g, '').toLowerCase();
  if (!h) return false;
  if (['127.0.0.1', 'localhost', '::1'].includes(h)) return true;
  if (isOverlayIpv4(h) || isPrivateLanIpv4(h)) return true;
  if (h.endsWith('.local')) return true;
  return false;
}

function localOrigin(s) {
  try {
    const u = new URL(s);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    return isTrustedHostName(u.hostname);
  } catch {
    return false;
  }
}

function isTrustedOrigin(origin) {
  return Boolean(origin && localOrigin(origin));
}

async function ingest(req, name, gradeId,lookFile=lut,folder='') {
  if (ingesting) throw Error('busy');
  ingesting = true;
  let scratch;
  try {
    const id = randomUUID();
    const dst = path.join(imports, `${id}.mp4`);
    let src;
    if (gradeId) {
      src = assets.get(gradeId)?.file;
      if (!src || !fs.existsSync(lookFile)) throw Error('missing');
      const still = assets.get(gradeId).still;
      if (still) {
        scratch = await fsp.mkdtemp(path.join(os.tmpdir(), 'alter-import-'));
        const png = path.join(scratch, 'graded.png'), alpha = assets.get(gradeId).alpha;
        await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-i', path.join(path.dirname(src), stillName(gradeId, still)), '-vf', `format=${alpha ? 'rgba' : 'rgb24'},lut3d=file='${lookFile.replaceAll("'", "'\\''")}'`, '-frames:v', '1', '-update', '1', png], { timeout: 60000 });
        src = png;
      }
    } else {
      scratch = await fsp.mkdtemp(path.join(os.tmpdir(), 'alter-import-'));
      src = path.join(scratch, 'input');
      let n = 0;
      await pipeline(
        req,
        new Transform({
          transform(chunk, _, cb) {
            n += chunk.length;
            cb(n > 250 * 1024 * 1024 ? Error('limit') : null, chunk);
          },
        }),
        fs.createWriteStream(src, { flags: 'wx' })
      );
    }
    const picture = gradeId && !scratch ? '' : pictureKind(src);
    let m, shot = null;
    if (picture) shot = await importStill({ run, src, dir: imports, id, kind: picture });
    else {
    try { m = await probe(src); } catch { throw Error('format'); }
    if (m.duration > 600 || m.width * m.height > 34000000) throw Error('limit');
    const vf = [...(gradeId ? [`lut3d=file='${lookFile.replaceAll("'", "'\\''")}'`] : []), "scale='min(3840,iw)':'min(3840,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2:eval=init"].join(',');
    await run(
      'ffmpeg',
      ['-nostdin', '-loglevel', 'error', '-protocol_whitelist', 'file,pipe', '-format_whitelist', 'mov,matroska,avi,mpegts,mpeg,flv,ogg', '-i', src, '-map', '0:v:0', '-map', '0:a:0?', '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', dst],
      { timeout: 420000 }
    );
    }
    const { fps: _still, ...info } = await probe(dst);
    const entry = { id, name: String(name).slice(0, 130), ...(folder?{folder}:{}), ...info, ...(shot || (_still ? { fps: _still } : {})) };
    try {
      await run('ffmpeg',['-nostdin','-loglevel','error','-ss',String(Math.min(.3,entry.duration/3)),'-i',dst,'-frames:v','1','-vf','scale=320:-2','-q:v','4',path.join(imports,id+'.jpg')],{timeout:30000});
      if(fs.existsSync(path.join(imports,id+'.jpg')))entry.poster='/media/'+id+'.jpg';
    } catch { /* A video without a poster is still playable. */ }
    await fsp.writeFile(path.join(imports, `${id}.json`), JSON.stringify(entry));
    assets.set(id, { ...entry, file: dst });
    const result = { ...entry, url: urlOf(id) };
    broadcast('assets-changed', { assets: listAssets() });
    return result;
  } finally {
    ingesting = false;
    if(scratch)await fsp.rm(scratch,{recursive:true,force:true});
  }
}

async function analyzeAsset(assetId) {
  const asset = assets.get(assetId);
  if (!asset) throw Error('missing');
  const duration = asset.duration;
  let silenceLogs = '';
  let sceneLogs = '';
  const tasks = [];
  if (asset.audio) {
    tasks.push(
      run('ffmpeg', ['-nostdin', '-i', asset.file, '-af', 'silencedetect=noise=-32dB:d=0.35', '-f', 'null', '-'], { timeout: 60000 })
        .then(({ stderr }) => { silenceLogs = stderr || ''; }).catch(() => {})
    );
  }
  tasks.push(
    run('ffmpeg', ['-nostdin', '-i', asset.file, '-vf', 'scdet=threshold=14', '-f', 'null', '-'], { timeout: 60000 })
      .then(({ stderr }) => { sceneLogs = stderr || ''; }).catch(() => {})
  );
  await Promise.all(tasks);

  const silences = [];
  let pendingStart = null;
  for (const line of silenceLogs.split('\n')) {
    const mStart = line.match(/silence_start:\s*([0-9.]+)/);
    const mEnd = line.match(/silence_end:\s*([0-9.]+)/);
    if (mStart) pendingStart = Number(mStart[1]);
    if (mEnd) {
      const s = pendingStart ?? 0;
      const e = Number(mEnd[1]);
      if (e > s) silences.push({ start: Number(s.toFixed(2)), end: Number(e.toFixed(2)) });
      pendingStart = null;
    }
  }
  if (pendingStart !== null && duration - pendingStart > 0.25) {
    silences.push({ start: Number(pendingStart.toFixed(2)), end: Number(duration.toFixed(2)) });
  }
  const scenes = [];
  for (const line of sceneLogs.split('\n')) {
    const mScene = line.match(/lavfi\.scd\.time:\s*([0-9.]+)/);
    if (mScene) {
      const t = Number(mScene[1]);
      if (t > 0.25 && t < duration - 0.25) scenes.push(Number(t.toFixed(2)));
    }
  }
  let cursor = 0;
  const speechSegments = [];
  for (const s of silences) {
    if (s.start - cursor >= 0.4) speechSegments.push({ start: Number(Math.max(0, cursor).toFixed(2)), end: Number(Math.min(duration, s.start + 0.08).toFixed(2)) });
    cursor = Math.max(cursor, s.end - 0.06);
  }
  if (duration - cursor >= 0.4) speechSegments.push({ start: Number(Math.max(0, cursor).toFixed(2)), end: Number(duration.toFixed(2)) });
  if (!speechSegments.length) {
    const cutPoint = scenes[0] || Number((duration / 2).toFixed(2));
    if (duration > 1.8 && cutPoint > 0.6 && duration - cutPoint > 0.6) speechSegments.push({ start: 0, end: cutPoint }, { start: cutPoint, end: Number(duration.toFixed(2)) });
    else speechSegments.push({ start: 0, end: Number(duration.toFixed(2)) });
  }
  const suggestedClips = speechSegments.slice(0, 10).map((seg, i) => ({ id: asset.id, uid: `cut-${i + 1}-${randomUUID().slice(0, 6)}`, start: seg.start, end: seg.end }));
  let cueCursor = 0;
  const suggestedCaptionCues = suggestedClips.map((sc, i) => {
    const dur = Math.max(0.4, sc.end - sc.start);
    const cue = { id: `cue-${i + 1}`, start: Number(cueCursor.toFixed(2)), end: Number((cueCursor + dur).toFixed(2)), text: `重點片段 ${String(i + 1).padStart(2, '0')}`, style: 'pill' };
    cueCursor += dur;
    return cue;
  });
  return { id: asset.id, duration, silences, scenes, speechSegments, suggestedClips, suggestedCaptionCues };
}

async function createFreezeAsset(assetId, atSecInput = 0, durInput = 2.0, { cutout = null } = {}) {
  const a = assets.get(assetId);
  if (!a?.file || !fs.existsSync(a.file)) throw Error('missing');
  const validCut = cutout && typeof cutout === 'object' && CUTOUT_FILE.test(String(cutout.file || '')) && cutout.id === a.id && fs.existsSync(path.join(fxMediaDir, cutout.file)) ? cutout : null;
  if (a.still) {
    const { file, ...same } = a;
    return { ...same, url: urlOf(a.id), ...(validCut ? { cutout: { ...validCut, id: a.id, from: 0, to: 0 } } : {}) };
  }   // 圖片本身就係定格，照用原圖先保留到透明
  const atSec = Math.max(0, Math.min(Math.max(0, (a.duration || 1) - 0.02), Number(atSecInput) || 0));
  const dur = Math.max(0.5, Math.min(15, Number(durInput) || 2.0));
  const id = randomUUID();
  const dst = path.join(imports, `${id}.mp4`);
  const jpg = path.join(imports, `${id}.jpg`);
  await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-ss', atSec.toFixed(3), '-i', a.file, '-frames:v', '1', '-q:v', '2', jpg], { timeout: 30000 });
  await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-loop', '1', '-i', jpg, '-t', String(dur), '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dst], { timeout: 60000 });
  const entry = { id, name: `${a.name || a.id} · 定格 ${atSec.toFixed(1)}s`, folder: a.folder || '', ...(await probe(dst)), poster: `/media/${id}.jpg`, freeze: true };
  let freezeCutout = null;
  if (validCut) {
    entry.still = 'jpg';
    await fsp.copyFile(jpg, path.join(imports, stillName(id, 'jpg')));
    const cutFile = cutoutName(entry, 0, 0);
    const cutRel = Math.max(0, atSec - (Number(validCut.from) || 0));
    await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-c:v', 'libvpx-vp9', '-ss', cutRel.toFixed(3), '-i', path.join(fxMediaDir, validCut.file), '-frames:v', '1', '-pix_fmt', 'rgba', path.join(fxMediaDir, cutFile)], { timeout: 30000 });
    freezeCutout = { on: validCut.on !== false, id, file: cutFile, from: 0, to: 0 };
  }
  await fsp.writeFile(path.join(imports, `${id}.json`), JSON.stringify(entry));
  assets.set(id, { ...entry, file: dst });
  const result = { ...entry, url: urlOf(id), ...(freezeCutout ? { cutout: freezeCutout } : {}) };
  broadcast('assets-changed', { assets: listAssets() });
  return result;
}

async function createReverseAsset(assetId, startInput = 0, endInput = null) {
  const a = assets.get(assetId);
  if (!a?.file || !fs.existsSync(a.file)) throw Error('missing');
  if (a.still) throw Object.assign(Error('圖片沒有動作，不能倒放'), { public: true });
  const s0 = Math.max(0, Number(startInput) || 0);
  const s1 = Math.max(s0 + 0.1, Math.min(a.duration || 60, Number(endInput) || a.duration || 5));
  const id = randomUUID();
  const dst = path.join(imports, `${id}.mp4`);
  const jpg = path.join(imports, `${id}.jpg`);
  const args = ['-nostdin', '-loglevel', 'error', '-y', '-ss', s0.toFixed(3), '-to', s1.toFixed(3), '-i', a.file, '-vf', 'reverse'];
  if (a.audio) args.push('-af', 'areverse', '-c:a', 'aac');
  else args.push('-an');
  args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dst);
  await run('ffmpeg', args, { timeout: 180000 });
  await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-ss', '0.1', '-i', dst, '-frames:v', '1', '-vf', 'scale=320:-2', '-q:v', '4', jpg], { timeout: 20000 }).catch(() => {});
  const entry = { id, name: `${a.name || a.id} (倒放)`, folder: a.folder || '', ...(await probe(dst)), ...(fs.existsSync(jpg) ? { poster: `/media/${id}.jpg` } : {}), reversedFrom: a.id };
  await fsp.writeFile(path.join(imports, `${id}.json`), JSON.stringify(entry));
  assets.set(id, { ...entry, file: dst });
  const result = { ...entry, url: urlOf(id) };
  broadcast('assets-changed', { assets: listAssets() });
  return result;
}

async function resolveAudioTargetFile(idOrUrl, rawAudioUrl = '') {
  const candidates = [rawAudioUrl, idOrUrl].filter((x) => typeof x === 'string' && x.trim());
  for (const val of candidates) {
    if (assets.has(val)) {
      const a = assets.get(val);
      if (a?.file && fs.existsSync(a.file)) return { file: a.file, duration: a.duration || 4, source: val, hasAudio: a.audio !== false };
    }
    if (val.startsWith('/assets/')) {
      const f = path.join(pub, 'assets', path.basename(decodeURIComponent(val.slice('/assets/'.length))));
      if (fs.existsSync(f)) return { file: f, duration: 10, source: val, hasAudio: true };
    }
    if (val.startsWith('/sfx-kit/')) {
      const f = path.join(pub, 'sfx-kit', val.slice('/sfx-kit/'.length).replace(/^(\.\.(\/|\\|$))+/, ''));
      if (fs.existsSync(f)) return { file: f, duration: 6, source: val, hasAudio: true };
    }
    if (val.startsWith('/audio-custom/')) {
      const f = path.join(audioDir, path.basename(decodeURIComponent(val.slice('/audio-custom/'.length))));
      if (fs.existsSync(f)) return { file: f, duration: 10, source: val, hasAudio: true };
    }
    if (val.startsWith('/personal/')) {
      const a = personal.find((x) => x.id === val.slice(10));
      if (a?.file) {
        const f = path.join(personalRoot, a.file);
        if (fs.existsSync(f)) return { file: f, duration: a.duration || 6, source: val, hasAudio: true };
      }
    }
    const cleanId = val.replace(/[^a-zA-Z0-9._-]/g, '');
    for (const ext of ['.wav', '.mp3', '.m4a']) {
      const direct = path.join(pub, 'assets', `${cleanId}${ext}`);
      if (fs.existsSync(direct)) return { file: direct, duration: 10, source: cleanId, hasAudio: true };
    }
    if (shelf.entries.has(val)) {
      const ent = shelf.entries.get(val);
      if (ent?.files?.asset && fs.existsSync(ent.files.asset)) return { file: ent.files.asset, duration: ent.duration || 6, source: val, hasAudio: true };
    }
  }
  return null;
}

async function analyzeClipReframeSamples(asset, startSec, endSec) {
  const dur = Math.max(0.25, (Number(endSec) || asset.duration || 3) - (Number(startSec) || 0));
  const times = [0, 0.35, 0.7, 0.96].map((f) => Math.max(0, Math.min(Math.max(0, (asset.duration || dur) - 0.08), Number(startSec || 0) + dur * f)));
  const mediaRatio = asset.width && asset.height ? asset.width / asset.height : 16 / 9;
  const tmpDir = path.join(os.tmpdir(), `ac-reframe-${randomUUID()}`);
  const framesDir = path.join(tmpDir, 'frames');
  const masksDir = path.join(tmpDir, 'masks');
  const W = 64;
  const H = 36;
  const centroidFromRawGray = (buf, minVal = 40) => {
    if (!buf || buf.length < W * H) return null;
    let sumW = 0;
    let sumX = 0;
    let sumY = 0;
    let activeCount = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const v = buf[y * W + x];
        if (v >= minVal) {
          sumW += v;
          sumX += (x + 0.5) * v;
          sumY += (y + 0.5) * v;
          activeCount++;
        }
      }
    }
    if (activeCount < Math.round(W * H * 0.005) || sumW <= 0) return null;
    return {
      cx: Math.round((sumX / sumW / W) * 1000) / 1000,
      cy: Math.round((sumY / sumW / H) * 1000) / 1000,
    };
  };

  try {
    await fsp.mkdir(framesDir, { recursive: true });
    for (let i = 0; i < times.length; i++) {
      const fp = path.join(framesDir, `f-${i}.jpg`);
      await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-ss', String(times[i].toFixed(3)), '-i', asset.file, '-vframes', '1', '-vf', 'scale=320:-2', fp], { timeout: 10000 }).catch(() => {});
    }
    let usedVision = false;
    {
      try {
        await maskPeople(framesDir, masksDir, 30000);
        usedVision = true;
      } catch {}
    }
    const samples = [];
    let method = 'center';
    for (let i = 0; i < times.length; i++) {
      const fPath = path.join(framesDir, `f-${i}.jpg`);
      const mPath = path.join(masksDir, `f-${i}.png`);
      let pt = null;
      if (usedVision && fs.existsSync(mPath)) {
        try {
          const { stdout } = await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-i', mPath, '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { encoding: 'buffer', timeout: 6000 });
          pt = centroidFromRawGray(stdout, 96);
          if (pt) method = 'vision';
        } catch {}
      }
      if (!pt && fs.existsSync(fPath)) {
        try {
          const { stdout } = await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-i', fPath, '-vf', `edgedetect=low=0.08:high=0.22,scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { encoding: 'buffer', timeout: 6000 });
          pt = centroidFromRawGray(stdout, 32);
          if (pt && method === 'center') method = 'saliency';
        } catch {}
      }
      samples.push({
        t: Math.round((times[i] - Number(startSec || 0)) * 100) / 100,
        cx: pt?.cx ?? 0.5,
        cy: pt?.cy ?? 0.45,
      });
    }
    return { assetId: asset.id, mediaRatio, method, samples };
  } finally {
    await fsp.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function detectAudioOnsetBeats(targetFile, fallbackDur = 8) {
  let dur = Math.max(2, Number(fallbackDur) || 8);
  try {
    const { stdout: durOut } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', targetFile], { timeout: 6000 });
    const parsedDur = Number(String(durOut || '').trim());
    if (Number.isFinite(parsedDur) && parsedDur > 0.5) dur = parsedDur;
  } catch {}

  const sr = 4000;
  const winSamples = 80; // 20ms windows -> 50 fps envelope
  const { stdout } = await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-i', targetFile, '-ac', '1', '-ar', String(sr), '-f', 's16le', '-'], { encoding: 'buffer', maxBuffer: 24 * 1024 * 1024, timeout: 15000 });
  const buf = Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout || '');
  const totalSamples = Math.floor(buf.length / 2);
  if (totalSamples < winSamples * 6) return { beatMarkers: [], bpmEstimate: null, duration: dur };

  const rms = [];
  for (let i = 0; i + winSamples <= totalSamples; i += winSamples) {
    let sum = 0;
    for (let j = 0; j < winSamples; j++) {
      const s = buf.readInt16LE((i + j) * 2) / 32768;
      sum += s * s;
    }
    rms.push(Math.sqrt(sum / winSamples));
  }
  const flux = rms.map((v, i) => (i === 0 ? 0 : Math.max(0, v - rms[i - 1])));
  const meanFlux = flux.reduce((a, b) => a + b, 0) / Math.max(1, flux.length);
  const found = [];
  const stepSec = winSamples / sr;
  for (let i = 2; i < flux.length - 2; i++) {
    const localAvg = (flux[i - 2] + flux[i - 1] + flux[i + 1] + flux[i + 2]) / 4;
    if (flux[i] > Math.max(meanFlux * 1.35, localAvg * 1.35, 0.012) && flux[i] >= flux[i - 1] && flux[i] >= flux[i + 1]) {
      const tSec = Math.round(i * stepSec * 100) / 100;
      if (tSec >= 0.15 && tSec <= Math.min(120, dur) && (!found.length || tSec - found.at(-1) >= 0.36)) {
        found.push(tSec);
      }
    }
  }
  const diffs = [];
  for (let i = 1; i < found.length; i++) {
    const d = found[i] - found[i - 1];
    if (d >= 0.28 && d <= 1.8) diffs.push(d);
  }
  let bpmEstimate = null;
  if (diffs.length >= 2) {
    diffs.sort((a, b) => a - b);
    let bpm = 60 / diffs[Math.floor(diffs.length / 2)];
    while (bpm < 65) bpm *= 2;
    while (bpm > 175) bpm /= 2;
    bpmEstimate = Math.round(bpm);
  }
  return { beatMarkers: found.slice(0, 160), bpmEstimate, duration: dur };
}

async function getWaveformPeaks(rawAssetId) {
  let assetId = rawAssetId;
  try { assetId = decodeURIComponent(rawAssetId); } catch {}
  const asset = assets.get(assetId);
  let targetFile = asset?.file;
  let targetDur = asset?.duration || 1.2;
  let hasAudio = Boolean(asset?.audio);
  if (!asset) {
    const cleanId = assetId.replace(/[^a-zA-Z0-9._-]/g, '');
    const stemId = cleanId.replace(/\.[^.]+$/, '');
    const candidates = [
      path.join(pub, 'assets', cleanId),
      path.join(pub, 'assets', `${stemId}.wav`),
      path.join(pub, 'assets', `${stemId}.mp3`),
      path.join(audioDir, cleanId),
      path.join(audioDir, `${stemId}.wav`),
      path.join(audioDir, `${stemId}.mp3`),
      path.join(audioDir, `${stemId}.m4a`),
      path.join(audioDir, `${stemId}.ogg`),
    ];
    for (const cFile of candidates) {
      if (fs.existsSync(cFile) && fs.statSync(cFile).isFile()) { targetFile = cFile; hasAudio = true; break; }
    }
    if (!targetFile) {
      const cat = await loadAudioCatalog(root, audioDir);
      const item = cat.find((x) =>
        x.id === assetId
        || x.filename === assetId
        || (x.filename && x.filename.replace(/\.[^.]+$/, '') === stemId)
      );
      if (item?.url?.startsWith('/sfx-kit/')) { targetFile = path.join(pub, 'sfx-kit', item.url.slice('/sfx-kit/'.length)); hasAudio = true; targetDur = item.duration || 1; }
      else if (item?.url?.startsWith('/assets/')) { targetFile = path.join(pub, item.url.slice(1)); hasAudio = true; targetDur = item.duration || 1; }
      else if (item?.url?.startsWith('/audio-custom/')) { targetFile = path.join(audioDir, path.basename(decodeURIComponent(item.url.replace('/audio-custom/', '')))); hasAudio = true; targetDur = item.duration || 1; }
      else if (shelf.entries.has(assetId)) { targetFile = shelf.entries.get(assetId).files?.asset; hasAudio = Boolean(targetFile); targetDur = shelf.entries.get(assetId).duration || 1; }
    }
    if (!targetFile || !fs.existsSync(targetFile)) throw Error('missing');
  }
  const mtimeTag = targetFile && fs.existsSync(targetFile) ? Math.floor(fs.statSync(targetFile).mtimeMs) : 0;
  const safeKey = `${assetId.replace(/[^a-zA-Z0-9._-]/g, '_')}-${mtimeTag}`;
  const cachePath = path.join(fxMediaDir, `wave-${safeKey}.json`);
  if (fs.existsSync(cachePath)) return JSON.parse(await fsp.readFile(cachePath, 'utf8'));
  const bars = 120;
  let peaks = Array(bars).fill(0.06);
  if (hasAudio && targetFile) {
    try {
      const { stdout } = await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-i', targetFile, '-ac', '1', '-ar', '2000', '-f', 's16le', '-'], { encoding: 'buffer', maxBuffer: 12 * 1024 * 1024, timeout: 15000 });
      const buf = Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout || '');
      const totalSamples = Math.floor(buf.length / 2);
      if (totalSamples > bars) {
        const chunk = Math.floor(totalSamples / bars);
        const raw = [];
        for (let b = 0; b < bars; b++) {
          let peak = 0;
          const start = b * chunk;
          const end = b === bars - 1 ? totalSamples : start + chunk;
          for (let i = start; i < end; i++) {
            const v = Math.abs(buf.readInt16LE(i * 2)) / 32768;
            if (v > peak) peak = v;
          }
          raw.push(peak);
        }
        const maxPeak = Math.max(0.15, ...raw);
        peaks = raw.map((v) => Number(Math.max(0.06, Math.min(1, v / maxPeak)).toFixed(3)));
      }
    } catch {}
  }
  const out = { id: assetId, duration: targetDur, peaks };
  await fsp.writeFile(cachePath, JSON.stringify(out));
  return out;
}

// 每個系統嘅安裝方法唔同，唔好叫 Windows 用戶打 Mac 指令
const FFMPEG_HINT = { darwin: 'brew install ffmpeg', win32: 'winget install Gyan.FFmpeg' }[process.platform] || 'sudo apt install ffmpeg';
const cutJobs = new Map();
let cutQueue = Promise.resolve();
const CUT_WORDS = { mask: '人像分離工具未能啟動', person: '這段畫面找不到人物，未能移除背景', range: '這段影片太長或範圍不正確，每次最多 3 分鐘', stalled: '處理途中停住了，已自動重試仍未成功，請再試一次' };
function cutoutStatus({ id, start, end }) {
  const a = assets.get(id); if (!a) throw Error('missing');
  const from = a.still ? 0 : roundMs(Number(start)), to = a.still ? 0 : roundMs(Number(end)), key = cutoutName(a, from, to), cutout = { on: true, id, file: key, from, to };
  if (fs.existsSync(path.join(fxMediaDir, key))) { cutJobs.delete(key); return { status: 'done', progress: 1, cutout }; }
  let job = cutJobs.get(key);
  if (job?.status === 'failed') { cutJobs.delete(key); return { status: 'failed', error: job.error }; }
  if (!job) {
    if ([...cutJobs.values()].filter((q) => q.status !== 'failed').length >= 4) return { status: 'failed', error: '前面還有幾段在處理，請稍後再試' };
    job = { status: 'waiting', progress: 0 }; cutJobs.set(key, job);
    cutQueue = cutQueue.then(async () => { job.status = 'working'; try { await makeCutout(fxMediaDir, a, from, to, { onProgress: (n) => { job.progress = n; }, still: a.still ? path.join(path.dirname(a.file), stillName(a.id, a.still)) : undefined }); cutJobs.delete(key); } catch (e) { console.warn('[cutout]', e.message?.slice(0, 300)); job.status = 'failed'; job.error = CUT_WORDS[e.code === 3 ? 'person' : e.message] || '未能移除背景，請再試一次'; } });
  }
  return { status: job.status, progress: Math.round(job.progress * 100) / 100, cutout };
}

async function getFilmstripPath(assetId) {
  const asset = assets.get(assetId);
  if (!asset) throw Error('missing');
  const stripPath = path.join(fxMediaDir, `strip-${asset.id}.jpg`);
  if (fs.existsSync(stripPath)) return stripPath;
  const count = 8;
  const interval = Math.max(0.25, asset.duration / count);
  await run('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-i', asset.file, '-vf', `fps=1/${interval.toFixed(3)},scale=128:72:force_original_aspect_ratio=increase,crop=128:72,tile=${count}x1`, '-frames:v', '1', '-q:v', '4', stripPath], { timeout: 25000 });
  return stripPath;
}

async function prepareRecipeClip(clip) {
  if (!clip.fx) return clip;
  const asset = assets.get(clip.id);
  if (!asset) throw Error('missing');
  const out = { ...clip };
  for (const k of kindsFor(clip.fx)) {
    out[k] = await derive(fxMediaDir, asset, clip.start, clip.end, k);
  }
  return out;
}

async function applyEffectByPrompt({ projectId, p: rawP, prompt = '', presetId = '', slotMedia = [], items, behindPerson, targetClipIndex, targetLayerId = '', targetCueId = '', atSec, ...options } = {}) {
  const baseRecipe = checked(rawP || (projectId ? (await readProject(projectId).catch(() => null))?.p : null) || initial());
  const nextP = structuredClone(baseRecipe);
  const low = `${presetId} ${prompt}`.toLowerCase();
  const audioCatalog = await loadAudioCatalog(root, audioDir);

  emitAgentActivity({
    phase: 'start',
    projectId: projectId || '',
    step: `AI 正在處理：${String(prompt || presetId || '套用效果').slice(0, 60)}`,
    focusTimeSec: Number.isFinite(atSec) ? atSec : undefined,
    focusLayerId: targetLayerId || '',
    focusClipIndex: Number.isInteger(targetClipIndex) ? targetClipIndex : undefined,
  });

  const rows = placement(nextP);
  const safeClipIdx = Number.isInteger(targetClipIndex) && nextP.clips[targetClipIndex] ? targetClipIndex : 0;
  const clipRow = rows.find((r) => r.idx === safeClipIdx) || rows[0];
  const clipAt = clipRow ? clipRow.at : 0;

  // 1. Targeted layer modification when user pointed at a specific FX/title layer
  const pointedLayer = targetLayerId ? (nextP.layers || []).find((l) => l.id === targetLayerId) : null;
  if (pointedLayer && !presetId && /(背後|前面|前景|遮罩|behind|front|進場|俐落|加快|緩動|ease|配音|音效|sfx|whoosh|pop)/i.test(low)) {
    if (/背後|behind|遮罩/.test(low) && nextP.clips[safeClipIdx]) {
      const c = nextP.clips[safeClipIdx];
      const a = assets.get(c.id);
      if (a) c.person = await derive(fxMediaDir, a, c.start, c.end, 'person');
      pointedLayer.behindPerson = true;
    } else if (/前面|前景|front/.test(low)) {
      pointedLayer.behindPerson = false;
    }
    if (/進場|俐落|加快|彈出|ease/.test(low)) {
      pointedLayer.inDur = 0.25;
      pointedLayer.ease = 'back.out(1.4)';
    }
    if (/配音|音效|sfx|whoosh|pop/.test(low)) {
      const hitSfx = audioCatalog.find((x) => (/pop|彈/.test(low) ? /pop/i : /whoosh/i).test(`${x.id} ${x.filename}`)) || audioCatalog[0];
      if (hitSfx) {
        nextP.audioTracks = Math.max(2, nextP.audioTracks || 1);
        Object.assign(nextP, placeSound(nextP, { id: `sfx-${Date.now().toString(36)}`, track: 'A2', kind: 'sfx', presetId: hitSfx.id, sourceMedia: hitSfx.id, label: hitSfx.name, audioUrl: hitSfx.url, filename: hitSfx.filename, start: pointedLayer.start || 0, duration: Math.max(0.25, hitSfx.duration || 0.45), gainDb: -3 }) || nextP);
      }
    }
    const normalized = checked(nextP);
    let project = null;
    if (projectId) {
      const existing = await readProject(projectId).catch(() => null);
      project = await writeProject({ ...(existing || {}), id: projectId, p: normalized, notes: prompt, updatedAt: Date.now() });
      broadcast('project-updated', { projectId, project, source: 'prompt-apply', focusTimeSec: pointedLayer.start || 0, focusLayerId: pointedLayer.id });
    }
    emitAgentActivity({ phase: 'done', projectId: projectId || '', step: `已調整圖層「${pointedLayer.label}」`, focusTimeSec: pointedLayer.start || 0, focusLayerId: pointedLayer.id });
    return { ok: true, mode: 'layer-edit', layer: pointedLayer, p: normalized, project, focusTimeSec: pointedLayer.start || 0, focusLayerId: pointedLayer.id };
  }

  // 2. Targeted clip modification (transition / zoom / motion / color filter)
  if (!presetId && nextP.clips[safeClipIdx] && /(轉場|接位|推甩|whip|閃白|flash|穿鏡|zoom|疊化|fade|黑場|dip|放大|特寫|推進|push|拉遠|drift|定鏡|still|暖色|amber|清冷|alpine|鮮明|vivid|黑白|silver|菲林|film|柔暈|glow)/i.test(low)) {
    const c = nextP.clips[safeClipIdx];
    if (/推甩|whip/.test(low)) c.transition = 'whip-push';
    else if (/閃白|flash/.test(low)) c.transition = 'flash-cut';
    else if (/穿鏡/.test(low)) c.transition = 'zoom-through';
    else if (/疊化|fade/.test(low)) c.transition = 'cross-fade';
    else if (/黑場|dip/.test(low)) c.transition = 'dip-black';
    else if (/轉場|接位/.test(low)) c.transition = 'whip-push';

    if (/放大|特寫/.test(low)) { c.zoom = Math.max(1.16, Number(c.zoom || 1)); c.motion = 'push'; }
    else if (/推進|push/.test(low)) c.motion = 'push';
    else if (/拉遠|drift/.test(low)) c.motion = 'drift';
    else if (/定鏡|still/.test(low)) { c.motion = 'still'; c.zoom = 1; }

    if (/暖色|amber/.test(low)) c.filter = 'amber';
    else if (/清冷|alpine/.test(low)) c.filter = 'alpine';
    else if (/鮮明|vivid/.test(low)) c.filter = 'vivid';
    else if (/黑白|silver/.test(low)) c.filter = 'silver';
    else if (/菲林|film/.test(low)) c.filter = 'film-stock';
    else if (/柔暈|glow/.test(low)) c.filter = 'deep-glow';

    if (/(音效|配音|氣流|whoosh|sound|sfx)/.test(low)) {
      const hitSfx = audioCatalog.find((x) => /whoosh/i.test(`${x.id} ${x.filename}`)) || audioCatalog[0];
      if (hitSfx) {
        nextP.audioTracks = Math.max(2, nextP.audioTracks || 1);
        Object.assign(nextP, placeSound(nextP, { id: `sfx-${Date.now().toString(36)}`, track: 'A2', kind: 'sfx', presetId: hitSfx.id, sourceMedia: hitSfx.id, label: hitSfx.name, audioUrl: hitSfx.url, filename: hitSfx.filename, start: Math.max(0, clipAt - 0.1), duration: Math.max(0.25, hitSfx.duration || 0.45), gainDb: -3 }) || nextP);
      }
    }

    const normalized = checked(nextP);
    let project = null;
    if (projectId) {
      const existing = await readProject(projectId).catch(() => null);
      project = await writeProject({ ...(existing || {}), id: projectId, p: normalized, notes: prompt, updatedAt: Date.now() });
      broadcast('project-updated', { projectId, project, source: 'prompt-apply', focusTimeSec: clipAt, focusClipIndex: safeClipIdx });
    }
    emitAgentActivity({ phase: 'done', projectId: projectId || '', step: `已更新片段 #${safeClipIdx + 1} 剪接與畫面風格`, focusTimeSec: clipAt, focusClipIndex: safeClipIdx });
    return { ok: true, mode: 'clip-edit', clipIndex: safeClipIdx, p: normalized, project, focusTimeSec: clipAt, focusClipIndex: safeClipIdx };
  }

  // 3. Targeted caption style update
  if (!presetId && /(字幕|卡拉ok|karaoke|高亮|白框|outline|玻璃|glass|膠囊|pill)/i.test(low) && !/(靜音|a0\d\d|orbit)/i.test(low)) {
    const cs = { ...(nextP.captionStyle || {}) };
    if (/卡拉|karaoke|高亮/.test(low)) cs.style = 'karaoke';
    else if (/白框|描邊|outline/.test(low)) cs.style = 'outline';
    else if (/玻璃|glass/.test(low)) cs.style = 'glass';
    else if (/膠囊|pill/.test(low)) cs.style = 'pill';
    if (/大|放大/.test(low)) cs.sizePct = Math.min(160, (Number(cs.sizePct) || 100) + 16);
    nextP.captionStyle = normalizeCaptionStyle(cs);
    const cueStart = (nextP.captionCues || []).find((q) => q.id === targetCueId)?.start ?? nextP.captionCues?.[0]?.start ?? 0.2;
    const normalized = checked(nextP);
    let project = null;
    if (projectId) {
      const existing = await readProject(projectId).catch(() => null);
      project = await writeProject({ ...(existing || {}), id: projectId, p: normalized, notes: prompt, updatedAt: Date.now() });
      broadcast('project-updated', { projectId, project, source: 'prompt-apply', focusTimeSec: cueStart, focusCueId: targetCueId || nextP.captionCues?.[0]?.id || '' });
    }
    emitAgentActivity({ phase: 'done', projectId: projectId || '', step: `已切換字幕樣式為「${nextP.captionStyle.style}」`, focusTimeSec: cueStart, focusCueId: targetCueId || nextP.captionCues?.[0]?.id || '' });
    return { ok: true, mode: 'caption-style', p: normalized, project, focusTimeSec: cueStart };
  }

  // Check if user requested audio / SFX placement
  const wantsAudioOnly = !presetId && /(音效|聲效|配音|sound|sfx|whoosh|pop|typing|riser|earshot|openverse|氣流|打字|卡點聲)/i.test(low) &&
    !/(orbit|環繞|steps|步驟|behind|人物後|reels|title|大字|a0\d\d|濾鏡|filter)/i.test(low);

  if (wantsAudioOnly) {
    const audioRes = await autoMatchTimelineAudio({ prompt, project: nextP, catalog: audioCatalog, audioDir });
    Object.assign(nextP,stackAudio(nextP,audioRes.createdLayers));
    const normalized = checked(nextP);
    let project = null;
    if (projectId) {
      const existing = await readProject(projectId).catch(() => null);
      project = await writeProject({ ...(existing || {}), id: projectId, p: normalized, notes: prompt, updatedAt: Date.now() });
      broadcast('project-updated', { projectId, project, source: 'prompt-audio', focusTimeSec: audioRes.createdLayers?.[0]?.start ?? 0, focusLayerId: audioRes.createdLayers?.[0]?.id || '' });
    }
    emitAgentActivity({ phase: 'done', projectId: projectId || '', step: `已為時間軸自動配對 ${audioRes.createdLayers?.length || 0} 段音效`, focusTimeSec: audioRes.createdLayers?.[0]?.start ?? 0, focusLayerId: audioRes.createdLayers?.[0]?.id || '' });
    return { ok: true, mode: 'audio', matchedAudio: audioRes.matchedLogs, p: normalized, project };
  }

  let kind = 'mofast';
  let resolvedId = String(presetId || '').trim();
  const explicitFx = low.match(/\b(a0[0-6][0-9])\b/i)?.[1]?.toUpperCase();
  if (!resolvedId && explicitFx && enabled().includes(explicitFx)) {
    kind = 'fx';
    resolvedId = explicitFx;
  } else if (resolvedId && enabled().includes(resolvedId)) {
    kind = 'fx';
  } else if (resolvedId && filterIds.includes(resolvedId) && resolvedId !== 'none') {
    kind = 'filter';
  } else if (!resolvedId || !mofastPresets.some((m) => m.id === resolvedId)) {
    const foundMf = mofastPresets.find((m) => low.includes(m.id.toLowerCase()) || low.includes(m.alias.toLowerCase()));
    if (foundMf) resolvedId = foundMf.id;
    else if (/iphone|手機框/.test(low)) resolvedId = 'mockup-iphone';
    else if (/macbook|筆電框/.test(low)) resolvedId = 'mockup-macbook';
    else if (/browser|瀏覽器/.test(low)) resolvedId = 'mockup-browser';
    else if (/ipad|平板/.test(low)) resolvedId = 'mockup-ipad';
    else if (/sparkles|星塵/.test(low)) resolvedId = 'atmo-sparkles';
    else if (/bokeh|光斑/.test(low)) resolvedId = 'atmo-bokeh';
    else if (/orbit|環繞|行星|多圖|multi.?slot/.test(low)) resolvedId = 'mf-media-orbit-burst';
    else if (/gallery|畫廊|圓環|circular/.test(low)) resolvedId = 'mf-circular-gallery';
    else if (/corridor|走廊/.test(low)) resolvedId = 'mf-card-corridor';
    else if (/step|步驟|1-2-3|123/.test(low)) resolvedId = 'v7-step-trail';
    else if (/gold serif|金邊|editors/.test(low)) resolvedId = 'mf-reels-editors';
    else if (/gradword|漸層關鍵/.test(low)) resolvedId = 'mf-reels-gradword';
    else if (/poster|海報|景深大字/.test(low)) resolvedId = 'mf-reels-poster';
    else if (/comment|留言/.test(low)) resolvedId = 'mf-comment-card';
    else {
      const fxMatch = Object.entries(cleanFxLabels).find(([k, val]) => enabled().includes(k) && ( low.includes(k.toLowerCase()) || val.some((lbl) => low.includes(lbl.toLowerCase()))));
      if (fxMatch) { kind = 'fx'; resolvedId = fxMatch[0]; }
      else resolvedId = 'v7-step-trail';
    }
  }

  // 呢個版本冇嗰款效果，就用一定有嘅步驟字卡，唔好加個空白圖層入去
  if (kind === 'mofast' && !/^(mockup|atmo)-/.test(resolvedId) && !mofastIds.includes(resolvedId)) resolvedId = mofastIds.includes('v7-step-trail') ? 'v7-step-trail' : (mofastIds[0] || 'tm-text-slam');
  const slotSpec = mediaSlotSpec[resolvedId];
  let chosenSlots = Array.isArray(slotMedia) ? slotMedia.filter((id) => assets.has(id)) : [];
  if (slotSpec && !chosenSlots.length) {
    const pool=[...new Set(nextP.clips.map(c=>c.id).filter(id=>assets.has(id)))];
    if(pool.length)chosenSlots=Array.from({length:slotSpec.defaultCount||5},(_,i)=>pool[i%pool.length]);
  }

  const wantBehind = behindPerson === true || /behind|背後|後景|穿插|遮擋|person|人物後|後面/.test(low) || effectBehind(resolvedId,mofastPresets.find(m=>m.id===resolvedId));
  if (wantBehind && nextP.clips[safeClipIdx]) {
    const c0 = nextP.clips[safeClipIdx];
    const a0 = assets.get(c0.id);
    if (a0) {
      c0.person = await derive(fxMediaDir, a0, c0.start, c0.end, 'person');
    }
  }

  const pictureEnd = Math.max(0, ...rows.map(r => r.at + r.duration));
  const placeAt = Number.isFinite(atSec) && atSec >= 0 ? Number(atSec.toFixed(2)) : clipAt + (pictureEnd - clipAt >= .4 ? .15 : 0);
  if (pictureEnd && pictureEnd-placeAt < .2-1e-6) throw Error('特效位置至少須保留 0.2 秒影片');
  const presetMeta = mofastPresets.find((m) => m.id === resolvedId) || {};
  const mockupDevice = resolvedId.startsWith('mockup-') ? resolvedId.replace('mockup-', '') : '';
  const atmoKind = resolvedId.startsWith('atmo-') ? resolvedId.replace('atmo-', '') : '';
  const label = mockupDevice ? `${mockupDevice.toUpperCase()} 展示框` : atmoKind ? `粒子氛圍 (${atmoKind})` : (presetMeta.labels?.[0] || cleanFxLabels[resolvedId]?.[0] || resolvedId);
  const layer = {
    id: `ly-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    track: 'FX',
    kind,
    presetId: resolvedId,
    label,
    start: placeAt,
    duration: Math.min(Number(presetMeta.dur) || 3.4, pictureEnd ? pictureEnd - placeAt : Infinity),
    x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, locked: false, hidden: false,
    behindPerson: Boolean(wantBehind && nextP.clips[safeClipIdx]?.person),
    props: {
      ...(chosenSlots.length ? { slotMedia: chosenSlots } : {}),
      ...(Array.isArray(items) ? {items} : defaultItemsSpec[resolvedId] ? { items: defaultItemsSpec[resolvedId] } : {}),
      ...(mockupDevice ? { mockup: { device: mockupDevice, finish: 'titanium', camera: 'float-tilt', glare: 35, shadow: 55, url: 'altercut.studio', mediaId: nextP.clips[safeClipIdx]?.id || '' } } : {}),
      ...(atmoKind ? { atmosphere: { kind: atmoKind, density: 26, speed: 1, color: '#e0e7ff' } } : {}),
      styleVariant: /clean|乾淨/.test(low) ? 'clean' : /depth|景深/.test(low) ? 'depth' : 'signature',
      matchColor: /match|配色/.test(low),
      motionBlur: /blur|動態模糊/.test(low),
      grain: /grain|顆粒/.test(low) ? 35 : 0,
      theme: /light|淺色/.test(low) ? 'light' : 'dark',
    },
  };

  if (kind === 'fx' && nextP.clips[safeClipIdx]) {
    nextP.clips[safeClipIdx] = await prepareRecipeClip({ ...nextP.clips[safeClipIdx], fx: resolvedId });
  }
  if (kind === 'filter' && nextP.clips[safeClipIdx]) {
    nextP.clips[safeClipIdx].filter = resolvedId;
  } else {
    nextP.layers = [...(nextP.layers || []), layer];
  }

  // Optionally place matching SFX cue if prompt mentions sound or uses transition/orbit
  if (/(音效|配音|sound|sfx|加聲音)/.test(low)) {
    const audioRes = await autoMatchTimelineAudio({ prompt: resolvedId, project: nextP, catalog: audioCatalog, audioDir });
    Object.assign(nextP,stackAudio(nextP,audioRes.createdLayers.slice(0,1)));
  }

  const normalized = checked(nextP);
  let project = null;
  if (projectId) {
    const existing = await readProject(projectId).catch(() => null);
    project = await writeProject({ ...(existing || {}), id: projectId, p: normalized, notes: prompt || existing?.notes || '', lastEditor:'mcp', updatedAt: Date.now() },undefined,{previous:existing,options});
    broadcast('project-updated', { projectId, project, source: 'prompt-apply', focusTimeSec: placeAt, focusLayerId: layer.id });
  }
  emitAgentActivity({ phase: 'done', projectId: projectId || '', step: `已加入「${label}」於 ${placeAt}s`, focusTimeSec: placeAt, focusLayerId: layer.id });
  const p = project?.p || normalized;
  return { ok: true, matchedPreset: resolvedId, kind, layer:p.layers.find(l=>l.id===layer.id)||layer, p, project, focusTimeSec: placeAt, focusLayerId: layer.id };
}

// The Studio promises to run locally, so the renderer never sends usage data or checks for updates.
// Keep the Studio process and system PATH untouched. Invoke the packaged CLI
// with a compatible Node even when the desktop launcher uses an older runtime.
async function hfCommand(...args) {
  const cli = [path.join(root,'node_modules/hyperframes/bin/hyperframes.mjs'),
    path.join(os.homedir(),'.local/bin/hyperframes')].find(f=>fs.existsSync(f));
  if (!cli) throw Error('HF_MISSING');
  const versions = path.resolve(process.execPath,'../../..');
  const nodes = [process.execPath, 'node'];
  if (path.basename(versions)==='node' && path.basename(path.dirname(versions))==='versions') {
    const names = await fsp.readdir(versions);
    nodes.push(...names.filter(n=>/^v\d+\.\d+\.\d+$/.test(n)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map(n=>path.join(versions,n,'bin/node')));
  }
  for (const candidate of nodes) {
    try {
      const {stdout}=await run(candidate,['-p','JSON.stringify([process.versions.node,process.execPath])'],{timeout:3000});
      const [version,cmd]=JSON.parse(stdout);
      const [major,minor]=version.split('.').map(Number);
      if (!(major>22 || (major===22 && minor>=19))) continue;
      const browser=process.env.HYPERFRAMES_BROWSER_PATH||(process.platform==='linux'?findChromiumPath():'');
        return {cmd,args:[cli,...args],env:{...process.env,HYPERFRAMES_NO_TELEMETRY:'1',HYPERFRAMES_NO_UPDATE_CHECK:'1',...(browser?{HYPERFRAMES_BROWSER_PATH:browser}:{}),PATH:path.dirname(cmd)+path.delimiter+process.env.PATH}};
    } catch { /* unavailable runtime; continue to the next installed version */ }
  }
  throw Error('HF_NODE_VERSION');
}
async function validateComposition(outDir) {
  try {
    const {cmd,args,env}=await hfCommand('lint',outDir,'--json');
    const { stdout } = await run(cmd, args, { cwd: outDir, env, timeout: 45000 });
    return JSON.parse(stdout);
  } catch (e) {
    const txt = (e.stdout || e.stderr || e.message || '').trim();
    try { return JSON.parse(txt); } catch { return { ok: false, error: txt }; }
  }
}

async function renderComposition(job, p, { allowFallback = true } = {}) {
  let workDir = null;
  try {
    job.progress = 0.1;
    broadcast('job-progress', { id: job.id, status: 'working', progress: 0.1 });

    const ec = p.exportConfig || {};
    const fmt = p.outputFormat || 'mp4';
    const [baseW, baseH] = canvasSize(p);
    let pForCompile = p;
    if (!p.customCanvas && ec.resPreset && ec.resPreset !== 'custom') {
      const shortEdge = { '480p': 480, '540p': 540, '720p': 720, '1080p': 1080, '2k': 1440, '4k': 2160 }[ec.resPreset];
      if (shortEdge) {
        const baseShort = Math.max(1, Math.min(baseW, baseH));
        const mult = shortEdge / baseShort;
        const outW = Math.max(64, Math.min(3840, Math.round((baseW * mult) / 2) * 2));
        const outH = Math.max(64, Math.min(3840, Math.round((baseH * mult) / 2) * 2));
        pForCompile = { ...p, customCanvas: [outW, outH] };
      }
    }

    workDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'altercut-hf-render-'));
    const audioCatalog = await loadAudioCatalog(root, audioDir);
    const compiled = await compileCompositionDirectory(pForCompile, assets, audioCatalog, workDir, root, state, shelf.entries);
    if (job.cancelled) throw Error('cancelled');

    job.progress = 0.25;
    broadcast('job-progress', { id: job.id, status: 'working', progress: 0.25 });

    const outFile = path.join(exportsDir, `${job.id}.${fmt}`);
    const rawMp4 = path.join(workDir, 'raw-hf.mp4');
    const {cmd,args:baseArgs,env}=await hfCommand('render',workDir,'-o',rawMp4,'-q','looks','--wait');
    baseArgs.push('--fps', String(p.fps || 30), '--crf', String(({ low: 30, medium: 25, high: 20, very_high: 15 })[p.quality] || 20));

    await new Promise((resolve, reject) => {
      const child = spawn(cmd, baseArgs, { cwd: workDir, env });
      job.abortChild = () => { try { child.kill('SIGTERM'); } catch {} };
      let logs = '';
      child.stdout.on('data', (d) => {
        logs += d.toString();
        if (job.progress < 0.85) {
          job.progress = Math.min(0.85, job.progress + 0.06);
          broadcast('job-progress', { id: job.id, status: 'working', progress: job.progress });
        }
      });
      child.stderr.on('data', (d) => { logs += d.toString(); });
      child.on('error', reject);
      child.on('close', (code) => {
        if (job.cancelled) return reject(Error('cancelled'));
        if (code === 0 && fs.existsSync(rawMp4)) return resolve();
        reject(Error(`hyperframes_render_exit_${code}: ${logs.slice(-400)}`));
      });
    });

    const info = await probe(rawMp4);
    const args = ['-nostdin', '-loglevel', 'error', '-y'];
    const customRange = ec.rangeMode === 'custom' && Number(ec.rangeOut) > Number(ec.rangeIn || 0);
    if (customRange) {
      args.push('-ss', String(Math.max(0, Number(ec.rangeIn) || 0)), '-t', String(Math.max(0.2, Number(ec.rangeOut) - Number(ec.rangeIn || 0))));
    }
    args.push('-i', rawMp4);
    if (p.includeAudio && !info.audio) {
      args.push('-f', 'lavfi', '-i', `anullsrc=r=${Number(ec.audioSampleRate) === 44100 ? 44100 : 48000}:cl=stereo`, '-t', String(compiled.duration));
    }

    const audSr = String(Number(ec.audioSampleRate) === 44100 ? 44100 : 48000);
    const audBr = `${[128, 192, 256, 320].includes(Number(ec.audioBitrate)) ? Number(ec.audioBitrate) : 192}k`;
    const afChain = [];
    if (ec.audioDenoise) afChain.push('afftdn=nf=-25');
    if (ec.loudnorm) afChain.push('loudnorm=I=-14:TP=-1.5:LRA=11');

    if (fmt === 'wav') {
      args.push('-vn', '-map', info.audio ? '0:a:0' : '1:a:0', ...(afChain.length ? ['-af', afChain.join(',')] : []), '-ar', audSr, '-c:a', 'pcm_s16le');
    } else if (fmt === 'mp3') {
      args.push('-vn', '-map', info.audio ? '0:a:0' : '1:a:0', ...(afChain.length ? ['-af', afChain.join(',')] : []), '-ar', audSr, '-b:a', audBr, '-c:a', 'libmp3lame');
    } else if (fmt === 'gif') {
      const gifFps = Math.min(15, p.fps || 30);
      args.push('-vf', `fps=${gifFps},scale='min(720,iw)':-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`, '-loop', '0', '-an');
    } else {
      const isWebm = fmt === 'webm';
      const codec = isWebm ? 'vp9' : (ec.videoCodec || 'h264');
      const useCustomBr = ec.bitrateMode === 'custom' && Number.isFinite(Number(ec.customBitrateMbps)) && Number(ec.customBitrateMbps) > 0;
      const pixFmt = ec.colorSubsampling === '422' ? 'yuv422p' : 'yuv420p';
      args.push('-map', '0:v:0');
      if (isWebm || codec === 'vp9') {
        args.push('-c:v', 'libvpx-vp9', '-row-mt', '1', '-cpu-used', '5', ...(useCustomBr ? ['-b:v', `${Number(ec.customBitrateMbps)}M`] : ['-b:v', '0', '-crf', String(({ low: 42, medium: 36, high: 29, very_high: 22 })[p.quality] || 29)]));
      } else if (fmt === 'mov' && codec === 'prores') {
        args.push('-c:v', 'prores_ks', '-profile:v', '2', '-pix_fmt', 'yuv422p10le');
      } else if (codec === 'hevc') {
        args.push('-c:v', 'libx265', '-tag:v', 'hvc1', '-pix_fmt', pixFmt, ...(useCustomBr ? ['-b:v', `${Number(ec.customBitrateMbps)}M`] : ['-crf', String(({ low: 30, medium: 25, high: 21, very_high: 17 })[p.quality] || 21)]));
      } else if (useCustomBr || ec.colorSubsampling === '422' || customRange) {
        args.push('-c:v', 'libx264', '-pix_fmt', pixFmt, ...(useCustomBr ? ['-b:v', `${Number(ec.customBitrateMbps)}M`] : ['-crf', String(({ low: 28, medium: 23, high: 19, very_high: 15 })[p.quality] || 19)]));
      } else {
        args.push('-c:v', 'copy');
      }
      if (p.includeAudio) {
        args.push('-map', info.audio ? '0:a:0' : '1:a:0', ...(afChain.length ? ['-af', afChain.join(',')] : []), '-ar', audSr, '-c:a', isWebm ? 'libopus' : 'aac', '-b:a', audBr);
      } else {
        args.push('-an');
      }
      if (!isWebm) args.push('-movflags', '+faststart');
    }
    await run('ffmpeg', [...args, outFile], { timeout: 300000 });
    if (ec.exportSrt) {
      const cues = captionPlan(p, compiled.duration);
      const from=customRange ? Math.max(0,Number(ec.rangeIn)||0) : 0;
      const to=customRange ? Math.min(compiled.duration,Number(ec.rangeOut)) : compiled.duration;
      const selected=cues.map(c=>({...c,start:Math.max(c.start,from)-from,end:Math.min(c.end,to)-from})).filter(c=>c.end>c.start);
      await fsp.writeFile(path.join(exportsDir, `${job.id}.srt`), cuesToSrt(selected), 'utf8');
    }

    let actualOutputDimensions = null;
    try {
      const { stdout: prOut } = await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-show_entries', 'format=duration', '-of', 'json', outFile], { timeout: 10000 });
      const prJson = JSON.parse(String(prOut || '{}'));
      const st0 = prJson.streams?.[0];
      if (st0?.width && st0?.height) {
        actualOutputDimensions = { width: Number(st0.width), height: Number(st0.height), durationSec: Math.round(Number(prJson.format?.duration || compiled.duration || 0) * 100) / 100 };
      }
    } catch {}
    job.actualOutputDimensions = actualOutputDimensions;
    job.status = 'done';
    job.progress = 1;
    await fsp.writeFile(path.join(exportsDir, `${job.id}.json`), JSON.stringify(p));
    if (p._projectId) await nasArchiveExport(p._projectId, outFile, `${p._projectId}-${job.id}.${fmt}`);
    broadcast('job-progress', { id: job.id, status: 'done', progress: 1, actualOutputDimensions });
  } catch (e) {
    const canFb = allowFallback && !job.cancelled && /hyperframes_render_exit|HF_MISSING|WebGL|Chromium|Browser|sandbox|policy/i.test(String(e?.message || ''));
    if (canFb) {
      job.fallbackReason = String(e?.message || '').slice(-600);
      console.error('HyperFrames render failed, using FFmpeg fallback:', job.fallbackReason);
      try {
        const outFile = path.join(exportsDir, `${job.id}.mp4`);
        const audioCatalog = await loadAudioCatalog(root, audioDir).catch(() => []);
        const audioFiles = Object.fromEntries(audioCatalog.filter((a) => a.file).map((a) => [a.id, a.file]));
        const fb = await renderProjectWithFfmpegFallback({ project: p, assetsMap: assets, audioFiles, outFile, rootDir: root });
        job.renderEngine = fb.renderEngine;
        job.unsupportedFeatures = fb.unsupportedFeatures;
        job.actualOutputDimensions = { width: fb.width, height: fb.height, durationSec: Math.round(fb.duration * 100) / 100 };
        job.status = 'done';
        job.progress = 1;
        await fsp.writeFile(path.join(exportsDir, `${job.id}.json`), JSON.stringify(p));
        if (p._projectId) await nasArchiveExport(p._projectId, outFile, `${p._projectId}-${job.id}.mp4`);
        broadcast('job-progress', { id: job.id, status: 'done', progress: 1, renderEngine: fb.renderEngine, unsupportedFeatures: fb.unsupportedFeatures, actualOutputDimensions: job.actualOutputDimensions });
        return;
      } catch (fbErr) {
        console.error('FFmpeg fallback also failed:', fbErr?.message || fbErr);
      }
    }
    job.status = job.cancelled ? 'cancelled' : 'failed';
    job.error=job.cancelled?'cancelled':
      /HF_NODE_VERSION|requires Node.js/.test(e.message)?'匯出引擎需要 Node.js 22.19 或以上版本。':
      /HF_MISSING/.test(e.message)?'找不到 HyperFrames 匯出引擎。':
      /ENOSPC|No space left/.test(e.message)?'儲存空間不足，無法匯出。':
      /spawn ff(mpeg|probe) ENOENT/.test(e.message)?'找不到 FFmpeg 或 FFprobe。':
      /原生 4K 原件|的 4K 原件|4K 轉場格數/.test(e.message)?e.message:
      /hyperframes_render_exit/.test(e.message)?'HyperFrames 渲染失敗，請檢查工程及媒體。':
      /ffmpeg/.test(e.message)?'FFmpeg 編碼失敗，請檢查輸出格式及編碼器。':
      '無法讀寫工程媒體或輸出檔案。';
    broadcast('job-progress', { id: job.id, status: job.status, progress: job.progress, error: e.message });
    if (!job.cancelled) console.error('HyperFrames Render failed:', e.message);
  } finally {
    active = false;
    if (workDir) await fsp.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function exportAlterPackZip(outFile) {
  const dest = outFile || path.join(exportsDir, 'AlterCut-Course-Pack-v5.alterpack.zip');
  await fsp.mkdir(path.dirname(dest), { recursive: true });
  const stage = await fsp.mkdtemp(path.join(os.tmpdir(), 'alterpack-export-'));
  const manifest = {
    packId: 'altercut-course-pack-v5',
    name: 'Alter Cut v5 Course Pack (65 Recipes + 8 Diverse Clips + Full 320 CC0 SFX Kit)',
    version: '5.0.0',
    createdAt: new Date().toISOString(),
    showcaseMedia: showcaseMediaMeta.map((m) => m.id),
    cleanFxCount: unlocked.length,
    glPresetsCount: mofastPresets.length,
  };
  await fsp.writeFile(path.join(stage, 'alterpack.manifest.json'), JSON.stringify(manifest, null, 2));
  await fsp.cp(path.join(pub, 'showcase-media'), path.join(stage, 'showcase-media'), { recursive: true });
  if (fs.existsSync(path.join(pub, 'library-clean'))) await fsp.cp(path.join(pub, 'library-clean'), path.join(stage, 'library-clean'), { recursive: true });
  await fsp.cp(path.join(pub, 'sfx-kit'), path.join(stage, 'sfx-kit'), { recursive: true });
  if (fs.existsSync(dest)) await fsp.unlink(dest);
  await run('/usr/bin/zip', ['-q', '-r', dest, '.'], { cwd: stage, timeout: 120000 });
  await fsp.rm(stage, { recursive: true, force: true });
  return { outFile: dest, manifest };
}

async function installAlterPackZip(packFile) {
  if (!packFile || !fs.existsSync(packFile)) throw Error('missing');
  const stage = await fsp.mkdtemp(path.join(os.tmpdir(), 'alterpack-install-'));
  try {
    await run('/usr/bin/unzip', ['-q', '-o', packFile, '-d', stage], { timeout: 120000 });
    const manifestPath = path.join(stage, 'alterpack.manifest.json');
    if (!fs.existsSync(manifestPath)) throw Error('format');
    const manifest = JSON.parse(await fsp.readFile(manifestPath, 'utf8'));
    const packId = String(manifest.packId || 'course-pack').replace(/[^a-zA-Z0-9_-]/g, '-');
    const targetDir = path.join(packsDir, packId);
    await fsp.mkdir(targetDir, { recursive: true });
    await fsp.copyFile(manifestPath, path.join(targetDir, 'alterpack.manifest.json'));
    for (const sub of ['showcase-media', 'library-clean', 'sfx-kit']) {
      const sDir = path.join(stage, sub);
      if (fs.existsSync(sDir)) await fsp.cp(sDir, path.join(pub, sub), { recursive: true });
    }
    broadcast('assets-changed', { assets: listAssets() });
    broadcast('audio-changed', { ts: Date.now() });
    return { ok: true, pack: manifest, installedDir: targetDir };
  } finally {
    await fsp.rm(stage, { recursive: true, force: true }).catch(() => {});
  }
}

async function listInstalledPacks() {
  const dirs = await fsp.readdir(packsDir).catch(() => []);
  const out = [];
  for (const d of dirs) {
    const mf = path.join(packsDir, d, 'alterpack.manifest.json');
    if (fs.existsSync(mf)) { try { out.push(JSON.parse(await fsp.readFile(mf, 'utf8'))); } catch {} }
  }
  return out;
}

const safeId = (s) => /^[a-zA-Z0-9_-]{3,80}$/.test(String(s || ''));
import {makeComparison} from './src/variants.mjs';
import {placeSound} from './src/edit-geometry.mjs';
function stackAudio(project,layers){return layers.reduce((acc,l)=>{const next=placeSound(acc,l);if(!next)throw Error('range');return next},project);}
const compareDir=path.join(state,'comparisons');
const reviewDir=path.join(state,'reviews');
const reviewFile=id=>{if(!safeId(id))throw Error('missing');return path.join(reviewDir,id+'.json')};
const readReview=async id=>{const f=reviewFile(id);return normalizeReviewDoc(fs.existsSync(f)?JSON.parse(await fsp.readFile(f,'utf8')):null,id)};
const compareFile=id=>{if(!safeId(id))throw Error('missing');return path.join(compareDir,id+'.json')};
async function readProject(id) {
  if (!safeId(id)) throw Error('missing');
  const file = path.join(projectsDir, `${id}.json`);
  let localDoc = null;
  if (fs.existsSync(file)) {
    try { localDoc = JSON.parse(await fsp.readFile(file, 'utf8')); } catch {}
  }
  if (isOwnerEdition() && nasBackend.mode !== 'disabled' && !hubOnlyMode) {
    try {
      const remote = nasBackend.mode === 'direct-fs'
        ? await nasBackend.store.openProject(id)
        : await nasBackend.client.openProject(id);
      const remoteRev = Number(remote?.doc?.revision || remote?.entry?.revision || 0);
      const localRev = Number(localDoc?.revision || 0);
      if (remote?.doc && (!localDoc || remoteRev > localRev)) {
        const pulled = await nasPullProject(id);
        if (pulled) { hotCache.markOpened(id, pulled).catch(() => {}); return { ...pulled, _nasWorkspace: remote.entry?.workspaceId || '' }; }
      }
    } catch (e) {
      if (e?.code !== 'NOT_FOUND' && e?.status !== 404) {
        console.warn('[nas-sync] read check skipped:', e?.message || e);
      }
    }
  }
  if (!fs.existsSync(file)) throw Error('missing');
  return library.visible(id);
}
async function writeProject(doc,folderId,ai) {
  if (!doc || !safeId(doc.id)) throw Error('recipe');
  let prevRev = 0;
  let prevPlans = [];
  let prevDeliv = [];
  try {
    const fp = path.join(projectsDir, `${doc.id}.json`);
    if (fs.existsSync(fp)) {
      const prev = JSON.parse(await fsp.readFile(fp, 'utf8'));
      prevRev = Number(prev?.revision) || 0;
      if (Array.isArray(prev?.chatPlans)) prevPlans = prev.chatPlans;
      if (Array.isArray(prev?.deliveries)) prevDeliv = prev.deliveries;
    }
  } catch {}
  const normalized = {
    id: doc.id,
    ...(ai ? packAiEffects(ai.previous,doc.p,ai.options) : {p:doc.p || initial()}),
    notes: typeof doc.notes === 'string' ? doc.notes.slice(0, 2000) : '',
    agent: doc.agent || 'Antigravity',
    revision: prevRev + 1,
    lastEditor: doc.lastEditor || 'browser',
    ...(Array.isArray(doc.chatPlans) ? { chatPlans: doc.chatPlans.slice(0, 20) } : prevPlans.length ? { chatPlans: prevPlans } : {}),
    ...(Array.isArray(doc.deliveries) ? { deliveries: doc.deliveries.slice(0, 20) } : prevDeliv.length ? { deliveries: prevDeliv } : {}),
    updatedAt: doc.updatedAt || Date.now(),
  };
  const savedDoc = await library.save(normalized,folderId);
  if (isOwnerEdition() && nasBackend.mode !== 'disabled' && !hubOnlyMode) {
    const pushBase = doc._nasBaseRevision !== undefined ? doc._nasBaseRevision : undefined;
    nasWriteThrough(savedDoc, { baseRevision: pushBase }).then((synced) => {
      if (synced?.doc?.revision && synced.doc.revision !== savedDoc.revision) {
        library.save({ ...savedDoc, revision: synced.doc.revision, updatedAt: synced.doc.updatedAt }, folderId).catch(() => {});
      }
    }).catch((err) => console.warn('[nas-sync] push skipped:', err?.message || err));
  }
  return savedDoc;
}

async function readStyleProfiles() {
  try {
    if (!fs.existsSync(styleProfilesFile)) return [];
    const parsed = JSON.parse(await fsp.readFile(styleProfilesFile, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}
async function writeStyleProfiles(list) {
  await fsp.writeFile(styleProfilesFile, JSON.stringify((list || []).slice(0, 80), null, 2));
}

function buildInstallSkillMarkdown() {
  const mcpPath = path.join(root, 'mcp-server.mjs');
  const cliPath = path.join(root, 'bin', 'altercut.mjs');
  const skillDir = path.join(root, 'skills', 'altercut');
  const creatorSkillDir = [path.resolve(root, '..', 'skills', 'alter-creator'), path.join(root, 'skills', 'alter-creator')].find((p) => fs.existsSync(path.join(p, 'SKILL.md'))) || path.resolve(root, '..', 'skills', 'alter-creator');
  return `---
name: install-altercut-plugin
description: Automatically install, connect, and verify the local Alter Cut Studio MCP server and editing skill in your current AI coding or chat tool.
---

# Alter Cut Studio Universal Plugin & Skill Installer (v${appVersion})

Follow these exact steps cleanly inside the user's current AI environment:

1. **Register the local stdio MCP server \`altercut\`** pointing to this machine's installation:
   - Command: \`node\`
   - Args: \`["${mcpPath}"]\`
   - Env: \`{"ALTER_PORT": "${port}"}\`
   - Examples by client:
     - **Claude Code**: \`claude mcp add altercut -e ALTER_PORT=${port} -- node "${mcpPath}"\`
     - **Codex CLI (\`~/.codex/config.toml\`)**:
       \`\`\`toml
       [mcp_servers.altercut]
       command = "node"
       args = ["${mcpPath}"]
       env = { ALTER_PORT = "${port}" }
       \`\`\`
     - **Cursor / Antigravity / Claude Desktop JSON**:
       \`\`\`json
       {
         "mcpServers": {
           "altercut": {
             "command": "node",
             "args": ["${mcpPath}"],
             "env": { "ALTER_PORT": "${port}" }
           }
         }
       }
       \`\`\`

2. **Install / sync the \`altercut\` and \`alter-creator\` skills**:
   - Copy or sync \`${skillDir}\` into the agent's local skills directory (for example \`~/.codex/skills/altercut/\` or \`~/.claude/skills/altercut/\`).
   - Also copy or sync \`${creatorSkillDir}\` (video deconstruction & analysis skill at repo root \`skills/alter-creator\`) into \`~/.codex/skills/alter-creator/\` or \`~/.claude/skills/alter-creator/\`.
   - CLI executable is also available at \`node "${cliPath}"\`.

3. **Verify live connection**:
   - Call \`altercut_get_studio_state\` (or check \`http://127.0.0.1:${port}/api/status\`) and confirm version \`${appVersion}\`.

4. **Fast Decision & Scoring Engine (\`altercut_decision_status\`, \`altercut_score_clips\`, \`altercut_audit_timeline\`, \`altercut_decide\`)**:
   - Check \`decisionEngine\` returned by \`altercut_get_studio_state\` to see which fast decision backend is configured (${isOwnerEdition() ? '`gemini-decision-2`, `jev`, `custom`, or `local`' : '`gemini-decision-2`, `custom`, or `local`'}).
   - Always pass multi-dimensional weighted criteria (never single vague questions!) via these tools to rank clips, audit first-3-second hooks / caption occlusion, and select filters/transitions in ~150ms before editing.

5. **Default collaboration workflow**:
   - Open \`http://127.0.0.1:${port}/\` in the AI tool's **built-in/side browser** (never steal focus with external OS \`open\` unless explicitly asked).
   - Post a concise numbered plan via \`altercut_propose_edit_plan\`, pass \`baseRevision\` to \`altercut_update_timeline\` so browser manual edits always win, use \`altercut_auto_captions\`, \`altercut_clip_action\` (\`freeze\` / \`reverse\` / \`flip_h\`), and \`altercut_auto_duck_bgm\` for 1-call execution, and after edits leave a timecode receipt card in chat via \`altercut_deliver_revision_card\`.

6. **Codex / OpenAI Sound Automatic Bespoke SFX Vault & Frame-Accurate Beat-Sync (\`altercut_plan_sound_cues\`, \`altercut_catalog_custom_sound\`)**:
   - When running inside **Codex / ChatGPT** (or any model/workspace with native **OpenAI Sound** text-to-audio generation), **automatically elevate every video edit** without waiting for the user to ask for SFX:
     1. Call \`altercut_plan_sound_cues\` to inspect timeline cuts, transitions, and visual FX layers, checking the user's local **Custom SFX Vault (\`專屬音效庫\`)** first.
     2. For key visual hooks, brand reveals, transitions, UI interactions, ambience, or ASMR foley lacking a bespoke match, invoke native **OpenAI Sound** to generate stereo audio across the 5 creator categories (\`commercial-luxury\`, \`transition-sfx\`, \`tech-ui\`, \`cinema-ambience\`, \`asmr-foley\`), then call \`altercut_catalog_custom_sound\` to auto-name, categorize, measure exact acoustic transient peak (\`sync.at\`), permanently archive into their Custom SFX Vault, place frame-accurately onto the timeline, and balance levels with \`altercut_auto_duck_bgm\`.
     3. *(If running in an environment without native OpenAI Sound, fall back cleanly to \`altercut_search_audio\` + \`altercut_earshot_synth\` + \`altercut_openverse_download\`.)*
     4. **Always proactively highlight this to the user** in your delivery summary: tell them you detected Codex and used **OpenAI Sound** to craft copyright-free bespoke stereo SFX, list the exact frame-synced timestamps & ducking mix, and note how many new sounds were permanently added to their growing personal SFX Vault for future edits.
`;
}

function buildMcpLandingHtml(req) {
  const proto = String(req?.headers?.['x-forwarded-proto'] || 'http').split(',')[0].trim() || 'http';
  const reqHost = String(req?.headers?.host || `127.0.0.1:${port}`).trim();
  const safeHost = reqHost.replace(/[^a-zA-Z0-9.:\[\]-]/g, '') || `127.0.0.1:${port}`;
  const skillUrl = `${proto}://${safeHost}/mcp/install/SKILL.md`;
  const promptText = `請下載並閱讀 ${skillUrl} ，按步驟自動安裝並接駁 Alter Cut Studio 剪片插件與技能，完成後回覆我準備好剪片。`;
  return `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Alter Cut Studio MCP · 1-Click AI Connection</title>
<style>
  :root { color-scheme: light dark; --bg: #f8fafc; --card: #ffffff; --ink: #0f172a; --muted: #475569; --line: #e2e8f0; --acc: #4f46e5; --acc-soft: rgba(79,70,229,0.1); }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #0b0d14; --card: #121622; --ink: #f8fafc; --muted: #94a3b8; --line: #23293a; --acc: #6366f1; --acc-soft: rgba(99,102,241,0.16); }
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif; background: var(--bg); color: var(--ink); min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; }
  .wrap { width: min(760px, 100%); background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 28px; box-shadow: 0 18px 48px rgba(15,23,42,0.08); }
  .eyebrow { display: inline-flex; padding: 4px 10px; border-radius: 999px; background: var(--acc-soft); color: var(--acc); font-size: 12px; font-weight: 700; margin-bottom: 12px; }
  h1 { margin: 0 0 8px; font-size: 24px; line-height: 1.25; }
  p { margin: 0 0 18px; color: var(--muted); font-size: 14px; line-height: 1.55; }
  .pill { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--acc); background: var(--bg); margin-bottom: 18px; }
  .pill code { flex: 1; font-size: 13px; line-height: 1.5; overflow-wrap: break-word; word-break: normal; }
  .btn { min-height: 44px; height: 44px; padding: 0 16px; border-radius: 9px; border: 0; background: var(--acc); color: #fff; font-weight: 600; font-size: 13px; cursor: pointer; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  @media (max-width: 640px) { body { padding: 14px; } .wrap { padding: 18px; } .pill { flex-direction: column; align-items: stretch; } .btn { width: 100%; } .grid { grid-template-columns: minmax(0, 1fr); } }
  .box { padding: 12px; border-radius: 10px; border: 1px solid var(--line); font-size: 12.5px; }
  .box b { display: block; margin-bottom: 4px; font-size: 13px; }
  .foot { margin-top: 18px; display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--muted); flex-wrap: wrap; gap: 8px; }
  a { color: var(--acc); text-decoration: none; font-weight: 600; }
</style>
</head>
<body>
  <main class="wrap">
    <span class="eyebrow">Alter Cut Studio v${appVersion} · Local MCP + HyperFrames</span>
    <h1>一句話安裝 Alter Cut 剪片插件到任何 AI 工具</h1>
    <p>完全本地運行，零美國地區限制、零雲端上載等待、零積分消耗。複製下面指令貼入 Antigravity、Codex、Claude Code、Cursor 或 Gemini CLI 即可自動完成安裝與雙向剪輯。</p>
    <div class="pill">
      <code id="mcpPrompt">${promptText.replace(/</g, '&lt;')}</code>
      <button class="btn" id="copyBtn" type="button">複製指令</button>
    </div>
    <div class="grid">
      <div class="box"><b>聊天室方案規劃</b>編輯前生成結構化提案卡片，直接喺對話框討論修改。</div>
      <div class="box"><b>瀏覽器改動永遠優先</b>AI 修改前自動核對版本號，絕不覆蓋人手微調。</div>
      <div class="box"><b>對話內時間碼回條</b>每次輸出附預覽條圖與跳轉秒數表。</div>
      <div class="box"><b>可重複使用 IP 風格</b>一鍵儲存角色/品牌調色與字幕風格供下條片套用。</div>
    </div>
    <div class="foot">
      <span><a href="/mcp/install/SKILL.md">檢視 SKILL.md 原始規格</a> · <a href="/">返回剪片工作台</a></span>
      <span id="mcpHostBadge">${safeHost} · v${appVersion}</span>
    </div>
  </main>
  <script>
    (function () {
      try {
        var liveSkill = window.location.origin + '/mcp/install/SKILL.md';
        var el = document.getElementById('mcpPrompt');
        if (el) el.textContent = el.textContent.replace(/https?:\\/\\/[^\\s]+\\/mcp\\/install\\/SKILL\\.md/, liveSkill);
        var b = document.getElementById('mcpHostBadge');
        if (b) b.textContent = window.location.host + ' · v${appVersion}';
      } catch (e) {}
    })();
    document.getElementById('copyBtn').onclick = async function () {
      try {
        await navigator.clipboard.writeText(document.getElementById('mcpPrompt').textContent);
        this.textContent = '已複製';
      } catch {}
    };
  </script>
</body>
</html>`;
}
async function listAllProjects() {
  const files = await fsp.readdir(projectsDir);
  const byId = new Map();
  for (const f of files) {
    if (!f.endsWith('.json')||library.hidden(f.slice(0,-5))) continue;
    try {
      const d = JSON.parse(await fsp.readFile(path.join(projectsDir, f), 'utf8'));
      if (d?.id) byId.set(d.id, d);
    } catch {}
  }
  if (isOwnerEdition() && nasBackend.mode !== 'disabled' && !hubOnlyMode) {
    try {
      const filter = nasViewAllCfg ? {} : { workspaceId: nasWorkspaceCfg };
      const remoteList = nasBackend.mode === 'direct-fs'
        ? await nasBackend.store.listProjects(filter)
        : await nasBackend.client.listProjects(filter);
      const remoteIds = new Set((remoteList?.projects || []).map((x) => x.projectId));
      if (nasViewAllCfg && remoteIds.size > 0) { for (const k of [...byId.keys()]) { if (!remoteIds.has(k)) byId.delete(k); } }
      for (const e of (remoteList?.projects || [])) {
        const id = e?.projectId;
        if (!id || library.hidden(id)) continue;
        const loc = byId.get(id);
        const mediaIds = Object.keys(e.mediaShas || {});
        const isCached = mediaIds.length === 0 || mediaIds.every((mid) => fs.existsSync(path.join(imports, `${mid}${e.mediaShas[mid]?.ext || '.mp4'}`)));
        const baseObj = loc || { id, p: { name: e.name || id, size: e.size || 'tall', clips: [], layers: [], captionCues: [] } };
        byId.set(id, {
          ...baseObj,
          id,
          p: { ...(baseObj.p || {}), name: e.name || baseObj.p?.name || id, size: e.size || baseObj.p?.size || 'tall' },
          revision: Math.max(Number(e.revision || 1), Number(loc?.revision || 0)),
          updatedAt: Number(e.updatedAt || loc?.updatedAt || Date.now()),
          lastEditor: e.lastEditor || loc?.lastEditor || 'nas',
          _nasWorkspace: e.workspaceId || '',
          _nasRemoteStub: !loc,
          _hasPreview: Boolean(e.hasPreview || fs.existsSync(path.join(state, 'previews', `${id}.jpg`))),
          _durationSec: Number(e.durationSec || 0),
          _clipCount: Number(e.clipCount ?? (loc?.p?.clips?.length || 0)),
          _layerCount: Number(e.layerCount ?? (loc?.p?.layers?.length || 0)),
          _cueCount: Number(e.cueCount ?? (loc?.p?.captionCues?.length || 0)),
          _isCachedLocally: isCached,
        });
        if (false) {
          byId.set(id, {
            ...(loc || { id, p: { name: e.name || id, size: e.size || 'tall', clips: [], layers: [], captionCues: [] } }),
            id,
            p: { ...(loc?.p || {}), name: e.name || loc?.p?.name || id, size: e.size || loc?.p?.size || 'tall' },
            revision: Number(e.revision || loc?.revision || 1),
            updatedAt: Number(e.updatedAt || loc?.updatedAt || Date.now()),
            lastEditor: e.lastEditor || loc?.lastEditor || 'nas',
            _nasWorkspace: e.workspaceId || '',
            _nasRemoteStub: !loc,
          });
        }
      }
    } catch (err) {
      console.warn('[nas-sync] list merge skipped:', err?.message || err);
    }
  }
  const items = [...byId.values()];
  return items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

// Serve the project list and native library while mounted packs are checked.
// Never validate a project referencing pack assets against a partial catalog.
const personalReady=readPersonalAsync().then(items=>{
  personal=items;
  for(const a of personal.filter(x=>x.kind!=='sound'&&x.kind!=='lut'))assets.set(a.id,{id:a.id,name:a.name,personalKind:a.kind,role:'personal',duration:a.duration,width:a.width,height:a.height,audio:a.audio,file:path.join(personalRoot,a.file)});
}).catch(err=>{console.error('個人素材清單無法讀取',err.code||err.name);return err});
const packsReady=personalReady.then(()=>effectShelf.restart()).then(()=>shelf.restart()).then(()=>{
  registerExtras();
  loadingPacks=false;
  broadcast('assets-changed',{assets:listAssets()});
}).catch(err=>{
  loadingPacks=false;
  console.error('素材包目錄讀取失敗',err.code||err.name);
  return err;
});
const liveTheatre = createLiveTheatre({ stateDir: state, readProject, writeProject, checked, broadcast, json });
// Screen-recording toolkit routes (/api/screen-kit/*, /screen-kit-files/*).
const screenKit = createScreenKitRoutes({ state, assets, readProject, writeProject, checked, broadcast, json, body, audioDir, initial, ingest: (stream, name) => ingest(stream, name) });
const server = http.createServer(async (req, res) => {
  try {
    if (!hubOnlyMode && !isTrustedRemoteIp(req.socket?.remoteAddress)) {
      res.writeHead(403).end(); return;
    }
    let hostName = '';
    try { hostName = new URL(`http://${req.headers.host || ''}`).hostname; } catch {}
    if (!isTrustedHostName(hostName)) {
      res.writeHead(403).end(); return;
    }
    const origin = req.headers.origin;
    const isMcpLocal = !origin && req.headers['x-alter-local-client'] === 'mcp';
    const secFetchSite = String(req.headers['sec-fetch-site'] || '');
    if ((origin && !isTrustedOrigin(origin)) || (secFetchSite === 'cross-site' && !(req.headers.referer && isTrustedOrigin(req.headers.referer)))) {
      res.writeHead(403).end(); return;
    }
    if (origin && isTrustedOrigin(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
    const sameHostTrusted = isTrustedOrigin(origin) || (!origin && (!secFetchSite || secFetchSite === 'same-origin' || secFetchSite === 'none'));
    if (req.url === '/altercut-hub') req.url = '/';
    else if (req.url.startsWith('/altercut-hub/')) req.url = req.url.slice('/altercut-hub'.length);
    const u = new URL(req.url, base);
    const r = u.pathname;
    if (req.method === 'GET' && r === '/api/health') {
      json(res, { ok: true, mode: hubOnlyMode ? 'nas-hub' : 'studio', version: appVersion, edition: EDITION, storageBackend: nasBackend.mode });
      return;
    }
    if (!hubOnlyMode && r === '/showcase' && (req.method === 'GET' || req.method === 'HEAD')) {
      fileResponse(req, res, path.join(pub, 'showcase.html')); return;
    }
    if (!hubOnlyMode && r === '/api/owner-catalogs' && req.method === 'GET') { json(res, { ok: true, items: [] }); return; }
    if (!hubOnlyMode && r === '/api/broll/catalog' && req.method === 'GET') {
      let catData = { ok: true, total: 0, verticalCount: 0, horizontalCount: 0, categories: [], items: [] };
      try { catData = JSON.parse(fs.readFileSync(path.join(root, 'data', 'broll-catalog.json'), 'utf8')); } catch {}
      const qp = u.searchParams;
      const category = qp.get('category') || 'all';
      const aspect = qp.get('aspect') || 'all';
      const lang = qp.get('lang') === 'en' ? 'en' : 'zh';
      const q = String(qp.get('q') || '').trim().toLowerCase();
      const limit = Math.max(1, Math.min(300, Number(qp.get('limit') || 120)));
      const offset = Math.max(0, Number(qp.get('offset') || 0));
      let filtered = catData.items || [];
      if (category !== 'all') filtered = filtered.filter((x) => x.category === category);
      if (aspect === 'vertical') filtered = filtered.filter((x) => x.orientation === 'vertical' || x.aspect === '9:16');
      if (aspect === 'horizontal') filtered = filtered.filter((x) => x.orientation !== 'vertical' && x.aspect !== '9:16');
      if (q) filtered = searchList(filtered, q, (x) => ({ title: lang === 'en' ? x.nameEn : x.nameZh, text: `${x.id} ${x.nameZh} ${x.nameEn} ${x.filenameZh} ${x.filenameEn} ${x.categoryZh} ${x.categoryEn}` }));
      const slice = filtered.slice(offset, offset + limit).map((x) => ({
        ...x,
        displayName: lang === 'en' ? x.nameEn : x.nameZh,
        displayFilename: lang === 'en' ? x.filenameEn : x.filenameZh,
      }));
      json(res, {
        ok: true,
        total: catData.total || 0,
        verticalCount: catData.verticalCount || 0,
        horizontalCount: catData.horizontalCount || 0,
        licenseSummary: catData.licenseSummary || '',
        categories: catData.categories || [],
        filteredTotal: filtered.length,
        lang,
        items: slice,
      });
      return;
    }
    if (!hubOnlyMode && r === '/api/broll/import' && req.method === 'POST') {
      const b = await body(req);
      const clipId = String(b?.clipId || '').trim();
      const lang = b?.lang === 'en' ? 'en' : 'zh';
      let catData = { items: [] };
      try { catData = JSON.parse(fs.readFileSync(path.join(root, 'data', 'broll-catalog.json'), 'utf8')); } catch {}
      const clip = (catData.items || []).find((x) => x.id === clipId);
      if (!clip) { json(res, { ok: false, error: '找不到指定的 B-Roll 素材。' }, 404); return; }
      const filename = lang === 'en' ? clip.filenameEn : clip.filenameZh;
      const dlUrl = clip.downloadUrl || clip.previewUrl;
      const resp = await fetch(dlUrl, { headers: { 'User-Agent': 'Mozilla/5.0 AlterCutStudio/6.9.0' }, signal: AbortSignal.timeout(45000) });
      if (!resp.ok) { json(res, { ok: false, error: `下載失敗 (HTTP ${resp.status})` }, 502); return; }
      const buf = Buffer.from(await resp.arrayBuffer());
      const id = crypto.randomUUID();
      const dst = path.join(imports, `${id}.mp4`);
      fs.mkdirSync(imports, { recursive: true });
      await fsp.writeFile(dst, buf);
      let metaInfo = { duration: 6, width: clip.aspect === '9:16' ? 720 : 1280, height: clip.aspect === '9:16' ? 1280 : 720 };
      try { metaInfo = { ...metaInfo, ...(await probe(dst)) }; } catch {}
      const entry = {
        id,
        name: filename,
        folder: lang === 'en' ? 'B-Roll Stock' : 'B-Roll 素材庫',
        source: 'broll-stock',
        brollId: clip.id,
        license: clip.license,
        ...metaInfo,
      };
      try {
        await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-ss', '0.3', '-i', dst, '-frames:v', '1', '-vf', 'scale=360:-2', '-q:v', '4', path.join(imports, `${id}.jpg`)], { timeout: 25000 });
        if (fs.existsSync(path.join(imports, `${id}.jpg`))) entry.poster = `/media/${id}.jpg`;
      } catch {}
      await fsp.writeFile(path.join(imports, `${id}.json`), JSON.stringify(entry));
      assets.set(id, { ...entry, file: dst });
      const result = { ...entry, url: urlOf(id) };
      broadcast('assets-changed', { id });
      json(res, { ok: true, mediaId: id, filename, media: result });
      return;
    }
    if (!hubOnlyMode && r === '/api/showcase/catalog' && req.method === 'GET') {
      const packsData = shelf.list('');
      const { acComponents } = await import('./src/ac-components.mjs').catch(() => ({ acComponents: [] }));
      const audioCat = await loadAudioCatalog(root, audioDir).catch(() => []);
      let weeklyMeta = { drops: [] };
      try { weeklyMeta = JSON.parse(fs.readFileSync(path.join(root, 'data', 'weekly-drops.json'), 'utf8')); } catch {}
      const sfxByCat = {};
      for (const a of audioCat) { const c = a.category || 'general'; sfxByCat[c] = (sfxByCat[c] || 0) + 1; }
      const thumbDir = path.join(pub, 'showcase-thumbs');
      const thumbOf = (id) => fs.existsSync(path.join(thumbDir, `${id}.jpg`)) ? `/showcase-thumbs/${id}.jpg` : '';
      const videoOf = (id) => fs.existsSync(path.join(thumbDir, `${id}.mp4`)) ? `/showcase-thumbs/${id}.mp4` : '';
      const gifOf = (id) => fs.existsSync(path.join(thumbDir, `${id}.gif`)) ? `/showcase-thumbs/${id}.gif` : '';
      const fxRaw = [];
      for (const [id, labels] of Object.entries(cleanFxLabels || {})) {
        const hasFxJpg = fs.existsSync(path.join(cardPreviewDir, `fx-${id}.jpg`));
        const hasFxMp4 = fs.existsSync(path.join(cardPreviewDir, `fx-${id}.mp4`));
        const prevVid = fs.existsSync(path.join(cardPreviewDir, `${id}.mp4`));
        const prevJpg = fs.existsSync(path.join(cardPreviewDir, `${id}.jpg`));
        const customFxThumb = thumbOf(`fx-${id}`);
        fxRaw.push({
          id,
          title: Array.isArray(labels) ? labels[0] : String(labels),
          titleEn: Array.isArray(labels) ? (labels[1] || '') : '',
          category: 'effects',
          aspect: '9 / 16',
          source: 'builtin',
          posterUrl: customFxThumb || (hasFxJpg ? `/card-preview/fx-${id}.jpg` : (prevJpg ? `/presets/${id}.jpg` : (fs.existsSync(path.join(pub, 'library-clean', `${id}.jpg`)) ? `/library-clean/${id}.jpg` : ''))),
          previewUrl: hasFxMp4 ? `/card-preview/fx-${id}.mp4` : (prevVid ? `/presets/${id}.mp4` : (fs.existsSync(path.join(pub, 'library-clean', `${id}.mp4`)) ? `/library-clean/${id}.mp4` : '')),
        });
      }
      const fxItems = sortNewestFirst(mergeWeeklyDropMeta(assignCatalogCodes(fxRaw, 'FX'), weeklyMeta));
      const tplItems = sortNewestFirst(mergeWeeklyDropMeta(assignCatalogCodes((mofastPresets || []).map((g) => {
        const isIgText = String(g.id).startsWith('tm-') || String(g.id).startsWith('ind-');
        const isIgCam = String(g.id).startsWith('cam-');
        const isCutout = String(g.id).startsWith('cutout-');
        const cat = isIgText ? 'ig-text' : isIgCam ? 'ig-camera' : isCutout ? 'cutout' : 'templates';
        const customThumb = thumbOf(g.id);
        const customVideo = videoOf(g.id);
        const hasMoJpg = fs.existsSync(path.join(cardPreviewDir, `mofast-${g.id}.jpg`));
        const hasMoMp4 = fs.existsSync(path.join(cardPreviewDir, `mofast-${g.id}.mp4`));
        return {
          id: g.id,
          title: (Array.isArray(g.labels) ? g.labels[0] : (Array.isArray(g.label) ? g.label[0] : g.label)) || g.name || g.id,
          titleEn: (Array.isArray(g.labels) ? g.labels[1] : (Array.isArray(g.label) ? g.label[1] : '')) || g.nameEn || '',
          group: g.scenarioZh || g.category || g.group || 'template',
          scenario: g.scenario || '',
          scenarioZh: g.scenarioZh || '',
          scenarioEn: g.scenarioEn || '',
          fontKey: g.fontKey || '',
          slots: g.slots || 0,
          category: cat,
          aspect: '9 / 16',
          isNew: Boolean(g.isNew),
          releaseWeek: g.releaseWeek || '',
          source: 'builtin',
          posterUrl: customThumb || (hasMoJpg ? `/card-preview/mofast-${g.id}.jpg` : (fs.existsSync(path.join(cardPreviewDir, `${g.id}.jpg`)) ? `/presets/${g.id}.jpg` : '')),
          previewUrl: customVideo || (hasMoMp4 ? `/card-preview/mofast-${g.id}.mp4` : (fs.existsSync(path.join(cardPreviewDir, `${g.id}.mp4`)) ? `/presets/${g.id}.mp4` : '')),
        };
      }), 'TMPL'), weeklyMeta));
      const filterItems = sortNewestFirst(mergeWeeklyDropMeta(assignCatalogCodes((igFilters || []).map((f) => ({
        id: f.id,
        title: (Array.isArray(f.labels) ? f.labels[0] : (Array.isArray(f.label) ? f.label[0] : f.label)) || f.name || f.id,
        titleEn: (Array.isArray(f.labels) ? f.labels[1] : (Array.isArray(f.label) ? f.label[1] : '')) || '',
        css: f.css || f.filter || '',
        group: f.group || 'color',
        category: 'filters',
        aspect: '9 / 16',
        posterUrl: thumbOf(`flt-${f.id}`),
        source: 'builtin',
      })), 'FLT'), weeklyMeta));
      const transitionItems = sortNewestFirst(mergeWeeklyDropMeta(assignCatalogCodes((igTransitions || []).map((tr) => ({
        id: tr.id,
        title: (Array.isArray(tr.labels) ? tr.labels[0] : (Array.isArray(tr.label) ? tr.label[0] : tr.label)) || tr.name || tr.id,
        titleEn: (Array.isArray(tr.labels) ? tr.labels[1] : (Array.isArray(tr.label) ? tr.label[1] : '')) || '',
        kind: tr.kind || tr.mode || 'wipe',
        duration: tr.duration || 0.45,
        category: 'transitions',
        aspect: '16 / 9',
        posterUrl: thumbOf(`tr-${tr.id}`),
        source: 'builtin',
      })), 'TR'), weeklyMeta));
      const fontItems = assignCatalogCodes(fontMeta.map((fm) => ({ ...fm, title: fm.label, category: 'fonts', url: `/type/${fm.file}` })), 'FONT');
      const stickerItems = sortNewestFirst(assignCatalogCodes((STICKER_SVG_PRESETS || []).map((st) => ({
        id: st.id,
        title: st.labels?.[0] || st.id,
        titleEn: st.labels?.[1] || st.id,
        group: st.group || 'sticker',
        groupZh: st.groupZh || '動態貼圖',
        groupEn: st.groupEn || 'Sticker',
        category: 'stickers',
        mediaKind: 'svg',
        aspect: '1 / 1',
        duration: st.dur || 2.4,
        isNew: true,
        releaseWeek: st.releaseWeek || '2026-W52',
        posterUrl: thumbOf(st.id),
        previewUrl: videoOf(st.id),
        source: 'builtin',
      })), 'STK'));
      const gifItems = sortNewestFirst(assignCatalogCodes((GIF_MOTION_PRESETS || []).map((gf) => ({
        id: gf.id,
        title: gf.labels?.[0] || gf.id,
        titleEn: gf.labels?.[1] || gf.id,
        group: gf.group || 'gif-burst',
        groupZh: gf.groupZh || '動態 GIF',
        groupEn: gf.groupEn || 'Animated GIF',
        category: 'gifs',
        mediaKind: 'gif',
        aspect: '1 / 1',
        duration: gf.dur || 2.2,
        isNew: true,
        releaseWeek: gf.releaseWeek || '2026-W52',
        posterUrl: thumbOf(gf.id) || gifOf(gf.id),
        gifUrl: gifOf(gf.id),
        previewUrl: gifOf(gf.id) || videoOf(gf.id),
        source: 'builtin',
      })), 'GIF'));
      let brandItems = [];
      if (isOwnerEdition()) {
        try {
          const bd = await brands.read();
          brandItems = (bd?.brands || []).map((b, i) => ({ id: b.id || `brand-${i}`, code: `BRD-${String(i+1).padStart(2,'0')}`, title: b.name || b.id, category: 'brands', palette: b.palette || [], colors: b.colors || [], font: b.font || '', tagline: b.tagline || b.description || '' }));
        } catch {}
      }
      const weeklyItems = [...tplItems, ...fxItems, ...filterItems, ...transitionItems].filter((x) => isRecentItem(x));
      const packItems = [];
      const packList = (packsData?.packs || []).map((pk) => {
        const items = pk.items || [];
        for (const it of items) {
          const isOwned = it.family || it.kind === 'sound';
          packItems.push({
            id: it.id,
            title: it.name || it.id,
            kind: it.kind || 'asset',
            packId: `${pk.id}@${pk.version}`,
            packName: pk.name || pk.id,
            category: it.category || pk.categories?.[0]?.id || 'pack',
            duration: it.duration || 0,
            posterUrl: isOwned ? (ownedKeys.has(it.id) ? `/extra/${it.id}/poster` : '') : `/extra/${it.id}/poster`,
            previewUrl: isOwned ? (ownedKeys.has(it.id) ? `/extra/${it.id}/preview` : '') : `/extra/${it.id}/preview`,
            assetUrl: `/extra/${it.id}/asset`,
          });
        }
        return { key: `${pk.id}@${pk.version}`, id: pk.id, version: pk.version, name: pk.name, count: items.length, categories: pk.categories || [] };
      });
      let brollCatalog = { total: 0, verticalCount: 0, horizontalCount: 0, categories: [], items: [] };
      try { brollCatalog = JSON.parse(fs.readFileSync(path.join(root, 'data', 'broll-catalog.json'), 'utf8')); } catch {}
      const igTextItems = tplItems.filter((x) => x.category === 'ig-text');
      const igCamItems = tplItems.filter((x) => x.category === 'ig-camera');
      const cutoutItems = tplItems.filter((x) => x.category === 'cutout');
      const coreTplItems = tplItems.filter((x) => x.category === 'templates');
      const weeklyItemsAll = [...igTextItems, ...igCamItems, ...cutoutItems, ...gifItems, ...stickerItems, ...coreTplItems, ...fxItems, ...filterItems, ...transitionItems].filter((x) => isRecentItem(x));
      json(res, {
        ok: true,
        version: appVersion,
        updatedAt: Date.now(),
        counts: {
          effects: fxItems.length,
          templates: coreTplItems.length,
          igText: igTextItems.length,
          igCamera: igCamItems.length,
          cutout: cutoutItems.length,
          stickers: stickerItems.length,
          gifs: gifItems.length,
          broll: brollCatalog.total || 0,
          filters: filterItems.length,
          transitions: transitionItems.length,
          packs: packList.length,
          packAssets: packItems.length,
          sfx: audioCat.length,
          fonts: fontItems.length,
          weekly: weeklyItemsAll.length,
          brands: brandItems.length,
        },
        generator: 'Alter Cut Studio (alter.ai)',
        weeklyDrops: weeklyMeta?.drops || [],
        weekly: weeklyItemsAll,
        effects: fxItems,
        templates: coreTplItems,
        igText: igTextItems,
        igCamera: igCamItems,
        cutout: cutoutItems,
        stickers: stickerItems,
        gifs: gifItems,
        brollSummary: { total: brollCatalog.total || 0, verticalCount: brollCatalog.verticalCount || 0, horizontalCount: brollCatalog.horizontalCount || 0, categories: brollCatalog.categories || [] },
        broll: (brollCatalog.items || []).slice(0, 120),
        filters: filterItems,
        transitions: transitionItems,
        fonts: fontItems,
        packs: packList,
        packAssets: packItems,
        brands: brandItems,
        sfxCategories: sfxByCat,
        components: Array.isArray(acComponents) ? acComponents.length : 0,
        note: isOwnerEdition() ? 'Owner 完整展示館（含所有素材包與品牌庫）；與 Alter Cut Studio 即時同步。' : 'Alter Cut Studio 預覽展示館 · @alter.ai',
      }); return;
    }
    if (!hubOnlyMode && r === '/api/stickers/catalog' && req.method === 'GET') {
      const thumbDir = path.join(pub, 'showcase-thumbs');
      const thumbOf = (id) => fs.existsSync(path.join(thumbDir, `${id}.jpg`)) ? `/showcase-thumbs/${id}.jpg` : '';
      const videoOf = (id) => fs.existsSync(path.join(thumbDir, `${id}.mp4`)) ? `/showcase-thumbs/${id}.mp4` : '';
      const gifOf = (id) => fs.existsSync(path.join(thumbDir, `${id}.gif`)) ? `/showcase-thumbs/${id}.gif` : '';
      const stickers = assignCatalogCodes((STICKER_SVG_PRESETS || []).map((st) => ({
        id: st.id, title: st.labels?.[0] || st.id, titleEn: st.labels?.[1] || st.id, labels: st.labels,
        group: st.group, groupZh: st.groupZh, groupEn: st.groupEn, groupLabels: st.groupLabels, mediaKind: 'svg', duration: st.dur || 2.4,
        posterUrl: thumbOf(st.id), previewUrl: videoOf(st.id),
      })), 'STK');
      const gifs = assignCatalogCodes((GIF_MOTION_PRESETS || []).map((gf) => ({
        id: gf.id, title: gf.labels?.[0] || gf.id, titleEn: gf.labels?.[1] || gf.id, labels: gf.labels,
        group: gf.group, groupZh: gf.groupZh, groupEn: gf.groupEn, groupLabels: gf.groupLabels, mediaKind: 'gif', duration: gf.dur || 2.2,
        posterUrl: thumbOf(gf.id) || gifOf(gf.id), gifUrl: gifOf(gf.id), previewUrl: gifOf(gf.id) || videoOf(gf.id),
      })), 'GIF');
      const cntBy = (arr, g) => arr.filter((x) => x.group === g).length;
      const categories = [
        ...(GIF_CATEGORIES || []).map(([id, nameZh, nameEn, nameKo, nameJa]) => ({ id, nameZh, nameEn, names: [nameZh, nameEn, nameKo, nameJa], mediaKind: 'gif', count: cntBy(gifs, id) })),
        ...(STICKER_CATEGORIES || []).map(([id, nameZh, nameEn, nameKo, nameJa]) => ({ id, nameZh, nameEn, names: [nameZh, nameEn, nameKo, nameJa], mediaKind: 'svg', count: cntBy(stickers, id) })),
      ];
      json(res, {
        ok: true,
        counts: { stickers: stickers.length, gifs: gifs.length, total: stickers.length + gifs.length },
        categories,
        stickers,
        gifs,
      }); return;
    }
    if (!hubOnlyMode && r === '/api/cache/status' && req.method === 'GET') {
      json(res, await hotCache.getStatus()); return;
    }
    if (!hubOnlyMode && r === '/api/cache/settings' && req.method === 'POST') {
      const data = await body(req, 64 * 1024);
      json(res, await hotCache.updateSettings(data)); return;
    }
    if (!hubOnlyMode && r === '/api/cache/slim' && req.method === 'POST') {
      const data = await body(req, 64 * 1024).catch(() => ({}));
      json(res, await hotCache.slimCache(data)); return;
    }
    const mCachePrep = !hubOnlyMode && req.method === 'POST' && /^\/api\/cache\/prepare\/([a-zA-Z0-9_-]{3,80})$/.exec(r);
    if (mCachePrep) {
      const out = await hotCache.prepareProject(mCachePrep[1], { assetsMap: assets });
      json(res, { ok: true, projectId: mCachePrep[1], alreadyCached: out.alreadyCached, downloadedFiles: out.downloadedFiles, downloadedBytes: out.downloadedBytes }); return;
    }
    const mProjPrev = !hubOnlyMode && (req.method === 'GET' || req.method === 'HEAD') && /^\/api\/projects\/([a-zA-Z0-9_-]{3,80})\/(poster\.jpg|preview\.mp4)$/.exec(r);
    if (mProjPrev) {
      const pid = mProjPrev[1], kind = mProjPrev[2], ext = kind === 'poster.jpg' ? '.jpg' : '.mp4';
      const localPrev = path.join(state, 'previews', `${pid}${ext}`);
      if (fs.existsSync(localPrev)) { fileResponse(req, res, localPrev); return; }
      if (isOwnerEdition() && nasBackend.mode === 'direct-fs') {
        try {
          const info = await nasBackend.store.openProject(pid);
          const fp = path.join(nasBackend.store.workspaceDir(info.entry.workspaceId), 'previews', `${pid}${ext}`);
          if (fs.existsSync(fp)) { fileResponse(req, res, fp); return; }
        } catch {}
      } else if (isOwnerEdition() && nasBackend.mode === 'hub-http') {
        try {
          const r2 = await fetch(`${nasBackend.client.baseUrl}/api/nas/projects/${encodeURIComponent(pid)}/previews/${kind}`, {
            headers: nasBackend.client.token ? { Authorization: `Bearer ${nasBackend.client.token}` } : {},
            signal: AbortSignal.timeout(15000),
          });
          if (r2.ok) {
            const buf = Buffer.from(await r2.arrayBuffer());
            await fsp.mkdir(path.dirname(localPrev), { recursive: true });
            await fsp.writeFile(localPrev, buf);
            res.writeHead(200, { 'Content-Type': kind === 'poster.jpg' ? 'image/jpeg' : 'video/mp4', 'Content-Length': buf.length, 'Cache-Control': 'public, max-age=300' });
            if (req.method === 'HEAD') res.end(); else res.end(buf);
            return;
          }
        } catch {}
      }
      res.writeHead(404).end(); return;
    }
    if (hubOnlyMode && !r.startsWith('/api/nas/')) {
      json(res, { ok: false, error: 'HUB_ONLY_MODE' }, 403);
      return;
    }
    if(r==='/api/brand-library'){
      const local=['::1','::ffff:127.0.0.1','127.0.0.1'].includes(req.socket.remoteAddress);
      if(!local||!['localhost','127.0.0.1','[::1]'].includes(hostName)||
        (origin&&new URL(origin).host!==req.headers.host)||(!isMcpLocal&&secFetchSite!=='same-origin'&&!origin)){
        if(req.method==='GET'){
          res.setHeader('x-alter-brand-library','unavailable');
          return json(res,{ok:true,available:false,brands:[],items:[],revision:0});
        }
        return json(res,{error:'品牌庫只在本機工作台開放'},403);
      }
      try{
        if(req.method==='GET')return json(res,await brands.read());
        if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return json(res,{error:'需要 JSON'},400);
        const db=await brands.write(await body(req,1024*1024));
        broadcast('brands-changed',{revision:db.revision});
        return json(res,db);
      }catch(e){return json(res,{error:e.code?'品牌庫未能存取':e.message},400)}
    }
    if(req.method==='GET'&&r==='/api/startup'){
      json(res,{assets:listAssets(),loadingPacks,effects:enabled(),mcpPath:path.join(root,'mcp-server.mjs')});return;
    }
    if(r.startsWith('/personal/')||r.startsWith('/api/personal')){
      if(await personalReady){json(res,{error:'personal_media_unavailable'},503);return}
    }
    if(r.startsWith('/extra/')||r.startsWith('/api/extra-packs')||
      ['/api/audio/catalog','/api/personal','/api/status'].includes(r)||
      (req.method==='POST'&&/^\/api\/(render|composition|hyperframes|packs|prompt-apply|timeline|audio|comparison|reference\/(?:clone|check-footage))/.test(r))){
      if(await packsReady){json(res,{error:'pack_registry_unavailable'},503);return}
    }
    if (await screenKit(req, res, r, u, { isMcpLocal, trusted: sameHostTrusted })) return;
    if(req.method==='GET'&&r==='/api/project-library'){json(res,library.snapshot());return}
    if(req.method==='GET'&&r==='/api/effect-packs'){await packsReady;json(res,effectShelf.list());return}
    const fxCode=/^\/effect-packs\/([\w.@-]+)\.mjs$/.exec(r);
    if(req.method==='GET'&&fxCode){const code=effectShelf.code(fxCode[1]);if(!code){res.writeHead(404).end();return}res.writeHead(200,{'content-type':'text/javascript; charset=utf-8','cache-control':'no-store'});res.end(code);return}
    if(req.method==='GET'&&r==='/api/extra-packs'){
      const data=shelf.list(u.searchParams.get('q')||'');
      for(const p of data.packs)for(const item of p.items){
        if(item.family||item.kind==='sound')item.hasPoster=item.hasPreview=ownedKeys.has(item.id);
      }
      json(res,data);return;
    }
    const extra=/^\/extra\/(pack-[a-f0-9]{28})\/(asset|poster|preview|mask)$/.exec(r);
    if(extra&&['GET','HEAD'].includes(req.method)){
      const entry=shelf.entries.get(extra[1]),kind=extra[2];
      if(entry&&(entry.family||entry.kind==='sound')&&['poster','preview'].includes(kind)){
        if(!ownedKeys.has(entry.id)){res.writeHead(404).end();return}
        return fileResponse(req,res,path.join(ownedDir,entry.id+(kind==='poster'?'.jpg':'.mp4')));
      }
      const f=entry?.files[kind];if(!f){res.writeHead(404).end();return}fileResponse(req,res,f);return;
    }
    if(req.method==='GET'&&r==='/api/identity'){json(res,{app:'alter.cut/1',version:appVersion,edition:EDITION,storageBackend:nasBackend.mode,aceMusicAvailable:Boolean(aceMusicBridge?.enabled?.()),rendering:active,ingesting,clients:sseClients.size});return;}
    if(isOwnerEdition() && r.startsWith('/api/ace-music/')) {
      if (!aceMusicBridge?.enabled?.()) { json(res, { ok: false, configured: false, offline: true, error: 'ACE Music 服務尚未設定' }, 503); return; }
      const localArbiterBase = (process.env.ALTER_ARBITER_URL || 'http://127.0.0.1:19755').replace(/\/+$/, '');
      const callArbiter = async (subPath, { method = 'GET', payload, timeoutMs = 3000 } = {}) => {
        try {
          const ar = await fetch(`${localArbiterBase}${subPath}`, {
            method,
            headers: payload ? { 'Content-Type': 'application/json' } : {},
            body: payload ? JSON.stringify(payload) : undefined,
            signal: AbortSignal.timeout(timeoutMs),
          });
          if (ar.ok) return await ar.json();
        } catch {}
        // Optional relay fallback (disabled in public edition)
        const hubUrl = (process.env.ALTER_HUB_URL || '').replace(/\/+$/, '');
        if (hubUrl && hubTokenCfg) {
          try {
            const hr = await fetch(`${hubUrl}/api/nas/arbiter${subPath.replace(/^\/api\/arbiter/, '')}`, {
              method,
              headers: {
                Authorization: `Bearer ${hubTokenCfg}`,
                ...(payload ? { 'Content-Type': 'application/json' } : {}),
              },
              body: payload ? JSON.stringify(payload) : undefined,
              signal: AbortSignal.timeout(timeoutMs),
            });
            if (hr.ok) return await hr.json();
          } catch {}
        }
        return null;
      };
      const resolveNativeWebUrl = () => aceMusicBridge.resolveWebUiUrl?.(req) || aceMusicBridge.url || 'http://127.0.0.1:23765';
      try {
        if (req.method === 'GET' && r === '/api/ace-music/status') {
          const [arbiter, st] = await Promise.all([
            callArbiter('/api/arbiter/status', { timeoutMs: 2500 }),
            aceMusicBridge.getStatus(),
          ]);
          const webUiUrl = resolveNativeWebUrl();
          if (arbiter && arbiter.ok && !st.online) {
            json(res, { ...st, ok: true, online: true, offline: false, readiness: 'sleeping', sleeping: true, onDemand: true, webUiUrl, arbiter, note: 'ACE Music V1 Flash 0.4 處於按需休眠（0 GB 待機顯存），點擊生成、喚醒或彈出獨立視窗即可自動啟動。' });
            return;
          }
          json(res, { ...st, webUiUrl, ...(arbiter ? { onDemand: true, arbiter } : {}) });
          return;
        }
        if (req.method === 'POST' && r === '/api/ace-music/wake') {
          const acq = await callArbiter('/api/arbiter/music/acquire', { method: 'POST', payload: { prompt: 'manual-studio-wake' }, timeoutMs: 180000 });
          const st = await aceMusicBridge.getStatus();
          json(res, { ok: Boolean(st.online || acq?.ok), webUiUrl: resolveNativeWebUrl(), status: st, arbiter: acq });
          return;
        }
        if (req.method === 'GET' && r === '/api/ace-music/sessions') {
          try {
            json(res, await aceMusicBridge.listSessions({ q: u.searchParams.get('q') || '', limit: Number(u.searchParams.get('limit') || 36) }));
          } catch {
            json(res, { ok: true, sessions: [], sleeping: true });
          }
          return;
        }
        if (req.method === 'POST' && r === '/api/ace-music/sessions') {
          const data = await body(req);
          const acq = await callArbiter('/api/arbiter/music/acquire', {
            method: 'POST',
            payload: { prompt: String(data?.prompt || data?.caption || 'ace-music').slice(0, 60) },
            timeoutMs: 180000,
          });
          if (acq && acq.ok === false) {
            json(res, { ok: false, error: acq.error || 'GPU 排隊服務喚醒音樂引擎失敗' }, 503);
            return;
          }
          json(res, await aceMusicBridge.createSession(data || {})); return;
        }
        const mAudio = r.match(/^\/api\/ace-music\/sessions\/([a-zA-Z0-9_-]+)\/audio\.(mp3|wav|flac|ogg|opus|m4a)$/);
        if ((req.method === 'GET' || req.method === 'HEAD') && mAudio) { await aceMusicBridge.pipeAudio(mAudio[1], mAudio[2], req, res); return; }
        const mCover = r.match(/^\/api\/ace-music\/sessions\/([a-zA-Z0-9_-]+)\/cover$/);
        if ((req.method === 'GET' || req.method === 'HEAD') && mCover) { await aceMusicBridge.pipeCover(mCover[1], req, res); return; }
        const mEv = r.match(/^\/api\/ace-music\/sessions\/([a-zA-Z0-9_-]+)\/events$/);
        if (req.method === 'GET' && mEv) { json(res, await aceMusicBridge.getEvents(mEv[1], Number(u.searchParams.get('since') || 0))); return; }
        const mScore = r.match(/^\/api\/ace-music\/sessions\/([a-zA-Z0-9_-]+)\/score$/);
        if (req.method === 'POST' && mScore) {
          await callArbiter('/api/arbiter/music/acquire', { method: 'POST', payload: { prompt: 'extract-score' }, timeoutMs: 180000 });
          json(res, await aceMusicBridge.extractScore(mScore[1])); return;
        }
        const mStems = r.match(/^\/api\/ace-music\/sessions\/([a-zA-Z0-9_-]+)\/stems$/);
        if (mStems && req.method === 'GET') { json(res, await aceMusicBridge.getStems(mStems[1])); return; }
        if (mStems && req.method === 'POST') {
          const data = await body(req).catch(() => ({}));
          await callArbiter('/api/arbiter/music/acquire', { method: 'POST', payload: { prompt: 'stems-separation' }, timeoutMs: 180000 });
          json(res, await aceMusicBridge.startStems(mStems[1], data || {})); return;
        }
        const mStemFile = r.match(/^\/api\/ace-music\/sessions\/([a-zA-Z0-9_-]+)\/stems-file\/([a-zA-Z0-9._-]+)$/);
        if ((req.method === 'GET' || req.method === 'HEAD') && mStemFile) { await aceMusicBridge.pipeStemAudio(mStemFile[1], mStemFile[2], req, res); return; }
        const mAct = r.match(/^\/api\/ace-music\/sessions\/([a-zA-Z0-9_-]+)\/(pause|stop|resume|retake|delete)$/);
        if (req.method === 'POST' && mAct) {
          const data = await body(req).catch(() => ({}));
          if (mAct[2] === 'retake' || mAct[2] === 'resume') {
            await callArbiter('/api/arbiter/music/acquire', { method: 'POST', payload: { prompt: mAct[2] }, timeoutMs: 180000 });
          }
          json(res, await aceMusicBridge.controlSession(mAct[1], mAct[2], data || {})); return;
        }
        const mRename = r.match(/^\/api\/ace-music\/sessions\/([a-zA-Z0-9_-]+)\/rename$/);
        if (req.method === 'POST' && mRename) {
          const data = await body(req).catch(() => ({}));
          json(res, await aceMusicBridge.renameSession(mRename[1], data?.title || ''));
          return;
        }
        const mImp = r.match(/^\/api\/ace-music\/sessions\/([a-zA-Z0-9_-]+)\/import$/);
        if (req.method === 'POST' && mImp) {
          await callArbiter('/api/arbiter/music/acquire', { method: 'POST', payload: { prompt: 'import-audio' }, timeoutMs: 180000 });
          const data = await body(req).catch(() => ({}));
          const item = await aceMusicBridge.importToAudioLibrary(mImp[1], { title: data?.title || '', stemName: data?.stemName || '', targetAudioDir: audioDir });
          json(res, { ok: true, item }); return;
        }
        const mGet = r.match(/^\/api\/ace-music\/sessions\/([a-zA-Z0-9_-]+)$/);
        if (req.method === 'GET' && mGet) { json(res, await aceMusicBridge.getSession(mGet[1])); return; }
        json(res, { ok: false, error: 'Not found' }, 404); return;
      } catch (e) {
        json(res, { ok: false, error: e.message || 'ACE Music error', ...(e.detail ? { detail: e.detail } : {}) }, e.status || 502); return;
      }
    }
    if(isOwnerEdition() && r.startsWith('/api/nas/')) {
      const localIp = ['::1','::ffff:127.0.0.1','127.0.0.1'].includes(req.socket?.remoteAddress || '');
      const tokenOk = safeBearerMatch(req.headers.authorization, hubTokenCfg);
      if (!tokenOk && !(localIp && !hubTokenCfg && !hubOnlyMode)) {
        json(res, { ok: false, error: 'unauthorized' }, 401); return;
      }
      if (nasBackend.mode !== 'direct-fs') {
        json(res, { ok: false, error: 'Optional sync root not configured' }, 503); return;
      }
      try {
        const localArbiterBase = (process.env.ALTER_ARBITER_URL || 'http://127.0.0.1:19755').replace(/\/+$/, '');
        if (req.method === 'GET' && r === '/api/nas/arbiter/status') {
          const ar = await fetch(`${localArbiterBase}/api/arbiter/status`, { signal: AbortSignal.timeout(3000) });
          json(res, await ar.json(), ar.status); return;
        }
        if (req.method === 'POST' && r === '/api/nas/arbiter/music/acquire') {
          const data = await body(req).catch(() => ({}));
          const ar = await fetch(`${localArbiterBase}/api/arbiter/music/acquire`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data || {}),
            signal: AbortSignal.timeout(180000),
          });
          json(res, await ar.json(), ar.status); return;
        }
        const store = nasBackend.store;
        if (req.method === 'GET' && r === '/api/nas/projects') {
          json(res, await store.listProjects({
            egoProjectId: u.searchParams.get('egoProjectId') || '',
            workspaceId: u.searchParams.get('workspaceId') || '',
            query: u.searchParams.get('q') || '',
          }));
          return;
        }
        const mProj = /^\/api\/nas\/projects\/([a-zA-Z0-9_-]{3,80})$/.exec(r);
        if (req.method === 'GET' && mProj) {
          json(res, await store.openProject(mProj[1]));
          return;
        }
        const mCommit = /^\/api\/nas\/projects\/([a-zA-Z0-9_-]{3,80})\/commit$/.exec(r);
        if (req.method === 'POST' && mCommit) {
          const chunks = [];
          for await (const ch of req) chunks.push(ch);
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          const out = await store.commitProject({
            projectId: mCommit[1],
            doc: body.doc || { id: mCommit[1], p: body.p || {} },
            workspaceId: body.workspaceId || '',
            egoProjectId: body.egoProjectId || '',
            baseRevision: body.baseRevision,
            lastEditor: body.lastEditor || 'hub-api',
            mediaShas: body.mediaShas || null,
            notes: body.notes || '',
          });
          json(res, { ok: true, ...out });
          return;
        }
        const mExp = /^\/api\/nas\/projects\/([a-zA-Z0-9_-]{3,80})\/exports$/.exec(r);
        if (req.method === 'POST' && mExp) {
          const expName = String(req.headers['x-export-name'] || `${mExp[1]}-${Date.now()}.mp4`);
          const saved = await store.saveExportStream(mExp[1], req, expName);
          json(res, saved); return;
        }
        const mPrev = /^\/api\/nas\/projects\/([a-zA-Z0-9_-]{3,80})\/previews\/(poster\.jpg|preview\.mp4)$/.exec(r);
        if (mPrev && (req.method === 'GET' || req.method === 'HEAD')) {
          const info = await store.openProject(mPrev[1]);
          const ext = mPrev[2] === 'poster.jpg' ? '.jpg' : '.mp4';
          const fp = path.join(store.workspaceDir(info.entry.workspaceId), 'previews', `${mPrev[1]}${ext}`);
          if (!fs.existsSync(fp)) { json(res, { error: 'preview not found' }, 404); return; }
          fileResponse(req, res, fp); return;
        }
        const mRel = /^\/api\/nas\/releases\/([A-Za-z0-9._-]{3,120}\.zip)$/.exec(r);
        if (mRel && (req.method === 'GET' || req.method === 'HEAD')) {
          const fp = path.join(store.releasesDir, mRel[1]);
          if (!fs.existsSync(fp)) { json(res, { error: 'release not found' }, 404); return; }
          fileResponse(req, res, fp); return;
        }
        const mMedia = /^\/api\/nas\/media\/([a-f0-9]{64})$/.exec(r);
        if (mMedia) {
          if (req.method === 'GET' || req.method === 'HEAD') {
            const hit = await store.findPoolFile(mMedia[1]);
            if (!hit) { json(res, { error: 'media not found' }, 404); return; }
            fileResponse(req, res, hit.file); return;
          }
          if (req.method === 'PUT') {
            const ext = String(req.headers['x-media-ext'] || '.mp4');
            const out = await store.ingestPoolStream(req, ext, mMedia[1]);
            json(res, { ok: true, ...out }); return;
          }
        }
        json(res, { error: 'not found' }, 404); return;
      } catch (e) {
        json(res, { ok: false, code: e.code || 'NAS_ERROR', error: e.message, currentRevision: e.currentRevision, expectedRevision: e.expectedRevision, latestDoc: e.latestDoc }, e.status || 400);
        return;
      }
    }
    if(req.method==='GET'&&r==='/api/update'){json(res,await updateState());return;}
    if(req.method==='GET'&&r==='/api/doctor'){
      const probeBin=async(bin,args=['-version'])=>{
        try{
          const {stdout}=await run(bin,args,{timeout:3500});
          return {ok:true,detail:String(stdout||'').split(/\r?\n/)[0].trim().slice(0,90)};
        }catch{
          return {ok:false,detail:`Missing ${bin}`};
        }
      };
      const [ff,fp,kc,dec,voice]=await Promise.all([
        probeBin('ffmpeg'),
        probeBin('ffprobe'),
        isKeychainAvailable(),
        decisionStatus(decisionDirOf(state),{verify:false}).catch(()=>null),
        voiceStatus(voiceDirOf(state)).catch(()=>null),
      ]);
      let dataWritable=false;
      try{await fsp.access(state,fs.constants.W_OK);dataWritable=true;}catch{}
      const cutout=maskTools()[0]?.name||'';
      const checks=[
        {id:'node',label:'Node.js Runtime',ok:true,detail:process.version},
        {id:'ffmpeg',label:'FFmpeg',ok:ff.ok,detail:ff.ok?ff.detail:FFMPEG_HINT,fixCmd:ff.ok?'':FFMPEG_HINT},
        {id:'ffprobe',label:'FFprobe',ok:fp.ok,detail:fp.ok?fp.detail:FFMPEG_HINT,fixCmd:fp.ok?'':FFMPEG_HINT},
        {id:'vision',label:'Person cut-out',ok:Boolean(cutout),detail:cutout||'missing engine/cutout'},
        {id:'dataDir',label:'Data Directory',ok:dataWritable,detail:dataWritable?'Writable':'Read-only'},
        {id:'keychain',label:'macOS Keychain',ok:kc,detail:kc?'login.keychain-db Ready':'Fallback local-file (0600)'},
        {id:'decisionStorage',label:'AI Decision Secrets',ok:true,detail:dec?.storageBackend||'local-file',configured:['gemini-decision-2','jev','custom'].some(k=>dec?.providers?.[k]?.configured)},
        {id:'voiceStorage',label:'Voice Studio Secrets',ok:true,detail:voice?.storageBackend||'local-file',configured:!!(voice?.providers?.elevenlabs?.configured||voice?.providers?.minimax?.configured)},
      ];
      const envInfo=await detectEnvironment({
        nasRoot:nasRootCfg,
        hubUrl:hubUrlCfg,
        hasPersonalMedia:personal.length>0,
        hasNativeMedia:false,
      });
      json(res,{
        version:appVersion,
        edition:EDITION,
        platform:process.platform,
        arch:process.arch,
        healthy:checks.filter(c=>['node','ffmpeg','ffprobe','dataDir'].includes(c.id)).every(c=>c.ok),
        env:envInfo,
        checks,
      });
      return;
    }
    if(req.method==='GET'&&r==='/api/licenses'){json(res,collectLicenseAudit(root));return;}
    if(req.method==='GET'&&r==='/api/personal'){
      const matteBySource=new Map([...shelf.entries.values()].filter(e=>e.kind==='matte').map(e=>['local-'+e.sourceSha.slice(0,16),e.id]));
      json(res,personal.map(({id,kind,name,duration})=>({id,kind,name,duration,...(kind==='seam'&&/\bluma matte\b/i.test(name)?{requiresMatte:true,packAsset:matteBySource.get(id)}:{})})));return;
    }
    if(r==='/api/case-count'){json(res,{count:0});return}
    const card=/^\/card-preview\/((?:mofast|fx|filter|transition|personal|study|atmo|device|subtitle)-[\w-]+\.(?:mp4|jpg))$/.exec(r);
    if(card&&['GET','HEAD'].includes(req.method)){
      const fn=card[1];
      const thumbsDir=path.join(pub,'showcase-thumbs');
      // v7 效果：四種介面語言各有自己嘅預覽
      const v7Card=/^mofast-(v7-[\w-]+\.(?:mp4|jpg))$/.exec(fn);
      if(v7Card){
        const lg=['en','ko','ja'].includes(u.searchParams.get('lang'))?u.searchParams.get('lang'):'zh';
        const own=path.join(pub,'v7-previews',lg,v7Card[1]),packed=fs.existsSync(own)?null:effectShelf.preview(v7Card[1],lg);
        if(packed){
          const ct=fn.endsWith('.mp4')?'video/mp4':'image/jpeg',rng=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
          if(rng&&ct==='video/mp4'){
            const s=rng[1]?Number(rng[1]):0,e=rng[2]?Math.min(Number(rng[2]),packed.length-1):packed.length-1;
            if(s<=e&&s<packed.length){
              res.writeHead(206,{'content-type':ct,'accept-ranges':'bytes','content-range':`bytes ${s}-${e}/${packed.length}`,'content-length':e-s+1,'cache-control':'no-cache'});
              res.end(req.method==='HEAD'?undefined:packed.subarray(s,e+1));return;
            }
          }
          res.writeHead(200,{'content-type':ct,'accept-ranges':'bytes','content-length':packed.length,'cache-control':'no-cache'});
          res.end(req.method==='HEAD'?undefined:packed);return;
        }
        fileResponse(req,res,own);return;
      }
      // 0) Classic Core OSS 4-lang previews (public/classic-previews/{zh,en,ko,ja}/)
      const clsLg=['en','ko','ja'].includes(u.searchParams.get('lang'))?u.searchParams.get('lang'):'zh';
      const clsStem=fn.replace(/^(?:mofast|device|atmo)-/,'');
      const clsOwn=path.join(pub,'classic-previews',clsLg,clsStem);
      if(fs.existsSync(clsOwn)){fileResponse(req,res,clsOwn);return;}
      // 1) Filters prefer diverse v6.9.0 showcase-thumbs/flt-<id>.jpg (zero repeated trenchcoat!)
      const fltMatch=/^filter-([\w-]+)\.jpg$/.exec(fn);
      if(fltMatch){const tf=path.join(thumbsDir,`flt-${fltMatch[1]}.jpg`);if(fs.existsSync(tf)){fileResponse(req,res,tf);return;}}
      // 2) Normal card preview (English first when requested)
      const enFile=u.searchParams.get('lang')==='en'&&cardPreviewDirEn?path.join(cardPreviewDirEn,fn):'';
      if(enFile&&fs.existsSync(enFile)){fileResponse(req,res,enFile);return;}
      // 轉場示範：真舞台渲染嘅 A 去 B 短片
      if(fn.startsWith('transition-')){const own=path.join(pub,'v7-previews','transition',fn.slice(11));if(fs.existsSync(own)){fileResponse(req,res,own);return;}}
      const stdFile=path.join(cardPreviewDir,fn);
      if(fs.existsSync(stdFile)){fileResponse(req,res,stdFile);return;}
      // 學生版隨包附上嘅舊效果預覽
      const shipped=path.join(pub,'card-previews',fn);if(fs.existsSync(shipped)){fileResponse(req,res,shipped);return;}
      // 3) Fallback to real v6.9.0 rendered thumbs for IG 52 motion/camera, 32 cutout & 36 transitions
      const moMatch=/^(?:mofast|fx)-([\w-]+)\.jpg$/.exec(fn);
      if(moMatch){const tm=path.join(thumbsDir,`${moMatch[1]}.jpg`);if(fs.existsSync(tm)){fileResponse(req,res,tm);return;}}
      const trMatch=/^transition-([\w-]+)\.jpg$/.exec(fn);
      if(trMatch){const tt=path.join(thumbsDir,`tr-${trMatch[1]}.jpg`);if(fs.existsSync(tt)){fileResponse(req,res,tt);return;}}
      // 4) Real v6.9.1 looping MP4 motion previews first, then JPG fallback
      const mp4Fallback=/^(?:mofast|fx|filter|transition)-([\w-]+)\.mp4$/.exec(fn);
      if(mp4Fallback){
        for(const cand of [`${mp4Fallback[1]}.mp4`,`${mp4Fallback[1]}.jpg`,`flt-${mp4Fallback[1]}.jpg`,`tr-${mp4Fallback[1]}.jpg`]){
          const fp=path.join(thumbsDir,cand);if(fs.existsSync(fp)){fileResponse(req,res,fp);return;}
        }
      }
      fileResponse(req,res,stdFile);return}
    if(['GET','HEAD'].includes(req.method)&&r.startsWith('/personal/')){const a=personal.find(x=>x.id===r.slice(10));if(!a)throw Error('missing');fileResponse(req,res,path.join(personalRoot,a.file));return;}
    let reviewGet;
    if(req.method==='GET'&&(reviewGet=/^\/api\/review\/([a-zA-Z0-9_-]{3,80})(\/agent)?$/.exec(r))){
      const doc=await readReview(reviewGet[1]);
      if(!reviewGet[2]){json(res,doc);return}
      const proj=await readProject(reviewGet[1]).catch(()=>null);
      json(res,{projectName:proj?.p?.name||'',...reviewForAgent(doc,{project:proj?.p||null,lengthSec:proj?.p?lengthOf(proj.p)/(proj.p.fps||30):0})});return;
    }
    if(req.method==='GET'&&r.startsWith('/api/comparison/')){const f=compareFile(r.slice(16));json(res,fs.existsSync(f)?JSON.parse(await fsp.readFile(f,'utf8')):null);return;}

    if (req.method === 'DELETE' && r.startsWith('/api/projects/')) {
      if (!isMcpLocal && !sameHostTrusted) { res.writeHead(403).end(); return; }
      const id = r.slice('/api/projects/'.length);
      if (!safeId(id)) throw Error('missing');
      await library.update({op:'trash',id});
      broadcast('projects-changed', { deletedId: id });
      json(res, { ok: true, id }); return;
    }

    if (req.method === 'POST') {
      if (!isMcpLocal && !sameHostTrusted) { res.writeHead(403).end(); return; }
      if (r === '/api/import') {
        const name = decodeURIComponent(req.headers['x-file-name'] || 'Video');
        const folder=decodeURIComponent(req.headers['x-media-folder']||'').split('/').filter(s=>s&&s!=='.'&&s!=='..').join('/').slice(0,400);
        json(res, await ingest(req,name,undefined,undefined,folder));return;
      }
      if (r === '/api/extra-packs/upload') {
        try {
          const chunks = []; let bytes = 0;
          for await (const c of req) { bytes += c.length; if (bytes > PACK_LIMIT) throw Error('檔案超過 250MB 上限'); chunks.push(c); }
          json(res, await installPackZip(Buffer.concat(chunks)));
        } catch (e) { json(res, { ok: false, error: packError(e) }, 400); }
        return;
      }
      if (r === '/api/audio/import') {
        const rawName = decodeURIComponent(req.headers['x-file-name'] || 'audio.mp3');
        const extRaw = path.extname(rawName).toLowerCase();
        const safeExt = ['.wav', '.mp3', '.ogg', '.m4a', '.aac', '.flac'].includes(extRaw) ? extRaw : '.mp3';
        const baseClean = path.basename(rawName, path.extname(rawName)).replace(/[^\w\u4e00-\u9fff.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'audio';
        const uidPart = Date.now().toString(36).slice(-5);
        const outExt = ['.aac', '.flac'].includes(safeExt) ? '.m4a' : safeExt;
        const fname = `${baseClean}-${uidPart}${outExt}`;
        const tmpRaw = path.join(audioDir, `.tmp-${uidPart}${safeExt}`);
        const destFile = path.join(audioDir, fname);
        await fsp.mkdir(audioDir, { recursive: true });
        try {
          let totalBytes = 0;
          await pipeline(
            req,
            new Transform({
              transform(chunk, _, cb) {
                totalBytes += chunk.length;
                cb(totalBytes > 120 * 1024 * 1024 ? Error('limit') : null, chunk);
              },
            }),
            fs.createWriteStream(tmpRaw, { flags: 'wx' })
          );
          if (outExt !== safeExt) {
            await run('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', tmpRaw, '-c:a', 'aac', '-b:a', '192k', destFile], { timeout: 30000 });
            await fsp.rm(tmpRaw, { force: true }).catch(() => {});
          } else {
            await fsp.rename(tmpRaw, destFile);
          }
          let duration = 2.5;
          try {
            const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', destFile], { timeout: 10000 });
            const parsed = JSON.parse(stdout);
            if (Number.isFinite(+parsed?.format?.duration) && +parsed.format.duration > 0.05) {
              duration = Math.round(+parsed.format.duration * 100) / 100;
            }
          } catch {}
          const id = `${baseClean}-${uidPart}`;
          const meta = {
            id,
            name: baseClean.replace(/[-_]+/g, ' '),
            category: 'music',
            source: 'custom',
            license: 'Local / User',
            duration,
            sync: { at: 0.04, meets: 'instant' },
          };
          await fsp.writeFile(destFile.replace(/\.[^.]+$/, '.json'), JSON.stringify(meta, null, 2));
          const item = { ...meta, filename: fname, installed: true, url: `/audio-custom/${encodeURIComponent(fname)}` };
          broadcast('audio-changed', { item });
          json(res, { ok: true, item });
        } catch (err) {
          await fsp.rm(tmpRaw, { force: true }).catch(() => {});
          await fsp.rm(destFile, { force: true }).catch(() => {});
          json(res, { ok: false, error: err?.message || 'audio import failed' }, 400);
        }
        return;
      }
      // 解構交辦：工具只負責「收片」，唔做分析。影片存入 references-inbox，AI 經 MCP 讀取路徑自行下載／分析。
      if (r === '/api/reference/drop') {
        const name = decodeURIComponent(req.headers['x-file-name'] || '參考影片').slice(0, 120);
        const ext = (path.extname(name).toLowerCase().match(/^\.(mp4|mov|m4v|webm|mkv|avi)$/) || ['.mp4'])[0];
        const id = `drop-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`;
        const dir = path.join(state, 'references-inbox');
        await fsp.mkdir(dir, { recursive: true });
        const file = path.join(dir, id + ext);
        let n = 0;
        await pipeline(req, new Transform({ transform(chunk, _, cb) { n += chunk.length; cb(n > 2 * 1024 * 1024 * 1024 ? Error('limit') : null, chunk); } }), fs.createWriteStream(file, { flags: 'wx' }));
        json(res, { ok: true, id, name, filePath: file, bytes: n }); return;
      }
      const data = await body(req,/^\/api\/(projects|render|timeline\/patch|composition\/export|hyperframes\/export)$/.test(r)?8*1024*1024:256000);
      if (await liveTheatre.handle(req, res, r, u, data)) return;
      if (r === '/api/project/detect-fps') {
        const ids = Array.isArray(data.ids) ? [...new Set(data.ids.filter((id) => typeof id === 'string' && assets.has(id)))] : [];
        const stdFps = [24, 25, 30, 50, 60, 120];
        const snapFps = (raw) => stdFps.reduce((best, cand) => (Math.abs(cand - raw) < Math.abs(best - raw) ? cand : best), stdFps[0]);
        const counts = new Map();
        let totalChecked = 0;
        for (const id of ids) {
          const a = assets.get(id);
          if (!a) continue;
          let rawFps = Number(a.fps);
          if ((!Number.isFinite(rawFps) || rawFps <= 0) && a.file && fs.existsSync(a.file)) {
            try {
              const pr = await probe(a.file);
              if (pr.fps) {
                rawFps = pr.fps;
                a.fps = pr.fps;
              }
            } catch {}
          }
          if (!Number.isFinite(rawFps) || rawFps <= 0) continue;
          totalChecked++;
          const snapped = snapFps(rawFps);
          const cur = counts.get(snapped) || { fps: snapped, rawFps, count: 0 };
          cur.count += 1;
          counts.set(snapped, cur);
        }
        const breakdown = [...counts.values()].sort((a, b) => b.count - a.count || b.fps - a.fps);
        const recommendedFps = breakdown[0]?.fps || 30;
        json(res, { recommendedFps, breakdown, totalChecked });
        return;
      }
      if(r==='/api/project-library'){
        try{const result=await library.update(data);
          broadcast('projects-changed',{op:data.op,id:result.id,name:result.name});json(res,{...result,library:library.snapshot(),projects:await listAllProjects()});
        }catch(e){json(res,{error:e.code==='ENOENT'?'找不到專案':e.message},400)}return;
      }
      if(r==='/api/effect-packs/remove'){
        if(!isMcpLocal&&!sameHostTrusted){res.writeHead(403).end();return}
        try{
          await packsReady;
          const out=await effectShelf.remove(data.key||data.id);
          broadcast('extra-packs-changed',{removed:out.keys});
          json(res,{ok:true,...out,...effectShelf.list()});
        }catch(e){json(res,{ok:false,error:e.message},400)}
        return;
      }
      if(r==='/api/extra-packs/install'||r==='/api/extra-packs/apply'){
        if(!isMcpLocal&&!sameHostTrusted){res.writeHead(403).end();return}
        try{
          if(r.endsWith('/install')&&data.path){json(res,await installPackPath(data.path));return}
          if(r.endsWith('/install')){await packsReady;const key=await shelf.install(data.folder);registerExtras();broadcast('assets-changed',{assets:listAssets()});broadcast('audio-changed',{});broadcast('extra-packs-changed',{key});const d=shelf.list(),p=d.packs.find(p=>p.id+'@'+p.version===key);json(res,data.summary?{key,name:p.name,version:p.version,ready:p.items.length,expected:p.categories.reduce((n,c)=>n+c.expected,0),categories:p.categories}: {...d,installedKey:key});return}
          const item=shelf.entries.get(data.assetId);
          if(!item)throw Error('這個素材未安裝');
          const doc=data.p?null:await readProject(data.projectId),p=checked(data.p||doc.p);
          let next;
          if(item.kind==='lut'){const ix=data.clipIndex;if(!Number.isInteger(ix)||!p.clips[ix])throw Error('請先選取要調色的片段');const m=await ingest(req,item.name,p.clips[ix].id,item.files.asset);next={...p,clips:p.clips.map((c,i)=>i===ix?{...c,id:m.id,gradeLabel:item.name}:c)}}
          else next=placePackAsset(p,item,data.at,data.clipIndex,{texts:Array.isArray(data.texts)?data.texts:undefined});
          if(!next)throw Error('軌道已滿');const normalized=checked(next);
          if(doc){const saved=await writeProject({...doc,p:normalized,updatedAt:Date.now()},undefined,isMcpLocal?{previous:doc,options:data}:undefined);broadcast('project-updated',{project:saved,source:'pack-mcp'});json(res,{p:saved.p});return}
          json(res,{p:normalized});return;
        }catch(e){json(res,{error:e.message},400);return}
      }
      if(r==='/api/personal/grade'){const a=personal.find(x=>x.id===data.look&&x.kind==='lut');if(!a||!/^local-[a-f0-9]{16}\.cube$/.test(a.raw))throw Error('missing');json(res,await ingest(req,a.name,data.mediaId,path.join(personalRoot,a.raw)));return;}
      if(r==='/api/comparison/create'){
        const f=compareFile(data.projectId),doc=await readProject(data.projectId);
        const result=makeComparison(checked(doc.p),data,{audio:await loadAudioCatalog(root,audioDir),effects:mofastPresets,normalize:(x)=>checked(x)});
        await fsp.mkdir(compareDir,{recursive:true});
        if(fs.existsSync(f))await fsp.copyFile(f,path.join(compareDir,`${data.projectId}-${randomUUID()}.json`));
        await fsp.writeFile(f,JSON.stringify(result));broadcast('comparison',{projectId:data.projectId});json(res,{ok:true,stamp:result.stamp,options:result.variants.map(c=>c.key)});return;
      }
      if(r==='/api/review/save'){
        if(!safeId(data.projectId))throw Error('missing');
        const doc=normalizeReviewDoc({...data.doc,projectId:data.projectId,updatedAt:Date.now()},data.projectId);
        await fsp.mkdir(reviewDir,{recursive:true});
        await fsp.writeFile(reviewFile(data.projectId),JSON.stringify(doc));
        broadcast('review',{projectId:data.projectId,updatedAt:doc.updatedAt,clientId:String(data.clientId||'').slice(0,40)});json(res,{ok:true,updatedAt:doc.updatedAt});return;
      }
      if(r==='/api/comparison/review'){
        const f=compareFile(data.projectId),v=JSON.parse(await fsp.readFile(f,'utf8'));if(v.stamp!==data.stamp||!v.variants.some(o=>o.key===data.key))throw Error('range');
        if(typeof data.note==='string')v.notes[data.key]=data.note.slice(0,1500);
        if(data.chosen===true)v.chosen=data.key;
        if(data.applied===true){v.chosen=data.key;v.appliedKey=data.key;v.appliedAt=Date.now();}
        await fsp.writeFile(f,JSON.stringify(v));broadcast('comparison',{projectId:data.projectId});json(res,{ok:true,chosen:v.chosen,notes:v.notes,appliedKey:v.appliedKey||''});return;
      }

      // 移除背景：同一個要求可以重複問，每次回傳最新進度
      if (r === '/api/clip/cutout') { json(res, cutoutStatus(data)); return; }
      if (r === '/api/prepare') {
        const list = Array.isArray(data.kinds) ? data.kinds.filter((k) => ['person', 'sheet'].includes(k)) : kindsFor(data.fx || '');
        const out = {};
        for (const kind of list) out[kind] = await derive(fxMediaDir, assets.get(data.id), data.start, data.end, kind);
        json(res, out); return;
      }
      if (r === '/api/prompt-apply') {
        json(res, await applyEffectByPrompt(data)); return;
      }
      if (r === '/api/voice/settings') { json(res, keyNeverLeaves(await saveVoiceSettings(voiceDirOf(state), data, { isOwner: isOwnerEdition() }))); return; }
      if (r === '/api/voice/sfx' || r === '/api/voice/music' || r === '/api/voice/isolate' || r === '/api/voice/change' || r === '/api/voice/transcribe') {
        try {
          // 來源音訊只可以係已匯入素材（id）或者音源資料夾入面嘅檔案，唔接受任意路徑。
          const srcFile = data.assetId ? assets.get(data.assetId)?.file : data.audioId ? path.join(audioDir, path.basename(String(data.audioId)) + '.wav') : '';
          if (data.assetId && assets.get(data.assetId) && assets.get(data.assetId).audio === false) throw Object.assign(Error('這段影片沒有聲音軌'), { code: 'NO_AUDIO' });
          if ((r === '/api/voice/isolate' || r === '/api/voice/change' || r === '/api/voice/transcribe') && (!srcFile || !fs.existsSync(srcFile))) throw Object.assign(Error('請先選擇一段素材或音源'), { code: 'NO_SOURCE' });
          const vd = voiceDirOf(state);
          const out = r === '/api/voice/sfx' ? await elevenSfx(vd, audioDir, data)
            : r === '/api/voice/music' ? await elevenMusic(vd, audioDir, data)
            : r === '/api/voice/isolate' ? await elevenIsolate(vd, audioDir, srcFile)
            : r === '/api/voice/change' ? await elevenChangeVoice(vd, audioDir, srcFile, String(data.voice || ''))
            : await elevenTranscribe(vd, srcFile, data);
          if (out.url) broadcast('audio-changed', { item: out });
          json(res, { ok: true, ...(out.url ? { item: out } : out) });
        } catch (e) { json(res, { ok: false, code: e.code || 'FAILED', error: e.message }, { NOT_CONNECTED: 409, AUTH: 401, QUOTA: 402, PAID: 402, PERMISSION: 403, RATE: 429, OFFLINE: 503 }[e.code] || 400); }
        return;
      }
      if (r === '/api/voice/tts') {
        try {
          const item = await synthesize(voiceDirOf(state), audioDir, { ...(data || {}), isOwner: isOwnerEdition() });
          broadcast('audio-changed', { item });
          json(res, { ok: true, item });
        } catch (e) { json(res, { ok: false, code: e.code || 'FAILED', error: e.message }, { NOT_CONNECTED: 409, AUTH: 401, QUOTA: 402, PAID: 402, PERMISSION: 403, RATE: 429, OFFLINE: 503 }[e.code] || 400); }
        return;
      }
      const extractClipJpegBase64 = async (assetId, atSec = 0.3) => {
        const a = assets.get(assetId);
        if (!a?.file || !fs.existsSync(a.file)) return null;
        try {
          const { stdout } = await run('ffmpeg', [
            '-nostdin', '-loglevel', 'error',
            '-ss', String(Math.max(0, Math.min(Number(a.duration) || 10, Number(atSec) || 0.3))),
            '-i', a.file,
            '-frames:v', '1',
            '-vf', 'scale=360:-2',
            '-q:v', '6',
            '-f', 'image2pipe',
            '-vcodec', 'mjpeg',
            'pipe:1',
          ], { encoding: 'buffer', timeout: 4000, maxBuffer: 2 * 1024 * 1024 });
          return Buffer.isBuffer(stdout) && stdout.length > 100 ? stdout.toString('base64') : null;
        } catch {
          return null;
        }
      };
      if (r === '/api/decision/settings') {
        json(res, decisionKeyNeverLeaves(await saveDecisionSettings(decisionDirOf(state), data))); return;
      }
      if (r === '/api/decision/test') {
        json(res, decisionKeyNeverLeaves(await testDecisionConnection(decisionDirOf(state), data))); return;
      }
      if (r === '/api/decision/score-clips') {
        try {
          let targetClips = [];
          if (Array.isArray(data.assetIds) && data.assetIds.length) {
            targetClips = data.assetIds.map((id) => assets.get(id)).filter(Boolean);
          } else if (data.projectId) {
            const proj = await readProject(data.projectId).catch(() => null);
            const ids = [...new Set((proj?.p?.clips || []).map((c) => c.id).concat(proj?.p?.mediaIds || []))];
            targetClips = ids.map((id) => assets.get(id)).filter(Boolean);
          }
          if (!targetClips.length) {
            targetClips = listAssets().filter((a) => !a.showcase).slice(0, 8);
          }
          if (!targetClips.length) {
            targetClips = listAssets().slice(0, 6);
          }
          const out = await scoreClips(decisionDirOf(state), {
            clips: targetClips,
            extractFrameFn: extractClipJpegBase64,
            provider: data.provider || '',
          });
          json(res, out);
        } catch (e) { json(res, { ok: false, code: e.code || 'FAILED', error: e.message }, 400); }
        return;
      }
      if (r === '/api/decision/audit-timeline') {
        try {
          const proj = data.p ? { p: checked(data.p) } : (data.projectId ? await readProject(data.projectId).catch(() => null) : { p: initial() });
          if (!proj) throw Object.assign(Error('找不到專案'), { code: 'NOT_FOUND' });
          const out = await auditTimeline(decisionDirOf(state), {
            project: proj,
            mediaMap: assets,
            filters: igFilters.map((f) => f.id),
            transitions: igTransitions.map((t) => t.id),
            extractFrameFn: extractClipJpegBase64,
            provider: data.provider || '',
          });
          json(res, out);
        } catch (e) { json(res, { ok: false, code: e.code || 'FAILED', error: e.message }, e.code === 'NOT_FOUND' ? 404 : 400); }
        return;
      }
      if (r === '/api/decision/evaluate') {
        try {
          const out = await evaluateCustomDecision(decisionDirOf(state), data);
          json(res, out);
        } catch (e) { json(res, { ok: false, code: e.code || 'FAILED', error: e.message }, 400); }
        return;
      }
      if (r === '/api/audio/earshot-make') {
        const item = await generateEarshotFile(audioDir, data);
        broadcast('audio-changed', { item });
        json(res, { ok: true, item }); return;
      }
      if (r === '/api/audio/openverse-download') {
        const item = await downloadOpenverseAudio(data.item || data, audioDir);
        broadcast('audio-changed', { item });
        json(res, { ok: true, item }); return;
      }
      if (r === '/api/audio/ai-match') {
        const catalog = await loadAudioCatalog(root, audioDir);
        const project = data.p ? checked(data.p) : (data.projectId ? (await readProject(data.projectId).catch(() => null))?.p : initial());
        const resMatch = await autoMatchTimelineAudio({ prompt: data.prompt || '', project, catalog, audioDir });
        const nextP = checked(stackAudio(project,resMatch.createdLayers));
        if (data.projectId) {
          const existing = await readProject(data.projectId).catch(() => null);
          const saved = await writeProject({ ...(existing || {}), id: data.projectId, p: nextP, updatedAt: Date.now() });
          broadcast('project-updated', { projectId: saved.id, project: saved, source: 'audio-ai-match' });
        }
        json(res, { ok: true, ...resMatch, p: nextP }); return;
      }
      if (r === '/api/audio/plan-cues') {
        const catalog = await loadAudioCatalog(root, audioDir);
        const project = data.p ? checked(data.p) : (data.projectId ? (await readProject(data.projectId).catch(() => null))?.p : initial());
        const plan = planTimelineSoundCues({ project, catalog });
        json(res, { ok: true, projectId: data.projectId || '', ...plan });
        return;
      }
      if (r === '/api/audio/catalog-sound') {
        try {
          const result = await catalogCustomSound(audioDir, data);
          const { item } = result;
          broadcast('audio-changed', { item });
          const rawPlacements = Array.isArray(data.placements) && data.placements.length
            ? data.placements
            : (Number.isFinite(Number(data.at)) && data.at !== '' && data.at !== null && data.at !== undefined
              ? [{ at: Number(data.at), gainDb: data.gainDb, duration: data.duration }]
              : []);
          let placedLayers = [];
          let savedProjectId = '';
          if (data.projectId && rawPlacements.length) {
            const existing = await readProject(data.projectId).catch(() => null);
            if (existing?.p) {
              const leadSec = Number(item.sync?.at) || 0;
              placedLayers = rawPlacements.map((pl) => {
                const cueAt = Math.max(0, Number(pl.at) || 0);
                const startSec = Math.max(0, Number((cueAt - leadSec).toFixed(3)));
                const durSec = Math.max(0.2, Number(pl.duration) || Number(item.duration) || 0.8);
                return {
                  id: `sfx-${Math.random().toString(36).slice(2, 8)}`,
                  kind: 'sfx',
                  presetId: item.id,
                  audioUrl: item.url,
                  filename: item.filename,
                  label: item.name,
                  start: startSec,
                  duration: durSec,
                  gainDb: Number.isFinite(Number(pl.gainDb)) ? Number(pl.gainDb) : (item.defaultGainDb ?? -2.5),
                  fadeIn: 0.01,
                  fadeOut: 0.04,
                  syncLeadMs: Math.round(leadSec * 1000),
                  source: item.source,
                };
              });
              const nextP = checked(stackAudio(existing.p, placedLayers));
              const saved = await writeProject({ ...existing, id: data.projectId, p: nextP, updatedAt: Date.now() });
              savedProjectId = saved.id;
              emitAgentActivity({
                phase: 'done',
                actor: data.actor || 'Codex · OpenAI Sound',
                projectId: saved.id,
                step: `已生成並入庫專屬音效「${item.name}」（卡點 ${rawPlacements.map((x) => `${Number(x.at || 0).toFixed(2)}s`).join(', ')}）`,
                detail: `${result.categoryLabel} · 峰值前置 ${result.syncLeadMs}ms`,
                track: 'A2',
                focusTimeSec: Number(rawPlacements[0]?.at) || 0,
                focusLayerId: placedLayers[0]?.id || '',
              });
              broadcast('project-updated', {
                projectId: saved.id,
                project: saved,
                source: 'catalog-custom-sound',
                track: 'A2',
                focusTimeSec: Number(rawPlacements[0]?.at) || 0,
                focusLayerId: placedLayers[0]?.id || '',
              });
            }
          }
          json(res, { ok: true, ...result, placedLayers, projectId: savedProjectId });
        } catch (err) {
          json(res, { ok: false, error: err.message || 'catalog_sound_failed' }, err.status || 400);
        }
        return;
      }
      if (r === '/api/composition/export' || r === '/api/hyperframes/export') {
        const p = checked(data.p || initial());
        const stem=(p.name||'未命名').normalize('NFKC').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,64)||'未命名';
        const outDir = data.outDir || await fsp.mkdtemp(path.join(exportsDir,`Alter Cut Studio - ${stem} - `));
        const audioCatalog = await loadAudioCatalog(root, audioDir);
        const compiled = await compileCompositionDirectory(p, assets, audioCatalog, outDir, root, state,shelf.entries);
        const lint = await validateComposition(outDir);
        if(r==='/api/composition/export'){
          await fsp.writeFile(path.join(outDir,`${stem}.altercut.json`),JSON.stringify({format:'Alter Cut Studio',version:1,project:p},null,2));
          await fsp.rename(path.join(outDir,'hyperframes.json'),path.join(outDir,'studio-layout.json'));
          await fsp.writeFile(path.join(outDir,'studio-layout.json'),JSON.stringify({application:'Alter Cut Studio',width:compiled.width,height:compiled.height,fps:30,entry:'index.html'},null,2));
        }
        json(res, { ok: true, ...compiled, lint }); return;
      }
      if (r === '/api/hyperframes/open-studio') {
        const p = checked(data.p || initial());
        const outDir = data.outDir || path.join(exportsDir, `composition-${data.projectId || 'studio'}`);
        const audioCatalog = await loadAudioCatalog(root, audioDir);
        const compiled = await compileCompositionDirectory(p, assets, audioCatalog, outDir, root, state,shelf.entries);
        const lint = await validateComposition(outDir);
        const targetPort = Number(data.port) || 3003;
        const {cmd,args,env}=await hfCommand('preview',outDir,'--background','--port',String(targetPort),'--no-open','--json');
        let studio = {};
        try { const { stdout } = await run(cmd, args, { cwd: outDir, env, timeout: 30000 }); studio = JSON.parse(stdout || '{}'); } catch (e) { studio = { url: `http://127.0.0.1:${targetPort}`, note: e.message }; }
        json(res, { ok: true, ...compiled, lint, studioUrl: studio.url || `http://127.0.0.1:${targetPort}` }); return;
      }
      if (r === '/api/packs/export') {
        json(res, { ok: true, ...(await exportAlterPackZip(data.outFile)) }); return;
      }
      if (r === '/api/packs/install') {
        json(res, await installAlterPackZip(data.packFile)); return;
      }
      if (r === '/api/analyze') {
        json(res, await analyzeAsset(data.id)); return;
      }
      if (r === '/api/reframe') {
        let clips = Array.isArray(data.clips) ? data.clips : null;
        if (!clips && data.projectId) {
          const doc = await readProject(data.projectId);
          clips = doc?.p?.clips || [];
        }
        const list = (clips || []).slice(0, 16);
        const results = [];
        for (let idx = 0; idx < list.length; idx++) {
          const c = list[idx];
          const asset = assets.get(c?.id);
          if (!asset?.file || !fs.existsSync(asset.file)) continue;
          const analyzed = await analyzeClipReframeSamples(asset, c.start || 0, c.end || asset.duration);
          results.push({ clipIdx: idx, ...analyzed });
        }
        json(res, { ok: true, results }); return;
      }
      if (r === '/api/beats') {
        let targetAudioUrl = typeof data.audioUrl === 'string' ? data.audioUrl : '';
        let targetId = typeof data.id === 'string' ? data.id : '';
        if (!targetAudioUrl && data.projectId && !data.preferClip) {
          try {
            const doc = await readProject(data.projectId);
            const sfx = (doc?.p?.layers || []).find((l) => l.kind === 'sfx' && !l.muted && !l.hidden && (l.audioUrl || l.sourceMedia || l.presetId));
            if (sfx) {
              targetAudioUrl = sfx.audioUrl || '';
              targetId = sfx.sourceMedia || sfx.presetId || '';
            } else if (!targetId && doc?.p?.clips?.[0]?.id) {
              targetId = doc.p.clips[0].id;
            }
          } catch {}
        }
        const assetId = targetId || 'asian-presenter';
        const resolved = await resolveAudioTargetFile(assetId, targetAudioUrl);
        if (resolved && resolved.hasAudio) {
          try {
            const detected = await detectAudioOnsetBeats(resolved.file, resolved.duration);
            if (detected.beatMarkers.length >= 3) {
              json(res, { ok: true, assetId, source: resolved.source, bpmEstimate: detected.bpmEstimate, beatMarkers: detected.beatMarkers });
              return;
            }
          } catch {}
        }
        const wf = await getWaveformPeaks(assetId);
        const peaks = wf.peaks || [];
        const dur = Math.max(2, wf.duration || assets.get(assetId)?.duration || 4);
        const mean = peaks.reduce((a, b) => a + b, 0) / Math.max(1, peaks.length);
        const found = [];
        for (let i = 2; i < peaks.length - 2; i++) {
          if (peaks[i] >= mean * 1.15 && peaks[i] >= peaks[i - 1] && peaks[i] >= peaks[i + 1]) {
            const tSec = Math.round(((i / peaks.length) * dur) * 100) / 100;
            if (!found.length || tSec - found.at(-1) >= 0.42) found.push(tSec);
          }
        }
        const beatMarkers = found.length >= 3 ? found : [0.4, 1.1, 1.85, 2.6, 3.35].filter((t) => t < dur);
        json(res, { ok: true, assetId, source: resolved?.source || assetId, bpmEstimate: 96, beatMarkers }); return;
      }
      let thumbMatch;
      if ((thumbMatch = r.match(/^\/api\/annotation-thumb\/([a-zA-Z0-9_-]{3,64})\.jpg$/))) {
        fileResponse(req, res, path.join(annThumbDir, `${thumbMatch[1]}.jpg`)); return;
      }
      if (r === '/api/agent/activity') {
        const entry = emitAgentActivity(data);
        json(res, { ok: true, entry }); return;
      }
      if (r === '/api/asr/setup') {
        const model = ['large-v3-turbo', 'small', 'tiny'].includes(data.model) ? data.model : 'large-v3-turbo';
        const status = await setupAsrRuntime({
          stateDir: state,
          model,
          onStep: (idx, total, step) => emitAgentActivity({ phase: idx === total ? 'done' : 'step', actor: '本機對白引擎', stepIndex: idx, totalSteps: total, step }),
        });
        broadcast('asr-status', status);
        json(res, { ok: true, ...status }); return;
      }
      if (r === '/api/reference/retranscribe') {
        const asrNow = await getAsrStatus(state, data.model || 'large-v3-turbo');
        if (!asrNow.ready) {
          json(res, { ok: false, needsSetup: true, error: '本機對白辨識模型尚未準備好，請先按一鍵安裝。', asrStatus: asrNow }, 409); return;
        }
        const updated = await retranscribeReferenceVideo({
          refId: data.referenceId,
          stateDir: state,
          studioRoot: root,
          asrPython: asrNow.pythonBin,
          asrModelPath: asrNow.activeModelPath,
          language: typeof data.language === 'string' ? data.language : '',
          onStep: (idx, total, step) => emitAgentActivity({ phase: idx === total ? 'done' : 'step', actor: '對白轉寫引擎', stepIndex: idx, totalSteps: total, step }),
        });
        json(res, { ok: true, reference: updated }); return;
      }
      if (r === '/api/annotation-thumb') {
        const annId = String(data.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
        if (!annId || annId.length < 3) throw Error('missing');
        const dest = path.join(annThumbDir, `${annId}.jpg`);
        const m = typeof data.dataUrl === 'string' ? /^data:image\/(?:jpeg|jpg);base64,([A-Za-z0-9+/=]+)$/.exec(data.dataUrl) : null;
        let written = false;
        if (m && data.hadVideoFrame !== false) {
          const buf = Buffer.from(m[1], 'base64');
          if (buf.length > 0 && buf.length < 2 * 1024 * 1024) {
            await fsp.writeFile(dest, buf);
            written = true;
          }
        }
        if (!written && data.mediaId) {
          const assetFile = assets.get(data.mediaId)?.file;
          if (assetFile && fs.existsSync(assetFile)) {
            const ss = Math.max(0, Number(data.mediaTimeSec) || 0).toFixed(2);
            await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-ss', ss, '-i', assetFile, '-frames:v', '1', '-vf', 'scale=360:-2', '-q:v', '4', dest], { timeout: 15000 }).catch(() => {});
            written = fs.existsSync(dest);
          }
        }
        if (!written && m) {
          const buf = Buffer.from(m[1], 'base64');
          if (buf.length > 0 && buf.length < 2 * 1024 * 1024) {
            await fsp.writeFile(dest, buf);
            written = true;
          }
        }
        if (!written) throw Error('failed');
        json(res, { ok: true, thumbUrl: `/api/annotation-thumb/${annId}.jpg?v=${Date.now()}`, thumbFile: dest }); return;
      }
      if (r === '/api/ai-queue') {
        const item = {
          id: `req-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`,
          createdAt: Date.now(),
          source: String(data.source || 'ai-edit').slice(0, 40),
          projectId: String(data.projectId || '').slice(0, 80),
          projectName: String(data.projectName || '').slice(0, 120),
          referenceId: String(data.referenceId || '').slice(0, 80),
          summary: String(data.summary || '').slice(0, 400),
          promptText: String(data.promptText || '').slice(0, 6000),
          annotationsCount: Number(data.annotationsCount || 0),
          status: 'pending',
        };
        aiQueueItems.unshift(item);
        if (aiQueueItems.length > 30) aiQueueItems.length = 30;
        await fsp.writeFile(aiQueueFile, JSON.stringify(aiQueueItems, null, 2));
        emitAgentActivity({ phase: 'done', actor: 'AI 交辦佇列', projectId: item.projectId, step: item.summary || '已將指示排入 AI 待辦佇列' });
        json(res, { ok: true, item }); return;
      }
      let annResolveMatch;
      if ((annResolveMatch = r.match(/^\/api\/projects\/([a-zA-Z0-9_-]{3,80})\/annotations\/resolve$/))) {
        const projId = annResolveMatch[1];
        const doc = await readProject(projId);
        const ids = new Set([
          ...(Array.isArray(data.annotationIds) ? data.annotationIds : []),
          ...(typeof data.annotationId === 'string' ? [data.annotationId] : []),
          ...(typeof data.id === 'string' ? [data.id] : []),
        ]);
        const nextStatus = data.status === 'open' ? 'open' : 'resolved';
        const note = typeof data.resolutionNote === 'string' ? data.resolutionNote.trim().slice(0, 300) : '';
        const nextAnns = (doc.p?.aiAnnotations || []).map((a) => {
          if (ids.size && !ids.has(a.id)) return a;
          return {
            ...a,
            status: nextStatus,
            ...(note ? { resolutionNote: note } : {}),
            updatedAt: Date.now(),
          };
        });
        const merged = checked({ ...doc.p, ...(data.patch || {}), aiAnnotations: nextAnns });
        const saved = await writeProject({ ...doc, p: merged, updatedAt: Date.now() },undefined,{previous:doc,options:data});
        emitAgentActivity({
          phase: 'done',
          actor: '修改標註代理',
          projectId: saved.id,
          step: `已${nextStatus === 'resolved' ? '完成' : '重開'} ${ids.size || nextAnns.length} 項畫面標註`,
        });
        broadcast('project-updated', { projectId: saved.id, project: saved, source: 'annotations-resolve' });
        json(res, { ok: true, projectId: saved.id, annotations: saved.p.aiAnnotations }); return;
      }
      // AI 自己分析完，將結果存返入工具（只存資料，不做分析）。
      if (r === '/api/reference/save') {
        const ref = data.reference && typeof data.reference === 'object' ? data.reference : null;
        if (!ref || !Array.isArray(ref.shots)) throw Error('range');
        const id = /^[a-zA-Z0-9_-]{3,80}$/.test(String(ref.id || '')) ? ref.id : `ref-${Date.now().toString(36)}-${randomUUID().slice(0, 6)}`;
        const dir = path.join(state, 'references', id);
        await fsp.mkdir(dir, { recursive: true });
        const clean = { schema: 'alter.reference/1', ...ref, id, title: String(ref.title || '參考影片').slice(0, 120), createdAt: Date.now(), analyzedBy: 'ai' };
        // AI 可以一併交報告（HTML 文字或本機檔案路徑）及原幀截圖（本機 jpg 路徑），統一存入工具。
        let reportHtml = typeof data.reportHtml === 'string' ? data.reportHtml : '';
        if (!reportHtml && typeof data.reportPath === 'string' && path.isAbsolute(data.reportPath) && /\.html?$/i.test(data.reportPath) && fs.existsSync(data.reportPath)) reportHtml = await fsp.readFile(data.reportPath, 'utf8');
        if (reportHtml) {
          if (Buffer.byteLength(reportHtml) > 40 * 1024 * 1024) throw Error('limit');
          await fsp.writeFile(path.join(dir, 'report.html'), reportHtml);
          clean.reportUrl = `/api/reference/report/${id}.html`;
        }
        clean.shots = await Promise.all(clean.shots.map(async (sh, i) => {
          const fp = typeof sh.framePath === 'string' && path.isAbsolute(sh.framePath) && /\.jpe?g$/i.test(sh.framePath) && fs.existsSync(sh.framePath) ? sh.framePath : '';
          const { framePath, ...rest } = sh;
          if (!fp) return rest;
          const name = `shot-${String(i + 1).padStart(3, '0')}.jpg`;
          await fsp.copyFile(fp, path.join(dir, name));
          return { ...rest, frameFile: name, frameUrl: `/api/reference/frame/${id}/${name}` };
        }));
        const body = JSON.stringify(clean, null, 2);
        if (Buffer.byteLength(body) > 4 * 1024 * 1024) throw Error('limit');
        await fsp.writeFile(path.join(dir, 'analysis.json'), body);
        broadcast('references-changed', { id });
        json(res, { ok: true, id }); return;
      }
      if (r === '/api/reference/check-footage') {
        const reference = await readReference(state, data.referenceId);
        const doc = data.projectId ? await readProject(data.projectId).catch(() => null) : null;
        const proj = data.p ? checked(data.p) : doc?.p;
        const allUser = [...assets.values()].filter((a) => !a.showcase);
        let candidateAssets = [];
        if (Array.isArray(data.assetIds) && data.assetIds.length) {
          candidateAssets = data.assetIds.map((id) => assets.get(id)).filter(Boolean);
        } else if (proj?.clips?.length) {
          candidateAssets = [...new Set(proj.clips.map((c) => c.id))].map((id) => assets.get(id)).filter(Boolean);
        } else {
          candidateAssets = allUser.length ? allUser : [...assets.values()].filter((a) => !['talk', 'food'].includes(a.id) || allUser.length === 0);
        }
        const report = checkFootageSufficiency({ reference, candidateAssets, project: proj });
        json(res, { ok: true, report }); return;
      }
      if (r === '/api/reference/clone') {
        const reference = await readReference(state, data.referenceId);
        const doc = data.projectId ? await readProject(data.projectId).catch(() => null) : null;
        const baseProj = data.p ? checked(data.p) : (doc?.p || initial());
        const allUser = [...assets.values()].filter((a) => !a.showcase);
        let candidateAssets = [];
        if (Array.isArray(data.assetIds) && data.assetIds.length) {
          candidateAssets = data.assetIds.map((id) => assets.get(id)).filter(Boolean);
        } else if (baseProj.clips?.length) {
          candidateAssets = [...new Set(baseProj.clips.map((c) => c.id))].map((id) => assets.get(id)).filter(Boolean);
        } else {
          candidateAssets = allUser.length ? allUser : [...assets.values()];
        }
        const audioCatalog = await loadAudioCatalog(root, audioDir);
        const cloned = await cloneReferenceToProject({
          reference,
          baseProject: baseProj,
          candidateAssets,
          options: data.options || {},
          shelfEntries: shelf.entries,
          audioCatalog,
          audioDir,
          customTitleTexts: data.customTitleTexts,
          customCaptions: data.customCaptions,
          onStep: async (stepIndex, totalSteps, step, meta = {}) => {
            emitAgentActivity({
              phase: stepIndex === totalSteps ? 'done' : 'step',
              stepIndex,
              totalSteps,
              step,
              projectId: data.projectId || '',
              ...meta,
            });
            await new Promise((resWait) => setTimeout(resWait, 90));
          },
        });
        const normalized = checked(cloned.p);
        let saved = null;
        if (data.projectId) {
          saved = await writeProject({
            ...(doc || {}),
            id: data.projectId,
            p: normalized,
            notes: cloned.summary,
            agent: data.agent || 'Antigravity',
            updatedAt: Date.now(),
          });
          broadcast('project-updated', {
            projectId: saved.id,
            project: saved,
            source: 'reference-clone',
            focusTimeSec: 0.4,
            focusLayerId: normalized.layers?.[0]?.id || '',
          });
        }
        json(res, { ok: true, p: normalized, project: saved, summary: cloned.summary, gapReport: cloned.gapReport }); return;
      }
      if (r === '/api/clip/freeze') {
        const result = await createFreezeAsset(data.assetId, data.atSec, data.duration, { cutout: data.cutout });
        json(res, { ok: true, asset: result }); return;
      }
      if (r === '/api/clip/reverse') {
        const result = await createReverseAsset(data.assetId, data.start, data.end);
        json(res, { ok: true, asset: result }); return;
      }
      if (r === '/api/clip/action') {
        if (!safeId(data.projectId)) throw Error('missing');
        const doc = await readProject(data.projectId);
        const entries = placement(doc.p);
        const idx = Number.isInteger(Number(data.clipIndex)) ? Number(data.clipIndex) : 0;
        const entry = entries.find((e) => e.idx === idx) || entries[0];
        if (!entry) throw Error('missing');
        const { clip, at, duration, rate } = entry;
        const act = String(data.action || '').trim();
        let nextP;
        let stepDesc = '';
        if (act === 'flip_h' || act === 'flip_v') {
          const prop = act === 'flip_v' ? 'flipV' : 'flipH';
          const frozen = freezePositions(doc.p);
          nextP = checked({ ...doc.p, clips: frozen.map((c, j) => (j === entry.idx ? { ...c, [prop]: !c[prop] } : c)) });
          stepDesc = act === 'flip_v' ? '垂直翻轉片段' : '水平鏡像翻轉片段';
        } else if (act === 'freeze') {
          const holdDur = Math.max(0.5, Math.min(15, Number(data.duration) || 2.0));
          const targetSec = Number.isFinite(Number(data.atSec)) ? Number(data.atSec) : at + duration * 0.5;
          const rel = Math.max(0, Math.min(duration, targetSec - at));
          const mediaAt = freezeMediaAt(clip, rel, rate);
          const fAsset = await createFreezeAsset(clip.id, mediaAt, holdDur, { cutout: clip.cutout });
          const fClip = {
            ...freezeClipVisuals(clip, rel),
            ...(fAsset.cutout ? { cutout: fAsset.cutout } : {}),
            id: fAsset.id, uid: randomUUID().slice(0, 8), track: clip.track || 1, start: 0, end: holdDur, at: Number((at + rel).toFixed(2)), muted: true, freezeDur: holdDur,
          };
          const frozen = freezePositions(doc.p);
          const updated = (rel > 0.08 && duration - rel > 0.08)
            ? frozen.flatMap((c, j) => {
                if (j === entry.idx) {
                  const cut = Number(mediaAt.toFixed(3));
                  const { left, right } = splitClipForFreeze(c, cut, rel);
                  return [left, fClip, { ...right, uid: randomUUID().slice(0, 8), at: Number((at + rel + holdDur).toFixed(2)) }];
                }
                if ((c.track || 1) === (clip.track || 1) && (c.at || 0) >= at + duration - 0.05) return [{ ...c, at: Number(((c.at || 0) + holdDur).toFixed(2)) }];
                return [c];
              })
            : frozen.flatMap((c, j) => {
                const insertAt = rel <= 0.08 ? at : at + duration;
                const shifted = (c.track || 1) === (clip.track || 1) && (c.at || 0) >= insertAt - 0.02 ? { ...c, at: Number(((c.at || 0) + holdDur).toFixed(2)) } : c;
                if (j === entry.idx) return rel <= 0.08 ? [{ ...fClip, at: insertAt }, shifted] : [shifted, { ...fClip, at: insertAt }];
                return [shifted];
              });
          nextP = checked({ ...doc.p, mediaIds: [...new Set([...(doc.p.mediaIds || []), fAsset.id])], clips: updated });
          stepDesc = `於 ${(at + rel).toFixed(1)}s 插入 ${holdDur.toFixed(1)}s 定格畫面`;
        } else if (act === 'reverse') {
          const rAsset = await createReverseAsset(clip.id, clip.start, clip.end);
          const frozen = freezePositions(doc.p);
          nextP = checked({
            ...doc.p,
            mediaIds: [...new Set([...(doc.p.mediaIds || []), rAsset.id])],
            clips: frozen.map((c, j) => (j === entry.idx ? { ...c, id: rAsset.id, start: 0, end: rAsset.duration, reversedFrom: clip.id } : c)),
          });
          stepDesc = `已倒放片段 #${entry.idx + 1}`;
        } else {
          throw Error('unsupported_action');
        }
        const saved = await writeProject({ ...doc, p: nextP, lastEditor: 'mcp', notes: stepDesc, updatedAt: Date.now() });
        emitAgentActivity({ phase: 'done', actor: 'MCP 剪輯動作', projectId: saved.id, step: stepDesc, focusClipIndex: entry.idx, focusTimeSec: at });
        broadcast('project-updated', { projectId: saved.id, project: saved, source: 'mcp-clip-action', focusClipIndex: entry.idx, focusTimeSec: at });
        json(res, { ok: true, action: act, step: stepDesc, project: saved }); return;
      }
      if (r === '/api/captions/import-srt') {
        const srtText = String(data.srtText || '');
        const offsetSec = Number(data.offsetSec) || 0;
        const style = data.p?.captionStyle?.style || 'pill';
        const parsed = srtToCues(srtText, style, offsetSec);
        if (!parsed.length) {
          json(res, { ok: false, error: '找不到有效的 SRT／VTT 字幕時間碼' }, 400); return;
        }
        const doc = safeId(data.projectId) ? await readProject(data.projectId).catch(() => null) : null;
        const baseP = data.p || doc?.p;
        if (baseP) {
          const merged = data.replace === false
            ? [...(baseP.captionCues || []), ...parsed].sort((a, b) => a.start - b.start)
            : parsed;
          if (doc && !data.p) {
            const nextP = checked({ ...baseP, captionCues: merged });
            const saved = await writeProject({ ...doc, p: nextP, lastEditor: 'browser', notes: `匯入 ${parsed.length} 句 SRT 字幕`, updatedAt: Date.now() });
            broadcast('project-updated', { projectId: saved.id, project: saved, source: 'srt-import', focusTimeSec: parsed[0]?.start || 0 });
            json(res, { ok: true, cueCount: merged.length, importedCount: parsed.length, cues: merged, revision: saved.revision, project: saved }); return;
          }
          json(res, { ok: true, cueCount: merged.length, importedCount: parsed.length, cues: merged }); return;
        }
        json(res, { ok: true, cueCount: parsed.length, importedCount: parsed.length, cues: parsed }); return;
      }
      if (r === '/api/captions/auto') {
        const doc = safeId(data.projectId) ? await readProject(data.projectId).catch(() => null) : null;
        const baseP = data.p || doc?.p;
        if (!baseP) {
          json(res, { ok: false, error: '找不到時間軸專案資料' }, 400); return;
        }
        if (typeof data.srtText === 'string' && data.srtText.trim()) {
          const style = baseP.captionStyle?.style || 'pill';
          const parsed = srtToCues(data.srtText, style, Number(data.offsetSec) || 0);
          if (!parsed.length) {
            json(res, { ok: false, error: '找不到有效的 SRT／VTT 字幕時間碼' }, 400); return;
          }
          const merged = data.replace === false
            ? [...(baseP.captionCues || []), ...parsed].sort((a, b) => a.start - b.start)
            : parsed;
          if (doc && !data.p) {
            const nextP = checked({ ...baseP, captionCues: merged });
            const saved = await writeProject({ ...doc, p: nextP, lastEditor: 'mcp', notes: `匯入 ${parsed.length} 句 SRT 字幕`, updatedAt: Date.now() });
            emitAgentActivity({ phase: 'done', actor: 'SRT 字幕匯入', projectId: saved.id, step: `已匯入 ${parsed.length} 句字幕`, focusTimeSec: parsed[0]?.start || 0 });
            broadcast('project-updated', { projectId: saved.id, project: saved, source: 'mcp-captions', focusTimeSec: parsed[0]?.start || 0 });
            json(res, { ok: true, engine: 'srt-import', engineLabel: 'SRT 匯入', cueCount: merged.length, cues: merged, revision: saved.revision, project: saved }); return;
          }
          json(res, { ok: true, engine: 'srt-import', engineLabel: 'SRT 匯入', cueCount: merged.length, cues: merged }); return;
        }
        try {
          const catCache = await loadAudioCatalog(root, audioDir);
          const syncMap = new Map();
          for (const it of catCache) {
            if (it.url?.startsWith('/sfx-kit/')) syncMap.set(it.id, path.join(pub, 'sfx-kit', it.url.slice('/sfx-kit/'.length)));
            else if (it.url?.startsWith('/assets/')) syncMap.set(it.id, path.join(pub, it.url.slice(1)));
            else if (it.url?.startsWith('/audio-custom/')) syncMap.set(it.id, path.join(audioDir, path.basename(decodeURIComponent(it.url.replace('/audio-custom/', '')))));
          }
          const resolveFile = (refId) => {
            if (!refId || typeof refId !== 'string') return '';
            const a = assets.get(refId);
            if (a?.file && fs.existsSync(a.file)) return a.file;
            if (syncMap.has(refId) && fs.existsSync(syncMap.get(refId))) return syncMap.get(refId);
            if (refId.startsWith('/audio-custom/')) return path.join(audioDir, path.basename(decodeURIComponent(refId.replace('/audio-custom/', ''))));
            if (refId.startsWith('/sfx-kit/')) return path.join(pub, 'sfx-kit', refId.slice('/sfx-kit/'.length));
            if (refId.startsWith('/assets/')) return path.join(pub, refId.slice(1));
            const cleanId = refId.replace(/[^a-zA-Z0-9._-]/g, '');
            for (const cand of [
              path.join(audioDir, `${cleanId}.wav`),
              path.join(audioDir, `${cleanId}.mp3`),
              path.join(audioDir, path.basename(refId)),
              path.join(pub, 'assets', `${cleanId}.wav`),
              path.join(pub, 'assets', `${cleanId}.mp3`),
            ]) {
              if (fs.existsSync(cand)) return cand;
            }
            return '';
          };
          const result = await autoTranscribeTimeline({
            p: baseP,
            assets,
            resolveFile,
            stateDir: state,
            decisionDir: decisionDirOf(state),
            language: String(data.language || 'auto'),
            engine: String(data.engine || 'auto'),
            scope: String(data.scope || 'timeline'),
            clipIndex: Number.isInteger(Number(data.clipIndex)) ? Number(data.clipIndex) : null,
            layerId: String(data.layerId || ''),
          });
          let cues = result.cues || [];
          if (doc && !data.p) {
            const nextP = checked({ ...baseP, captionCues: cues });
            const saved = await writeProject({ ...doc, p: nextP, lastEditor: 'mcp', notes: `自動生成 ${cues.length} 句字幕（${result.engineLabel}）`, updatedAt: Date.now() });
            emitAgentActivity({ phase: 'done', actor: 'AI 字幕辨識', projectId: saved.id, step: `已用 ${result.engineLabel} 上好 ${cues.length} 句字幕`, focusTimeSec: cues[0]?.start || 0 });
            broadcast('project-updated', { projectId: saved.id, project: saved, source: 'mcp-captions', focusTimeSec: cues[0]?.start || 0 });
            json(res, { ok: true, engine: result.engine, engineLabel: result.engineLabel, cueCount: cues.length, cues, revision: saved.revision, project: saved }); return;
          }
          json(res, { ok: true, engine: result.engine, engineLabel: result.engineLabel, cueCount: cues.length, cues }); return;
        } catch (err) {
          json(res, { ok: false, code: err.code || 'FAILED', error: err.message || '自動字幕辨識失敗' }, err.code === 'NO_AUDIO' ? 409 : 400); return;
        }
      }
      if (r === '/api/audio/auto-duck') {
        if (!safeId(data.projectId)) throw Error('missing');
        const doc = await readProject(data.projectId);
        const layers = doc.p.layers || [];
        const cueSpans = (doc.p.captionCues || []).filter((c) => Number(c.end) > Number(c.start)).map((c) => ({ start: Number(c.start), end: Number(c.end) }));
        const clipSpans = placement(doc.p).filter((e) => e.track === 1 && !e.clip.muted).map((e) => ({ start: e.at, end: e.at + e.duration }));
        const spans = cueSpans.length ? cueSpans : clipSpans;
        const duckVol = Number.isFinite(Number(data.duckVol)) ? Number(data.duckVol) : 0.22;
        const targetId = String(data.layerId || '').trim();
        const duckedLayerIds = [];
        const nextLayers = layers.map((l) => {
          if (l.kind !== 'sfx') return l;
          const match = targetId ? l.id === targetId : !l.linkUid;
          if (!match) return l;
          duckedLayerIds.push(l.id);
          return { ...l, volumeCurve: buildAutoDuckVolumeCurve(Number(l.start) || 0, Math.max(0.2, Number(l.duration) || 3), spans, duckVol, 0.24) };
        });
        const nextP = checked({ ...doc.p, layers: nextLayers });
        const saved = await writeProject({ ...doc, p: nextP, lastEditor: 'mcp', notes: `自動閃避 ${duckedLayerIds.length} 條 BGM 音軌`, updatedAt: Date.now() });
        emitAgentActivity({ phase: 'done', actor: 'AI 混音閃避', projectId: saved.id, step: `已為 ${duckedLayerIds.length} 條 BGM 套用自動閃避曲線` });
        broadcast('project-updated', { projectId: saved.id, project: saved, source: 'mcp-auto-duck' });
        json(res, { ok: true, duckedLayerIds, revision: saved.revision, project: saved }); return;
      }
      if (r === '/api/chat-collab/plan') {
        if (!safeId(data.projectId)) throw Error('missing');
        const doc = await readProject(data.projectId);
        const items = Array.isArray(data.planItems) ? data.planItems.slice(0, 12) : [];
        const opening = String(data.opening || `已分析目前專案「${doc.p?.name || doc.id}」的素材與節奏，以下係建議剪輯方向：`).slice(0, 300);
        const estDur = Number.isFinite(Number(data.estimatedDurationSec)) ? Number(data.estimatedDurationSec) : (lengthOf(doc.p) / (doc.p.fps || 30));
        const studioUrl = `${base}/?project=${encodeURIComponent(doc.id)}`;
        const planRec = {
          id: `plan-${Date.now().toString(36)}`,
          ts: Date.now(),
          opening,
          estimatedDurationSec: Math.round(estDur * 10) / 10,
          planItems: items,
          openQuestions: Array.isArray(data.openQuestions) ? data.openQuestions.slice(0, 5) : [],
        };
        const saved = await writeProject({
          ...doc,
          lastEditor: 'mcp',
          chatPlans: [planRec, ...(Array.isArray(doc.chatPlans) ? doc.chatPlans : [])].slice(0, 20),
          updatedAt: Date.now(),
        });
        emitAgentActivity({ phase: 'done', actor: 'AI 方案規劃', projectId: saved.id, step: `已紀錄剪輯方案 (${items.length} 項)`, detail: opening });
        const lines = [
          opening,
          '',
          ...items.map((it, i) => `${i + 1}. **${String(it.category || '項目')}**：${String(it.summary || '')}${it.details ? ` — ${String(it.details)}` : ''}`),
          '',
          `預計片長：**${planRec.estimatedDurationSec}s** · [在 Alter Cut Studio 打開同步編輯](${studioUrl})`,
        ];
        if (planRec.openQuestions.length) {
          lines.push('', '**請拍板或直接告訴我調整：**', ...planRec.openQuestions.map((q, i) => `- ${i + 1}. ${q}`));
        }
        json(res, { ok: true, projectId: saved.id, revision: saved.revision, studioUrl, plan: planRec, markdownCard: lines.join('\n') }); return;
      }
      if (r === '/api/chat-collab/deliver') {
        if (!safeId(data.projectId)) throw Error('missing');
        const doc = await readProject(data.projectId);
        const pNow = doc.p || initial();
        const fpsNow = pNow.fps || 30;
        const totalDur = Math.round((lengthOf(pNow) / fpsNow) * 10) / 10;
        const revLabel = String(data.revisionLabel || `r${String(doc.revision || 1).padStart(3, '0')}`);
        const changes = Array.isArray(data.changes) ? data.changes.slice(0, 16) : [];
        const studioUrl = `${base}/?project=${encodeURIComponent(doc.id)}`;
        const expId = typeof data.exportJobId === 'string' ? data.exportJobId : '';
        const expExt = pNow.outputFormat || 'mp4';
        const exportUrl = expId ? `${base}/export/${encodeURIComponent(expId)}.${expExt}?play=1` : null;

        let stripUrl = null;
        let stripPath = null;
        const firstClip = pNow.clips?.[0];
        const firstAsset = firstClip ? assets.get(firstClip.id) : null;
        if (firstAsset?.file && fs.existsSync(firstAsset.file)) {
          const stripName = `strip-${doc.id}-${revLabel.replace(/[^a-zA-Z0-9_-]/g, '')}-${Date.now().toString(36)}.jpg`;
          const destStrip = path.join(collabStripsDir, stripName);
          const span = Math.max(0.4, (firstClip.end || firstAsset.duration || 2) - (firstClip.start || 0));
          const stepFps = (4 / span).toFixed(4);
          try {
            await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-ss', String(firstClip.start || 0), '-t', String(span), '-i', firstAsset.file, '-vf', `fps=${stepFps},scale=240:-2,tile=4x1`, '-frames:v', '1', '-q:v', '4', destStrip], { timeout: 25000 });
            if (fs.existsSync(destStrip)) {
              stripPath = destStrip;
              stripUrl = `${base}/api/collab-strip/${stripName}`;
            }
          } catch {}
        }

        const receipt = {
          id: `dlv-${Date.now().toString(36)}`,
          ts: Date.now(),
          revisionLabel: revLabel,
          revision: doc.revision || 1,
          summary: String(data.summary || '已完成本輪剪輯改動'),
          changes,
          stripUrl,
          exportUrl,
        };
        const saved = await writeProject({
          ...doc,
          lastEditor: 'mcp',
          deliveries: [receipt, ...(Array.isArray(doc.deliveries) ? doc.deliveries : [])].slice(0, 20),
          updatedAt: Date.now(),
        });
        emitAgentActivity({ phase: 'done', actor: 'AI 成片交付', projectId: saved.id, step: `交付 ${revLabel}：${receipt.summary}` });

        const rows = changes.map((c) => `| ${String(c.timeRange || '00:00')} | ${String(c.whatChanged || '')} | ${String(c.whereToLook || '')} |`);
        const md = [
          `### Alter Cut 版本回條 · \`${revLabel}\` (rev ${saved.revision})`,
          `- **摘要**：${receipt.summary}`,
          `- **規格**：\`${pNow.size || 'tall'}\` · \`${fpsNow} fps\` · 片長 \`${totalDur}s\``,
          `- **同步工作台**：[開啟 Alter Cut Studio (${saved.id})](${studioUrl})`,
          ...(exportUrl ? [`- **成片播放／下載**：${exportUrl}`] : []),
          ...(stripUrl ? [`- **關鍵影格預覽條**：${stripUrl}`] : []),
          ...(rows.length ? ['', '| 時碼 | 改動重點 | 試看／試聽檢查點 |', '|---|---|---|', ...rows] : []),
          '',
          '> 可直接回覆指定秒數微調（例如：「`00:03` 標題細少少」或「呢套調色幾好，幫我記低做這個 IP 的常用風格」）。',
        ].join('\n');
        json(res, { ok: true, projectId: saved.id, revision: saved.revision, studioUrl, stripPath, stripUrl, exportUrl, markdownCard: md }); return;
      }
      if (r === '/api/style-profiles') {
        const list = await readStyleProfiles();
        let extracted = {};
        if (safeId(data.projectId)) {
          const doc = await readProject(data.projectId).catch(() => null);
          const cp = doc?.p;
          if (cp) {
            const c0 = cp.clips?.[0] || {};
            extracted = {
              filter: c0.filter || 'none',
              adjust: c0.adjust || null,
              transition: c0.transition || cp.transition || 'cut',
              transitionDuration: c0.transitionDuration ?? 0.45,
              captionStyle: cp.captionStyle || null,
              mockup: c0.mockup || null,
              loudnorm: Boolean(cp.exportConfig?.loudnorm),
            };
          }
        }
        const profile = {
          id: safeId(data.id) ? data.id : `ip-${Date.now().toString(36)}`,
          name: String(data.name || '未命名 IP 風格').slice(0, 80),
          brandName: String(data.brandName || data.name || '').slice(0, 80),
          updatedAt: Date.now(),
          filter: data.filter ?? extracted.filter ?? 'none',
          adjust: data.adjust !== undefined ? normalizeColorAdjust(data.adjust) : extracted.adjust,
          transition: data.transition ?? extracted.transition ?? 'cut',
          transitionDuration: Number.isFinite(Number(data.transitionDuration)) ? Number(data.transitionDuration) : (extracted.transitionDuration ?? 0.45),
          captionStyle: data.captionStyle ? normalizeCaptionStyle(data.captionStyle) : extracted.captionStyle,
          mockup: data.mockup !== undefined ? normalizeClipMockup(data.mockup) : extracted.mockup,
          loudnorm: data.loudnorm !== undefined ? Boolean(data.loudnorm) : Boolean(extracted.loudnorm),
          pacingNotes: String(data.pacingNotes || '').slice(0, 400),
          visualNotes: String(data.visualNotes || '').slice(0, 400),
        };
        const nextList = [profile, ...list.filter((x) => x.id !== profile.id && x.name !== profile.name)];
        await writeStyleProfiles(nextList);
        json(res, { ok: true, profile, total: nextList.length }); return;
      }
      if (r === '/api/style-profiles/apply') {
        if (!safeId(data.projectId)) throw Error('missing');
        const list = await readStyleProfiles();
        const prof = list.find((x) => x.id === data.profileId || x.name === data.name);
        if (!prof) throw Error('missing');
        const doc = await readProject(data.projectId);
        const nextClips = (doc.p.clips || []).map((c, idx) => ({
          ...c,
          ...(prof.filter && prof.filter !== 'none' ? { filter: prof.filter } : {}),
          ...(prof.adjust ? { adjust: prof.adjust } : {}),
          ...(idx > 0 && prof.transition ? { transition: prof.transition, transitionDuration: prof.transitionDuration } : {}),
          ...(prof.mockup && idx === 0 ? { mockup: prof.mockup } : {}),
        }));
        const nextP = checked({
          ...doc.p,
          ...(prof.transition ? { transition: prof.transition } : {}),
          ...(prof.captionStyle ? { captionStyle: prof.captionStyle } : {}),
          ...(prof.loudnorm ? { exportConfig: { ...(doc.p.exportConfig || {}), loudnorm: true } } : {}),
          clips: nextClips,
        });
        const saved = await writeProject({ ...doc, p: nextP, lastEditor: 'mcp', notes: `已套用 IP 風格「${prof.name}」`, updatedAt: Date.now() });
        emitAgentActivity({ phase: 'done', actor: 'IP 風格記憶', projectId: saved.id, step: `已套用「${prof.name}」` });
        broadcast('project-updated', { projectId: saved.id, project: saved, source: 'mcp-style' });
        json(res, { ok: true, profile: prof, project: saved }); return;
      }
      if (r === '/api/timeline/check-baked') {
        try {
          const doc = data.projectId ? await readProject(data.projectId) : null;
          const out = await detectBakedElements({
            project: doc,
            assetsMap: assets,
            videoPath: typeof data.videoPath === 'string' && data.videoPath.trim() ? data.videoPath.trim() : '',
            clipIndices: Array.isArray(data.clipIndices) ? data.clipIndices : null,
            timeRange: Array.isArray(data.timeRange) ? data.timeRange : null,
            sampleCount: Number(data.sampleCount) || 5,
          });
          json(res, out);
        } catch (e) { json(res, { ok: false, code: e.code || 'FAILED', error: e.message }, e.code === 'SOURCE_MISSING' ? 404 : 400); }
        return;
      }
      if (r === '/api/timeline/component') {
        if (!safeId(data.projectId)) throw Error('missing');
        const doc = await readProject(data.projectId);
        const action = String(data.action || 'list');
        const curLayers = Array.isArray(doc.p?.layers) ? doc.p.layers : [];
        const compId = typeof data.componentId === 'string' ? data.componentId.trim() : '';

        if (action === 'list') {
          const map = new Map();
          for (const l of curLayers) {
            if (!l.componentId) continue;
            if (!map.has(l.componentId)) map.set(l.componentId, { componentId: l.componentId, componentName: l.componentName || l.componentId, members: [] });
            map.get(l.componentId).members.push({ id: l.id, track: l.track, kind: l.kind, presetId: l.presetId, label: l.label, start: l.start, duration: l.duration, hidden: l.hidden, locked: l.locked });
          }
          json(res, { ok: true, projectId: doc.id, revision: doc.revision, components: [...map.values()] });
          return;
        }
        if (action === 'expand' || action === 'collapse') {
          broadcast('component-ui', { projectId: doc.id, componentId: compId, expanded: action === 'expand', selectLayerId: data.layerId || '' });
          if (action === 'expand' && compId) {
            const firstM = curLayers.find((l) => l.componentId === compId && (!data.layerId || l.id === data.layerId));
            if (firstM) emitAgentActivity({ phase: 'step', actor: 'MCP 組件編輯', projectId: doc.id, step: '展開組合「' + (firstM.componentName || compId) + '」', track: firstM.track, focusTimeSec: firstM.start, focusLayerId: firstM.id });
          }
          json(res, { ok: true, projectId: doc.id, componentId: compId, expanded: action === 'expand', revision: doc.revision });
          return;
        }
        if (Number.isInteger(data.baseRevision) && data.baseRevision !== doc.revision && !data.force) {
          json(res, { ok: false, code: 'REVISION_CONFLICT', error: '時間軸版本已更新，請重新讀取再編輯組件。', currentRevision: doc.revision, expectedRevision: data.baseRevision }, 409);
          return;
        }
        let nextLayers = structuredClone(curLayers);
        let focusLayerId = data.layerId || '';
        const deepMerge = (base, p) => {
          const out = { ...(base || {}) };
          for (const [k, v] of Object.entries(p || {})) {
            if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) out[k] = deepMerge(out[k], v);
            else out[k] = v;
          }
          return out;
        };
        if (action === 'edit_member') {
          const idx = nextLayers.findIndex((l) => l.id === data.layerId && (!compId || l.componentId === compId));
          if (idx < 0) { json(res, { ok: false, code: 'NOT_FOUND', error: '找不到組件內指定圖層。' }, 404); return; }
          if (nextLayers[idx].locked && !Object.prototype.hasOwnProperty.call(data.patch || {}, 'locked')) { json(res, { ok: false, code: 'LOCKED', error: '該圖層已鎖定，請先解鎖再修改。' }, 409); return; }
          nextLayers[idx] = deepMerge(nextLayers[idx], data.patch || {});
        } else if (action === 'duplicate_member') {
          const src = nextLayers.find((l) => l.id === data.layerId && (!compId || l.componentId === compId));
          if (!src) { json(res, { ok: false, code: 'NOT_FOUND', error: '找不到組件內指定圖層。' }, 404); return; }
          const dupId = (data.newLayerId && /^[\w-]{2,64}$/.test(data.newLayerId)) ? data.newLayerId : 'ly-' + randomUUID().slice(0, 8);
          const dup = { ...structuredClone(src), id: dupId, start: Math.round((Number(src.start || 0) + Number(data.offsetSec ?? 0.25)) * 1000) / 1000 };
          if (data.patch) Object.assign(dup, deepMerge(dup, data.patch));
          nextLayers.push(dup);
          focusLayerId = dupId;
        } else if (action === 'delete_member') {
          const beforeLen = nextLayers.length;
          nextLayers = nextLayers.filter((l) => !(l.id === data.layerId && (!compId || l.componentId === compId)));
          if (nextLayers.length === beforeLen) { json(res, { ok: false, code: 'NOT_FOUND', error: '找不到組件內指定圖層。' }, 404); return; }
          focusLayerId = '';
        } else if (action === 'add_member') {
          if (!compId || !data.layer || typeof data.layer !== 'object') throw Error('missing');
          const exist = nextLayers.find((l) => l.componentId === compId);
          const newId = data.layer.id || ('ly-' + randomUUID().slice(0, 8));
          nextLayers.push({ ...data.layer, id: newId, componentId: compId, componentName: data.componentName || exist?.componentName || compId });
          focusLayerId = newId;
        } else if (action === 'group') {
          const ids = new Set(Array.isArray(data.layerIds) ? data.layerIds : []);
          const gid = compId || ('comp-' + randomUUID().slice(0, 8));
          nextLayers = setComponent(nextLayers, ids, gid, String(data.componentName || '組合').slice(0, 64));
        } else if (action === 'ungroup') {
          const ids = new Set(nextLayers.filter((l) => l.componentId === compId).map((l) => l.id));
          nextLayers = setComponent(nextLayers, ids);
        } else {
          throw Error('unsupported_action');
        }
        const merged = checked({ ...doc.p, layers: nextLayers });
        const saved = await writeProject({ ...doc, p: merged, notes: data.summary || ('組件操作：' + action), agent: data.agent || 'MCP 代理', lastEditor: 'mcp', updatedAt: Date.now() }, undefined, { previous: doc, options: { ...data, autoGroup: false } });
        const fl = (saved.p.layers || []).find((l) => l.id === focusLayerId);
        broadcast('component-ui', { projectId: saved.id, componentId: compId || fl?.componentId || '', expanded: action !== 'ungroup', selectLayerId: focusLayerId });
        emitAgentActivity({ phase: 'done', actor: data.actor || 'MCP 組件編輯', projectId: saved.id, step: data.summary || ('已更新組合元素 (' + action + ')'), track: fl?.track || 'FX', focusTimeSec: Number(fl?.start || 0), focusLayerId });
        broadcast('project-updated', { projectId: saved.id, project: saved, source: 'mcp-component', track: fl?.track || 'FX', focusTimeSec: Number(fl?.start || 0), focusLayerId });
        json(res, { ok: true, projectId: saved.id, action, componentId: compId, layerId: focusLayerId, revision: saved.revision, layer: fl || null, project: saved });
        return;
      }
      if (r === '/api/storyboard/draft') {
        if (!safeId(data.projectId)) throw Error('missing');
        const doc = await readProject(data.projectId);
        const draft = await saveStoryboardDraft(state, doc, data);
        broadcast('storyboard-updated', { projectId: doc.id, draft, currentRevision: doc.revision });
        json(res, { ok: true, currentRevision: doc.revision, hasConflict: false, draft });
        return;
      }
      if (r === '/api/storyboard/variants') {
        if (!safeId(data.projectId)) throw Error('missing');
        try {
          const doc = await readProject(data.projectId);
          const draft = await updateShotVariants(state, doc.id, data.shotId, data.variants || [], { force: !!data.force });
          broadcast('storyboard-updated', { projectId: doc.id, draft, currentRevision: doc.revision });
          json(res, { ok: true, currentRevision: doc.revision, hasConflict: Number(draft.baseRevision) !== Number(doc.revision), draft });
        } catch (e) { json(res, { ok: false, code: e.code || 'FAILED', error: e.message }, e.code === 'SHOT_LOCKED' ? 409 : 400); }
        return;
      }
      if (r === '/api/storyboard/select') {
        if (!safeId(data.projectId)) throw Error('missing');
        try {
          const doc = await readProject(data.projectId);
          const draft = await selectShotOption(state, doc.id, data);
          broadcast('storyboard-updated', { projectId: doc.id, draft, currentRevision: doc.revision });
          json(res, { ok: true, currentRevision: doc.revision, hasConflict: Number(draft.baseRevision) !== Number(doc.revision), draft });
        } catch (e) { json(res, { ok: false, code: e.code || 'FAILED', error: e.message }, e.code === 'SHOT_LOCKED' ? 409 : 400); }
        return;
      }
      if (r === '/api/storyboard/approve') {
        if (!safeId(data.projectId)) throw Error('missing');
        try {
          const doc = await readProject(data.projectId);
          const { draft, approvedCount } = await approveStoryboardShots(state, doc.id, data);
          broadcast('storyboard-updated', { projectId: doc.id, draft, currentRevision: doc.revision });
          json(res, { ok: true, approvedCount, currentRevision: doc.revision, hasConflict: Number(draft.baseRevision) !== Number(doc.revision), draft });
        } catch (e) { json(res, { ok: false, code: e.code || 'FAILED', error: e.message }, 400); }
        return;
      }
      if (r === '/api/storyboard/rebase') {
        if (!safeId(data.projectId)) throw Error('missing');
        const doc = await readProject(data.projectId);
        const draft = await rebaseStoryboardDraft(state, doc);
        broadcast('storyboard-updated', { projectId: doc.id, draft, currentRevision: doc.revision });
        json(res, { ok: true, currentRevision: doc.revision, hasConflict: false, draft });
        return;
      }
      if (r === '/api/storyboard/apply') {
        if (!safeId(data.projectId)) throw Error('missing');
        try {
          const doc = await readProject(data.projectId);
          const draft = await readStoryboardDraft(state, doc.id);
          if (!draft) { json(res, { ok: false, code: 'NOT_FOUND', error: '找不到分鏡草稿。' }, 404); return; }
          const nextP = applyDraftToProject(draft, doc, { expectedRevision: data.expectedRevision, shotIds: data.shotIds });
          const checkedP = checked(nextP);
          const saved = await writeProject({ ...doc, p: checkedP, notes: '已套用已批准之 AI 分鏡方案', agent: '分鏡審批工作台', lastEditor: 'mcp', updatedAt: Date.now() }, undefined, { previous: doc, options: { ...data, autoGroup: false } });
          draft.baseRevision = saved.revision;
          draft.updatedAt = Date.now();
          await fsp.writeFile(path.join(state, 'storyboards', doc.id + '.json'), JSON.stringify(draft, null, 2));
          emitAgentActivity({ phase: 'done', actor: 'AI 分鏡工作台', projectId: saved.id, step: '已套用已批准分鏡方案（' + draft.shots.length + ' 鏡）', track: 'V1', focusTimeSec: Number(draft.shots[0]?.start || 0), focusClipIndex: 0 });
          broadcast('storyboard-updated', { projectId: saved.id, draft, currentRevision: saved.revision });
          broadcast('project-updated', { projectId: saved.id, project: saved, source: 'storyboard-apply', track: 'V1', focusTimeSec: Number(draft.shots[0]?.start || 0) });
          json(res, { ok: true, projectId: saved.id, revision: saved.revision, draft, project: saved });
        } catch (e) {
          json(res, { ok: false, code: e.code || 'FAILED', error: e.message, pendingShotIds: e.pendingShotIds, draftBaseRevision: e.draftBaseRevision, expectedRevision: e.expectedRevision, currentRevision: e.currentRevision }, e.status || 400);
        }
        return;
      }
      if (r === '/api/storyboard/assets') {
        const items = searchStoryboardAssets({ assetsList: listAssets(), query: data.query, orientation: data.orientation, minDuration: data.minDuration });
        json(res, { ok: true, count: items.length, assets: items });
        return;
      }
      if (r === '/api/timeline/organize') {
        // 一鍵整理軌道：只改效果圖層的顯示行，不改時間、疊放次序或渲染結果。
        if (!safeId(data.projectId)) throw Error('missing');
        const doc = await readProject(data.projectId);
        const result = organizeTracks(doc.p.layers || [], doc.p.trackStates || {});
        if (!result.moved || data.dryRun) { json(res, { ok: true, dryRun: !!data.dryRun, moved: result.moved, rowsBefore: result.before, rowsAfter: result.after }); return; }
        const saved = await writeProject({ ...doc, p: checked({ ...doc.p, layers: result.layers }), agent: data.agent || 'MCP 代理', lastEditor: 'mcp', updatedAt: Date.now() }, undefined, { previous: doc, options: data });
        broadcast('project-updated', { projectId: saved.id, project: saved, source: 'organize-tracks' });
        json(res, { ok: true, moved: result.moved, rowsBefore: result.before, rowsAfter: result.after, revision: saved.revision });
        return;
      }
      if (r === '/api/timeline/patch') {
        if (!safeId(data.projectId)) throw Error('missing');
        let createdNew = false;
        let doc = await readProject(data.projectId).catch((e) => {
          if (e.message === 'missing') {
            createdNew = true;
            return { id: data.projectId, p: initial(), notes: '' };
          }
          throw e;
        });
        if (
          !createdNew &&
          Number.isInteger(data.baseRevision) &&
          Number(doc.revision || 0) > data.baseRevision &&
          doc.lastEditor === 'browser' &&
          !data.force
        ) {
          json(res, {
            ok: false,
            error: 'conflict',
            code: 'BROWSER_VERSION_CONFLICT',
            message: '使用者剛在瀏覽器修改過時間軸，請先重讀最新狀態再合併改動（瀏覽器修改優先）。',
            currentRevision: doc.revision,
            project: doc,
          }, 409);
          return;
        }
        const warnings = detectModelCapWarnings(data.patch || {});
        const merged = checked({ ...doc.p, ...(data.patch || {}) });
        const saved = await writeProject({
          ...doc,
          p: merged,
          notes: data.summary || doc.notes || '',
          agent: data.agent || 'MCP 代理',
          lastEditor: 'mcp',
          updatedAt: Date.now(),
        },undefined,{previous:doc,options:data});
        const ops = diffProjectOps(doc.p, saved.p);
        const primaryOp = ops[0] || null;
        const focusTimeSec = Number.isFinite(data.focusTimeSec) ? data.focusTimeSec : (primaryOp?.focusTimeSec ?? undefined);
        const focusTrack = data.track || primaryOp?.track || '';
        const focusLayerId = data.focusLayerId || primaryOp?.focusLayerId || '';
        const focusCueId = data.focusCueId || primaryOp?.focusCueId || '';
        const focusClipIndex = Number.isInteger(data.focusClipIndex) ? data.focusClipIndex : primaryOp?.focusClipIndex;
        const stepLabel = data.summary || primaryOp?.label || '已同步更新時間軸';
        const stepDetail = primaryOp?.detail || '';
        const [cw, ch] = canvasSize(saved.p);
        const scale = saved.p.ultraHD && ['wide', 'tall'].includes(saved.p.size) ? 4 : saved.p.fullHD ? 2 : 1;
        const outputDimensions = saved.p.customCanvas || [cw * scale, ch * scale];
        const changedFields = Object.keys(data.patch || {});
        emitAgentActivity({
          phase: 'done',
          actor: data.actor || 'MCP 剪輯代理',
          projectId: saved.id,
          step: stepLabel,
          detail: stepDetail,
          track: focusTrack,
          ...(Number.isFinite(focusTimeSec) ? { focusTimeSec } : {}),
          focusLayerId,
          focusClipIndex,
          focusCueId,
        });
        if (createdNew) broadcast('projects-changed', { id: saved.id });
        broadcast('project-updated', {
          projectId: saved.id,
          project: saved,
          source: 'mcp-patch',
          track: focusTrack,
          step: stepLabel,
          detail: stepDetail,
          ...(Number.isFinite(focusTimeSec) ? { focusTimeSec } : {}),
          focusLayerId,
          focusClipIndex,
          focusCueId,
        });
        json(res, { ok: true, id: saved.id, projectId: saved.id, revision: saved.revision, changedFields, outputDimensions, warnings, project: saved }); return;
      }
      // AI 睇某一秒嘅畫面，連每個元素嘅位置
      if (r === '/api/stage/frame') {
        const doc = await readProject(data.projectId), time = Math.max(0, Number(data.timeSec) || 0);
        json(res, { ok: true, projectId: doc.id, revision: doc.revision, timeSec: time, units: 'percent of the canvas; box = [left, top, width, height]; corners = [top-left x,y, top-right x,y, bottom-right x,y, bottom-left x,y]', ...(await stageFrame(doc.p, time, { grid: data.grid !== false })) }); return;
      }
      // AI 將元素四隻角貼去牆、地面、招牌或者螢幕
      if (r === '/api/timeline/pin') {
        let doc = await readProject(data.projectId);
        const newer = () => Number.isInteger(data.baseRevision) && Number(doc.revision || 0) > data.baseRevision && doc.lastEditor === 'browser' && !data.force;
        if (newer()) { json(res, { ok: false, error: 'conflict', code: 'BROWSER_VERSION_CONFLICT', currentRevision: doc.revision }, 409); return; }
        const isClip = Number.isInteger(data.clipIndex); let p = structuredClone(doc.p);
        const li = isClip ? -1 : (p.layers || []).findIndex((l) => l.id === data.layerId), find = () => (isClip ? p.clips?.[data.clipIndex] : p.layers?.find((l) => l.id === data.layerId)); let item = find();
        if (!item || (!isClip && ['sfx', 'filter'].includes(item.kind))) { json(res, { ok: false, error: '找不到這個圖層或片段，或它不能貼上平面' }, 400); return; }
        const slot = isClip ? clipPlacement(p)[data.clipIndex] : { at: item.start, duration: item.duration }, flat = (v) => (Array.isArray(v) && Array.isArray(v[0]) ? v.flat() : v)?.map?.(Number);
        if (data.remove) { delete item.pin; const kf = isClip ? item.keyframes : item.props?.keyframes; for (const pt of kf?.points || []) delete pt.pin; }
        else {
          const moves = (Array.isArray(data.keyframes) ? data.keyframes : []).map((k) => ({ t: Number(k.timeSec) - slot.at, q: flat(k.corners) })), q = flat(data.corners) || moves[0]?.q || item.pin?.q;
          const wrong = [q, ...moves.map((m) => m.q)].some((v) => !quadOk(v)) ? '四隻角要順次序：左上、右上、右下、左下，而且不能交叉或反摺' : moves.some((m) => !Number.isFinite(m.t) || m.t < -0.01 || m.t > slot.duration + 0.01) ? `關鍵影格要在 ${slot.at.toFixed(2)} 至 ${(slot.at + slot.duration).toFixed(2)} 秒之內` : '';
          if (wrong) { json(res, { ok: false, error: wrong }, 400); return; }
          let src = item.pin?.src;
          if (!src || data.remeasure) {
            // 量原本未拉角嘅外框；等入場動畫定咗先量
            const bare = structuredClone(p), it = isClip ? bare.clips[data.clipIndex] : bare.layers[li]; delete it.pin;
            const t = slot.at + (isClip ? Math.min(0.2, slot.duration / 2) : Math.max(0.2, Math.min(2.4, slot.duration - 0.35))), hit = (await stageFrame(bare, t, { picture: false })).items.find((x) => (isClip ? x.clipIndex === data.clipIndex : x.layerId === data.layerId));
            if (!hit) { json(res, { ok: false, error: '這個元素在畫面上看不到，未能量度大小' }, 400); return; }
            src = hit.box;
            // 量度嗰陣用戶可能改過工程：用最新嗰份再寫，唔會冚走佢嘅改動
            const was = item; doc = await readProject(data.projectId); p = structuredClone(doc.p); item = find();
            if (newer() || !item || item.id !== was.id || item.uid !== was.uid || item.presetId !== was.presetId) { json(res, { ok: false, error: '元素在處理期間改動了，請重新讀取工程', code: 'BROWSER_VERSION_CONFLICT', currentRevision: doc.revision }, 409); return; }
          }
          // 俾新位置就取代舊動作，唔係舊關鍵影格會繼續帶住佢行
          if (data.corners || moves.length) for (const pt of (isClip ? item.keyframes : item.props?.keyframes)?.points || []) delete pt.pin;
          item.pin = { on: true, src, q, ...(data.shadow === false ? {} : data.shadow ? { shadow: { ...item.pin?.shadow, ...data.shadow } } : item.pin?.shadow ? { shadow: item.pin.shadow } : {}) };
          if (moves.length) { const at = isClip ? item : (item.props ||= {}), b = isClip ? baseValuesForClip(item) : baseValuesForLayer(item); for (const m of moves) at.keyframes = upsertKeyframeAt(at.keyframes, Math.max(0, m.t), { pin: m.q }, b, slot.duration); for (const pt of at.keyframes.points) if (moves.length > 1 && data.ease) pt.ease = data.ease; }
        }
        const merged = checked(p), label = item.label || item.id, saved = await writeProject({ ...doc, p: merged, notes: data.summary || `貼合平面 ${label}`, agent: data.agent || 'MCP 代理', lastEditor: 'mcp', updatedAt: Date.now() }, undefined, { previous: doc, options: data });
        const out = isClip ? saved.p.clips[data.clipIndex] : saved.p.layers.find((l) => l.id === data.layerId), look = Math.min(slot.at + slot.duration - 0.05, slot.at + Math.max(0.2, Math.min(2.4, slot.duration - 0.35)));
        emitAgentActivity({ phase: 'done', actor: data.actor || 'MCP 剪輯代理', projectId: saved.id, step: data.remove ? `還原平面 · ${label}` : `貼合平面 · ${label}`, detail: '', track: isClip ? `V${item.track || 1}` : item.track || 'FX', focusTimeSec: look, ...(isClip ? { focusClipIndex: data.clipIndex } : { focusLayerId: item.id }) });
        broadcast('project-updated', { projectId: saved.id, project: saved, source: 'mcp-patch', focusTimeSec: look, ...(isClip ? { focusClipIndex: data.clipIndex } : { focusLayerId: item.id }) });
        json(res, { ok: true, projectId: saved.id, revision: saved.revision, pin: out?.pin || null, timeSec: look, ...(await lookAt(saved.p, look, data)) }); return;
      }
      // AI 移除背景／顯示返背景／加剪影陰影。處理需時，未完就回傳進度，叫佢再問
      if (r === '/api/timeline/cutout') {
        const first = await readProject(data.projectId), clip = Number.isInteger(data.clipIndex) ? first.p?.clips?.[data.clipIndex] : null;
        if (!clip) { json(res, { ok: false, error: '找不到這個片段' }, 400); return; }
        const conflict = (doc) => Number.isInteger(data.baseRevision) && Number(doc.revision || 0) > data.baseRevision && doc.lastEditor === 'browser' && !data.force;
        if (conflict(first)) { json(res, { ok: false, error: 'conflict', code: 'BROWSER_VERSION_CONFLICT', currentRevision: first.revision }, 409); return; }
        let ready = normalizeCutout(clip.cutout, clip);
        if (data.on !== false && !ready && (data.on === true || data.shadow === undefined)) {
          let q; for (const until = Date.now() + 45000; ;) { q = cutoutStatus({ id: clip.id, start: clip.start, end: clip.end }); if (['done', 'failed'].includes(q.status) || Date.now() > until) break; await new Promise((ok) => setTimeout(ok, 800)); }
          if (q.status === 'failed') { json(res, { ok: false, error: q.error }, 400); return; }
          if (q.status !== 'done') { json(res, { ok: true, status: 'working', progress: q.progress, next: 'Call this tool again with the same arguments until status is done.' }); return; }
          ready = q.cutout;
        }
        // 等嗰陣用戶可能改過工程，所以重新讀一次先寫入
        const doc = await readProject(data.projectId), p = structuredClone(doc.p), item = p.clips?.[data.clipIndex];
        if (conflict(doc) || !item || item.id !== clip.id || item.uid !== clip.uid) { json(res, { ok: false, error: '片段在處理期間改動了，請重新讀取工程', code: 'BROWSER_VERSION_CONFLICT', currentRevision: doc.revision }, 409); return; }
        if (ready) { const c = normalizeCutout({ ...ready, on: data.on === undefined ? (ready.on !== false) : Boolean(data.on) }, item); if (!c) { json(res, { ok: false, error: '片段長度改變了，請再試一次' }, 409); return; } item.cutout = c; }
        if (data.shadow === false) delete item.shadow; else if (data.shadow) item.shadow = normalizeShadow({ on: true, angle: 45, dist: 1.2, blur: 1.5, opacity: 45, ...item.shadow, ...(data.shadow === true ? {} : data.shadow) });
        const slot = clipPlacement(p)[data.clipIndex], saved = await writeProject({ ...doc, p: checked(p), notes: data.summary || `移除背景 #${data.clipIndex + 1}`, agent: data.agent || 'MCP 代理', lastEditor: 'mcp', updatedAt: Date.now() }, undefined, { previous: doc, options: data }), look = slot.at + Math.min(slot.duration / 2, Math.max(0.1, slot.duration - 0.05)), out = saved.p.clips[data.clipIndex];
        broadcast('project-updated', { projectId: saved.id, project: saved, source: 'mcp-patch', focusTimeSec: look, focusClipIndex: data.clipIndex });
        json(res, { ok: true, status: 'done', projectId: saved.id, revision: saved.revision, backgroundRemoved: Boolean(out.cutout?.on), shadow: out.shadow || null, timeSec: look, ...(await lookAt(saved.p, look, data)) }); return;
      }
      // 裁剪片段：只遮住邊位，原素材完整保留
      if (r === '/api/timeline/crop') {
        const doc = await readProject(data.projectId);
        if (Number.isInteger(data.baseRevision) && Number(doc.revision || 0) > data.baseRevision && doc.lastEditor === 'browser' && !data.force) { json(res, { ok: false, error: 'conflict', code: 'BROWSER_VERSION_CONFLICT', currentRevision: doc.revision }, 409); return; }
        const p = structuredClone(doc.p), item = Number.isInteger(data.clipIndex) ? p.clips?.[data.clipIndex] : null;
        if (!item) { json(res, { ok: false, error: '找不到這個片段' }, 400); return; }
        if (item.mockup) { json(res, { ok: false, error: '裝置外框內的影片請用外框的取景設定' }, 400); return; }
        const slot = clipPlacement(p)[data.clipIndex], side = (v) => v === undefined || (Number.isFinite(v) && v >= 0 && v <= 98), read = (o) => (o && typeof o === 'object' && !Array.isArray(o) && ['left', 'top', 'right', 'bottom'].every((k) => side(o[k])) && (o.left || 0) + (o.right || 0) <= 98 && (o.top || 0) + (o.bottom || 0) <= 98 ? cropPoint([o.left || 0, o.top || 0, o.right || 0, o.bottom || 0]) : null);
        const moves = (Array.isArray(data.keyframes) ? data.keyframes : []).map((k) => ({ t: Number(k.timeSec) - slot.at, c: read(k) })), still = data.reset ? null : data.crop ? read(data.crop) : moves[0]?.c;
        const wrong = data.reset ? '' : !still || moves.some((m) => !m.c) ? '裁剪要用 0 至 98 的百分比，左右相加和上下相加都不可超過 98' : moves.some((m) => !Number.isFinite(m.t) || m.t < -0.01 || m.t > slot.duration + 0.01) ? `關鍵影格要在 ${slot.at.toFixed(2)} 至 ${(slot.at + slot.duration).toFixed(2)} 秒之內` : '';
        if (wrong) { json(res, { ok: false, error: wrong }, 400); return; }
        for (const pt of item.keyframes?.points || []) delete pt.crop;
        const c = normalizeCrop(still); if (c) item.crop = c; else delete item.crop;
        if (moves.length) { const b = baseValuesForClip(item); for (const m of moves) item.keyframes = upsertKeyframeAt(item.keyframes, Math.max(0, m.t), { crop: m.c }, b, slot.duration); if (data.ease) for (const pt of item.keyframes.points) pt.ease = data.ease; }
        const saved = await writeProject({ ...doc, p: checked(p), notes: data.summary || `裁剪片段 #${data.clipIndex + 1}`, agent: data.agent || 'MCP 代理', lastEditor: 'mcp', updatedAt: Date.now() }, undefined, { previous: doc, options: data }), look = slot.at + Math.min(slot.duration / 2, Math.max(0.1, slot.duration - 0.05));
        broadcast('project-updated', { projectId: saved.id, project: saved, source: 'mcp-patch', focusTimeSec: look, focusClipIndex: data.clipIndex });
        json(res, { ok: true, projectId: saved.id, revision: saved.revision, crop: saved.p.clips[data.clipIndex].crop || null, timeSec: look, ...(await lookAt(saved.p, look, data)) }); return;
      }
      if (r === '/api/timeline/upsert-layer') {
        if (!data.projectId || !data.layer || typeof data.layer !== 'object') throw Error('bad');
        const doc = await readProject(data.projectId);
        if (Number.isInteger(data.baseRevision) && Number(doc.revision || 0) > data.baseRevision && doc.lastEditor === 'browser' && !data.force) {
          json(res, { ok: false, error: 'conflict', code: 'BROWSER_VERSION_CONFLICT', currentRevision: doc.revision, project: doc }, 409); return;
        }
        const rawLayer = data.layer;
        const lid = typeof rawLayer.id === 'string' && rawLayer.id.trim() ? rawLayer.id.trim().slice(0, 64) : `ly-${randomUUID().slice(0, 8)}`;
        const prevLayers = Array.isArray(doc.p?.layers) ? doc.p.layers : [];
        const existsIdx = prevLayers.findIndex((x) => x.id === lid);
        const nextLayer = { ...rawLayer, id: lid };
        const nextLayers = existsIdx >= 0 ? prevLayers.map((x, i) => (i === existsIdx ? { ...x, ...nextLayer } : x)) : [...prevLayers, nextLayer];
        const warnings = detectModelCapWarnings({ layers: nextLayers });
        const merged = checked({ ...doc.p, layers: nextLayers });
        const saved = await writeProject({ ...doc, p: merged, notes: data.summary || `更新圖層 ${nextLayer.label || lid}`, agent: data.agent || 'MCP 代理', lastEditor: 'mcp', updatedAt: Date.now() },undefined,{previous:doc,options:data});
        const savedLayer = (saved.p.layers || []).find((x) => x.id === lid);
        const focusTrack = savedLayer?.track || 'FX';
        const focusTimeSec = Number(savedLayer?.start || 0);
        emitAgentActivity({
          phase: 'done',
          actor: data.actor || 'MCP 剪輯代理',
          projectId: saved.id,
          step: existsIdx >= 0 ? `更新圖層 · ${savedLayer?.label || lid}` : `新增圖層 · ${savedLayer?.label || lid}`,
          detail: `${Number(savedLayer?.duration || 0).toFixed(1)}s`,
          track: focusTrack,
          focusTimeSec,
          focusLayerId: lid,
        });
        broadcast('project-updated', { projectId: saved.id, project: saved, source: 'mcp-patch', track: focusTrack, focusTimeSec, focusLayerId: lid });
        json(res, { ok: true, id: saved.id, projectId: saved.id, layerId: lid, revision: saved.revision, changedFields: ['layers'], warnings, layer: savedLayer, project: saved }); return;
      }
      if (r === '/api/projects') {
        if(data.p?.clips?.some?.(c=>[c?.id,c?.compare].some(id=>String(id).startsWith('local-')))){
          if(await personalReady){json(res,{error:'personal_media_unavailable'},503);return}
        }
        if(data.p?.clips?.some?.(c=>[c?.id,c?.compare].some(id=>String(id).startsWith('pack-')))){
          if(await packsReady){json(res,{error:'pack_registry_unavailable'},503);return}
        }
        const targetId = data.id || `proj-${randomUUID().slice(0, 8)}`;
        const prevDoc = data.id ? await readProject(data.id).catch(() => null) : null;
        if (data.baseRevision !== undefined && data.baseRevision !== null && prevDoc) {
          const curRev = Number(prevDoc.revision || 0);
          if (curRev !== Number(data.baseRevision)) {
            json(res, {
              ok: false,
              code: 'REVISION_CONFLICT',
              error: `版本衝突：目前最新為 r${curRev}，請先重讀並合併（你的基準版本為 r${data.baseRevision}）。`,
              currentRevision: curRev,
              expectedRevision: Number(data.baseRevision),
              latestDoc: prevDoc,
            }, 409);
            return;
          }
        }
        const warnings = detectModelCapWarnings(data.p || {});
        const unavailable = findUnavailableEffects(data.p || {}, { enabledFx: enabled() });
        if (unavailable.ids.length) warnings.push(unavailableMessage(unavailable.ids, 0));
        const editorRole = (isMcpLocal || data.source === 'mcp') ? 'mcp' : 'browser';
        const saved = await writeProject({
          id: targetId,
          p: checked({ ...initial(), ...(data.p || {}) }),
          notes: data.notes || '',
          agent: data.agent || 'Antigravity',
          lastEditor: editorRole,
          updatedAt: Date.now(),
          ...(data.baseRevision !== undefined && data.baseRevision !== null ? { _nasBaseRevision: data.baseRevision } : {}),
        }, data.folderId,editorRole==='mcp'?{previous:prevDoc,options:data}:undefined);
        const ops = diffProjectOps(prevDoc?.p, saved.p);
        const primaryOp = ops[0] || null;
        const focusTimeSec = Number.isFinite(data.focusTimeSec) ? data.focusTimeSec : (primaryOp?.focusTimeSec ?? undefined);
        const focusTrack = data.track || primaryOp?.track || '';
        const focusLayerId = data.focusLayerId || primaryOp?.focusLayerId || '';
        const focusCueId = data.focusCueId || primaryOp?.focusCueId || '';
        const focusClipIndex = Number.isInteger(data.focusClipIndex) ? data.focusClipIndex : primaryOp?.focusClipIndex;
        const [cw, ch] = canvasSize(saved.p);
        const scale = saved.p.ultraHD && ['wide', 'tall'].includes(saved.p.size) ? 4 : saved.p.fullHD ? 2 : 1;
        const outputDimensions = saved.p.customCanvas || [cw * scale, ch * scale];
        broadcast('projects-changed', { id: saved.id });
        if (isMcpLocal || data.source === 'mcp') {
          emitAgentActivity({
            phase: 'done',
            actor: 'MCP 剪輯代理',
            projectId: saved.id,
            step: data.summary || primaryOp?.label || `已更新專案「${saved.p?.name || saved.id}」`,
            detail: primaryOp?.detail || '',
            track: focusTrack,
            ...(Number.isFinite(focusTimeSec) ? { focusTimeSec } : {}),
            focusLayerId,
            focusCueId,
            focusClipIndex,
          });
        }
        broadcast('project-updated', {
          projectId: saved.id,
          project: saved,
          source: data.source || (isMcpLocal ? 'mcp' : 'ui'),
          track: focusTrack,
          ...(Number.isFinite(focusTimeSec) ? { focusTimeSec } : {}),
          focusLayerId,
          focusCueId,
          focusClipIndex,
        });
        json(res, { ...saved, ok: true, projectId: saved.id, changedFields: Object.keys(data.p || {}), outputDimensions, warnings, ...(unavailable.ids.length ? { unavailableEffects: unavailable.ids } : {}) }); return;
      }
      if (r === '/api/render') {
        const p = checked(data);
        if (data?.projectId && safeId(data.projectId)) p._projectId = data.projectId;
        if (active) throw Error('busy');
        const id = randomUUID();
        const wantMode = data?.renderMode || data?.exportConfig?.renderMode || p?.exportConfig?.renderMode || 'auto';
        const allowFallback = data?.allowFfmpegFallback !== false && p?.exportConfig?.allowFfmpegFallback !== false;
        const job = { id, status: 'working', progress: 0, cancelled: false, renderEngine: wantMode === 'ffmpeg' ? 'ffmpeg-fallback' : 'hyperframes', unsupportedFeatures: [] };
        active = true;
        jobs.set(id, job);
        if (wantMode === 'ffmpeg') {
          void (async () => {
            try {
              const outFile = path.join(exportsDir, `${job.id}.mp4`);
              const audioCatalog = await loadAudioCatalog(root, audioDir).catch(() => []);
              const audioFiles = Object.fromEntries(audioCatalog.filter((a) => a.file).map((a) => [a.id, a.file]));
              const fb = await renderProjectWithFfmpegFallback({ project: p, assetsMap: assets, audioFiles, outFile, rootDir: root });
              job.renderEngine = fb.renderEngine;
              job.unsupportedFeatures = fb.unsupportedFeatures;
              job.actualOutputDimensions = { width: fb.width, height: fb.height, durationSec: Math.round(fb.duration * 100) / 100 };
              job.status = 'done';
              job.progress = 1;
              await fsp.writeFile(path.join(exportsDir, `${job.id}.json`), JSON.stringify(p));
              broadcast('job-progress', { id: job.id, status: 'done', progress: 1, renderEngine: fb.renderEngine, unsupportedFeatures: fb.unsupportedFeatures, actualOutputDimensions: job.actualOutputDimensions });
            } catch (e) {
              job.status = 'failed';
              job.error = `FFmpeg 後備渲染失敗：${e?.message || e}`;
              broadcast('job-progress', { id: job.id, status: 'failed', progress: job.progress, error: job.error });
            } finally {
              active = false;
            }
          })();
        } else {
          void renderComposition(job, p, { allowFallback });
        }
        json(res, { id, renderEngine: job.renderEngine }, 202); return;
      }
      if (r === '/api/cancel') {
        const j = jobs.get(data.id);
        if (j?.status === 'working') { j.cancelled = true; j.abortChild?.(); }
        json(res, { ok: true }); return;
      }
    }

    if (['GET', 'HEAD'].includes(req.method)) {
      if (req.method === 'GET' && await liveTheatre.handle(req, res, r, u, null)) return;
      if (r === '/api/events') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' });
        res.write(`event: connected\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`);
        sseClients.add(res);
        req.on('close', () => sseClients.delete(res));
        return;
      }
      if (r === '/api/status') {
        const packs = await listInstalledPacks();
        const audioCatalog = await loadAudioCatalog(root, audioDir);
        const overlayIp = detectOverlayIp();
        const lanIp = detectLanIp();
        const rawHost = os.hostname().replace(/\.local\.?$/i, '');
        json(res, {
          app: 'alter.cut/1',
          version: appVersion,
          editorRevision: 'reference-cases-580',
          rendering: active,
          engine: 'hyperframes-only',
          assets: listAssets(),
          showcaseMedia: showcaseMediaMeta,
          mediaSlotSpec,
          packs,
          vintage: fs.existsSync(lut),
          effects: enabled(),
          stylePacks: stylePacks.map((s) => s.id),
          mofastPresets: mofastPresets.map((m) => m.id),
          igFilters: igFilters.map((f) => f.id),
          igTransitions: igTransitions.map((t) => t.id),
          audioCount: audioCatalog.length,
          earshotRecipes,
          decisionEngine: await decisionStatus(decisionDirOf(state), { verify: false }),
          mcpPath: path.join(root, 'mcp-server.mjs'),
          accessUrls: {
            localUrl: `http://localhost:${port}`,
            loopbackUrl: base,
            lanUrl: lanIp ? `http://${lanIp}:${port}` : null,
            mdnsUrl: rawHost ? `http://${rawHost}.local:${port}` : null,
            tailnetUrl: overlayIp ? `http://${overlayIp}:${port}` : null,
          },
        });
        return;
      }
      if (r === '/api/audio/catalog') {
        const catalog = await loadAudioCatalog(root, audioDir);
        const q = u.searchParams.get('q') || '';
        const cat = u.searchParams.get('category') || 'all';
        const source = u.searchParams.get('source') || 'all';
        const items = searchAudioCatalog(q, catalog, { category: cat, source, limit: q?100:catalog.length });
        const categories = [...new Set(catalog.map((c) => c.category))].sort();
        json(res, { total: catalog.length, items, categories, earshotRecipes });
        return;
      }
      if (r === '/api/audio/openverse') {
        const q = u.searchParams.get('q') || 'whoosh';
        const lic = u.searchParams.get('license') || 'cc0';
        try {
          const out = await searchOpenverseAudio(q, { license: lic });
          json(res, { ok: true, ...out });
        } catch (e) {
          json(res, { ok: false, error: e.message, results: [] });
        }
        return;
      }
      if (r === '/api/packs') {
        const audioCatalog = await loadAudioCatalog(root, audioDir);
        json(res, {
          packs: await listInstalledPacks(),
          builtIn: { cleanFx: enabled().length, mofast: mofastPresets.length, audioItems: audioCatalog.length, showcaseMedia: showcaseMediaMeta.length },
        });
        return;
      }
      if (r.startsWith('/api/waveform/')) { json(res, await getWaveformPeaks(r.slice('/api/waveform/'.length))); return; }
      if (r.startsWith('/api/filmstrip/') && r.endsWith('.jpg')) { fileResponse(req, res, await getFilmstripPath(r.slice('/api/filmstrip/'.length, -4))); return; }
      if (r === '/api/connect-info') {
        const creatorCand = [path.resolve(root, '../skills/alter-creator'), path.join(root, 'skills', 'alter-creator')].find((p) => fs.existsSync(path.join(p, 'SKILL.md'))) || '';
        json(res, {
          root,
          edition: EDITION,
          mcp: path.join(root, 'mcp-server.mjs'),
          cli: path.join(root, 'bin', 'altercut.mjs'),
          skill: path.join(root, 'skills', 'altercut'),
          creatorSkill: creatorCand,
          port: Number(process.env.ALTER_PORT || 48173),
          node: process.execPath,
          version: appVersion,
        });
        return;
      }
      if (r === '/api/voice/status') { json(res, keyNeverLeaves(await voiceStatus(voiceDirOf(state), { force: u.searchParams.get('force') === '1', isOwner: isOwnerEdition() }))); return; }
      if (r === '/api/voice/dgx/status') {
        if (!isOwnerEdition()) { json(res, { ok: false, error: 'Owner edition only' }, 403); return; }
        const base = (process.env.ALTER_ARBITER_URL || 'http://127.0.0.1:19755').replace(/\/+$/, '');
        try {
          const r2 = await fetch(`${base}/api/arbiter/status`, { signal: AbortSignal.timeout(4000) });
          const d2 = await r2.json();
          json(res, d2, r2.ok ? 200 : 503);
        } catch (e) {
          json(res, { ok: false, offline: true, activeSlot: 'offline', error: e.message }, 200);
        }
        return;
      }
      if (r.startsWith('/api/voice/dgx/sample/')) {
        if (!isOwnerEdition()) { json(res, { ok: false, error: 'Owner edition only' }, 403); return; }
        const fname = path.basename(decodeURIComponent(r.slice('/api/voice/dgx/sample/'.length)));
        if (!/^[a-zA-Z0-9._-]+\.wav$/.test(fname)) { json(res, { ok: false, error: 'Invalid sample name' }, 400); return; }
        const base = (process.env.ALTER_ARBITER_URL || 'http://127.0.0.1:19755').replace(/\/+$/, '');
        try {
          const r2 = await fetch(`${base}/api/arbiter/sample/${encodeURIComponent(fname)}`, { signal: AbortSignal.timeout(10000) });
          if (!r2.ok) { json(res, { ok: false, error: 'Sample not generated yet' }, 404); return; }
          const buf = Buffer.from(await r2.arrayBuffer());
          res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': buf.length, 'Cache-Control': 'no-cache' });
          res.end(buf);
        } catch (e) {
          json(res, { ok: false, error: e.message }, 503);
        }
        return;
      }
      if (r === '/api/decision/status') { json(res, decisionKeyNeverLeaves(await decisionStatus(decisionDirOf(state), { verify: u.searchParams.get('verify') === '1' }))); return; }
      if (r === '/api/voice/preview') {
        // 本機聲線試聽樣本（只接受已列出的系統聲線 id，不接受路徑）。
        try { fileResponse(req, res, await previewLocalVoice(voiceDirOf(state), u.searchParams.get('voice') || '')); }
        catch (e) { json(res, { ok: false, code: e.code || 'FAILED', error: e.message }, e.code === 'NO_VOICE' ? 404 : 400); }
        return;
      }
      if (r === '/api/asr/status') { json(res, await getAsrStatus(state, u.searchParams.get('model') || 'large-v3-turbo')); return; }
      if (r === '/api/annotation-thumb') {
        const annId = String(data.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
        if (!annId || annId.length < 3) throw Error('missing');
        const dest = path.join(annThumbDir, `${annId}.jpg`);
        const m = typeof data.dataUrl === 'string' ? /^data:image\/(?:jpeg|jpg);base64,([A-Za-z0-9+/=]+)$/.exec(data.dataUrl) : null;
        let written = false;
        if (m && data.hadVideoFrame !== false) {
          const buf = Buffer.from(m[1], 'base64');
          if (buf.length > 0 && buf.length < 2 * 1024 * 1024) {
            await fsp.writeFile(dest, buf);
            written = true;
          }
        }
        if (!written && data.mediaId) {
          const assetFile = assets.get(data.mediaId)?.file;
          if (assetFile && fs.existsSync(assetFile)) {
            const ss = Math.max(0, Number(data.mediaTimeSec) || 0).toFixed(2);
            await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-ss', ss, '-i', assetFile, '-frames:v', '1', '-vf', 'scale=360:-2', '-q:v', '4', dest], { timeout: 15000 }).catch(() => {});
            written = fs.existsSync(dest);
          }
        }
        if (!written && m) {
          const buf = Buffer.from(m[1], 'base64');
          if (buf.length > 0 && buf.length < 2 * 1024 * 1024) {
            await fsp.writeFile(dest, buf);
            written = true;
          }
        }
        if (!written) throw Error('failed');
        json(res, { ok: true, thumbUrl: `/api/annotation-thumb/${annId}.jpg?v=${Date.now()}`, thumbFile: dest }); return;
      }
      if (r === '/api/ai-queue') {
        const lim = Math.max(1, Math.min(30, Number(u.searchParams.get('limit') || 10)));
        json(res, { ok: true, items: aiQueueItems.slice(0, lim) }); return;
      }
      let annListMatch;
      if ((annListMatch = r.match(/^\/api\/projects\/([a-zA-Z0-9_-]{3,80})\/annotations$/))) {
        const doc = await readProject(annListMatch[1]);
        const includeResolved = u.searchParams.get('includeResolved') === '1';
        const allAnns = doc.p?.aiAnnotations || [];
        const filtered = includeResolved ? allAnns : allAnns.filter((a) => a.status !== 'resolved');
        const enriched = filtered.map((a) => {
          let snapshot = null;
          if (['title', 'fx', 'mockup'].includes(a.targetKind)) {
            snapshot = (doc.p?.layers || []).find((l) => l.id === a.targetId) || null;
          } else if (a.targetKind === 'caption') {
            snapshot = (doc.p?.captionCues || []).find((c) => c.id === a.targetId) || null;
          } else if (Number.isInteger(a.clipIndex) && doc.p?.clips?.[a.clipIndex]) {
            snapshot = doc.p.clips[a.clipIndex];
          }
          const vague = a.vague || isVagueAnnotationComment(a.comment);
          const thumbDisk = path.join(annThumbDir, `${a.id}.jpg`);
          const hasThumbDisk = fs.existsSync(thumbDisk);
          return {
            ...a,
            vague,
            ...(hasThumbDisk ? { thumbUrl: a.thumbUrl || `/api/annotation-thumb/${a.id}.jpg`, thumbFile: thumbDisk } : {}),
            currentTargetSnapshot: snapshot,
          };
        });
        const needsTasteDiscovery = enriched.some((a) => a.status !== 'resolved' && a.vague);
        json(res, {
          ok: true,
          projectId: doc.id,
          projectName: doc.p?.name || doc.id,
          openCount: allAnns.filter((a) => a.status !== 'resolved').length,
          totalCount: allAnns.length,
          needsTasteDiscovery,
          tasteDiscoveryProtocol: {
            rule: '當使用者標註評論較抽象或未確定方向時，先透過編號選擇題了解喜好，不可盲改。每題固定含 A/B/C（三個白話方向選項）、D. 不知道（交給 AI 按影片類型選擇最穩妥、最好看的做法）、E. 其他（自由補充）。',
            replyExample: '你可以直接一行回覆：1B 2C 3我覺得節奏可以再快一點 4D',
          },
          annotations: enriched,
        });
        return;
      }
      let thumbMatch;
      if ((thumbMatch = r.match(/^\/api\/annotation-thumb\/([a-zA-Z0-9_-]{3,64})\.jpg$/))) {
        fileResponse(req, res, path.join(annThumbDir, `${thumbMatch[1]}.jpg`)); return;
      }
      if (r === '/api/agent/activity') { json(res, { items: agentActivityLog }); return; }
      if (r === '/api/storyboard/draft') {
        const pid = u.searchParams.get('projectId') || '';
        if (!safeId(pid)) { json(res, { ok: false, error: 'missing projectId' }, 400); return; }
        const doc = await readProject(pid);
        const draft = await readStoryboardDraft(state, pid);
        json(res, { ok: true, projectId: pid, currentRevision: doc.revision, hasConflict: Boolean(draft && Number(draft.baseRevision) !== Number(doc.revision)), draft });
        return;
      }
      if (r.startsWith('/api/storyboard/preview/') && r.endsWith('.jpg')) {
        const parts = r.slice('/api/storyboard/preview/'.length, -4).split('/');
        if (parts.length !== 3 || !safeId(decodeURIComponent(parts[0]))) { json(res, { error: 'bad preview path' }, 400); return; }
        const [pid, shotId, key] = parts.map(decodeURIComponent);
        const doc = await readProject(pid);
        const jpg = await renderVariantPreviewJpeg(state, doc, shotId, key, assets);
        fileResponse(req, res, jpg);
        return;
      }
      if (r === '/api/references') { json(res, { references: await listReferences(state) }); return; }
      let refMatch;
      if ((refMatch = r.match(/^\/api\/reference\/report\/([a-zA-Z0-9_-]{3,80})\.html$/))) {
        fileResponse(req, res, path.join(state, 'references', refMatch[1], 'report.html')); return;
      }
      if ((refMatch = r.match(/^\/api\/reference\/frame\/([a-zA-Z0-9_-]{3,80})\/(shot-\d+\.jpg)$/))) {
        fileResponse(req, res, path.join(state, 'references', refMatch[1], refMatch[2])); return;
      }
      if (r === '/api/projects') { json(res, { projects: await listAllProjects() }); return; }
      if (r.startsWith('/api/projects/')) { json(res, await readProject(r.slice('/api/projects/'.length))); return; }
      if (/^\/fxmedia\/[a-f0-9]{24}(-matte|-cut)?\.(jpg|webm|mp4|png)$/.test(r)) { fileResponse(req, res, path.join(fxMediaDir, path.basename(r))); return; }
      if (r.startsWith('/api/job/')) {
        const j = jobs.get(r.slice(9));
        if (!j) throw Error('missing');
        json(res, { status: j.status, progress: j.progress, id: j.id, error: j.error, renderEngine: j.renderEngine || 'hyperframes', unsupportedFeatures: j.unsupportedFeatures || [], fallbackReason: j.fallbackReason || '', actualOutputDimensions: j.actualOutputDimensions ?? null }); return;
      }
      if (r === '/vendor/gsap.min.js') {
        fileResponse(req, res, path.join(root, 'node_modules/gsap/dist/gsap.min.js')); return;
      }
      if(/^\/type\/[\w-]+\.(ttf|woff2|txt)$/.test(r)){
        fileResponse(req,res,path.join(pub,'type',path.basename(r)));return;
      }
      if (r.startsWith('/audio-custom/')) {
        const fname = path.basename(decodeURIComponent(r.slice('/audio-custom/'.length)));
        fileResponse(req, res, path.join(audioDir, fname)); return;
      }
      if (/^\/sfx-kit\/sounds\/[a-z0-9-]+\/[a-z0-9._-]+\.wav$/i.test(r)) {
        const rel = r.slice('/sfx-kit/'.length);
        fileResponse(req, res, path.join(pub, 'sfx-kit', rel)); return;
      }
      if (r === '/mcp/install/SKILL.md') {
        res.writeHead(200, { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'no-store' }).end(buildInstallSkillMarkdown());
        return;
      }
      if (r === '/mcp') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(buildMcpLandingHtml(req));
        return;
      }
      if (r === '/api/style-profiles') {
        json(res, { ok: true, profiles: await readStyleProfiles() }); return;
      }
      let stripMatch;
      if ((stripMatch = r.match(/^\/api\/collab-strip\/([a-zA-Z0-9._-]+\.jpg)$/))) {
        fileResponse(req, res, path.join(collabStripsDir, stripMatch[1])); return;
      }
      let m;
      if ((m = r.match(/^\/export\/([a-f0-9-]{36})\.(mp4|mov|webm|gif|wav|mp3|srt)$/))) {
        if (!fs.existsSync(path.join(exportsDir, `${m[1]}.json`))) throw Error('missing');
        fileResponse(req, res, path.join(exportsDir, `${m[1]}.${m[2]}`), !u.searchParams.has('play'), u.searchParams.get('name') || '');
        return;
      }
      if((m=r.match(/^\/media\/([a-f0-9-]{36})\.jpg$/))&&assets.has(m[1])){fileResponse(req,res,path.join(imports,m[1]+'.jpg'));return;}
      if ((m = r.match(/^\/media\/([a-f0-9-]{36})-still\.(png|jpg)$/)) && assets.get(m[1])?.still === m[2]) { fileResponse(req, res, path.join(imports, stillName(m[1], m[2]))); return; }
      if ((m = r.match(/^\/media\/([a-f0-9-]{36})\.mp4$/))) {
        fileResponse(req, res, assets.get(m[1])?.file); return;
      }
      if (r === '/assets/dance.mp4' || r === '/assets/dance.jpg') {
        const ext = r.endsWith('.jpg') ? 'jpg' : 'mp4';
        fileResponse(req, res, path.join(pub, 'showcase-media', `girl-talk-sofa.${ext}`)); return;
      }
      if ((m = /^\/showcase-media\/([a-z0-9][a-z0-9-]{1,44}\.(?:jpg|png))$/.exec(r)) && PACK_PICTURES.has(m[1]) && !fs.existsSync(path.join(pub, r))) {
        res.writeHead(200, { 'Content-Type': r.endsWith('.png') ? 'image/png' : 'image/jpeg', 'Cache-Control': 'no-cache' }); res.end(PACK_PICTURES.get(m[1])); return;
      }
      if (r === '/' || /^\/(?:index\.html|editor\.js|studio\.css|showcase\.(?:js|css)|screen-kit\.css|live-theatre\.css|mark\.svg|catalog\.json|assets\/[\w.-]+|assets\/fonts\/ac-[\w-]+\.woff2|brand\/[\w.-]+\.(?:svg|png|ico)|showcase-media\/[\w.-]+\.(?:mp4|jpg|png)|showcase-thumbs\/[\w.-]+\.(?:jpg|webp|png|mp4|gif)|presets\/[a-z]+-[\w.]+\.(?:mp4|jpg)|library-clean\/A\d{3}\.(?:mp4|jpg)|ace-covers\/[a-z0-9_-]+\.svg|library\/A\d{3}\.md)$/.test(r)) {
        fileResponse(req, res, path.join(pub, r === '/' ? 'index.html' : r)); return;
      }
    }
    res.writeHead(404).end();
  } catch (e) {
    if (res.headersSent) return;
    if (e.message === 'limit') res.setHeader('Connection', 'close');
    if (e.message === 'limit' && String(req.url).startsWith('/api/reference/')) { json(res, { error: '影片超過 2GB 上限。', code: 'TOO_LARGE' }, 413); return; }
    const code = ['format', 'limit', 'missing', 'range', 'length', 'recipe', 'busy', 'mask'].includes(e.message) || e.public ? e.message : 'failed';
    console.error(req.method, req.url, code, e.message);
    json(res, { error: code }, code === 'busy' ? 409 : code === 'missing' ? 404 : 400);
  }
});

const bindHost = process.env.ALTER_BIND_HOST || (preferred? '127.0.0.1':undefined);
server.listen(port, bindHost, async () => {
  const tsIp = detectOverlayIp();
  console.log(`Alter Cut Studio v${appVersion} (HyperFrames Only) · ${base}${tsIp ? ` · Tailnet http://${tsIp}:${port}` : ''}`);
  if (process.env.VF_SELFTEST === 'full') {
    try {
      const audioCat = await loadAudioCatalog(root, audioDir);
      const ear = await generateEarshotFile(audioDir, { prompt: 'self-test whoosh 0.4s' });
      const hits = searchAudioCatalog('whoosh', audioCat, { limit: 3 });
      const matched = await autoMatchTimelineAudio({ prompt: '幫我配氣流轉場音', project: initial(), catalog: audioCat, audioDir });
      const hfTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'alter-selftest-hf-'));
      const compiled = await compileCompositionDirectory(initial(), assets, audioCat, hfTmp, root, state);
      const lint = await validateComposition(hfTmp);
      await fsp.rm(hfTmp, { recursive: true, force: true }).catch(() => {});
      const ok = mofastPresets.length > 0 && ear.duration > 0 && hits.length > 0 && matched.createdLayers.length > 0 && compiled.duration > 0;
      console.log('VF_SELFTEST_FULL_RESULT:', JSON.stringify({
        ok,
        recipes: unlocked.length,
        glPresets: mofastPresets.length,
        igFilters: igFilters.length,
        igTransitions: igTransitions.length,
        audioCatalog: audioCat.length,
        earshotCreated: ear.filename,
        lintErrors: Array.isArray(lint.errors) ? lint.errors.length : (lint.findings || []).filter((f) => f.severity === 'error').length,
      }));
      process.exit(ok ? 0 : 1);
    } catch (e) {
      console.error('VF_SELFTEST_FAILED:', e);
      process.exit(1);
    }
  }
});
