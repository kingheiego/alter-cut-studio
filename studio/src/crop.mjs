// 裁剪：只係遮住邊位，原片原圖一直完整，幾時都可以拉返出嚟。
// 格式：crop = [左, 上, 右, 下]，各自係原素材闊或者高嘅百分比。舞台、匯出、關鍵影格同 AI 工具都用呢一份。
export const CROP_KEEP = 2; // 最少要留低幾多，免得裁到冇咗
const pc = (v) => (Number.isFinite(Number(v)) ? Math.round(Math.min(100 - CROP_KEEP, Math.max(0, Number(v))) * 100) / 100 : 0);
const r2 = (v) => Math.round(v * 100) / 100;

export function cropPoint(raw) {
  if (!Array.isArray(raw) || raw.length !== 4) return null;
  const [l, t, r, b] = raw.map(pc);
  return [l, t, r2(Math.min(r, 100 - CROP_KEEP - l)), r2(Math.min(b, 100 - CROP_KEEP - t))];
}
// 冇裁到任何嘢就唔好留低空白設定
export function normalizeCrop(raw) {
  const c = cropPoint(raw);
  return c && c.some(Boolean) ? c : undefined;
}
export function cropCss(raw, radius = 0) {
  const c = cropPoint(raw) || [0, 0, 0, 0], q = Number(radius) || 0;
  // 四邊各差少少：數值一樣嘅話瀏覽器會縮寫，動畫庫就會將左右上下配錯
  const e = (v, n) => Number((v + n / 10000).toFixed(4));
  return `inset(${e(c[1], 0)}% ${e(c[2], 1)}% ${e(c[3], 2)}% ${e(c[0], 3)}% round ${q}px)`;
}
export const mixCrop = (a, b, k) => { const p = cropPoint(a) || [0, 0, 0, 0], q = cropPoint(b) || [0, 0, 0, 0]; return p.map((v, i) => r2(v + (q[i] - v) * k)); };
// 由舞台元素讀返當刻嘅裁剪
export function cropOfEl(el) {
  const m = /^inset\(([^)]*?)(?: round .*)?\)$/.exec(el?.ownerDocument?.defaultView?.getComputedStyle(el).clipPath || ''); if (!m) return null;
  const v = m[1].trim().split(/\s+/).map(parseFloat), [t, r = t, b = t, l = r] = v; return v.every(Number.isFinite) ? cropPoint([l, t, r, b]) : null;
}
export function visibleBox(el) {
  const q = el.getBoundingClientRect(), full = { x: q.left, y: q.top, r: q.right, b: q.bottom }, c = cropOfEl(el), w = el.offsetWidth, h = el.offsetHeight;
  if (!c || !w || !h) return full;
  const win = el.ownerDocument.defaultView, m = new win.DOMMatrixReadOnly(win.getComputedStyle(el).transform), k = q.width / (Math.abs(m.a) * w + Math.abs(m.c) * h) || 1, ox = (q.left + q.right) / 2, oy = (q.top + q.bottom) / 2;
  const pts = [[c[0], c[1]], [100 - c[2], c[1]], [100 - c[2], 100 - c[3]], [c[0], 100 - c[3]]].map(([x, y]) => { const u = (x / 100 - 0.5) * w, v = (y / 100 - 0.5) * h; return [ox + (m.a * u + m.c * v) * k, oy + (m.b * u + m.d * v) * k]; });
  return { x: Math.min(...pts.map((p) => p[0])), y: Math.min(...pts.map((p) => p[1])), r: Math.max(...pts.map((p) => p[0])), b: Math.max(...pts.map((p) => p[1])) };
}
