// 底片空位：clip.space = { id, from, to: 量過邊條素材邊一段, a: 原片闊除高, top: 頭頂, chin: 下巴, x: 個頭左右中心, left, right: 身位左右邊 }，全部係原片百分比，取全片最壞情況。lit: [上, 下, 左, 右] 四個放字位最光嗰一成有幾光，0 至 100；冇量過就當好光。
const RATIO = { tall: 9 / 16, wide: 16 / 9, square: 1, portrait: 4 / 5, classic: 4 / 3, classicTall: 3 / 4, cinema: 21 / 9 };
const KEYS = ['top', 'chin', 'x', 'left', 'right'], r1 = (n) => Math.round(n * 10) / 10, lim = (n) => Math.max(0, Math.min(100, n));
export function cleanSpace(raw) {
  const a = Number(raw?.a); if (!(a > 0.1 && a < 10) || KEYS.some((k) => !Number.isFinite(Number(raw[k])) || raw[k] < 0 || raw[k] > 100) || raw.chin <= raw.top || raw.right <= raw.left) return null;
  if (typeof raw.id !== 'string' || !(Number(raw.to) >= Number(raw.from))) return null;
  return { id: raw.id.slice(0, 80), from: Math.round(raw.from * 1000) / 1000, to: Math.round(raw.to * 1000) / 1000, a: Math.round(a * 1000) / 1000, ...Object.fromEntries(KEYS.map((k) => [k, r1(Number(raw[k]))])), ...(Array.isArray(raw.lit) && raw.lit.length === 4 && raw.lit.every((n) => Number.isFinite(Number(n))) ? { lit: raw.lit.map((n) => Math.round(lim(Number(n)))) } : {}) };
}
// 換咗素材，或者拉長過量度嗰段，舊數據就唔用
export const clipSpace = (clip) => { const s = cleanSpace(clip?.space); return s && s.id === clip.id && (s.to === 0 || (clip.start >= s.from - 0.05 && clip.end <= s.to + 0.05)) ? s : null; };
// 原片位置 → 畫面位置；有關鍵影格、四角、樣機或者翻轉就唔估，回傳 null
export function onCanvas(clip, ratio) {
  const s = clipSpace(clip); if (!s || clip.keyframes?.enabled || clip.pin?.on || clip.mockup || clip.flipH || clip.flipV || clip.crop) return null;
  const more = s.a > ratio, cover = clip.fit !== 'contain', z = Number(clip.zoom) || 1, kx = (cover ? (more ? s.a / ratio : 1) : more ? 1 : s.a / ratio) * z, ky = (cover ? (more ? 1 : ratio / s.a) : more ? ratio / s.a : 1) * z, X = (v) => lim(50 + (v - 50) * kx + (Number(clip.panX) || 0)), Y = (v) => lim(50 + (v - 50) * ky + (Number(clip.panY) || 0));
  return { top: r1(Y(s.top)), chin: r1(Y(s.chin)), x: r1(X(s.x)), left: r1(X(s.left)), right: r1(X(s.right)), ...(s.lit ? { lit: s.lit } : {}) };
}
// 效果出現嗰段時間入面所有片嘅人物位置夾埋計；有一條唔知就當唔知
export function spaceFor(p, layer) {
  const ratio = p?.customCanvas ? p.customCanvas[0] / p.customCanvas[1] : RATIO[p?.size] || RATIO.tall, from = Number(layer?.start) || 0, to = from + (Number(layer?.duration) || 0); let at = 0, out = null;
  for (const c of p?.clips || []) { if (c.hidden || (c.track || 1) !== 1) continue; const start = Number.isFinite(Number(c.at)) ? Number(c.at) : at, end = start + (Number(c.end) - Number(c.start)) / (Number(c.clipSpeed) || 1); at = end; if (end <= from + 0.05 || start >= to - 0.05) continue; const s = onCanvas(c, ratio); if (!s) return null; out = out ? { top: Math.min(out.top, s.top), chin: Math.max(out.chin, s.chin), x: (out.x + s.x) / 2, left: Math.min(out.left, s.left), right: Math.max(out.right, s.right), ...(out.lit && s.lit ? { lit: out.lit.map((v, i) => Math.max(v, s.lit[i])) } : {}) } : s; }
  return out;
}
// 舊文字效果（tm-）加入時自己搵空位：頭頂夠位就上面，唔夠先下面；橫片就去人物隔籬。滾動字幕同字帶本身鋪滿畫面，唔郁
export const TEXT_FX = /^tm-(?!cafe-rating|calorie|chapter-pill|hook-alert|ingredient|makeup|outfit-price|price-drop|property-spec|quote-glass|recipe-timer|search-type|split-compare|stat-trend|unbox-spec|workout|credits|perspective|crawl|marquee|text-rain|rain|parallax|text-on-path|path)/;
export const LOW = { x: 0, y: 26, scale: 1 };
export function freeSpot(s, ratio) {
  if (!s) return LOW;
  if (ratio > 1.2) { const right = 100 - s.right > s.left, from = right ? s.right + 2 : 4, to = right ? 96 : s.left - 2, w = to - from; return w >= 24 ? { x: r1((from + to) / 2 - 50), y: 0, scale: Math.round(Math.min(1, w / 42) * 100) / 100 } : { ...LOW, y: 28 }; }
  const room = s.top - 8.2; return room >= 10 ? { x: 0, y: r1(7 + room / 2 - 50), scale: Math.round(Math.max(0.8, Math.min(1, room / 12)) * 100) / 100 } : LOW;
}
// props.autoPlace 記住上次自動擺嘅位；同而家唔同＝客人自己拖過，就唔再郁佢
export function placeText(p) {
  const ratio = p?.customCanvas ? p.customCanvas[0] / p.customCanvas[1] : RATIO[p?.size] || RATIO.tall; let moved = false;
  const layers = (p?.layers || []).map((l) => {
    const was = l.props?.autoPlace; if (!Array.isArray(was) || !TEXT_FX.test(l.presetId) || was[0] !== l.x || was[1] !== l.y || was[2] !== l.scale) return l;
    const s = spaceFor(p, l); if (!s) return l; const to = freeSpot(s, ratio); if (to.x === l.x && to.y === l.y && to.scale === l.scale) return l;
    moved = true; return { ...l, ...to, props: { ...l.props, autoPlace: [to.x, to.y, to.scale] } };
  });
  return moved ? { ...p, layers } : p;
}
