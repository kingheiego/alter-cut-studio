import { evalNormalizedBezier, normalizeBezierFields } from './bezier-curve.mjs';
import { normalizePin, quadOk } from './corner-pin.mjs';
import { normalizeCrop, cropPoint, mixCrop } from './crop.mjs';
// Multi-point Keyframe Engine (Shared across UI Inspector, Canvas, Timeline, Live Stage & MP4 Export)
export const KF_EPS = 0.06;

const EASES = new Set(['apple-out', 'smooth', 'punch', 'spring', 'expo-out', 'linear', 'custom']);

const clamp = (v, lo, hi, fb) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fb;
};

const round2 = (n) => Math.round(Number(n) * 100) / 100;
const round1 = (n) => Math.round(Number(n) * 10) / 10;

export function baseValuesForLayer(layer) {
  if (!layer) {
    return { x: 0, y: 0, scale: 1, scaleX: 1, scaleY: 1, rotate: 0, opacity: 1, borderRadius: 0 };
  }
  const s = clamp(layer.scale, 0.1, 6, 1);
  return {
    x: clamp(layer.x, -250, 250, 0),
    y: clamp(layer.y, -250, 250, 0),
    scale: s,
    scaleX: Number.isFinite(Number(layer.scaleX)) ? clamp(layer.scaleX, 0.1, 6, s) : s,
    scaleY: Number.isFinite(Number(layer.scaleY)) ? clamp(layer.scaleY, 0.1, 6, s) : s,
    rotate: clamp(layer.rotate, -180, 180, 0),
    opacity: clamp(layer.opacity, 0, 1, 1),
    borderRadius: clamp(layer.props?.borderRadius ?? layer.props?.ac?.radius ?? 0, 0, 120, 0),
    ...(normalizePin(layer.pin)?.on ? { pin: normalizePin(layer.pin).q } : {}),
  };
}

export function baseValuesForClip(clip) {
  if (!clip) {
    return { x: 0, y: 0, scale: 1, scaleX: 1, scaleY: 1, rotate: 0, opacity: 1, borderRadius: 0 };
  }
  const z = clamp(clip.zoom, 0.1, 6, 1);
  const csx = clamp(clip.scaleX, 0.1, 6, 1);
  const csy = clamp(clip.scaleY, 0.1, 6, 1);
  return {
    x: clamp(clip.panX, -250, 250, 0),
    y: clamp(clip.panY, -250, 250, 0),
    scale: z,
    scaleX: round2(z * csx),
    scaleY: round2(z * csy),
    rotate: clamp(clip.rotate, -180, 180, 0),
    opacity: clamp(clip.opacity, 0, 1, 1),
    borderRadius: clamp(clip.borderRadius, 0, 120, 0),
    ...(normalizePin(clip.pin)?.on ? { pin: normalizePin(clip.pin).q } : {}),
    ...(normalizeCrop(clip.crop) ? { crop: normalizeCrop(clip.crop) } : {}),
  };
}

function makePt(raw, base = {}, idx = 0) {
  const bScale = clamp(base.scale, 0.1, 6, 1);
  const scale = round2(clamp(raw?.scale, 0.1, 6, bScale));
  const sx = Number.isFinite(Number(raw?.scaleX)) ? round2(clamp(raw.scaleX, 0.1, 6, scale)) : scale;
  const sy = Number.isFinite(Number(raw?.scaleY)) ? round2(clamp(raw.scaleY, 0.1, 6, scale)) : scale;
  const t = round2(clamp(raw?.t, 0, 600, 0));
  return {
    id: typeof raw?.id === 'string' && raw.id.length <= 40 ? raw.id : `kf-${idx}-${Math.round(t * 100)}`,
    t,
    x: round1(clamp(raw?.x, -250, 250, base.x ?? 0)),
    y: round1(clamp(raw?.y, -250, 250, base.y ?? 0)),
    scale,
    scaleX: sx,
    scaleY: sy,
    rotate: round1(clamp(raw?.rotate, -180, 180, base.rotate ?? 0)),
    opacity: round2(clamp(raw?.opacity, 0, 1, base.opacity ?? 1)),
    borderRadius: Math.round(clamp(raw?.borderRadius, 0, 120, base.borderRadius ?? 0)),
    ...(quadOk(raw?.pin) ? { pin: raw.pin.map((v) => round2(v)) } : quadOk(base.pin) ? { pin: base.pin } : {}),
    ...(cropPoint(raw?.crop) || cropPoint(base.crop) ? { crop: cropPoint(raw?.crop) || cropPoint(base.crop) } : {}),
    ease: EASES.has(raw?.ease) ? raw.ease : 'apple-out',
    ...normalizeBezierFields(raw),
    ...(Array.isArray(raw?.bezier) && raw.bezier.length === 4
      ? {
          bezier: [
            clamp(raw.bezier[0], 0.02, 0.98, 0.42),
            clamp(raw.bezier[1], -0.4, 1.4, 0),
            clamp(raw.bezier[2], 0.02, 0.98, 0.58),
            clamp(raw.bezier[3], -0.4, 1.4, 1),
          ],
        }
      : {}),
  };
}

export function normalizeKeyframeTrack(kf, fallbackBase = {}, duration = 3) {
  if (!kf || typeof kf !== 'object') return undefined;
  const dur = Math.max(0.2, Number(duration) || 3);
  const enabled = Boolean(kf.enabled);
  const auto = kf.auto !== false;

  let rawPoints = Array.isArray(kf.points) ? kf.points : null;
  if (!rawPoints && ('fromX' in kf || 'toX' in kf || 'fromY' in kf || 'toY' in kf)) {
    const startScale = clamp(kf.fromScale, 0.1, 6, fallbackBase.scale ?? 1);
    const endScale = clamp(kf.toScale, 0.1, 6, fallbackBase.scale ?? 1);
    rawPoints = [
      {
        id: 'kf-0',
        t: 0,
        x: kf.fromX ?? fallbackBase.x ?? 0,
        y: kf.fromY ?? fallbackBase.y ?? 0,
        scale: startScale,
        scaleX: startScale,
        scaleY: startScale,
        rotate: kf.fromRotate ?? fallbackBase.rotate ?? 0,
        opacity: kf.fromOpacity ?? fallbackBase.opacity ?? 1,
        borderRadius: kf.fromBorderRadius ?? fallbackBase.borderRadius ?? 0,
      },
      {
        id: 'kf-end',
        t: round2(dur),
        x: kf.toX ?? fallbackBase.x ?? 0,
        y: kf.toY ?? fallbackBase.y ?? 0,
        scale: endScale,
        scaleX: endScale,
        scaleY: endScale,
        rotate: kf.toRotate ?? fallbackBase.rotate ?? 0,
        opacity: kf.toOpacity ?? fallbackBase.opacity ?? 1,
        borderRadius: kf.toBorderRadius ?? fallbackBase.borderRadius ?? 0,
      },
    ];
  }

  if (!rawPoints || !rawPoints.length) {
    if (!enabled) return undefined;
    rawPoints = [{ id: 'kf-0', t: 0, ...fallbackBase }];
  }

  const pts = rawPoints
    .slice(0, 64)
    .map((pt, i) => makePt(pt, fallbackBase, i))
    .sort((a, b) => a.t - b.t);

  // Deduplicate identical timestamps while keeping latest entry
  const deduped = [];
  for (const pt of pts) {
    if (deduped.length && Math.abs(deduped[deduped.length - 1].t - pt.t) < 0.005) {
      deduped[deduped.length - 1] = pt;
    } else {
      deduped.push(pt);
    }
  }

  return { enabled, auto, points: deduped };
}

function easeProgress(p, ease = 'apple-out', bezier = null) {
  const t = Math.min(1, Math.max(0, p));
  if (ease === 'custom' && Array.isArray(bezier) && bezier.length === 4) {
    return evalNormalizedBezier(0, 0, bezier[0], bezier[1], 1, 1, bezier[2] - 1, bezier[3] - 1, t);
  }
  if (ease === 'linear') return t;
  if (ease === 'smooth') return -(Math.cos(Math.PI * t) - 1) / 2;
  if (ease === 'expo-out') return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  if (ease === 'punch') {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  if (ease === 'spring') {
    if (t === 0 || t === 1) return t;
    const c4 = (2 * Math.PI) / 3;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  }
  // apple-out / cubic out
  return 1 - Math.pow(1 - t, 3);
}

const lerp = (a, b, k) => a + (b - a) * k;

export function sampleKeyframes(kf, localSec = 0, base = {}) {
  const b = {
    x: base.x ?? 0,
    y: base.y ?? 0,
    scale: base.scale ?? 1,
    scaleX: base.scaleX ?? base.scale ?? 1,
    scaleY: base.scaleY ?? base.scale ?? 1,
    rotate: base.rotate ?? 0,
    opacity: base.opacity ?? 1,
    borderRadius: base.borderRadius ?? 0,
    ...(base.pin ? { pin: base.pin } : {}),
    ...(base.crop ? { crop: base.crop } : {}),
  };
  if (!kf?.enabled || !Array.isArray(kf.points) || !kf.points.length) return b;
  const pts = kf.points;
  const t = Math.max(0, Number(localSec) || 0);
  if (t <= pts[0].t || pts.length === 1) {
    const p = pts[0];
    return { x: p.x, y: p.y, scale: p.scale, scaleX: p.scaleX, scaleY: p.scaleY, rotate: p.rotate, opacity: p.opacity, borderRadius: p.borderRadius, ...(p.pin ? { pin: p.pin } : {}), ...(p.crop ? { crop: p.crop } : {}) };
  }
  const last = pts[pts.length - 1];
  if (t >= last.t) {
    return { x: last.x, y: last.y, scale: last.scale, scaleX: last.scaleX, scaleY: last.scaleY, rotate: last.rotate, opacity: last.opacity, borderRadius: last.borderRadius, ...(last.pin ? { pin: last.pin } : {}), ...(last.crop ? { crop: last.crop } : {}) };
  }
  let p0 = pts[0];
  let p1 = last;
  for (let i = 0; i < pts.length - 1; i++) {
    if (t >= pts[i].t && t <= pts[i + 1].t) {
      p0 = pts[i];
      p1 = pts[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, p1.t - p0.t);
  let k = easeProgress((t - p0.t) / span, p1.ease || 'apple-out', p1.bezier);
  if ((p0.smooth || p1.smooth) && p1.ease !== 'custom') {
    const outDu = p0.smooth ? clamp(p0.outDu ?? span * 0.38, 0, span, span * 0.38) : span * 0.25;
    const outDy = p0.smooth ? clamp(p0.outDy ?? 0, -0.5, 0.5, 0) : 0;
    const inDu = p1.smooth ? clamp(p1.inDu ?? -span * 0.38, -span, 0, -span * 0.38) : -span * 0.25;
    const inDy = p1.smooth ? clamp(p1.inDy ?? 0, -0.5, 0.5, 0) : 0;
    k = evalNormalizedBezier(p0.t, 0, outDu, outDy, p1.t, 1, inDu, inDy, t);
  }
  return {
    x: round1(lerp(p0.x, p1.x, k)),
    y: round1(lerp(p0.y, p1.y, k)),
    scale: round2(clamp(lerp(p0.scale, p1.scale, k), 0.1, 6, 1)),
    scaleX: round2(clamp(lerp(p0.scaleX, p1.scaleX, k), 0.1, 6, 1)),
    scaleY: round2(clamp(lerp(p0.scaleY, p1.scaleY, k), 0.1, 6, 1)),
    rotate: round1(lerp(p0.rotate, p1.rotate, k)),
    opacity: round2(clamp(lerp(p0.opacity, p1.opacity, k), 0, 1, 1)),
    borderRadius: Math.round(clamp(lerp(p0.borderRadius, p1.borderRadius, k), 0, 120, 0)),
    ...(p0.pin || p1.pin ? { pin: (p0.pin || p1.pin).map((v, i) => round2(lerp(v, (p1.pin || p0.pin)[i], k))) } : {}),
    ...(p0.crop || p1.crop ? { crop: mixCrop(p0.crop, p1.crop, k) } : {}),
  };
}

export function findKeyframeAt(kf, localSec = 0) {
  if (!kf?.enabled || !Array.isArray(kf.points)) return null;
  const t = Math.max(0, Number(localSec) || 0);
  let best = null;
  let bestDist = Infinity;
  for (const pt of kf.points) {
    const d = Math.abs(pt.t - t);
    if (d <= KF_EPS && d < bestDist) {
      best = pt;
      bestDist = d;
    }
  }
  return best;
}

export function upsertKeyframeAt(kf, localSec = 0, patch = {}, base = {}, duration = 3) {
  const dur = Math.max(0.2, Number(duration) || 3);
  const t = round2(clamp(localSec, 0, dur, 0));
  const norm = normalizeKeyframeTrack(kf, base, dur) || { enabled: true, auto: true, points: [] };
  const curSample = sampleKeyframes({ ...norm, enabled: true }, t, base);
  const merged = { ...curSample, ...patch };
  if ('scale' in patch && !('scaleX' in patch) && !('scaleY' in patch)) {
    const prevS = curSample.scale || 1;
    const ratio = prevS > 0.01 ? Number(patch.scale) / prevS : 1;
    if (Math.abs((curSample.scaleX ?? prevS) - (curSample.scaleY ?? prevS)) < 0.01) {
      merged.scaleX = patch.scale;
      merged.scaleY = patch.scale;
    } else {
      merged.scaleX = round2(clamp(curSample.scaleX * ratio, 0.1, 6, patch.scale));
      merged.scaleY = round2(clamp(curSample.scaleY * ratio, 0.1, 6, patch.scale));
    }
  }
  const existing = findKeyframeAt({ enabled: true, points: norm.points }, t);
  let nextPts;
  if (existing) {
    nextPts = norm.points.map((pt) => (pt.id === existing.id ? makePt({ ...pt, ...merged, t: existing.t }, base) : pt));
  } else {
    const newId = `kf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    nextPts = [...norm.points, makePt({ ...merged, t, id: newId }, base)];
  }
  return normalizeKeyframeTrack({ enabled: true, auto: norm.auto !== false, points: nextPts }, base, dur);
}

export function toggleKeyframeAt(kf, localSec = 0, base = {}, duration = 3) {
  const dur = Math.max(0.2, Number(duration) || 3);
  if (!kf?.enabled) {
    return upsertKeyframeAt({ enabled: true, auto: true, points: [] }, localSec, {}, base, dur);
  }
  const hit = findKeyframeAt(kf, localSec);
  if (hit) {
    if ((kf.points?.length || 0) <= 1) {
      return { enabled: false, auto: true, points: [] };
    }
    return deleteKeyframeById(kf, hit.id, base, dur);
  }
  return upsertKeyframeAt(kf, localSec, {}, base, dur);
}

export function moveKeyframeTime(kf, kfId, nextLocalSec, duration = 3, base = {}) {
  if (!kf?.points?.length) return kf;
  const dur = Math.max(0.2, Number(duration) || 3);
  const t = round2(clamp(nextLocalSec, 0, dur, 0));
  const nextPts = kf.points.map((pt) => (pt.id === kfId ? { ...pt, t } : pt));
  return normalizeKeyframeTrack({ ...kf, points: nextPts }, base, dur);
}

export function deleteKeyframeById(kf, kfId, base = {}, duration = 3) {
  if (!kf?.points?.length) return kf;
  const nextPts = kf.points.filter((pt) => pt.id !== kfId);
  if (!nextPts.length) return { enabled: false, auto: true, points: [] };
  return normalizeKeyframeTrack({ ...kf, enabled: true, points: nextPts }, base, duration);
}

export function adjacentKeyframeTime(kf, localSec = 0, dir = 1) {
  if (!kf?.enabled || !Array.isArray(kf.points) || !kf.points.length) return null;
  const t = Math.max(0, Number(localSec) || 0);
  if (dir < 0) {
    const prev = [...kf.points].reverse().find((pt) => pt.t < t - KF_EPS);
    return prev ? prev.t : null;
  }
  const next = kf.points.find((pt) => pt.t > t + KF_EPS);
  return next ? next.t : null;
}

export function buildPresetKeyframes(presetName, base = {}, duration = 3) {
  const dur = Math.max(0.4, Number(duration) || 3);
  const tEnd = round2(Math.min(dur, Math.max(0.8, dur * 0.85)));
  const b = makePt({ t: 0 }, base, 0);
  if (presetName === 'push-zoom') {
    return normalizeKeyframeTrack({
      enabled: true,
      auto: true,
      points: [
        { ...b, id: 'kf-p0', t: 0, scale: round2(Math.max(0.2, b.scale * 0.9)), opacity: Math.min(1, b.opacity) },
        { ...b, id: 'kf-p1', t: tEnd, scale: round2(Math.min(5, b.scale * 1.12)), opacity: b.opacity },
      ],
    }, base, dur);
  }
  if (presetName === 'slide-up') {
    return normalizeKeyframeTrack({
      enabled: true,
      auto: true,
      points: [
        { ...b, id: 'kf-p0', t: 0, y: round1(b.y + 18), opacity: 0 },
        { ...b, id: 'kf-p1', t: round2(Math.min(0.65, tEnd)), y: b.y, opacity: b.opacity },
      ],
    }, base, dur);
  }
  if (presetName === 'fade-lift') {
    return normalizeKeyframeTrack({
      enabled: true,
      auto: true,
      points: [
        { ...b, id: 'kf-p0', t: 0, y: round1(b.y + 9), scale: round2(Math.max(0.2, b.scale * 0.94)), opacity: 0 },
        { ...b, id: 'kf-p1', t: tEnd, y: round1(b.y - 4), scale: b.scale, opacity: b.opacity },
      ],
    }, base, dur);
  }
  if (presetName === 'spin-in') {
    return normalizeKeyframeTrack({
      enabled: true,
      auto: true,
      points: [
        { ...b, id: 'kf-p0', t: 0, rotate: round1(b.rotate - 18), scale: round2(Math.max(0.2, b.scale * 0.72)), opacity: 0 },
        { ...b, id: 'kf-p1', t: round2(Math.min(0.75, tEnd)), rotate: b.rotate, scale: b.scale, opacity: b.opacity },
      ],
    }, base, dur);
  }
  return upsertKeyframeAt({ enabled: true, auto: true, points: [] }, 0, {}, base, dur);
}
