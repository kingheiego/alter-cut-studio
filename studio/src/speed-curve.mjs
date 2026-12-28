// Interactive Speed Ramp Curve Engine (Video Clips + Audio/SFX Layers + Cubic Bezier Handles)
import { clampNum, evalNormalizedBezier, normalizeBezierFields } from './bezier-curve.mjs';

const LOG_MIN = Math.log2(0.1);
const LOG_MAX = Math.log2(8);

export function rateToNormLog(rate) {
  const r = Math.min(8, Math.max(0.1, Number(rate) || 1));
  return (Math.log2(r) - LOG_MIN) / (LOG_MAX - LOG_MIN);
}

export function normLogToRate(norm) {
  const n = Math.min(1, Math.max(0, Number(norm) || 0));
  return Math.min(8, Math.max(0.1, Math.pow(2, LOG_MIN + n * (LOG_MAX - LOG_MIN))));
}

export const SPEED_PRESETS = {
  none: { label: '無曲線', points: [{ t: 0, rate: 1 }, { t: 1, rate: 1 }] },
  montage: {
    label: '蒙太奇',
    points: [
      { t: 0, rate: 0.5, smooth: true, outDu: 0.09, outDy: 0 },
      { t: 0.25, rate: 2.2, smooth: true, inDu: -0.09, inDy: 0, outDu: 0.12, outDy: 0 },
      { t: 0.6, rate: 0.6, smooth: true, inDu: -0.12, inDy: 0, outDu: 0.09, outDy: 0 },
      { t: 0.85, rate: 2.4, smooth: true, inDu: -0.09, inDy: 0, outDu: 0.06, outDy: 0 },
      { t: 1, rate: 1, smooth: true, inDu: -0.06, inDy: 0 },
    ],
  },
  hero: {
    label: '英雄慢動作',
    points: [
      { t: 0, rate: 2.2 },
      { t: 0.28, rate: 2.2 },
      { t: 0.42, rate: 0.4 },
      { t: 0.72, rate: 0.4 },
      { t: 0.86, rate: 2.0 },
      { t: 1, rate: 2.0 },
    ],
  },
  bullet: {
    label: '子彈時間',
    points: [
      { t: 0, rate: 2.8 },
      { t: 0.35, rate: 0.3 },
      { t: 0.68, rate: 0.3 },
      { t: 1, rate: 2.8 },
    ],
  },
  'jump-in': {
    label: '快進慢出',
    points: [
      { t: 0, rate: 3.0, smooth: true, outDu: 0.16, outDy: 0 },
      { t: 0.45, rate: 0.8, smooth: true, inDu: -0.16, inDy: 0, outDu: 0.18, outDy: 0 },
      { t: 1, rate: 0.5 },
    ],
  },
  'jump-out': {
    label: '慢進快出',
    points: [
      { t: 0, rate: 0.5 },
      { t: 0.55, rate: 0.8, smooth: true, inDu: -0.18, inDy: 0, outDu: 0.16, outDy: 0 },
      { t: 1, rate: 3.0, smooth: true, inDu: -0.16, inDy: 0 },
    ],
  },
};

const clamp = (v, lo, hi, fb) => clampNum(v, lo, hi, fb);
const round3 = (n) => Math.round(Number(n) * 1000) / 1000;
const round2 = (n) => Math.round(Number(n) * 100) / 100;

export function normalizeSpeedCurve(sc) {
  if (!sc || typeof sc !== 'object') return undefined;
  const enabled = Boolean(sc.enabled);
  const preset = typeof sc.preset === 'string' && (SPEED_PRESETS[sc.preset] || sc.preset === 'custom') ? sc.preset : 'custom';
  const rawPts = Array.isArray(sc.points) && sc.points.length >= 2
    ? sc.points
    : (SPEED_PRESETS[preset]?.points || SPEED_PRESETS.montage.points);

  const pts = rawPts
    .slice(0, 16)
    .map((pt, i, arr) => ({
      t: i === 0 ? 0 : i === arr.length - 1 ? 1 : round3(clamp(pt?.t, 0.01, 0.99, i / Math.max(1, arr.length - 1))),
      rate: round2(clamp(pt?.rate, 0.1, 8, 1)),
      ...normalizeBezierFields(pt),
    }))
    .sort((a, b) => a.t - b.t);

  if (pts.length >= 2) {
    pts[0].t = 0;
    pts[pts.length - 1].t = 1;
  }

  return { enabled, preset, points: pts };
}

export function sampleCurveRate(points, u = 0) {
  if (!Array.isArray(points) || !points.length) return 1;
  const x = Math.min(1, Math.max(0, Number(u) || 0));
  if (x <= points[0].t || points.length === 1) return points[0].rate;
  const last = points[points.length - 1];
  if (x >= last.t) return last.rate;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    if (x >= p0.t && x <= p1.t) {
      const span = Math.max(0.0001, p1.t - p0.t);
      if (p0.smooth || p1.smooth) {
        const y0 = rateToNormLog(p0.rate);
        const y1 = rateToNormLog(p1.rate);
        const outDu = p0.smooth ? clampNum(p0.outDu ?? span * 0.35, 0, span) : span * 0.25;
        const outDy = p0.smooth ? clampNum(p0.outDy ?? 0, -0.9, 0.9) : 0;
        const inDu = p1.smooth ? clampNum(p1.inDu ?? -span * 0.35, -span, 0) : -span * 0.25;
        const inDy = p1.smooth ? clampNum(p1.inDy ?? 0, -0.9, 0.9) : 0;
        return normLogToRate(evalNormalizedBezier(p0.t, y0, outDu, outDy, p1.t, y1, inDu, inDy, x));
      }
      const frac = (x - p0.t) / span;
      const s = frac * frac * (3 - 2 * frac);
      return p0.rate + (p1.rate - p0.rate) * s;
    }
  }
  return 1;
}

export function buildSpeedTable(sc, srcDur = 4, steps = 48) {
  const sDur = Math.max(0.05, Number(srcDur) || 0.05);
  const pts = sc?.points;
  const n = Math.max(4, steps);
  const times = new Array(n + 1);
  const rates = new Array(n + 1);
  times[0] = 0;
  rates[0] = sampleCurveRate(pts, 0);
  let acc = 0;
  const du = 1 / n;
  const dSrc = sDur * du;
  for (let i = 1; i <= n; i++) {
    const r = Math.max(0.1, sampleCurveRate(pts, i * du));
    rates[i] = r;
    const avg = Math.max(0.1, (rates[i - 1] + r) * 0.5);
    acc += dSrc / avg;
    times[i] = acc;
  }
  return { totalDur: Math.max(0.05, acc), steps: n, srcDur: sDur, times, rates };
}

export function curvedDuration(sc, srcDur, fallbackRate = 1) {
  const sDur = Math.max(0.05, Number(srcDur) || 0.05);
  if (!sc?.enabled || !Array.isArray(sc.points) || sc.points.length < 2) {
    return sDur / Math.max(0.1, Number(fallbackRate) || 1);
  }
  return buildSpeedTable(sc, sDur, 48).totalDur;
}

export function mapTimelineToSource(sc, srcDur, localSec = 0, fallbackRate = 1) {
  const sDur = Math.max(0.05, Number(srcDur) || 0.05);
  if (!sc?.enabled || !Array.isArray(sc.points) || sc.points.length < 2) {
    const r = Math.max(0.1, Number(fallbackRate) || 1);
    return { mediaOffset: Math.min(sDur, Math.max(0, localSec * r)), instantRate: r };
  }
  const tbl = buildSpeedTable(sc, sDur, 48);
  const t = Math.min(tbl.totalDur, Math.max(0, Number(localSec) || 0));
  for (let i = 0; i < tbl.steps; i++) {
    const t0 = tbl.times[i];
    const t1 = tbl.times[i + 1];
    if (t <= t1 || i === tbl.steps - 1) {
      const span = Math.max(0.0001, t1 - t0);
      const frac = Math.min(1, Math.max(0, (t - t0) / span));
      const u = (i + frac) / tbl.steps;
      return {
        mediaOffset: Math.min(sDur, Math.max(0, u * sDur)),
        instantRate: clamp(tbl.rates[i] + (tbl.rates[i + 1] - tbl.rates[i]) * frac, 0.1, 8, 1),
      };
    }
  }
  return { mediaOffset: sDur, instantRate: tbl.rates[tbl.steps] || 1 };
}

export function sliceSpeedCurve(sc, u0 = 0, u1 = 1) {
  if (!sc?.enabled || !Array.isArray(sc.points) || sc.points.length < 2) return undefined;
  const a = Math.max(0, Math.min(1, Number(u0) || 0));
  const b = Math.max(a + 0.001, Math.min(1, Number(u1) || 1));
  const span = b - a;
  const pts = [{ t: 0, rate: round2(sampleCurveRate(sc.points, a)) }];
  for (const pt of sc.points) {
    if (pt.t > a + 0.005 && pt.t < b - 0.005) {
      pts.push({ t: round3((pt.t - a) / span), rate: round2(pt.rate) });
    }
  }
  pts.push({ t: 1, rate: round2(sampleCurveRate(sc.points, b)) });
  return normalizeSpeedCurve({ enabled: true, preset: 'custom', points: pts });
}
