import { canvasSize } from './model.mjs';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));

export function computeReframeForClip(samples = [], mediaRatio = 16 / 9, canvasRatio = 9 / 16, clipDur = 3) {
  const ratio = (mediaRatio || canvasRatio) / canvasRatio;
  const wide = ratio >= 1; // default fit = 'cover'
  const wPct = 100 * (wide ? ratio : 1);
  const hPct = 100 * (wide ? 1 : 1 / ratio);
  const maxPanX = Math.max(0, (wPct - 100) / 2);
  const maxPanY = Math.max(0, (hPct - 100) / 2);

  const safeSamples = (Array.isArray(samples) && samples.length ? samples : [{ t: 0, cx: 0.5, cy: 0.5 }])
    .map((s) => {
      const px = Math.round(clamp((0.5 - Number(s.cx ?? 0.5)) * wPct, -maxPanX, maxPanX) * 10) / 10;
      const py = Math.round(clamp((0.5 - Number(s.cy ?? 0.5)) * hPct, -maxPanY, maxPanY) * 10) / 10;
      return { t: clamp(s.t ?? 0, 0, Math.max(0.2, clipDur)), panX: px, panY: py };
    });

  const avgX = Math.round((safeSamples.reduce((a, b) => a + b.panX, 0) / safeSamples.length) * 10) / 10;
  const avgY = Math.round((safeSamples.reduce((a, b) => a + b.panY, 0) * 10) / safeSamples.length) / 10;
  const minX = Math.min(...safeSamples.map((s) => s.panX));
  const maxX = Math.max(...safeSamples.map((s) => s.panX));
  const minY = Math.min(...safeSamples.map((s) => s.panY));
  const maxY = Math.max(...safeSamples.map((s) => s.panY));
  const hasMotion = safeSamples.length >= 2 && ((maxX - minX) >= 2.5 || (maxY - minY) >= 2.5);

  const keyframes = hasMotion
    ? {
        enabled: true,
        auto: false,
        points: safeSamples.map((s, i) => ({
          id: `rf-${i + 1}`,
          t: Math.round(s.t * 100) / 100,
          x: s.panX,
          y: s.panY,
          scale: 1,
          scaleX: 1,
          scaleY: 1,
          rotate: 0,
          opacity: 1,
          borderRadius: 0,
          ease: 'smooth',
        })),
      }
    : undefined;

  return { fit: 'cover', zoom: 1, panX: avgX, panY: avgY, keyframes };
}

export function applySmartReframe(p, reframeResults = [], targetSize = 'tall', media = []) {
  const [tw, th] = canvasSize({ ...p, size: targetSize, customCanvas: null });
  const canvasRatio = tw / Math.max(1, th);
  const assetsMap = new Map((media || []).map((m) => [m.id, m]));
  const byIdx = new Map((reframeResults || []).map((r) => [r.clipIdx, r]));

  const nextClips = (p.clips || []).map((c, idx) => {
    const res = byIdx.get(idx);
    const asset = assetsMap.get(c.id);
    const mediaRatio = res?.mediaRatio || (asset && asset.width && asset.height ? asset.width / asset.height : 16 / 9);
    const dur = Math.max(0.2, (Number(c.end) || 3) - (Number(c.start) || 0)) / (c.clipSpeed || p.speed || 1);
    const patch = computeReframeForClip(res?.samples || [], mediaRatio, canvasRatio, dur);
    return {
      ...c,
      fit: 'cover',
      zoom: patch.zoom,
      panX: patch.panX,
      panY: patch.panY,
      ...(patch.keyframes ? { keyframes: patch.keyframes } : {}),
    };
  });

  return {
    ...p,
    size: targetSize,
    customCanvas: undefined,
    ultraHD: p.ultraHD && ['wide', 'tall'].includes(targetSize),
    clips: nextClips,
  };
}
