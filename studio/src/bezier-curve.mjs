// Shared Cubic Bezier Curve Engine for Volume, Speed & Keyframe Graphs
// Operates in normalized domain u in [0, 1] and normalized y in [0, 1] (or custom linear value range).

export function clampNum(v, lo, hi, fb = lo) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fb;
}

function cubic1D(p0, p1, p2, p3, s) {
  const u = 1 - s;
  return u * u * u * p0 + 3 * u * u * s * p1 + 3 * u * s * s * p2 + s * s * s * p3;
}

function cubicDeriv1D(p0, p1, p2, p3, s) {
  const u = 1 - s;
  return 3 * u * u * (p1 - p0) + 6 * u * s * (p2 - p1) + 3 * s * s * (p3 - p2);
}

/**
 * Solve parameter s in [0, 1] where cubic1D(u0, c1u, c2u, u1, s) == targetU.
 * Control U coordinates are clamped inside [u0, u1] so u(s) is monotonically non-decreasing.
 */
export function solveCubicU(u0, c1u, c2u, u1, targetU) {
  const span = u1 - u0;
  if (span <= 1e-6) return 0;
  if (targetU <= u0) return 0;
  if (targetU >= u1) return 1;
  const cu1 = clampNum(c1u, u0, u1, u0 + span * 0.35);
  const cu2 = clampNum(c2u, u0, u1, u1 - span * 0.35);
  let lo = 0;
  let hi = 1;
  let s = (targetU - u0) / span;
  for (let i = 0; i < 8; i++) {
    const val = cubic1D(u0, cu1, cu2, u1, s) - targetU;
    if (Math.abs(val) < 1e-5) return s;
    if (val < 0) lo = s;
    else hi = s;
    const d = cubicDeriv1D(u0, cu1, cu2, u1, s);
    const next = Math.abs(d) > 1e-6 ? s - val / d : (lo + hi) * 0.5;
    s = next > lo && next < hi ? next : (lo + hi) * 0.5;
  }
  return s;
}

/**
 * Evaluate a single Cubic Bezier segment in normalized Y domain.
 * outDu >= 0, inDu <= 0 are horizontal offsets from p0.u and p1.u.
 * outDy, inDy are vertical offsets in normalized [0..1] value space (not raw units, so linear/log match SVG cleanly).
 */
export function evalNormalizedBezier(u0, y0, outDu, outDy, u1, y1, inDu, inDy, u) {
  const span = u1 - u0;
  if (span <= 1e-6) return y1;
  const c1u = clampNum(u0 + (Number.isFinite(outDu) ? outDu : span * 0.35), u0, u1);
  const c2u = clampNum(u1 + (Number.isFinite(inDu) ? inDu : -span * 0.35), u0, u1);
  const cy1 = y0 + (Number.isFinite(outDy) ? outDy : 0);
  const cy2 = y1 + (Number.isFinite(inDy) ? inDy : 0);
  const s = solveCubicU(u0, c1u, c2u, u1, u);
  return cubic1D(y0, cy1, cy2, y1, s);
}

/**
 * Generate natural Illustrator-Pen-Tool horizontal/tangent smooth handles for point idx.
 */
export function computeSmoothHandles(pts, idx, getU, getYNorm) {
  const p = pts[idx];
  if (!p) return { inDu: -0.08, inDy: 0, outDu: 0.08, outDy: 0 };
  const u = getU(p);
  const y = getYNorm(p);
  const prev = idx > 0 ? pts[idx - 1] : null;
  const next = idx < pts.length - 1 ? pts[idx + 1] : null;
  const duLeft = prev ? Math.max(0.02, (u - getU(prev)) * 0.38) : 0.08;
  const duRight = next ? Math.max(0.02, (getU(next) - u) * 0.38) : 0.08;
  let slope = 0;
  if (prev && next) {
    // Classic Catmull-Rom / horizontal-S blend: flat near local extrema for pleasant S-curves
    const dPrev = y - getYNorm(prev);
    const dNext = getYNorm(next) - y;
    if (dPrev * dNext > 0) {
      slope = (getYNorm(next) - getYNorm(prev)) / Math.max(0.04, getU(next) - getU(prev)) * 0.65;
    }
  }
  return {
    inDu: -Math.round(duLeft * 1000) / 1000,
    inDy: Math.round(clampNum(-slope * duLeft, -0.45, 0.45, 0) * 1000) / 1000,
    outDu: Math.round(duRight * 1000) / 1000,
    outDy: Math.round(clampNum(slope * duRight, -0.45, 0.45, 0) * 1000) / 1000,
  };
}

/**
 * Clean optional bezier fields stored on any curve point.
 */
export function normalizeBezierFields(pt) {
  if (!pt?.smooth) return {};
  const out = { smooth: true };
  if (Number.isFinite(Number(pt.inDu))) out.inDu = Math.round(clampNum(pt.inDu, -0.6, 0, -0.08) * 1000) / 1000;
  if (Number.isFinite(Number(pt.inDy))) out.inDy = Math.round(clampNum(pt.inDy, -0.9, 0.9, 0) * 1000) / 1000;
  if (Number.isFinite(Number(pt.outDu))) out.outDu = Math.round(clampNum(pt.outDu, 0, 0.6, 0.08) * 1000) / 1000;
  if (Number.isFinite(Number(pt.outDy))) out.outDy = Math.round(clampNum(pt.outDy, -0.9, 0.9, 0) * 1000) / 1000;
  return out;
}

/**
 * Build SVG path string across points with optional smooth cubic Bezier handles.
 */
export function buildBezierSvgPath(pts, getU, getYNorm, uToX, yNormToY) {
  if (!Array.isArray(pts) || !pts.length) return '';
  const cmds = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const u1 = getU(p);
    const y1 = getYNorm(p);
    const x1 = uToX(u1);
    const py1 = yNormToY(y1);
    if (i === 0) {
      cmds.push(`M ${x1.toFixed(1)} ${py1.toFixed(1)}`);
      continue;
    }
    const prev = pts[i - 1];
    const u0 = getU(prev);
    const y0 = getYNorm(prev);
    if (prev.smooth || p.smooth) {
      const span = Math.max(0.01, u1 - u0);
      const outDu = prev.smooth ? clampNum(prev.outDu ?? span * 0.35, 0, span) : span * 0.25;
      const outDy = prev.smooth ? clampNum(prev.outDy ?? 0, -0.9, 0.9) : 0;
      const inDu = p.smooth ? clampNum(p.inDu ?? -span * 0.35, -span, 0) : -span * 0.25;
      const inDy = p.smooth ? clampNum(p.inDy ?? 0, -0.9, 0.9) : 0;
      const cx1 = uToX(clampNum(u0 + outDu, u0, u1));
      const cy1 = yNormToY(clampNum(y0 + outDy, -0.15, 1.15));
      const cx2 = uToX(clampNum(u1 + inDu, u0, u1));
      const cy2 = yNormToY(clampNum(y1 + inDy, -0.15, 1.15));
      cmds.push(`C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x1.toFixed(1)} ${py1.toFixed(1)}`);
    } else {
      cmds.push(`L ${x1.toFixed(1)} ${py1.toFixed(1)}`);
    }
  }
  return cmds.join(' ');
}
