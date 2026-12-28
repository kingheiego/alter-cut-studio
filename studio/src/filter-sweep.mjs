// 濾鏡圖層嘅兩樣加料：真色調曲線（tone）同掃入掃出（sweep）。作用喺底下同一條片，所以前後永遠係同一格、同一構圖。
// tone = { sat, lift:[紅,綠,藍], gamma:[…], gain:[…], depth }；depth 係 S 形層次，暗位收實、光位唔爆。
// sweep = { from, in, out, soft, edge }，in／out 係掃過全畫面要幾多秒，0 即係唔掃；edge 係前緣亮邊（0 至 100），掃完就出晒畫面。
const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(hi, Math.max(lo, v)) * 1000) / 1000 : d);
const three = (v, lo, hi, d) => [0, 1, 2].map((i) => num(v?.[i], lo, hi, d));
export const SWEEP_FROM = { bottom: 'to top', top: 'to bottom', left: 'to right', right: 'to left' };
export function normalizeTone(t) {
  if (!t || typeof t !== 'object') return undefined;
  const o = { sat: num(t.sat, 0, 2, 1), lift: three(t.lift, 0, 0.3, 0), gamma: three(t.gamma, 0.4, 2.5, 1), gain: three(t.gain, 0.5, 1.5, 1), ...(num(t.depth, -100, 100, 0) ? { depth: num(t.depth, -100, 100, 0) } : {}) };
  return o.sat === 1 && !o.depth && o.lift.every((v) => v === 0) && [...o.gamma, ...o.gain].every((v) => v === 1) ? undefined : o;
}
export function normalizeSweep(s, duration = 3) {
  if (!s || typeof s !== 'object') return undefined;
  const half = Math.max(0, duration / 2), o = { from: Object.hasOwn(SWEEP_FROM, s.from) ? s.from : 'bottom', in: num(s.in, 0, half, 0), out: num(s.out, 0, half, 0), soft: num(s.soft, 0, 40, 10), ...(num(s.edge, 0, 100, 0) ? { edge: num(s.edge, 0, 100, 0) } : {}) };
  return o.in || o.out ? o : undefined;
}
export const toneCss = (tone, id) => (tone ? `url(#${id})` : '');
export function toneMarkup(tone, id) {
  if (!tone) return '';
  // 有層次就用 33 點查表：先過 S 形，再過暗位／中間位／光位
  const S = (x) => { const k = (tone.depth || 0) / 100; return x + k * (x * x * (3 - 2 * x) - x) * 1.6; }, at = (x, i) => Math.min(1, Math.max(0, tone.lift[i] + (tone.gain[i] - tone.lift[i]) * Math.min(1, Math.max(0, S(x))) ** (1 / tone.gamma[i])));
  const f = (k, i) => tone.depth || tone.gain[i] > 1 ? `<feFunc${k} type="table" tableValues="${Array.from({ length: 33 }, (_, j) => +at(j / 32, i).toFixed(4)).join(' ')}"/>` : `<feFunc${k} type="gamma" amplitude="${+(tone.gain[i] - tone.lift[i]).toFixed(4)}" exponent="${+(1 / tone.gamma[i]).toFixed(4)}" offset="${tone.lift[i]}"/>`;
  return `<svg width="0" height="0" style="position:absolute;pointer-events:none" aria-hidden="true"><defs><filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="${tone.sat}"/><feComponentTransfer>${f('R', 0)}${f('G', 1)}${f('B', 2)}</feComponentTransfer></filter></defs></svg>`;
}
// 邊位由 -soft 行到 100：起點完全冇濾鏡，終點完全覆蓋，唔會停喺中間
export function sweepCss(s) {
  if (!s) return '';
  const m = `linear-gradient(${SWEEP_FROM[s.from]},#000 calc(var(--ac-sweep)*1%),transparent calc(var(--ac-sweep)*1% + ${s.soft}%))`;
  return `--ac-sweep:${s.in ? -s.soft : 100};-webkit-mask-image:${m};mask-image:${m};`;
}
export function sweepTween(sel, s, start, duration) {
  if (!s) return '';
  const q = JSON.stringify(sel), go = (a, b, d, at) => `tl.fromTo(${q},{'--ac-sweep':${a}},{'--ac-sweep':${b},duration:${d},ease:'sine.inOut',immediateRender:false},${+at.toFixed(4)});`, off = -s.soft;
  return (s.in ? `tl.set(${q},{'--ac-sweep':${off}},0);${go(off, 100, s.in, start)}` : '') + (s.out ? go(100, off, s.out, start + duration - s.out) : '');
}
// 前緣亮邊（四邊出血 20%，扭曲之後唔會喺畫面邊露出撕口）：同掃過嘅邊用同一個進度，輪廓似熱氣咁起伏；未開始同掃完都喺畫面外，唔會留低
export function sweepEdge(s, id, attrs = '', style = '') {
  if (!s?.edge) return '';
  const a = (s.edge / 100).toFixed(2), w = Math.max(6, s.soft), v = (k) => `calc((var(--ac-sweep)*1% + ${(w * k + 20).toFixed(1)}%)/1.4)`, side = s.from === 'left' || s.from === 'right';
  return `<svg width="0" height="0" style="position:absolute;pointer-events:none" aria-hidden="true"><defs><filter id="${id}-wisp" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="${side ? '0.004 0.006' : '0.006 0.004'}" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="190" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg><div class="ac-sweep-edge" data-sweep-edge="${id}" ${attrs} style="--ac-sweep:${-2 * w};position:absolute;inset:-20%;pointer-events:none;mix-blend-mode:screen;filter:url(#${id}-wisp);background:linear-gradient(${SWEEP_FROM[s.from]},transparent ${v(-0.35)},rgba(255,238,214,${a}) ${v(0.42)},rgba(255,226,190,${(a * 0.45).toFixed(2)}) ${v(0.6)},transparent ${v(1.25)});${style}"></div>`;
}
export function sweepEdgeTween(sel, s, start, duration) {
  if (!s?.edge) return '';
  const q = JSON.stringify(sel), w = Math.max(6, s.soft), go = (a, b, d, at) => `tl.fromTo(${q},{'--ac-sweep':${a}},{'--ac-sweep':${b},duration:${d},ease:'sine.inOut',immediateRender:false},${+at.toFixed(4)});`, off = -2 * w, on = 100 + w;
  return `tl.set(${q},{'--ac-sweep':${off}},0);` + (s.in ? go(-s.soft, 100, s.in, start) + `tl.set(${q},{'--ac-sweep':${on}},${+(start + s.in).toFixed(4)});` : '') + (s.out ? go(100, -s.soft, s.out, start + duration - s.out) + `tl.set(${q},{'--ac-sweep':${off}},${+(start + duration).toFixed(4)});` : '');
}
