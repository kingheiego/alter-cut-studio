// v7 運鏡：直接推動片段本身（舞台同匯出共用同一份關鍵幀），任何位移或旋轉都會自動補足放大，唔露黑邊。
const RAD = Math.PI / 180;
export const coverScale = (x = 0, y = 0, rot = 0, ratio = 9 / 16) => {
  const a = Math.abs(rot) * RAD, k = Math.max(ratio, 1 / ratio);
  return (Math.cos(a) + k * Math.sin(a)) * (1 + 2 * Math.max(Math.abs(x), Math.abs(y)) / 100);
};
// 每格：t＝秒；s 放大；x／y 位移 %；r 旋轉；b 模糊 px；f 濾鏡；e 去到呢格嘅緩動
const K = (t, o = {}) => ({ t, s: 1, x: 0, y: 0, r: 0, b: 0, ...o });
const two = (a, b, e = 'power2.inOut') => (d) => [K(0, a), K(d, { ...b, e })];
const push = (to = 1.3, y = 0, e = 'sine.inOut') => two({ s: 1.02 }, { s: to, y }, e);
const pull = (from = 1.36, y = 0, e = 'sine.inOut') => two({ s: from, y }, { s: 1.02 }, e);
const slide = (x, y = 0, s0 = 1, s1 = 1, r = 0) => two({ x: -x, y: -y, s: s0, r: -r }, { x, y, s: s1, r }, 'sine.inOut');
const whip = (x, y, s0 = 1.18, s1 = 1.04) => (d) => { const w = Math.min(0.42, d * 0.5); return [K(0, { x, y, s: s0, f: y ? 'url(#ac-whip-y)' : 'url(#ac-whip)' }), K(w * 0.62, { x: x * -0.08, y: y * -0.08, s: s1 + 0.02, e: 'power3.out', f: 'none' }), K(w, { s: s1, e: 'sine.out' }), K(d, { s: s1 + 0.04, e: 'none' })]; };
const steps = (list) => (d) => { const g = Math.min(0.5, d / list.length), out = [K(0, { s: list[0] })]; list.slice(1).forEach((s, i) => { const at = g * (i + 1); out.push(K(Math.max(0.01, at - 0.1), { s: list[i] + 0.012, e: 'none' }), K(at, { s, e: 'power4.out' })); }); out.push(K(d, { s: list.at(-1) + 0.03, e: 'none' })); return out; };
const wobble = (ax, ay, ar, hz, s = 1, grow = 0) => (d) => { const n = Math.max(4, Math.round(d * hz)); return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, q = i * 1.7; return K(u * d, { x: ax * (Math.sin(q) + 0.5 * Math.sin(q * 2.3 + 1)) / 1.5, y: ay * (Math.cos(q * 0.9) + 0.5 * Math.sin(q * 1.9)) / 1.5, r: ar * Math.sin(q * 0.7 + 0.6), s: s + grow * u, e: 'sine.inOut' }); }); };
const recoil = (d) => { const hit = [1, -0.72, 0.5, -0.32, 0.18, -0.08, 0]; return [K(0, { s: 1.02 }), ...hit.map((h, i) => K(0.045 * (i + 1), { x: 2.6 * h, y: -1.9 * h, r: 1.5 * h, s: 1.12 - i * 0.012, e: 'none' })), K(Math.max(0.36, d), { s: 1.05, e: 'sine.out' })]; };
const focus = (rev) => (d) => rev ? [K(0, { s: 1.04 }), K(d * 0.34, { b: 9, s: 1.09, e: 'power2.in' }), K(d * 0.62, { b: 0, s: 1.03, e: 'power2.out' }), K(d, { s: 1.05, e: 'none' })] : [K(0, { b: 13, s: 1.09 }), K(d * 0.42, { b: 0, s: 1.03, e: 'power2.out' }), K(d, { s: 1.07, e: 'none' })];
const orbit = (dir, amt = 13) => (d) => [K(0, { ry: -amt * dir, x: 3.2 * dir, s: 1.26 }), K(d, { ry: amt * dir, x: -3.2 * dir, s: 1.26, e: 'sine.inOut' })];
const ramp = (d) => [K(0, { s: 1 }), K(d * 0.16, { s: 1.24, e: 'power3.in' }), K(d * 0.8, { s: 1.31, e: 'none' }), K(d, { s: 1.46, e: 'power3.in' })];
const punch = (d) => [K(0, { s: 1.02 }), K(Math.min(0.12, d * 0.1), { s: 1.02, e: 'none' }), K(Math.min(0.26, d * 0.2), { s: 1.32, y: 2, e: 'expo.out' }), K(d, { s: 1.35, y: 2, e: 'none' })];
const crash = (d) => { const a = Math.min(0.55, d * 0.35); return [K(0, { s: 1 }), K(a, { s: 1.04, e: 'sine.in' }), K(a + 0.2, { s: 1.66, y: 4, e: 'expo.in' }), K(a + 0.34, { s: 1.6, y: 4, e: 'back.out(2)' }), K(Math.max(a + 0.4, d), { s: 1.63, y: 4, e: 'none' })]; };
const swoop = (d) => [K(0, { s: 1.5, r: -14, y: -9 }), K(d * 0.55, { s: 1.16, r: 5, y: 3, e: 'power2.inOut' }), K(d, { s: 1.04, e: 'power2.out' })];
const swing = (d) => [K(0, { r: -6 }), K(d * 0.36, { r: 5, e: 'sine.inOut' }), K(d * 0.68, { r: -3, e: 'sine.inOut' }), K(d, { r: 1.4, e: 'sine.inOut' })];

const MOVES = {
  'cam-dolly-in': push(1.32, 1.5), 'cam-dolly-out': pull(1.38, 1.5), 'cam-pan': slide(9), 'cam-tilt': slide(0, 8), 'cam-orbit': orbit(1), 'cam-crane-up': two({ s: 1.34, y: 9 }, { s: 1.04, y: -1.5 }),
  'cam-whip-pan': whip(-34, 0), 'cam-rack-focus': focus(false), 'cam-handheld': wobble(0.9, 0.7, 0.55, 3.2, 1.02),  'cam-snap-zoom': steps([1, 1.16, 1.32, 1.5]), 
      
     
    
};
// 舊名照樣開到，但唔再逐個當新款展示
const ALIAS = {
       
      
     
      
    
      
};
export const CAMERA_MOVE_IDS = Object.keys(MOVES);
export const isCameraMove = (id) => Object.hasOwn(MOVES, id) || Object.hasOwn(ALIAS, id);
export function cameraKeyframes(id, dur, ratio = 9 / 16, amount = 1) {
  const make = MOVES[id] || ALIAS[id]; if (!make) return null;
  const m = Math.max(0.3, Math.min(1.6, Number(amount) || 1));
  return make(dur).map((k) => { const x = k.x * m, y = k.y * m, r = k.r * m; const s = Math.max(1 + (k.s - 1) * m, coverScale(x, y, r, ratio), k.ry ? 1.24 : 1); return { ...k, x, y, r, s, ry: (k.ry || 0) * m }; });
}
const vars = (k) => ({ scale: +k.s.toFixed(4), xPercent: +k.x.toFixed(3), yPercent: +k.y.toFixed(3), rotation: +k.r.toFixed(3), rotationY: +(k.ry || 0).toFixed(3), transformPerspective: 1400, filter: k.f || (k.b ? `blur(${k.b.toFixed(1)}px)` : 'blur(0px)') });
export function cameraTimeline(layer, entries, ratio = 9 / 16, holds = new Map()) {
  const start = Number(layer.start) || 0, dur = Math.max(0.3, Number(layer.duration) || 3), end = start + dur;
  const hit = entries.filter((e) => e.at < end - 0.001 && e.at + e.duration > start + 0.001);
  const frames = hit.length && cameraKeyframes(layer.presetId, dur, ratio, layer.props?.amount); if (!frames) return '';
  const sel = JSON.stringify(hit.map((e) => `#cam-${e.idx},#pcam-${e.idx},#hcam-${e.idx}`).join(','));
  let js = `tl.set(${sel},${JSON.stringify(vars(frames[0]))},${start.toFixed(3)});`;
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i], len = Math.max(0.01, b.t - a.t);
    if (a.f && b.f === 'none') js += `tl.set(${sel},{filter:'blur(0px)'},${(start + b.t).toFixed(3)});`;
    const { filter, ...move } = vars(b); const blur = (a.b || b.b) ? { filter: `blur(${(b.b || 0).toFixed(1)}px)` } : {};
    js += `tl.to(${sel},${JSON.stringify({ ...move, ...blur, duration: +len.toFixed(3), ease: b.e || 'none' })},${(start + a.t).toFixed(3)});`;
  }
  // 運鏡停喺最後位置，直到該片段完結先還原，避免中途彈一下
  const until = Math.max(end, ...hit.map((e) => e.at + e.duration + (holds.get(e.idx) || 0)));
  return js + `tl.set(${sel},{scale:1,xPercent:0,yPercent:0,rotation:0,rotationY:0,filter:'none'},${(until + 0.001).toFixed(3)});`;
}
