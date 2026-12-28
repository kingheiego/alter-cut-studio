import { glPresets, igFilters, igTransitions, sfxPresets } from './presets-taxonomy.mjs';
import { placement } from './edit-geometry.mjs';
import {independentTracks} from './timeline/effects.mjs';
import { validTitleSpec } from './title-templates.mjs';
import { typeLabels } from './creative-fonts.mjs';
import { isV7, cleanV7 } from './v7/index.mjs';
import { normalizePin } from './corner-pin.mjs';
import {surfaceOptions} from './surface-map.mjs';
import { isAcComponent, normalizeAc } from './ac-components.mjs';
import { normalizeKeyframeTrack } from './keyframes.mjs';
import { normalizeSpeedCurve, curvedDuration } from './speed-curve.mjs';
import { normalizeVolumeCurve } from './volume-curve.mjs';
import { normalizeTone, normalizeSweep } from './filter-sweep.mjs';
import { validWords } from './caption-words.mjs';
import { normalizeColorAdjust, defaultColorAdjust } from './color-adjust.mjs';
export { normalizeKeyframeTrack, normalizeSpeedCurve, normalizeVolumeCurve, normalizeColorAdjust, defaultColorAdjust };

export const FPS = 30;
export const sizes = { tall: [540, 960], wide: [960, 540], square: [720, 720],portrait:[576,720],classic:[720,540],classicTall:[540,720],cinema:[1008,432] };
export const ratioNames={tall:'9:16',wide:'16:9',square:'1:1',portrait:'4:5',classic:'4:3',classicTall:'3:4',cinema:'21:9'};
// 同一層次入面，圖層排喺片段之後，所以用「下一條片軌減一」就會啱啱喺佢下面
export const layerZ = (l) => l.presetId === 'kit-background' ? 0 : l.belowTrack ? l.belowTrack - 1 : l.presetId === 'ac-prim-backdrop' ? 25 : l.presetId === 'kit-logo' ? 32 : l.behindPerson ? 29 : 31;
export const canvasSize=p=>p.customCanvas||sizes[p.size]||sizes.tall;

export const choices = {
  look: ['clean', 'mono', 'warm', 'noir'],
  motion: ['still', 'push', 'drift'],
  transition: ['cut', 'dip', 'iris', ...igTransitions.map((t) => t.id)],
  caption: ['off', 'rail', 'type', 'pop', 'glitch', 'star'],
  chat: ['off', 'scroll', 'bubble'],
  cue: ['off', 'press', 'soft'],
  speed: [0.75, 1, 1.5, 2],
  font: ['sans', 'serif', 'mono'],
  overlay: ['off', 'hud', 'meter', 'prompt'],
};

export const mofastIds = glPresets.map((m) => m.id);
export const filterIds = igFilters.map((f) => f.id);
export const sfxIds = sfxPresets.map((s) => s.id);

export const stylePacks = [
  { id: 'clean', patch: { look: 'clean', motion: 'still', transition: 'cut', caption: 'off', chat: 'off', overlay: 'off', cue: 'off', speed: 1, font: 'sans', fx: '', filter: 'none', mofast: '' } },
  { id: 'reels-hook', patch: { look: 'warm', motion: 'push', transition: 'whip-push', caption: 'pop', chat: 'off', overlay: 'off', cue: 'press', speed: 1, font: 'sans', fx: '', filter: 'deep-glow', mofast: 'tm-text-slam' } },
  { id: 'behind-person', patch: { look: 'clean', motion: 'still', transition: 'cut', caption: 'off', chat: 'off', overlay: 'off', cue: 'soft', speed: 1, font: 'serif', fx: '', filter: 'none', mofast: 'tm-tracking-in' } },
  { id: 'noir-film', patch: { look: 'noir', motion: 'push', transition: 'dip-black', caption: 'rail', chat: 'off', overlay: 'off', cue: 'soft', speed: 1, font: 'serif', fx: '', filter: 'halation', mofast: '' } },
];

// 每段片要有自己嘅代號，裁剪、拉角同移除背景先唔會認錯第二段。舊工程冇或者重複就補；次序同素材一樣，補出嚟都一樣
export function withClipIds(p) {
  if (!Array.isArray(p?.clips)) return p;
  const seen = new Set(); let changed = false;
  const clips = p.clips.map((c, i) => {
    let id = typeof c?.uid === 'string' && c.uid && c.uid.length <= 64 && !seen.has(c.uid) ? c.uid : '';
    if (!id) { const base = `k${i}-${String(c?.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 8)}`; id = base; for (let n = 2; seen.has(id); n++) id = `${base}-${n}`; changed = true; }
    seen.add(id); return id === c?.uid ? c : { ...c, uid: id };
  });
  return changed ? { ...p, clips } : p;
}
export const roundMs = (x) => Math.round(Number(x) * 1000) / 1000;

export const defaultCaptionStyle = () => ({
  font: 'sans',
  sizePct: 100,
  yPct: 86,
  style: 'pill',
  bgColor: '#0c0e16',
  bgOpacity: 84,
  bgRadius: 12,
  bgPadding: 10,
  accentColor: '#818cf8',
  textColor: '#ffffff',
  strokeColor: '#000000',
  strokeWidth: 0,
  shadowColor: '#000000',
  shadowOpacity: 75,
  shadowX: 0,
  shadowBlur: 8,
  shadowDist: 2,
  letterSpacing: 0,
  lineHeight: 1.32,
  bold: true,
  italic: false,
  underline: false,
  direction: 'horizontal',
  motion: 'off',
});

export const defaultCaptionTracks = (baseStyle = defaultCaptionStyle()) => ([
  { id: 'T', label: '主字幕 T1', style: normalizeCaptionStyle(baseStyle) },
]);

export const normalizeCaptionTracks = (tracks, fallbackStyle) => {
  const base = normalizeCaptionStyle(fallbackStyle);
  const raw = Array.isArray(tracks) && tracks.length ? tracks : [{ id: 'T', label: '主字幕 T1', style: base }];
  const seen = new Set();
  const out = [];
  for (const t of raw) {
    const rawId = typeof t?.id === 'string' ? t.id.trim().toUpperCase() : '';
    const id = /^T([2-6])?$/.test(rawId) ? rawId : (out.length === 0 ? 'T' : `T${out.length + 1}`);
    if (seen.has(id) || !/^T([2-6])?$/.test(id)) continue;
    seen.add(id);
    const defaultLbl = id === 'T' ? '主字幕 T1' : `字幕軌 ${id}`;
    const defaultY = id === 'T' ? base.yPct : Math.max(12, Math.min(88, base.yPct - 10 * (out.length)));
    const st = normalizeCaptionStyle({ ...(id === 'T' ? base : { ...base, yPct: defaultY }), ...(t?.style && typeof t.style === 'object' ? t.style : {}) });
    out.push({
      id,
      label: typeof t?.label === 'string' && t.label.trim() ? t.label.trim().slice(0, 40) : defaultLbl,
      style: st,
    });
  }
  if (!out.some((x) => x.id === 'T')) {
    out.unshift({ id: 'T', label: '主字幕 T1', style: base });
  }
  return out;
};

export const effectiveCaptionTrackStyle = (trackId, p) => {
  const tracks = Array.isArray(p?.captionTracks) && p.captionTracks.length ? p.captionTracks : defaultCaptionTracks(p?.captionStyle);
  const main = tracks.find((t) => t.id === 'T')?.style || normalizeCaptionStyle(p?.captionStyle);
  const target = tracks.find((t) => t.id === trackId)?.style || main;
  if (p?.syncSubtitleTracks && trackId !== 'T') {
    return { ...main, yPct: target.yPct };
  }
  return target;
};

export const normalizeRhythmMarkers = (list) => {
  if (!Array.isArray(list)) return [];
  const allowedKinds = ['beat', 'cadence', 'cue'];
  return list
    .slice(0, 400)
    .map((m, idx) => {
      if (!m || typeof m !== 'object') return null;
      const at = roundMs(clampNum(m.at, 0, 36000, -1));
      if (at < 0) return null;
      const kind = allowedKinds.includes(m.kind) ? m.kind : 'cadence';
      return {
        id: typeof m.id === 'string' && /^[a-zA-Z0-9_-]{2,48}$/.test(m.id) ? m.id : `rh-${idx + 1}`,
        at,
        label: typeof m.label === 'string' ? m.label.trim().slice(0, 48) : (kind === 'beat' ? 'Beat' : kind === 'cue' ? 'Cue' : '節奏點'),
        color: validHex(m.color, kind === 'beat' ? '#f59e0b' : kind === 'cue' ? '#10b981' : '#6366f1'),
        kind,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.at - b.at);
};

export const detectModelCapWarnings = (rawP) => {
  const warnings = [];
  if (Array.isArray(rawP?.captionCues) && rawP.captionCues.length > 600) {
    warnings.push(`字幕句數 (${rawP.captionCues.length}) 超過上限 600，超出部分不會被靜默丟棄，請先分拆或精簡字幕。`);
  }
  if (Array.isArray(rawP?.layers) && rawP.layers.length > 240) {
    warnings.push(`圖層數量 (${rawP.layers.length}) 超過上限 240，請先整理不需要的圖層。`);
  }
  if (Array.isArray(rawP?.rhythmMarkers) && rawP.rhythmMarkers.length > 400) {
    warnings.push(`節奏標記 (${rawP.rhythmMarkers.length}) 超過上限 400。`);
  }
  return warnings;
};

export const initial = () => ({
  schema: 'alter.cut/1',
  name: '',
  size: 'tall',
  clips: [],
  look: 'clean',
  motion: 'still',
  transition: 'cut',
  caption: 'off',
  chat: 'off',
  cue: 'off',
  speed: 1,
  font: 'sans',
  overlay: 'off',
  text: '3 秒吸睛短片剪接',
  comment: 'Alter Cut v5',
  muted: false,
  fullHD: true,
  ultraHD: false,
  musicLock: false,
  syncSubtitleTracks: false,
  captionStyle: defaultCaptionStyle(),
  captionTracks: defaultCaptionTracks(),
  captionCues: [],
  layers: [],
  beatMarkers: [],
  rhythmMarkers: [],
  mediaIds: [],
  hiddenAssets: [],
  trackStates: {},
  aiAnnotations: [],
});

const clampNum = (v, min, max, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};

const validHex = (v, fallback) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim() : fallback);

export const normalizeBookmarks = (list, maxSec = 36000) => {
  if (!Array.isArray(list)) return [];
  const nums = list
    .map((n) => Math.round(Number(n) * 100) / 100)
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= maxSec);
  return [...new Set(nums)].sort((a, b) => a - b).slice(0, 256);
};

export const normalizeExportConfig = (cfg) => {
  if (!cfg || typeof cfg !== 'object') return undefined;
  return {
    filename: typeof cfg.filename === 'string' ? cfg.filename.replace(/[\\/:*?"<>|]/g, '').slice(0, 96) : '',
    resPreset: ['480p', '540p', '720p', '1080p', '2k', '4k', 'custom'].includes(cfg.resPreset) ? cfg.resPreset : '1080p',
    videoCodec: ['h264', 'hevc', 'prores', 'vp9'].includes(cfg.videoCodec) ? cfg.videoCodec : 'h264',
    bitrateMode: ['recommended', 'higher', 'lower', 'custom'].includes(cfg.bitrateMode) ? cfg.bitrateMode : 'recommended',
    customBitrateMbps: Math.round(clampNum(cfg.customBitrateMbps, 1, 120, 12) * 10) / 10,
    colorSubsampling: cfg.colorSubsampling === '422' ? '422' : '420',
    rangeMode: cfg.rangeMode === 'custom' ? 'custom' : 'full',
    rangeIn: Math.round(clampNum(cfg.rangeIn, 0, 36000, 0) * 100) / 100,
    rangeOut: Math.round(clampNum(cfg.rangeOut, 0, 36000, 0) * 100) / 100,
    audioSampleRate: Number(cfg.audioSampleRate) === 44100 ? 44100 : 48000,
    audioBitrate: [128, 192, 256, 320].includes(Number(cfg.audioBitrate)) ? Number(cfg.audioBitrate) : 192,
    loudnorm: Boolean(cfg.loudnorm),
    audioDenoise: Boolean(cfg.audioDenoise),
    exportSrt: Boolean(cfg.exportSrt),
  };
};

export const normalizeCaptionStyle = (cs) => {
  const def = defaultCaptionStyle();
  if (!cs || typeof cs !== 'object') return def;
  const shadowBlurRaw = cs.shadowBlur !== undefined ? cs.shadowBlur : def.shadowBlur;
  const shadowDistRaw = cs.shadowDist !== undefined ? cs.shadowDist : (cs.shadowY !== undefined ? cs.shadowY : def.shadowDist);
  return {
    font: ['sans', 'serif', 'mono'].includes(cs.font)||Object.hasOwn(typeLabels,cs.font) ? cs.font : def.font,
    sizePct: Math.round(clampNum(cs.sizePct, 20, 240, def.sizePct)),
    yPct: Math.round(clampNum(cs.yPct, 8, 92, def.yPct)),
    style: ['pill', 'karaoke', 'outline', 'glass', 'editorial'].includes(cs.style) ? cs.style : def.style,
    bgColor: validHex(cs.bgColor, def.bgColor),
    bgOpacity: Math.round(clampNum(cs.bgOpacity, 0, 100, def.bgOpacity)),
    bgRadius: Math.round(clampNum(cs.bgRadius, 0, 32, def.bgRadius)),
    bgPadding: Math.round(clampNum(cs.bgPadding, 0, 28, def.bgPadding)),
    accentColor: validHex(cs.accentColor, def.accentColor),
    textColor: validHex(cs.textColor, def.textColor),
    strokeColor: validHex(cs.strokeColor, def.strokeColor),
    strokeWidth: Math.round(clampNum(cs.strokeWidth, 0, 12, def.strokeWidth) * 10) / 10,
    shadowColor: validHex(cs.shadowColor, def.shadowColor),
    shadowOpacity: Math.round(clampNum(cs.shadowOpacity, 0, 100, def.shadowOpacity)),
    shadowX: Math.round(clampNum(cs.shadowX, -24, 24, def.shadowX)),
    shadowBlur: Math.round(clampNum(shadowBlurRaw, 0, 40, def.shadowBlur)),
    shadowDist: Math.round(clampNum(shadowDistRaw, -24, 24, def.shadowDist)),
    letterSpacing: Math.round(clampNum(cs.letterSpacing, -4, 24, def.letterSpacing) * 10) / 10,
    lineHeight: Math.round(clampNum(cs.lineHeight, 1.0, 2.2, def.lineHeight) * 100) / 100,
    bold: cs.bold !== false,
    italic: Boolean(cs.italic),
    underline: Boolean(cs.underline),
    direction: cs.direction === 'vertical' ? 'vertical' : 'horizontal',
    motion: choices.caption.includes(cs.motion) ? cs.motion : def.motion,
    ...(['fade', 'rise', 'pop'].includes(cs.anim) ? { anim: cs.anim } : {}),
  };
};

const cleanScreenBgImage = (v) => {
  if (typeof v !== 'string') return '';
  const s = v.trim().slice(0, 240);
  if (!s) return '';
  if (/^\/(?:media|screen-kit-files|showcase-media|assets)\/[^\s"'<>]+$/i.test(s)) return s;
  if (/^[\w-]{2,80}$/.test(s)) return s;
  return '';
};

const clampAspectForDevice = (device, aspect, customAspect) => {
  const aspects = ['auto', '9:19.5', '9:16', '3:4', '4:3', '1:1', '16:10', '16:9', 'custom'];
  const rawAspect = aspect === 'source' ? 'auto' : aspect;
  const cleanAspect = aspects.includes(rawAspect) ? rawAspect : 'auto';
  const defCustom = device === 'iphone' ? 0.462 : device === 'ipad' ? 0.75 : 1.6;
  const minA = (device === 'macbook' || device === 'browser') ? 1.15 : 0.35;
  const maxA = device === 'iphone' ? 0.92 : 2.6;
  const cleanCustom = Math.round(clampNum(customAspect, minA, maxA, defCustom) * 100) / 100;
  return { aspect: cleanAspect, customAspect: cleanCustom };
};

export function normalizeClipMockup(mk) {
  if (!mk || typeof mk !== 'object') return undefined;
  const device = ['iphone', 'macbook', 'browser', 'ipad'].includes(mk.device) ? mk.device : '';
  if (!device) return undefined;
  const { aspect, customAspect } = clampAspectForDevice(device, mk.aspect, mk.customAspect);
  return {
    ...surfaceOptions(mk),
    presetId: typeof mk.presetId === 'string' && /^mockup-[a-z-]+$/.test(mk.presetId) ? mk.presetId : `mockup-${device}`,
    device,
    ...(typeof mk.label === 'string' && mk.label.trim() ? { label: mk.label.trim().slice(0, 60) } : {}),
    finish: ['obsidian', 'silver', 'titanium'].includes(mk.finish) ? mk.finish : 'titanium',
    camera: ['float-tilt', 'zoom-push', 'hero-turn', 'static'].includes(mk.camera) ? mk.camera : 'float-tilt',
    glare: Math.round(clampNum(mk.glare, 0, 100, 35)),
    shadow: Math.round(clampNum(mk.shadow, 0, 100, 55)),
    url: typeof mk.url === 'string' ? mk.url.slice(0, 60) : 'altercut.studio',
    bgMode: ['blur', 'solid', 'transparent'].includes(mk.bgMode) ? mk.bgMode : 'blur',
    aspect,
    customAspect,
    screenFit: mk.screenFit === 'cover' ? 'cover' : 'contain',
    scale: Math.round(clampNum(mk.scale, 50, 125, 100)),
    screenScale: Math.round(clampNum(mk.screenScale, 30, 300, 100)),
    screenWidth: Math.round(clampNum(mk.screenWidth, 30, 300, 100)),
    screenHeight: Math.round(clampNum(mk.screenHeight, 30, 300, 100)),
    screenX: Math.round(clampNum(mk.screenX, -100, 100, 0)),
    screenY: Math.round(clampNum(mk.screenY, -100, 100, 0)),
    screenBgMode: ['black', 'color', 'image', 'blur'].includes(mk.screenBgMode) ? mk.screenBgMode : 'black',
    screenBgColor: validHex(mk.screenBgColor, '#000000'),
    screenBgImage: cleanScreenBgImage(mk.screenBgImage),
  };
}

export const normalizeTrackStates = (ts) => {
  if (!ts || typeof ts !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(ts)) {
    if (!(/^(?:FX|FL|T[2-6]?|[VA](?:[1-9]|1\d|2[0-4]))$/.test(k)) || !v || typeof v !== 'object') continue;
    const entry = {
      ...(v.hidden ? { hidden: true } : {}),
      ...(v.muted ? { muted: true } : {}),
      ...(v.locked ? { locked: true } : {}),
    };
    if (Object.keys(entry).length) out[k] = entry;
  }
  return out;
};

function normalizeKeyframes(kf, duration = 3) {
  return normalizeKeyframeTrack(kf, {}, duration);
}

function normalizeMockup(mk) {
  if (!mk || typeof mk !== 'object') return undefined;
  const device = ['iphone', 'macbook', 'browser', 'ipad'].includes(mk.device) ? mk.device : 'iphone';
  const { aspect, customAspect } = clampAspectForDevice(device, mk.aspect, mk.customAspect);
  return {
    device,
    finish: ['obsidian', 'silver', 'titanium'].includes(mk.finish) ? mk.finish : 'titanium',
    camera: ['float-tilt', 'zoom-push', 'hero-turn', 'static'].includes(mk.camera) ? mk.camera : 'float-tilt',
    glare: Math.round(clampNum(mk.glare, 0, 100, 35)),
    shadow: Math.round(clampNum(mk.shadow, 0, 100, 55)),
    url: typeof mk.url === 'string' ? mk.url.slice(0, 60) : 'altercut.studio',
    mediaId: typeof mk.mediaId === 'string' ? mk.mediaId.slice(0, 80) : '',
    aspect,
    customAspect,
    screenFit: mk.screenFit === 'cover' ? 'cover' : 'contain',
    scale: Math.round(clampNum(mk.scale, 50, 125, 100)),
    screenScale: Math.round(clampNum(mk.screenScale, 30, 300, 100)),
    screenWidth: Math.round(clampNum(mk.screenWidth, 30, 300, 100)),
    screenHeight: Math.round(clampNum(mk.screenHeight, 30, 300, 100)),
    screenX: Math.round(clampNum(mk.screenX, -100, 100, 0)),
    screenY: Math.round(clampNum(mk.screenY, -100, 100, 0)),
    screenBgMode: ['black', 'color', 'image', 'blur'].includes(mk.screenBgMode) ? mk.screenBgMode : 'black',
    screenBgColor: validHex(mk.screenBgColor, '#000000'),
    screenBgImage: cleanScreenBgImage(mk.screenBgImage),
  };
}

function normalizeAtmosphere(at) {
  if (!at || typeof at !== 'object') return undefined;
  return {
    kind: ['sparkles', 'bokeh', 'embers', 'snow', 'confetti'].includes(at.kind) ? at.kind : 'sparkles',
    density: Math.round(clampNum(at.density, 8, 72, 26)),
    speed: Math.round(clampNum(at.speed, 0.3, 2.5, 1) * 100) / 100,
    color: validHex(at.color, '#818cf8'),
  };
}

export const normalizeLayers = (layers, states={}) => {
  if (!Array.isArray(layers)) return [];
  const tracks = ['FX', 'FL', 'T', 'T2', 'T3', 'T4', 'T5', 'T6', 'V1', 'A1'];
  const kinds = ['mofast', 'fx', 'filter', 'transition', 'sfx', 'caption', 'ac'];
  const eases = ['apple-out', 'smooth', 'punch', 'spring', 'expo-out', 'linear'];
  const normalized=layers.slice(0, 240).map((l, idx) => {
    const start = clampNum(l?.start, 0, 36000, 0);
    const duration = clampNum(l?.duration, l?.sourceMedia ? 1 / FPS : 0.15, l?.sourceMedia ? 600 : 36000, 3);
    const kind = kinds.includes(l?.kind) ? l.kind : (isAcComponent(l?.presetId) ? 'ac' : 'mofast');
    const defaultTrack = kind === 'sfx' ? 'A1' : kind === 'caption' ? 'T' : kind === 'filter' ? 'FL' : 'FX';
    const track = tracks.includes(l?.track) || /^(?:A(?:[1-9]|1\d|2[0-4])|F[XL][1-9]\d{0,6})$/.test(l?.track) ? l.track : defaultTrack;
    const kf = normalizeKeyframes(l?.props?.keyframes, duration);
    const mk = normalizeMockup(l?.props?.mockup);
    const at = normalizeAtmosphere(l?.props?.atmosphere);
    const sfxCurve = kind === 'sfx' ? normalizeSpeedCurve(l?.speedCurve) : undefined;
    const sfxVolCurve = kind === 'sfx' ? normalizeVolumeCurve(l?.volumeCurve) : undefined;
    const filterLook = kind === 'filter' && typeof l?.props?.look === 'string' ? l.props.look.slice(0, 48) : undefined;
    const filterAdjust = kind === 'filter' && l?.props?.adjust && typeof l.props.adjust === 'object' ? normalizeColorAdjust(l.props.adjust) : undefined;
    const tone = kind === 'filter' ? normalizeTone(l?.props?.tone) : undefined, sweep = kind === 'filter' ? normalizeSweep(l?.props?.sweep, duration) : undefined;
    return {
      id: typeof l?.id === 'string' && l.id.length <= 64 ? l.id : `ly-${idx + 1}`,
      track,
      kind,
      ...(/^[\w-]{1,64}$/.test(l?.componentId||'') && !['caption','sfx'].includes(kind) ? {componentId:l.componentId,componentName:String(l.componentName||'').slice(0,64)} : {}),
      ...(typeof l?.sourceMedia === 'string' && /^[\w-]{1,80}$/.test(l.sourceMedia) ? { sourceMedia: l.sourceMedia, sourceIn: clampNum(l.sourceIn, 0, 86400, 0), sourceRate: clampNum(l.sourceRate, 0.1, 8, 1), linkUid: String(l.linkUid || '').slice(0, 64) } : {}),
      ...(!l?.sourceMedia && String(l?.id || '').startsWith('sk-mic') ? { sourceIn: clampNum(l.sourceIn, 0, 86400, 0), sourceRate: clampNum(l.sourceRate, 0.1, 8, 1) } : {}),
      ...(kind === 'sfx' && Number.isFinite(Number(l?.sourceRate)) ? { sourceRate: Math.round(clampNum(l.sourceRate, 0.1, 8, 1) * 100) / 100 } : {}),
      ...(kind === 'sfx' && Number.isFinite(Number(l?.baseDuration)) ? { baseDuration: clampNum(l.baseDuration, 0.1, 600, duration) } : {}),
      ...(sfxCurve ? { speedCurve: sfxCurve } : {}),
      ...(sfxVolCurve ? { volumeCurve: sfxVolCurve } : {}),
      presetId: typeof l?.presetId === 'string' ? l.presetId.slice(0, 80) : '',
      label: typeof l?.label === 'string' ? l.label.slice(0, 96) : kind,
      ...(typeof l?.audioUrl === 'string' ? { audioUrl: l.audioUrl.slice(0, 240) } : {}),
      ...(typeof l?.filename === 'string' ? { filename: l.filename.slice(0, 120) } : {}),
      ...(Number.isFinite(Number(l?.gainDb)) ? { gainDb: clampNum(l.gainDb, -30, 12, 0) } : {}),
      ...(Number.isFinite(Number(l?.fadeIn)) ? { fadeIn: clampNum(l.fadeIn, 0, 5, 0.01) } : {}),
      ...(Number.isFinite(Number(l?.fadeOut)) ? { fadeOut: clampNum(l.fadeOut, 0, 5, 0.04) } : {}),
      ...(Number.isFinite(Number(l?.syncLeadMs)) ? { syncLeadMs: clampNum(l.syncLeadMs, 0, 500, 0) } : {}),
      ...(kind === 'sfx' && l?.audioDenoise ? { audioDenoise: true } : {}),
      ...(kind === 'sfx' && ['clarity', 'warm', 'radio'].includes(l?.voiceEq) ? { voiceEq: l.voiceEq } : {}),
      ...(Array.isArray(l?.bookmarks) && l.bookmarks.length ? { bookmarks: normalizeBookmarks(l.bookmarks, duration) } : {}),
      start: roundMs(start),
      duration: roundMs(duration),
      x: Math.round(clampNum(l?.x, -250, 250, 0) * 10) / 10,
      y: Math.round(clampNum(l?.y, -250, 250, 0) * 10) / 10,
      scale: Math.round(clampNum(l?.scale, 0.1, 6, 1) * 100) / 100,
      ...(Number.isFinite(Number(l?.scaleX)) ? { scaleX: Math.round(clampNum(l.scaleX, 0.1, 6, 1) * 100) / 100 } : {}),
      ...(Number.isFinite(Number(l?.scaleY)) ? { scaleY: Math.round(clampNum(l.scaleY, 0.1, 6, 1) * 100) / 100 } : {}),
      rotate: Math.round(clampNum(l?.rotate, -180, 180, 0) * 10) / 10,
      ...(kind !== 'sfx' && kind !== 'filter' && normalizePin(l?.pin) ? { pin: normalizePin(l.pin) } : {}),
      opacity: Math.round(clampNum(l?.opacity, 0, 1, 1) * 100) / 100,
      locked: Boolean(l?.locked),
      hidden: Boolean(l?.hidden),
      muted: Boolean(l?.muted),
      behindPerson: Boolean(l?.behindPerson || l?.props?.behindPerson),
      // 圖層夾喺兩條片軌之間：例如標題喺佈景前面、去背人物後面
      ...(kind !== 'sfx' && kind !== 'filter' && Number.isInteger(l?.belowTrack) && l.belowTrack >= 2 && l.belowTrack <= 24 ? { belowTrack: l.belowTrack } : {}),
      props: {
        ...(l?.props && typeof l.props === 'object' ? l.props : {}),
        slotMedia: Array.isArray(l?.props?.slotMedia) ? l.props.slotMedia.slice(0, 24).map(String) : Array.isArray(l?.slotMedia) ? l.slotMedia.slice(0, 24).map(String) : [],
        items: Array.isArray(l?.props?.items) ? l.props.items.slice(0, 8).map((s) => String(s).slice(0, 120)) : undefined,
        ...(validTitleSpec(l?.props?.titleSpec) ? { titleSpec: l.props.titleSpec } : {}),
        styleVariant: ['signature', 'clean', 'depth'].includes(l?.props?.styleVariant) ? l.props.styleVariant : 'signature',
        matchColor: Boolean(l?.props?.matchColor),
        motionBlur: Boolean(l?.props?.motionBlur),
        grain: clampNum(l?.props?.grain, 0, 100, 0),
        theme: ['dark', 'light'].includes(l?.props?.theme) ? l.props.theme : 'dark',
        ...(/^#[0-9a-f]{6}$/i.test(String(l?.props?.accent || '')) ? { accent: String(l.props.accent).toLowerCase() } : {}),
        intensity: clampNum(l?.props?.intensity, 0, 100, 65),
        inDur: roundMs(clampNum(l?.props?.inDur, 0, 4, 0.45)),
        outDur: roundMs(clampNum(l?.props?.outDur, 0, 4, 0.30)),
        ease: eases.includes(l?.props?.ease) ? l.props.ease : 'apple-out',
        ...(filterLook ? { look: filterLook } : {}),
        ...(filterAdjust ? { adjust: filterAdjust } : {}),
        ...(kind === 'filter' ? { tone, sweep } : {}),
        ...(kf ? { keyframes: kf } : {}),
        ...(mk ? { mockup: mk } : {}),
        ...(at ? { atmosphere: at } : {}),
        ...(isAcComponent(l?.presetId) ? { ac: normalizeAc(l.presetId, l?.props?.ac) } : {}),
        ...(isV7(l?.presetId) ? { v7: cleanV7(l.presetId, l?.props?.v7) } : {}),
      },
    };
  });
  return independentTracks(normalized,states);
};

export const normalizeBeatMarkers = (beats) => {
  if (!Array.isArray(beats)) return [];
  return [...new Set(beats.map((b) => roundMs(Number(b))).filter((n) => Number.isFinite(n) && n >= 0 && n <= 3600))]
    .sort((a, b) => a - b)
    .slice(0, 400);
};

export const normalizeCaptionCues = (cues) => {
  if (!Array.isArray(cues)) return [];
  return cues
    .slice(0, 600)
    .map((c, idx) => {
      const start = roundMs(Math.max(0, Number(c?.start) || 0));
      const end = roundMs(Math.max(start + 0.05, Number(c?.end) || (start + 2)));
      const rawTrack = typeof c?.track === 'string' ? c.track.trim().toUpperCase() : 'T';
      const track = /^T([2-6])?$/.test(rawTrack) ? rawTrack : 'T';
      return {
        id: typeof c?.id === 'string' && c.id.length <= 48 ? c.id : `cue-${idx + 1}`,
        track,
        start,
        end,
        text: typeof c?.text === 'string' ? c.text.slice(0, 240) : '',
        style: ['pill', 'karaoke', 'outline', 'glass', 'editorial'].includes(c?.style) ? c.style : 'pill',
        ...(typeof c?.highlightWord === 'string' && c.highlightWord.trim() ? { highlightWord: c.highlightWord.trim().slice(0, 40) } : {}),
        ...(Array.isArray(c?.bookmarks) && c.bookmarks.length ? { bookmarks: normalizeBookmarks(c.bookmarks, 36000) } : {}),
        ...validWords(c?.words, c?.text, start, end),
      };
    })
    .filter((c) => c.end > c.start && c.text.trim().length > 0);
};

export function isVagueAnnotationComment(comment) {
  const s = String(comment || '').trim().toLowerCase();
  if (!s) return true;
  if (/^(唔知|不知道|隨便|你決定|幫我睇|幫手改|執執|執下|執吓|改好啲|好似怪怪|怪怪哋|有啲怪|唔好睇|唔靚|好普通|太單調|冇feel|無feel|沒感覺|唔識講|搞搞佢)[！!。.?？\s]*$/i.test(s)) {
    return true;
  }
  const hasVagueSignal = /(怪怪|唔好睇|唔靚|執吓|執下|執好|唔知點|冇諗法|沒想法|冇feel|無feel|單調|普通|唔太滿意|爭少少|感覺差|你話事|隨便|你決定|幫我諗|不知怎麼)/i.test(s);
  const hasSpecificAction = /(放大|縮小|細少少|大少少|改字|改成|改做|換成|換色|移去|推鏡|推甩|閃白|人物後|behind|對齊|調亮|調暗|靜音|音量|加音效|刪除|刪走|剪走|\d+(?:px|%|s|秒|倍))/i.test(s);
  if (hasVagueSignal && !hasSpecificAction) return true;
  return s.length <= 6 && !hasSpecificAction;
}

export const normalizeAiAnnotations = (list) => {
  if (!Array.isArray(list)) return [];
  const allowedKinds = ['title', 'fx', 'mockup', 'caption', 'filter', 'transition', 'clip', 'playhead'];
  return list
    .slice(0, 120)
    .map((a, idx) => {
      if (!a || typeof a !== 'object') return null;
      const comment = typeof a.comment === 'string' ? a.comment.trim().slice(0, 600) : '';
      if (!comment) return null;
      const atSec = Math.round(clampNum(a.atSec, 0, 36000, 0) * 100) / 100;
      const rangeStart = Math.round(clampNum(a.rangeStart ?? atSec, 0, 36000, atSec) * 100) / 100;
      const rangeEnd = Math.round(clampNum(Math.max(rangeStart, Number(a.rangeEnd ?? rangeStart + 1)), rangeStart, 36000, rangeStart + 1) * 100) / 100;
      const targetKind = allowedKinds.includes(a.targetKind) ? a.targetKind : 'clip';
      const boxRaw = a.box && typeof a.box === 'object' ? a.box : {};
      const xPct = Math.round(clampNum(a.xPct, 0, 100, 50) * 10) / 10;
      const yPct = Math.round(clampNum(a.yPct, 0, 100, 50) * 10) / 10;
      return {
        id: typeof a.id === 'string' && /^[a-zA-Z0-9_-]{3,48}$/.test(a.id) ? a.id : `ann-${idx + 1}`,
        atSec,
        rangeStart,
        rangeEnd,
        xPct,
        yPct,
        box: {
          xPct: Math.round(clampNum(boxRaw.xPct, 0, 100, Math.max(0, xPct - 12)) * 10) / 10,
          yPct: Math.round(clampNum(boxRaw.yPct, 0, 100, Math.max(0, yPct - 8)) * 10) / 10,
          wPct: Math.round(clampNum(boxRaw.wPct, 2, 100, 24) * 10) / 10,
          hPct: Math.round(clampNum(boxRaw.hPct, 2, 100, 16) * 10) / 10,
        },
        targetKind,
        targetId: typeof a.targetId === 'string' ? a.targetId.slice(0, 80) : '',
        ...(Number.isInteger(a.clipIndex) && a.clipIndex >= 0 ? { clipIndex: a.clipIndex } : {}),
        targetLabel: typeof a.targetLabel === 'string' && a.targetLabel.trim() ? a.targetLabel.trim().slice(0, 120) : targetKind,
        ...(typeof a.thumbUrl === 'string' && /^\/api\/annotation-thumb\/[a-zA-Z0-9_-]{3,64}\.jpg(?:\?[\w=&-]+)?$/.test(a.thumbUrl) ? { thumbUrl: a.thumbUrl.slice(0, 160) } : {}),
        comment,
        vague: typeof a.vague === 'boolean' ? a.vague : isVagueAnnotationComment(comment),
        status: a.status === 'resolved' ? 'resolved' : 'open',
        ...(typeof a.resolutionNote === 'string' && a.resolutionNote.trim() ? { resolutionNote: a.resolutionNote.trim().slice(0, 300) } : {}),
        createdAt: Number.isFinite(Number(a.createdAt)) ? Number(a.createdAt) : Date.now(),
        updatedAt: Number.isFinite(Number(a.updatedAt)) ? Number(a.updatedAt) : Date.now(),
      };
    })
    .filter(Boolean);
};

export const normalizeTemplateSlots = (list) => {
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, 16)
    .map((s, idx) => {
      if (!s || typeof s !== 'object') return null;
      return {
        slotId: typeof s.slotId === 'string' && s.slotId.trim() ? s.slotId.trim().slice(0, 48) : `slot-${idx + 1}`,
        label: typeof s.label === 'string' && s.label.trim() ? s.label.trim().slice(0, 80) : `Slot ${idx + 1}`,
        duration: Math.round(clampNum(s.duration, 0.2, 600, 2.5) * 100) / 100,
        clipUid: typeof s.clipUid === 'string' ? s.clipUid.slice(0, 64) : '',
        assetId: typeof s.assetId === 'string' ? s.assetId.slice(0, 80) : '',
        placeholder: Boolean(s.placeholder),
      };
    })
    .filter(Boolean);
};

export const clipSpeedOf = (clip, project) => {
  const s = Number(clip?.clipSpeed);
  if (Number.isFinite(s) && s >= 0.1 && s <= 8) return Math.round(s * 100) / 100;
  return project.speed || 1;
};
// Screen-kit speed segments may also use these per-clip rates.
export const CLIP_RATES = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4];

export const effectiveFor = (clip, project) => ({
  look: choices.look.includes(clip?.look) ? clip.look : project.look,
  motion: choices.motion.includes(clip?.motion) ? clip.motion : project.motion,
  transition: choices.transition.includes(clip?.transition) ? clip.transition : project.transition,
  caption: choices.caption.includes(clip?.caption) ? clip.caption : project.caption,
  chat: choices.chat.includes(clip?.chat) ? clip.chat : project.chat,
  cue: choices.cue.includes(clip?.cue) ? clip.cue : project.cue,
  overlay: choices.overlay.includes(clip?.overlay) ? clip.overlay : project.overlay,
  font: choices.font.includes(clip?.font) ? clip.font : project.font,
  filter: filterIds.includes(clip?.filter) ? clip.filter : 'none',
  speed: clipSpeedOf(clip, project),
  text: typeof clip?.text === 'string' && clip.text.length ? clip.text : project.text,
  comment: typeof clip?.comment === 'string' && clip.comment.length ? clip.comment : project.comment,
  muted: typeof clip?.muted === 'boolean' ? clip.muted : project.muted,
});

export const frames = (clip, speed, fps = FPS) => {
  const srcDur = Math.max(0.05, Number(clip.end) - Number(clip.start));
  const outDur = clip?.speedCurve?.enabled ? curvedDuration(clip.speedCurve, srcDur, speed) : srcDur / Math.max(0.1, speed);
  return Math.max(1, Math.round(outDur * fps));
};
export const lengthOf = (p) => {
  const FPS=p.fps||30;
  const clipFrames = placement(p).reduce((n,c)=>Math.max(n,Math.round((c.at+c.duration)*FPS)),0);
  const layerFrames = (p.layers || [])
    .filter((l) => !l.hidden)
    .reduce((mx, l) => Math.max(mx, Math.round(((Number(l.start) || 0) + (Number(l.duration) || 0)) * FPS)), 0);
  return Math.max(1, clipFrames, layerFrames,...(p.captionCues||[]).map(c=>Math.ceil(c.end*FPS)));
};

export const recipeButtons = {
  
  
  
  
  
  
  
  
  
  
  
  
  
};

export const refGroups = {
  H: [1, 3, 14, 16, 18, 19, 20, 23, 25, 36, 50, 64, 65],
  C: [21, 28, 49, 56],
  L: [15, 30, 32, 33, 34, 39, 41, 52, 58],
  P: [4, 6, 8, 22, 27, 42, 51, 55],
  V: [7, 9, 10, 12, 17, 26, 38, 40, 54, 61, 62],
  B: [5, 11, 35, 43, 45, 57, 60],
  X: [2, 13, 24, 29, 31, 37, 44, 53, 59],
  M: [46, 47, 48, 63],
};
