// Screen-recording toolkit (Alter Cut original implementation).
// Data model, validation, source<->timeline mapping, speed segments, cursor logs
// and zoom suggestions. Rendering lives in screen-kit-runtime.mjs.
import { placement, frameTime } from './edit-geometry.mjs';

export const SK_RATES = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4];
export const SK_SHAPES = ['circle', 'rounded', 'square'];
export const SK_CORNERS = ['tl', 'tr', 'bl', 'br', 'custom'];
export const SK_CAM_ASPECTS = ['1:1', '4:3', '3:4', '16:9'];
export const SK_ZOOM_BEHAVIOR = ['keep', 'shrink', 'hide'];
export const SK_TILTS = ['flat', 'left', 'right', 'up'];
export const SK_CLICK_STYLES = ['ripple', 'spotlight', 'burst', 'rings'];
export const SK_BG_SOURCES = ['wallpaper', 'gradient', 'solid', 'image', 'video', 'none'];
export const SK_WALLPAPERS = ['aurora', 'dusk', 'mint', 'graphite', 'sunset', 'ocean', 'paper', 'blueprint'];
export const SK_ANN_KINDS = ['text', 'arrow', 'image', 'blur', 'pixelate'];
export const SK_CAPTION_ANIMS = ['none', 'fade', 'rise', 'pop'];

const num = (v, a, b, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d;
};
const r2 = (n) => Math.round(n * 100) / 100;
const r3 = (n) => Math.round(n * 1000) / 1000;
const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim().toLowerCase() : d);
const pick = (v, list, d) => (list.includes(v) ? v : d);
const mediaId = (v) => (typeof v === 'string' && /^[\w-]{1,80}$/.test(v) ? v : '');
const fileUrl = (v) => (typeof v === 'string' && /^\/screen-kit-files\/[\w-]{4,80}\.(?:png|jpe?g|webp|gif)$/.test(v) ? v : '');
const sid = (v, prefix, i) => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : `${prefix}-${i + 1}`);
export const skUid = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const defaultCamera = () => ({
  mediaId: '', enabled: true, shape: 'circle', aspect: '1:1', size: 26, corner: 'br', x: 84, y: 78, margin: 4,
  shadow: 45, border: 3, borderColor: '#ffffff', mirror: false, cropZoom: 1.1, cropX: 50, cropY: 40,
  zoomBehavior: 'shrink', offset: 0, at: 0, audio: false,
});
export const defaultFrame = () => ({
  source: 'wallpaper', wallpaper: 'aurora', from: '#6366f1', to: '#ec4899', angle: 135, color: '#111827',
  imageUrl: '', videoId: '', bgBlur: 0, pad: { t: 7, r: 7, b: 7, l: 7 }, radius: 2.4, shadow: 55,
  fit: 'contain', focusX: 50, focusY: 50, followCursor: false,
});
export const defaultCursor = () => ({ log: [], show: true, size: 1.6, smoothing: 0.6, motionBlur: true, bounce: true, color: '#111111' });
export const defaultClickStyle = () => ({ style: 'ripple', color: '#6366f1', size: 7, opacity: 0.85, duration: 0.65 });
export const defaultScreenKit = () => ({
  enabled: true, recordingId: '', recW: 1920, recH: 1080,
  camera: defaultCamera(), frame: defaultFrame(), cursor: defaultCursor(), clickStyle: defaultClickStyle(),
  zooms: [], clicks: [], speeds: [], annotations: [],
  audio: { micGain: 0, systemGain: 0, micLayerId: '', systemLayerId: '' },
});

function normCamera(c = {}) {
  const d = defaultCamera();
  return {
    mediaId: mediaId(c.mediaId), enabled: c.enabled !== false, shape: pick(c.shape, SK_SHAPES, d.shape),
    aspect: pick(c.aspect, SK_CAM_ASPECTS, d.aspect), size: r2(num(c.size, 8, 60, d.size)),
    corner: pick(c.corner, SK_CORNERS, d.corner), x: r2(num(c.x, 0, 100, d.x)), y: r2(num(c.y, 0, 100, d.y)),
    margin: r2(num(c.margin, 0, 20, d.margin)), shadow: Math.round(num(c.shadow, 0, 100, d.shadow)),
    border: r2(num(c.border, 0, 16, d.border)), borderColor: hex(c.borderColor, d.borderColor), mirror: !!c.mirror,
    cropZoom: r2(num(c.cropZoom, 1, 3, d.cropZoom)), cropX: r2(num(c.cropX, 0, 100, d.cropX)), cropY: r2(num(c.cropY, 0, 100, d.cropY)),
    zoomBehavior: pick(c.zoomBehavior, SK_ZOOM_BEHAVIOR, d.zoomBehavior), offset: r2(num(c.offset, 0, 3600, 0)),
    at: r2(num(c.at, 0, 3600, 0)), audio: !!c.audio,
  };
}
function normFrame(f = {}) {
  const d = defaultFrame();
  const pad = f.pad && typeof f.pad === 'object' ? f.pad : {};
  return {
    source: pick(f.source, SK_BG_SOURCES, d.source), wallpaper: pick(f.wallpaper, SK_WALLPAPERS, d.wallpaper),
    from: hex(f.from, d.from), to: hex(f.to, d.to), angle: Math.round(num(f.angle, 0, 360, d.angle)), color: hex(f.color, d.color),
    imageUrl: fileUrl(f.imageUrl), videoId: mediaId(f.videoId), bgBlur: Math.round(num(f.bgBlur, 0, 40, 0)),
    pad: { t: r2(num(pad.t, 0, 30, d.pad.t)), r: r2(num(pad.r, 0, 30, d.pad.r)), b: r2(num(pad.b, 0, 30, d.pad.b)), l: r2(num(pad.l, 0, 30, d.pad.l)) },
    radius: r2(num(f.radius, 0, 12, d.radius)), shadow: Math.round(num(f.shadow, 0, 100, d.shadow)),
    fit: f.fit === 'crop' ? 'crop' : 'contain', focusX: r2(num(f.focusX, 0, 100, 50)), focusY: r2(num(f.focusY, 0, 100, 50)),
    followCursor: !!f.followCursor,
  };
}
export function normZoom(z, i = 0) {
  const start = r3(num(z?.start, 0, 36000, 0));
  return {
    id: sid(z?.id, 'zm', i), start, end: r3(Math.max(start + 0.3, num(z?.end, 0, 36000, start + 2))),
    x: r2(num(z?.x, 0, 100, 50)), y: r2(num(z?.y, 0, 100, 50)), scale: r2(num(z?.scale, 1.25, 4, 2)),
    easeIn: r2(num(z?.easeIn, 0.05, 3, 0.55)), easeOut: r2(num(z?.easeOut, 0.05, 3, 0.55)),
    tilt: pick(z?.tilt, SK_TILTS, 'flat'), source: pick(z?.source, ['manual', 'clicks', 'motion', 'dwell', 'ai'], 'manual'),
  };
}
export function normClick(c, i = 0, def = defaultClickStyle()) {
  return {
    id: sid(c?.id, 'ck', i), t: r3(num(c?.t, 0, 36000, 0)), x: r2(num(c?.x, 0, 100, 50)), y: r2(num(c?.y, 0, 100, 50)),
    style: pick(c?.style, SK_CLICK_STYLES, def.style), color: hex(c?.color, def.color), size: r2(num(c?.size, 2, 30, def.size)),
    opacity: r2(num(c?.opacity, 0.1, 1, def.opacity)), duration: r2(num(c?.duration, 0.2, 3, def.duration)),
  };
}
export function normSpeed(s, i = 0) {
  const start = r3(num(s?.start, 0, 36000, 0));
  return { id: sid(s?.id, 'sp', i), start, end: r3(Math.max(start + 0.2, num(s?.end, 0, 36000, start + 2))), rate: SK_RATES.includes(Number(s?.rate)) ? Number(s.rate) : 2 };
}
export function normAnnotation(a, i = 0) {
  const start = r2(num(a?.start, 0, 36000, 0));
  return {
    id: sid(a?.id, 'an', i), kind: pick(a?.kind, SK_ANN_KINDS, 'text'), start, end: r2(Math.max(start + 0.2, num(a?.end, 0, 36000, start + 2.5))),
    x: r2(num(a?.x, 0, 100, 30)), y: r2(num(a?.y, 0, 100, 30)), w: r2(num(a?.w, 2, 100, 24)), h: r2(num(a?.h, 2, 100, 12)),
    x2: r2(num(a?.x2, 0, 100, 50)), y2: r2(num(a?.y2, 0, 100, 50)),
    text: typeof a?.text === 'string' ? a.text.slice(0, 140) : '', color: hex(a?.color, '#ffffff'), bg: hex(a?.bg, '#111827'),
    fontSize: r2(num(a?.fontSize, 1, 8, 2.4)), imageUrl: fileUrl(a?.imageUrl), strength: Math.round(num(a?.strength, 2, 40, 14)),
  };
}
// Cursor samples are stored compactly as [t, x, y, click] with x,y normalized 0..1.
function normLog(log) {
  if (!Array.isArray(log)) return [];
  const out = [];
  for (const s of log) {
    if (!Array.isArray(s) || s.length < 3) continue;
    const t = Number(s[0]), x = Number(s[1]), y = Number(s[2]);
    if (![t, x, y].every(Number.isFinite) || t < 0) continue;
    out.push([r3(t), Math.round(Math.max(0, Math.min(1, x)) * 1e4) / 1e4, Math.round(Math.max(0, Math.min(1, y)) * 1e4) / 1e4, s[3] ? 1 : 0]);
  }
  out.sort((a, b) => a[0] - b[0]);
  return out.length > 2400 ? decimate(out, 2400) : out;
}
function decimate(log, max) {
  const step = log.length / max, out = [];
  for (let i = 0; i < max; i++) out.push(log[Math.floor(i * step)]);
  for (const s of log) if (s[3] && !out.includes(s)) out.push(s);
  return out.sort((a, b) => a[0] - b[0]);
}

export function normalizeScreenKit(sk) {
  if (!sk || typeof sk !== 'object') return undefined;
  const d = defaultScreenKit();
  const cur = sk.cursor && typeof sk.cursor === 'object' ? sk.cursor : {};
  const cs = { ...d.clickStyle, ...(sk.clickStyle || {}) };
  const clickStyle = normClick({ ...cs, t: 0, x: 0, y: 0 }, 0, d.clickStyle);
  const audio = sk.audio && typeof sk.audio === 'object' ? sk.audio : {};
  return {
    enabled: sk.enabled !== false,
    recordingId: mediaId(sk.recordingId),
    recW: Math.round(num(sk.recW, 16, 8192, 1920)), recH: Math.round(num(sk.recH, 16, 8192, 1080)),
    camera: normCamera(sk.camera), frame: normFrame(sk.frame),
    cursor: { log: normLog(cur.log), show: cur.show !== false, size: r2(num(cur.size, 0.6, 4, 1.6)), smoothing: r2(num(cur.smoothing, 0, 1, 0.6)), motionBlur: cur.motionBlur !== false, bounce: cur.bounce !== false, color: hex(cur.color, '#111111') },
    clickStyle: { style: clickStyle.style, color: clickStyle.color, size: clickStyle.size, opacity: clickStyle.opacity, duration: clickStyle.duration },
    zooms: (Array.isArray(sk.zooms) ? sk.zooms : []).slice(0, 80).map(normZoom).sort((a, b) => a.start - b.start),
    clicks: (Array.isArray(sk.clicks) ? sk.clicks : []).slice(0, 200).map((c, i) => normClick(c, i, clickStyle)).sort((a, b) => a.t - b.t),
    speeds: dedupeSpeeds((Array.isArray(sk.speeds) ? sk.speeds : []).slice(0, 60).map(normSpeed)),
    annotations: (Array.isArray(sk.annotations) ? sk.annotations : []).slice(0, 60).map(normAnnotation),
    audio: { micGain: r2(num(audio.micGain, -30, 12, 0)), systemGain: r2(num(audio.systemGain, -30, 12, 0)), micLayerId: typeof audio.micLayerId === 'string' ? audio.micLayerId.slice(0, 48) : '', systemLayerId: typeof audio.systemLayerId === 'string' ? audio.systemLayerId.slice(0, 48) : '' },
  };
}
function dedupeSpeeds(list) {
  const out = [];
  for (const s of list.sort((a, b) => a.start - b.start)) {
    const prev = out.at(-1);
    if (prev && s.start < prev.end) s.start = prev.end;
    if (s.end - s.start >= 0.2) out.push(s);
  }
  return out;
}

// ---------- source time <-> timeline time ----------
export function recordingPieces(p) {
  const id = p?.screenKit?.recordingId;
  if (!id) return [];
  return placement(p).filter((e) => e.clip.id === id && !e.clip.hidden)
    .map((e) => ({ at: e.at, dur: e.duration, start: e.clip.start, end: e.clip.end, rate: e.rate, track: e.track }))
    .sort((a, b) => a.at - b.at);
}
export function srcToTl(pieces, s) {
  for (const pc of pieces) if (s >= pc.start - 1e-6 && s <= pc.end + 1e-6) return pc.at + (s - pc.start) / pc.rate;
  return null;
}
export function tlToSrc(pieces, t) {
  for (const pc of pieces) if (t >= pc.at - 1e-6 && t < pc.at + pc.dur) return pc.start + (t - pc.at) * pc.rate;
  return null;
}
// Map a source-time span to a timeline span, clamping to the nearest surviving piece.
export function spanToTl(pieces, s0, s1) {
  let a = srcToTl(pieces, s0), b = srcToTl(pieces, s1);
  if (a === null) { const pc = pieces.find((x) => x.start >= s0 && x.start <= s1); a = pc ? pc.at : null; }
  if (b === null) { const pc = [...pieces].reverse().find((x) => x.end <= s1 && x.end >= s0); b = pc ? pc.at + pc.dur : null; }
  return a !== null && b !== null && b - a > 0.05 ? [a, b] : null;
}

// ---------- speed segments are realized as split clips ----------
export function realizeSpeeds(p) {
  const sk = p?.screenKit, rec = sk?.recordingId;
  if (!rec || !Array.isArray(p.clips)) return p;
  const fps = p.fps || 30;
  const ents = placement(p).map((e) => ({ ...e.clip, at: e.at, track: e.track, _dur: e.duration, _idx: e.idx }));
  const tracks = new Set(ents.filter((c) => c.id === rec).map((c) => c.track));
  if (!tracks.size) return p;
  const others = ents.filter((c) => !tracks.has(c.track));
  const out = others.map((c) => ({ ...c }));
  for (const tr of tracks) {
    const row = ents.filter((c) => c.track === tr).sort((a, b) => a.at - b.at);
    const merged = [];
    for (const c of row) {
      const prev = merged.at(-1);
      const piece = (x) => x.id === rec && String(x.uid || '').startsWith('skp-');
      if (prev && piece(prev) && piece(c) && Math.abs(prev.end - c.start) < 0.02 && Math.abs(prev.at + prev._dur - c.at) < 0.08) {
        prev.end = c.end; prev._dur += c._dur; continue;
      }
      merged.push({ ...c });
    }
    let shift = 0;
    for (const c of merged) {
      const at = frameTime(c.at + shift, fps);
      if (c.id !== rec) { out.push({ ...c, at }); continue; }
      const segs = sk.speeds.filter((s) => s.end > c.start + 0.05 && s.start < c.end - 0.05);
      const cuts = [...new Set([c.start, c.end, ...segs.flatMap((s) => [Math.max(c.start, s.start), Math.min(c.end, s.end)])])].sort((a, b) => a - b)
        .filter((v, i, arr) => i === 0 || v - arr[i - 1] >= 0.1 || v === c.end);
      let cursor = at, newDur = 0;
      for (let i = 0; i < cuts.length - 1; i++) {
        const a = cuts[i], b = cuts[i + 1];
        if (b - a < 2 / fps) continue;
        const mid = (a + b) / 2;
        const rate = segs.find((s) => mid >= s.start && mid < s.end)?.rate || 1;
        const dur = Math.max(1 / fps, frameTime((b - a) / rate, fps));
        const { _dur, _idx, uid, ...rest } = c;
        out.push({ ...rest, start: r3(a), end: r3(b), clipSpeed: rate, at: frameTime(cursor, fps), uid: cuts.length > 2 ? `skp-${Math.round(a * 1000)}` : uid?.startsWith('skp-') ? undefined : uid });
        cursor += dur; newDur += dur;
      }
      shift += newDur - c._dur;
    }
  }
  const clips = out.sort((a, b) => (a._idx ?? 1e9) - (b._idx ?? 1e9) || a.at - b.at).map(({ _dur, _idx, ...c }) => {
    if (!c.uid) delete c.uid;
    return c;
  });
  return syncMicToRecording({ ...p, clips });
}

// The separate mic track follows the recording: one audio piece per recording piece,
// with the same source offset and rate, so speed segments and trims keep lip sync.
export function syncMicToRecording(p) {
  const sk = p.screenKit, micId = sk?.audio?.micLayerId;
  if (!micId) return p;
  const layers = p.layers || [];
  const mic = layers.find((l) => l.id === micId || (l.id.startsWith(micId + '-')));
  if (!mic) return p;
  const pieces = recordingPieces(p);
  const rest = layers.filter((l) => !(l.id === micId || l.id.startsWith(micId + '-')));
  const parts = pieces.map((pc, i) => ({
    ...mic, id: i ? `${micId}-${i}` : micId, start: r3(pc.at), duration: r3(Math.max(0.2, pc.dur)), sourceIn: r3(pc.start), sourceRate: pc.rate,
    gainDb: sk.audio.micGain ?? mic.gainDb ?? 0,
  }));
  return { ...p, layers: [...rest, ...parts] };
}

// ---------- cursor logs ----------
// Accepts JSON ([{t,x,y,click}] or {samples:[...]} or [[t,x,y,c]]) or CSV with a t,x,y[,click] header.
// Pixel coordinates are normalized with width/height (or the recording size).
export function parseCursorLog(input, width = 1920, height = 1080) {
  let rows = [];
  if (Array.isArray(input)) rows = input;
  else if (input && typeof input === 'object') rows = input.samples || input.events || input.log || [];
  else {
    const text = String(input || '').trim();
    if (!text) return [];
    if (text.startsWith('[') || text.startsWith('{')) return parseCursorLog(JSON.parse(text), width, height);
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    const head = lines[0].toLowerCase().split(/[,;\t]/).map((s) => s.trim());
    const hasHead = head.some((h) => /^[a-z_]+$/.test(h));
    const idx = (names, d) => { const k = head.findIndex((h) => names.includes(h)); return hasHead && k >= 0 ? k : d; };
    const it = idx(['t', 'time', 'ts', 'sec', 'seconds'], 0), ix = idx(['x'], 1), iy = idx(['y'], 2), ic = idx(['click', 'clicked', 'down', 'button', 'event'], 3);
    for (const line of lines.slice(hasHead ? 1 : 0)) {
      const c = line.split(/[,;\t]/).map((s) => s.trim());
      rows.push({ t: c[it], x: c[ix], y: c[iy], click: c[ic] });
    }
  }
  const pts = rows.map((r) => Array.isArray(r) ? { t: r[0], x: r[1], y: r[2], click: r[3] } : r)
    .map((r) => ({ t: Number(r.t ?? r.time ?? r.ts), x: Number(r.x), y: Number(r.y), c: r.click ?? r.clicked ?? r.down ?? r.type }))
    .filter((r) => [r.t, r.x, r.y].every(Number.isFinite));
  if (!pts.length) return [];
  const msTime = pts.at(-1).t > 3600 && pts.length < 1e6;
  const pixels = pts.some((r) => r.x > 1.5 || r.y > 1.5);
  const t0 = msTime ? pts[0].t : 0;
  return normLog(pts.map((r) => {
    const click = r.c === true || r.c === 1 || /^(1|true|click|down|mousedown|pressed|left)$/i.test(String(r.c ?? ''));
    return [msTime ? (r.t - t0) / 1000 : r.t, pixels ? r.x / width : r.x, pixels ? r.y / height : r.y, click ? 1 : 0];
  }));
}

// Exponential smoothing in both directions (zero-lag), resampled at 60 Hz.
export function smoothCursor(log, amount = 0.6) {
  if (!log?.length) return [];
  const step = 1 / 60, t0 = log[0][0], t1 = log.at(-1)[0];
  const res = [];
  let j = 0;
  for (let t = t0; t <= t1 + 1e-6; t += step) {
    while (j < log.length - 2 && log[j + 1][0] < t) j++;
    const a = log[j], b = log[Math.min(j + 1, log.length - 1)];
    const k = b[0] > a[0] ? Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))) : 0;
    res.push([t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
  }
  const alpha = 1 - Math.min(0.94, amount * 0.94);
  for (let pass = 0; pass < 2; pass++) {
    const order = pass ? res.map((_, i) => res.length - 1 - i) : res.map((_, i) => i);
    let px = res[order[0]][1], py = res[order[0]][2];
    for (const i of order) { px += (res[i][1] - px) * alpha; py += (res[i][2] - py) * alpha; res[i][1] = px; res[i][2] = py; }
  }
  return res.map((s) => [r3(s[0]), Math.round(s[1] * 1e4) / 1e4, Math.round(s[2] * 1e4) / 1e4]);
}

// Zoom suggestions from clicks and dwell points (all in recording source time).
export function suggestZoomsFromCursor(log, { duration = Infinity, scale = 2 } = {}) {
  if (!log?.length) return [];
  const cands = log.filter((s) => s[3]).map((s) => ({ t: s[0], x: s[1], y: s[2], kind: 'clicks' }));
  let i = 0;
  while (i < log.length) {
    let j = i;
    while (j + 1 < log.length && Math.hypot(log[j + 1][1] - log[i][1], log[j + 1][2] - log[i][2]) < 0.025) j++;
    if (log[j][0] - log[i][0] >= 1.1 && !cands.some((c) => c.t >= log[i][0] - 0.3 && c.t <= log[j][0] + 0.3)) {
      cands.push({ t: log[i][0] + 0.2, x: log[i][1], y: log[i][2], kind: 'dwell', until: log[j][0] });
    }
    i = j + 1;
  }
  cands.sort((a, b) => a.t - b.t);
  const groups = [];
  for (const c of cands) {
    const g = groups.at(-1);
    if (g && c.t - g.last < 1.8 && Math.hypot(c.x - g.cx, c.y - g.cy) < 0.28) {
      g.items.push(c); g.last = Math.max(g.last, c.until || c.t);
      g.cx = g.items.reduce((s, v) => s + v.x, 0) / g.items.length; g.cy = g.items.reduce((s, v) => s + v.y, 0) / g.items.length;
    } else groups.push({ items: [c], last: c.until || c.t, cx: c.x, cy: c.y });
  }
  const out = [];
  for (const g of groups) {
    const spread = Math.max(...g.items.map((v) => Math.max(Math.abs(v.x - g.cx), Math.abs(v.y - g.cy))));
    const start = Math.max(0, g.items[0].t - 0.7), end = Math.min(duration, g.last + 1.4);
    const prev = out.at(-1);
    if (prev && start < prev.end + 0.25) { prev.end = Math.max(prev.end, end); continue; }
    if (end - start < 0.8) continue;
    out.push(normZoom({
      id: skUid('zm'), start, end, x: g.cx * 100, y: g.cy * 100,
      scale: Math.max(1.4, Math.min(scale, 0.42 / Math.max(0.12, spread * 2 + 0.12) + 0.9)),
      source: g.items.some((v) => v.kind === 'clicks') ? 'clicks' : 'dwell', easeIn: 0.6, easeOut: 0.7,
    }));
  }
  return out;
}

export function clicksFromCursor(log, style = defaultClickStyle()) {
  return (log || []).filter((s) => s[3]).map((s, i) => normClick({ ...style, id: skUid('ck') + i, t: s[0], x: s[1] * 100, y: s[2] * 100 }, i, style));
}

// Shared by the UI and /api/screen-kit/update (and the MCP tools).
const LIST_SECTIONS = { zooms: normZoom, clicks: normClick, speeds: normSpeed, annotations: normAnnotation };
const OBJ_SECTIONS = ['camera', 'frame', 'cursor', 'clickStyle', 'audio'];
export function applySkUpdate(p, data) {
    p = { ...p, screenKit: normalizeScreenKit(p.screenKit || defaultScreenKit()) };
    let sk = { ...p.screenKit };
    const section = data.section;
    if (OBJ_SECTIONS.includes(section)) {
      const patch = data.patch && typeof data.patch === 'object' ? data.patch : {};
      sk[section] = section === 'frame' && patch.pad ? { ...sk.frame, ...patch, pad: { ...sk.frame.pad, ...patch.pad } } : { ...sk[section], ...patch };
      if (section === 'audio' && Number.isFinite(Number(patch.micGain)) && sk.audio.micLayerId) {
        p = { ...p, layers: (p.layers || []).map((l) => (l.id === sk.audio.micLayerId || l.id.startsWith(sk.audio.micLayerId + '-') ? { ...l, gainDb: Number(patch.micGain) } : l)) };
      }
      if (section === 'clickStyle' && data.applyToAll) sk.clicks = sk.clicks.map((c) => ({ ...c, ...patch }));
    } else if (LIST_SECTIONS[section]) {
      const norm = LIST_SECTIONS[section];
      const items = Array.isArray(data.items) ? data.items : data.item ? [data.item] : [];
      const ids = new Set(Array.isArray(data.ids) ? data.ids : data.id ? [data.id] : items.map((x) => x?.id).filter(Boolean));
      const list = sk[section];
      const fill = (x, i) => norm({ ...(section === 'clicks' ? sk.clickStyle : {}), ...x, id: x.id || skUid(section.slice(0, 2)) }, i, sk.clickStyle);
      const action = data.action || 'add';
      if (action === 'add') sk[section] = [...list, ...items.map(fill)];
      else if (action === 'replace') sk[section] = items.map(fill);
      else if (action === 'clear') sk[section] = [];
      else if (action === 'remove') sk[section] = list.filter((x) => !ids.has(x.id));
      else if (action === 'update') sk[section] = list.map((x, i) => { const u = items.find((y) => y.id === x.id); return u ? norm({ ...x, ...u }, i, sk.clickStyle) : x; });
      else throw Error('range');
    } else if (section === 'enabled') sk.enabled = data.value !== false;
    else throw Error('range');
    p = { ...p, screenKit: normalizeScreenKit(sk) };
    return section === 'speeds' ? realizeSpeeds(p) : p;
  }

