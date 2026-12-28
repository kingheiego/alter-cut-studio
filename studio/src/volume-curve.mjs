// Volume Envelope & Keyframe Automation Curve Engine
// Shared across live stage preview (stage.mjs), HyperFrames MP4 export (composition.mjs),
// and the interactive VolumeCurveEditor UI component (with Cubic Bezier S-curve handles).
import { clampNum, evalNormalizedBezier, normalizeBezierFields } from './bezier-curve.mjs';

export const VOLUME_PRESETS = {
  none: {
    zh: '平坦',
    en: 'Flat',
    ko: '기본',
    ja: '標準',
    points: [
      { id: 'v0', t: 0, vol: 1 },
      { id: 'v1', t: 1, vol: 1 },
    ],
  },
  'fade-in': {
    zh: '淡入',
    en: 'Fade In',
    ko: '페이드 인',
    ja: 'フェードイン',
    points: [
      { id: 'v0', t: 0, vol: 0 },
      { id: 'v1', t: 0.2, vol: 1 },
      { id: 'v2', t: 1, vol: 1 },
    ],
  },
  'fade-out': {
    zh: '淡出',
    en: 'Fade Out',
    ko: '페이드 아웃',
    ja: 'フェードアウト',
    points: [
      { id: 'v0', t: 0, vol: 1 },
      { id: 'v1', t: 0.8, vol: 1 },
      { id: 'v2', t: 1, vol: 0 },
    ],
  },
  'fade-io': {
    zh: '淡入淡出',
    en: 'Fade I/O',
    ko: '인·아웃',
    ja: 'フェードI/O',
    points: [
      { id: 'v0', t: 0, vol: 0 },
      { id: 'v1', t: 0.15, vol: 1 },
      { id: 'v2', t: 0.85, vol: 1 },
      { id: 'v3', t: 1, vol: 0 },
    ],
  },
  duck: {
    zh: '閃避壓低',
    en: 'Ducking',
    ko: '더킹',
    ja: 'ダッキング',
    points: [
      { id: 'v0', t: 0, vol: 1 },
      { id: 'v1', t: 0.15, vol: 0.25 },
      { id: 'v2', t: 0.85, vol: 0.25 },
      { id: 'v3', t: 1, vol: 1 },
    ],
  },
  swell: {
    zh: '漸強起伏',
    en: 'Swell',
    ko: '스웰',
    ja: 'スウェル',
    points: [
      { id: 'v0', t: 0, vol: 0.35, smooth: true, outDu: 0.18, outDy: 0.15 },
      { id: 'v1', t: 0.5, vol: 1.2, smooth: true, inDu: -0.18, inDy: 0, outDu: 0.18, outDy: 0 },
      { id: 'v2', t: 1, vol: 0.5, smooth: true, inDu: -0.18, inDy: 0.12 },
    ],
  },
};

function clamp(v, lo, hi, d) {
  return clampNum(v, lo, hi, d);
}

export function normalizeVolumeCurve(raw) {
  if (!raw || typeof raw !== 'object') return undefined;
  const presetKeys = Object.keys(VOLUME_PRESETS);
  const preset = presetKeys.includes(raw.preset) || raw.preset === 'custom' ? raw.preset : 'custom';
  const rawPts = Array.isArray(raw.points) ? raw.points : [];
  if (!raw.enabled && rawPts.length === 0) return undefined;

  const cleaned = rawPts
    .slice(0, 24)
    .map((pt, i) => ({
      id: typeof pt?.id === 'string' && pt.id.length <= 24 ? pt.id : `vp${i}`,
      t: Math.round(clamp(pt?.t, 0, 1, i === 0 ? 0 : 1) * 1000) / 1000,
      vol: Math.round(clamp(pt?.vol, 0, 2, 1) * 1000) / 1000,
      ...normalizeBezierFields(pt),
    }))
    .sort((a, b) => a.t - b.t);

  const uniq = [];
  for (const pt of cleaned) {
    if (uniq.length && Math.abs(uniq[uniq.length - 1].t - pt.t) < 0.004) {
      uniq[uniq.length - 1] = pt;
    } else {
      uniq.push(pt);
    }
  }

  if (uniq.length === 0) {
    uniq.push({ id: 'v0', t: 0, vol: 1 }, { id: 'v1', t: 1, vol: 1 });
  } else {
    if (uniq[0].t > 0.001) uniq.unshift({ id: 'v_start', t: 0, vol: uniq[0].vol });
    else uniq[0] = { ...uniq[0], t: 0 };

    if (uniq[uniq.length - 1].t < 0.999) uniq.push({ id: 'v_end', t: 1, vol: uniq[uniq.length - 1].vol });
    else uniq[uniq.length - 1] = { ...uniq[uniq.length - 1], t: 1 };
  }

  return {
    enabled: Boolean(raw.enabled),
    preset,
    points: uniq,
  };
}

export function sampleVolumeCurve(points, u) {
  if (!Array.isArray(points) || points.length === 0) return 1;
  const x = clamp(u, 0, 1, 0);
  if (x <= points[0].t) return clamp(points[0].vol, 0, 2, 1);
  if (x >= points[points.length - 1].t) return clamp(points[points.length - 1].vol, 0, 2, 1);
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (x >= a.t && x <= b.t) {
      const span = Math.max(1e-6, b.t - a.t);
      if (a.smooth || b.smooth) {
        const y0 = a.vol / 2;
        const y1 = b.vol / 2;
        const outDu = a.smooth ? clampNum(a.outDu ?? span * 0.35, 0, span) : span * 0.25;
        const outDy = a.smooth ? clampNum(a.outDy ?? 0, -0.9, 0.9) : 0;
        const inDu = b.smooth ? clampNum(b.inDu ?? -span * 0.35, -span, 0) : -span * 0.25;
        const inDy = b.smooth ? clampNum(b.inDy ?? 0, -0.9, 0.9) : 0;
        return clamp(evalNormalizedBezier(a.t, y0, outDu, outDy, b.t, y1, inDu, inDy, x) * 2, 0, 2, 1);
      }
      const frac = (x - a.t) / span;
      return clamp(a.vol + (b.vol - a.vol) * frac, 0, 2, 1);
    }
  }
  return 1;
}

export function buildFfmpegVolumeExpr(curve, durSec, baseLinearGain = 1) {
  const base = clamp(baseLinearGain, 0, 4, 1);
  const norm = curve?.enabled ? normalizeVolumeCurve(curve) : null;
  if (!norm?.enabled || !norm.points?.length) {
    return base.toFixed(4);
  }
  const D = Math.max(0.05, Number(durSec) || 1);
  const pts = norm.points;
  const terms = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const isSmooth = Boolean(a.smooth || b.smooth);
    const subCount = isSmooth ? 8 : 1;
    for (let k = 0; k < subCount; k++) {
      const ua = a.t + ((b.t - a.t) * k) / subCount;
      const ub = a.t + ((b.t - a.t) * (k + 1)) / subCount;
      const va = isSmooth ? sampleVolumeCurve(pts, ua) : a.vol;
      const vb = isSmooth ? sampleVolumeCurve(pts, ub) : b.vol;
      const t0 = +(ua * D).toFixed(4);
      const t1 = +(ub * D).toFixed(4);
      const v0 = +(va * base).toFixed(4);
      const v1 = +(vb * base).toFixed(4);
      const dt = Math.max(0.0001, t1 - t0);
      const isLast = i === pts.length - 2 && k === subCount - 1;
      const cond = isLast ? `gte(t,${t0})*lte(t,${(D + 0.5).toFixed(4)})` : `gte(t,${t0})*lt(t,${t1})`;
      const valExpr = Math.abs(v1 - v0) < 0.0005
        ? `${v0}`
        : `(${v0}+(${(v1 - v0).toFixed(4)})*(t-${t0})/${dt.toFixed(4)})`;
      terms.push(`${cond}*${valExpr}`);
    }
  }
  if (!terms.length) return base.toFixed(4);
  return terms.join('+');
}

export function buildAutoDuckVolumeCurve(bgmStart = 0, bgmDur = 5, speechSpans = [], duckVol = 0.22, rampSec = 0.24) {
  const b0 = Math.max(0, Number(bgmStart) || 0);
  const dur = Math.max(0.2, Number(bgmDur) || 1);
  const b1 = b0 + dur;
  const clipped = (speechSpans || [])
    .map((sp) => ({
      start: Math.max(b0, Number(sp?.start) || 0),
      end: Math.min(b1, Number(sp?.end) || 0),
    }))
    .filter((sp) => sp.end - sp.start > 0.08)
    .sort((a, b) => a.start - b.start);

  const merged = [];
  for (const sp of clipped) {
    if (merged.length && sp.start - merged[merged.length - 1].end < 0.35) {
      merged[merged.length - 1].end = Math.max(merged[merged.length - 1].end, sp.end);
    } else {
      merged.push({ ...sp });
    }
  }

  if (!merged.length) {
    return normalizeVolumeCurve({ enabled: true, preset: 'duck', points: VOLUME_PRESETS.duck.points.map((pt) => ({ ...pt })) });
  }

  const dv = clamp(duckVol, 0.05, 0.85, 0.22);
  const rampU = Math.min(0.18, Math.max(0.015, Number(rampSec || 0.24) / dur));
  const rawPts = [];
  const pushU = (u, vol, smooth = true) => {
    const nu = Math.round(clamp(u, 0, 1, 0) * 1000) / 1000;
    const nv = Math.round(clamp(vol, 0, 2, 1) * 1000) / 1000;
    if (rawPts.length && Math.abs(rawPts[rawPts.length - 1].t - nu) < 0.008) {
      rawPts[rawPts.length - 1].vol = Math.min(rawPts[rawPts.length - 1].vol, nv);
      return;
    }
    rawPts.push({ id: `dk-${rawPts.length}`, t: nu, vol: nv, smooth });
  };

  const firstU = Math.max(0, (merged[0].start - b0) / dur);
  pushU(0, firstU <= rampU ? dv : 1, true);

  for (const sp of merged) {
    const u0 = (sp.start - b0) / dur;
    const u1 = (sp.end - b0) / dur;
    if (u0 - rampU > 0.01) pushU(u0 - rampU, 1, true);
    pushU(u0, dv, true);
    pushU(u1, dv, true);
    if (u1 + rampU < 0.99) pushU(u1 + rampU, 1, true);
  }

  const lastU = (merged[merged.length - 1].end - b0) / dur;
  if (rawPts[rawPts.length - 1].t < 0.995) {
    pushU(1, lastU >= 1 - rampU ? dv : 1, true);
  }

  return normalizeVolumeCurve({ enabled: true, preset: 'duck', points: rawPts });
}
