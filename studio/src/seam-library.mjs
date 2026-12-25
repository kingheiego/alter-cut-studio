// v7 轉場庫：每款都有真正動態。in＝新鏡頭、out＝上一鏡頭、clip／outClip＝逐格外形、over＝疊加光效或材質。
// 所有數值只由進度 p（0–1）決定，舞台同匯出共用，倒帶都一致。
const pc = (n) => `${(+n).toFixed(2)}%`;
const poly = (pts) => `polygon(${pts.map(([x, y]) => `${pc(x)} ${pc(y)}`).join(',')})`;
const noise = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const ease = { out: (p) => 1 - (1 - p) ** 3, inOut: (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2), in: (p) => p ** 3, line: (p) => p };
const lerp = (a, b, p) => a + (b - a) * p;
const FULL = 'polygon(0% 0%,100% 0%,100% 100%,0% 100%)';
// 由一邊推到另一邊嘅邊界；edge(i) 決定邊緣形狀
const N = 28;
function sweep(dir, edge, e = ease.inOut, over = 14) {
  return (p0, band = 0) => {
    const p = e(p0), line = Array.from({ length: N + 1 }, (_, i) => { const v = i / N; return [v * 100, lerp(-over, 100 + over, p) + edge(v, p0)]; });
    const near = band ? line.map(([v, d]) => [v, d - band * (0.55 + 0.45 * noise(v, 9))]).reverse() : [[100, -over * 3], [0, -over * 3]];
    const pts = [...line, ...near];
    return poly(pts.map(([v, d]) => dir === 'down' ? [v, d] : dir === 'up' ? [v, 100 - d] : dir === 'right' ? [d, v] : [100 - d, v]));
  };
}
const torn = (v) => (noise(Math.round(v * N), 3) - 0.5) * 7 + Math.sin(v * 9) * 1.6;
const brush = (v) => (noise(Math.round(v * N), 5) - 0.5) * 26 + Math.sin(v * 21) * 5;
const wave = (v, p) => Math.sin(v * Math.PI * 3 + p * 7) * 8 * Math.sin(Math.PI * Math.min(1, p + 0.08));
const chevron = (v) => (0.5 - Math.abs(v - 0.5)) * 46 - 12;
const slant = (v) => (v - 0.5) * 42;
const radial = (n, rad, cx = 50, cy = 50, aspect = 9 / 16) => (p) => poly(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2, r = rad(i / n, p, i); return [cx + Math.cos(a) * r / Math.max(aspect, 0.5), cy + Math.sin(a) * r * 1]; }));
const star = (i) => (i % 2 ? 0.46 : 1);
const strips = (n, vertical, lag = 0.4) => (p) => {
  const pts = []; for (let i = 0; i < n; i++) { const q = ease.inOut(Math.max(0, Math.min(1, (p * (1 + lag) - (i / n) * lag)))), a = (i / n) * 100, b = a + (100 / n) * q; pts.push(...(vertical ? [[a, 0], [b, 0], [b, 100], [a, 100], [a, 0]] : [[0, a], [100, a], [100, b], [0, b], [0, a]])); }
  return poly(pts);
};
const tiles = (c, r) => (p) => { const pts = [[0, 0]]; for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) { const q = ease.out(Math.max(0, Math.min(1, p * 1.9 - noise(x + y * c, 7) * 0.9))), w = 50 / c, h = 50 / r, cx = (x + 0.5) * 100 / c, cy = (y + 0.5) * 100 / r; pts.push([cx - w * q, cy - h * q], [cx + w * q, cy - h * q], [cx + w * q, cy + h * q], [cx - w * q, cy + h * q], [cx - w * q, cy - h * q], [0, 0]); } return poly(pts); };
const clock = (p) => { const a = Math.min(0.9999, p) * Math.PI * 2, pts = [[50, 50]]; for (let i = 0; i <= 24; i++) { const t = (a * i) / 24 - Math.PI / 2; pts.push([50 + Math.cos(t) * 160, 50 + Math.sin(t) * 160]); } return poly(pts); };
const split = (vertical, tilt = 0) => (p) => { const h = 72 * ease.inOut(p); return vertical ? poly([[0, 50 - h - tilt], [100, 50 - h + tilt], [100, 50 + h + tilt], [0, 50 + h - tilt]]) : poly([[50 - h - tilt, 0], [50 + h - tilt, 0], [50 + h + tilt, 100], [50 - h + tilt, 100]]); };
const slices = (p) => { const n = 9, pts = []; for (let i = 0; i < n; i++) { const on = p > 0.18 + noise(i, 2) * 0.62, y = (i / n) * 100, h = 100 / n, w = on ? 100 : 0; pts.push([0, y], [w, y], [w, y + h], [0, y + h], [0, y]); } return poly(pts); };
const box = (from) => (p) => { const q = ease.inOut(p), h = 50 * q; return from === 'in' ? poly([[50 - h, 50 - h], [50 + h, 50 - h], [50 + h, 50 + h], [50 - h, 50 + h]]) : FULL; };
// 關鍵幀寫法：[進度, 變數, 緩動]
const from = (a, b, e = 'power3.out') => [[0, a], [1, b, e]];
const REST = { xPercent: 0, yPercent: 0, scale: 1, rotation: 0, rotationX: 0, rotationY: 0, skewX: 0, skewY: 0, opacity: 1 };
const push = (x, y, blur = true) => ({ d: 0.42, in: [[0, { xPercent: x, yPercent: y, filter: blur ? `url(#ac-whip${y ? '-y' : ''})` : 'none' }], [0.72, { xPercent: 0, yPercent: 0 }, 'power3.inOut'], [1, { filter: 'none' }, 'none']], out: [[0, { xPercent: 0, yPercent: 0 }], [0.72, { xPercent: -x, yPercent: -y }, 'power3.inOut']] });
const slide = (x, y) => ({ d: 0.55, in: from({ xPercent: x, yPercent: y }, { xPercent: 0, yPercent: 0 }, 'expo.out'), out: from({ xPercent: 0, yPercent: 0, filter: 'brightness(1)' }, { xPercent: -x * 0.28, yPercent: -y * 0.28, filter: 'brightness(.45)' }, 'expo.out') });
const spin = (r, s = 1.7) => ({ d: 0.5, in: from({ rotation: -r, scale: s, opacity: 0, filter: 'blur(9px)' }, { rotation: 0, scale: 1, opacity: 1, filter: 'blur(0px)' }, 'power3.out'), out: from({ rotation: 0, scale: 1, filter: 'blur(0px)' }, { rotation: r, scale: 1.5, filter: 'blur(9px)' }, 'power2.in') });
const flip = (ax, sign, o = {}) => ({ d: 0.6, in: [[0, { [ax]: 90 * sign, opacity: 0, transformPerspective: 1100, ...o }], [0.5, { opacity: 1 }, 'steps(1)'], [1, { [ax]: 0 }, 'power2.out']], out: [[0, { [ax]: 0, transformPerspective: 1100, ...o }], [0.5, { [ax]: -90 * sign }, 'power2.in'], [0.501, { opacity: 0 }, 'none']] });
const cube = (s) => ({ d: 0.6, in: from({ rotationY: 88 * s, xPercent: 50 * s, transformPerspective: 1300, filter: 'brightness(.5)' }, { rotationY: 0, xPercent: 0, filter: 'brightness(1)' }, 'power2.inOut'), out: from({ rotationY: 0, xPercent: 0, transformPerspective: 1300, filter: 'brightness(1)' }, { rotationY: -88 * s, xPercent: -50 * s, filter: 'brightness(.4)' }, 'power2.inOut') });
const leak = (stops, blend = 'screen', x0 = -110, x1 = 110) => ({ css: `background:${stops};mix-blend-mode:${blend};filter:blur(6px)`, frames: [[0, { xPercent: x0, opacity: 0 }], [0.3, { opacity: 1 }, 'power1.out'], [0.72, { opacity: 1 }, 'none'], [1, { xPercent: x1, opacity: 0 }, 'power1.in']] });
const burn = (a, b, c) => ({ d: 0.62, in: [[0, { opacity: 0 }], [0.42, { opacity: 0 }, 'none'], [0.62, { opacity: 1 }, 'power1.inOut'], [1, { opacity: 1 }, 'none']], out: from({ filter: 'brightness(1) contrast(1)' }, { filter: 'brightness(1.9) contrast(1.25)' }, 'power2.in'), over: { css: `background:radial-gradient(90% 60% at 20% 30%,${a},transparent 62%),radial-gradient(80% 70% at 85% 70%,${b},transparent 60%),radial-gradient(60% 50% at 50% 50%,${c},transparent 70%);mix-blend-mode:screen`, frames: [[0, { opacity: 0, scale: 0.8, xPercent: -14 }], [0.48, { opacity: 1, scale: 1.5, xPercent: 4 }, 'power2.out'], [1, { opacity: 0, scale: 1.9, xPercent: 16 }, 'power2.in']] } });
const dip = (color) => ({ d: 0.56, in: [[0, { opacity: 0 }], [0.5, { opacity: 1 }, 'steps(1)'], [1, { opacity: 1 }, 'none']], over: { css: `background:${color}`, frames: [[0, { opacity: 0 }], [0.46, { opacity: 1 }, 'power2.in'], [0.56, { opacity: 1 }, 'none'], [1, { opacity: 0 }, 'power2.out']] } });
const paperTex = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3'/%3E%3CfeColorMatrix values='0 0 0 0 .55 0 0 0 0 .5 0 0 0 0 .42 0 0 0 .3 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23p)'/%3E%3C/svg%3E\"),#fbf8f0";
const band = (fn, w, css) => ({ css, clip: (p) => fn(p, w) });
const tearDown = sweep('down', torn), brushR = sweep('right', brush, ease.out, 24), waveR = sweep('right', wave), chevR = sweep('right', chevron, ease.inOut, 34), chevL = sweep('left', chevron, ease.inOut, 34), slashR = sweep('right', slant, ease.inOut, 26), peel = sweep('left', (v) => (v - 0.5) * 30, ease.inOut, 20);

const LIB = {
  'cross-fade': { d: 0.5, in: from({ opacity: 0 }, { opacity: 1 }, 'sine.inOut') },
  'whip-push': push(100, 0), 'whip-left': push(100, 0), 'whip-right': push(-100, 0),    
  'slide-up': slide(0, 100), 'slide-down': slide(0, -100), 'slide-left': slide(100, 0), 'slide-right': slide(-100, 0),
  
  
  'zoom-through': { d: 0.5, in: from({ scale: 0.72, opacity: 0, filter: 'blur(6px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)' }, 'power3.out'), out: from({ scale: 1, filter: 'blur(0px)' }, { scale: 2.3, filter: 'blur(8px)' }, 'power2.in') },
  
  
  
  
  
  
  'spin-zoom': spin(14),    
     
   
  
  'flash-cut': { d: 0.34, over: { css: 'background:#fff', frames: [[0, { opacity: 1 }], [1, { opacity: 0 }, 'power2.out']] } },
  
  'shutter-blink': { d: 0.32, over: { css: 'background:linear-gradient(#050505,#050505) 0 0/100% 51% no-repeat,linear-gradient(#050505,#050505) 0 100%/100% 51% no-repeat', clip: (p) => { const h = 50 * (p < 0.4 ? ease.out(p / 0.4) : 1 - ease.inOut((p - 0.4) / 0.6)); return poly([[0, 0], [100, 0], [100, h], [0, h], [0, 100 - h], [100, 100 - h], [100, 100], [0, 100], [0, h], [0, 0]]); } }, in: [[0, { opacity: 0 }], [0.4, { opacity: 1 }, 'steps(1)']] },
  
  'dip-black': dip('#050505'), 'dip-white': dip('#fff'), 
  'iris-wipe': { d: 0.5, clip: radial(48, (_, p) => ease.inOut(p) * 125) },  
   
  
  
  'clock-wipe': { d: 0.6, clip: clock },
  'blinds': { d: 0.55, clip: strips(7, false) },  
   
     
  
   
  'paper-tear': { d: 0.7, clip: (p) => tearDown(p), over: { ...band(tearDown, 6.5, `background:${paperTex};filter:drop-shadow(0 1.4vmin 1.4vmin rgba(0,0,0,.5))`) } },
  
  'tape-pull': { d: 0.6, clip: sweep('right', () => 0), over: { ...band(sweep('right', () => 0), 9, 'background:repeating-linear-gradient(90deg,rgba(255,255,255,.25) 0 1px,transparent 1px 5px),#e9d28a;opacity:.94') } },
  
  'brush-stroke': { d: 0.6, clip: (p) => brushR(p), over: { ...band(brushR, 10, 'background:#14110f;filter:blur(.6px)') } },
  
   
   
  'page-peel': { d: 0.7, clip: (p) => peel(p), over: { ...band(peel, 13, 'background:linear-gradient(100deg,#c9c2b3,#fffdf7 45%,#d8d1c2);filter:drop-shadow(-2vmin 0 2vmin rgba(0,0,0,.45))') } },
  
  
  'glitch-cut': { d: 0.36, clip: slices, in: [[0, { xPercent: 5 }], [0.3, { xPercent: -4 }, 'steps(1)'], [0.6, { xPercent: 2 }, 'steps(1)'], [0.86, { xPercent: 0 }, 'steps(1)']] }, 
   
  
  
  
   
  
  
  
  
  
   
  'light-leak': burn('rgba(255,150,50,.95)', 'rgba(255,70,40,.8)', 'rgba(255,220,150,.7)'), 'film-burn': burn('#ffb347', '#ff5a1f', '#fff1c9'),    
};
export const SEAM_IDS = Object.keys(LIB);
export const seamProgram = (id) => (Object.hasOwn(LIB, id) ? LIB[id] : null);
export const seamLength = (id) => LIB[id]?.d || 0.45;
export function seamOverlayMarkup(i, seam, track) {
  const o = seamProgram(seam?.id)?.over; if (!o || seam.reveal) return '';
  return `<div id="seamfx-${i}" style="position:absolute;inset:${o.clip ? '0' : '-4%'};z-index:${track};pointer-events:none;visibility:hidden;${o.css.replaceAll('"', '&quot;')}"></div>`;
}
const keyed = (sel, list, at, d) => {
  const first = { ...list[0][1] }; let js = `tl.set(${sel},${JSON.stringify(first)},${at.toFixed(4)});`;
  for (let i = 1; i < list.length; i++) { const [p, v, e] = list[i], a = list[i - 1][0], len = Math.max(0.001, (p - a) * d);
    // GSAP 嘅 steps(1) 喺半途就跳；呢度要到指定時刻先換，否則黑場未黑就見到下一鏡
    if (e === 'steps(1)') { js += `tl.set(${sel},${JSON.stringify(v)},${(at + p * d).toFixed(4)});`; continue; }
    js += `tl.to(${sel},${JSON.stringify({ ...v, duration: +len.toFixed(4), ease: e || 'none' })},${(at + a * d).toFixed(4)});`; }
  return js;
};
const shaped = (sel, fn, at, d) => { const n = Math.max(6, Math.ceil(d * 30)); let js = ''; for (let i = 0; i <= n; i++) js += `tl.set(${sel},{clipPath:${JSON.stringify(fn(i / n))}},${(at + (i / n) * d * 0.999).toFixed(4)});`; return js; };
// 舞台：上一鏡頭喺 #seam-prev；匯出：定格圖喺 #hout-prev
export function programTween(i, seam, at, exporting) {
  const g = seamProgram(seam.id), d = seam.duration, inn = JSON.stringify(`#seam-${i}`), out = JSON.stringify(exporting ? `#hout-${seam.previous}` : `#seam-${seam.previous}`), fx = JSON.stringify(`#seamfx-${i}`), end = (at + d).toFixed(4);
  let js = '';
  if (g.in) js += keyed(inn, g.in, at, d);
  if (g.clip) js += shaped(inn, g.clip, at, d);
  if (g.out) js += keyed(out, g.out, at, d);
  if (g.outClip) js += shaped(out, g.outClip, at, d);
  if (g.outTop) js += `tl.set(${out},{zIndex:${(seam.track || 1) + 1}},${at.toFixed(4)});tl.set(${out},{zIndex:${seam.track || 1}},${end});`;
  if (g.over) js += `tl.set(${fx},{visibility:'visible'},${at.toFixed(4)});` + (g.over.frames ? keyed(fx, g.over.frames, at, d) : '') + (g.over.clip ? shaped(fx, g.over.clip, at, d) : '') + `tl.set(${fx},{visibility:'hidden'},${end});`;
  const rest = JSON.stringify({ ...REST, filter: 'none', clipPath: 'none' });
  return js + `tl.set(${inn},${rest},${end});` + (g.out || g.outClip ? `tl.set(${out},${rest},${end});` : '');
}
