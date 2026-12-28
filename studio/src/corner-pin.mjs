// 四角拉伸：將一個圖層（或者一段片）嘅平面，貼去畫面入面任何四隻角。
// 舞台、匯出、關鍵影格、介面同 AI 工具都用呢一份計算，結果先會一致。
//
// 格式：pin = { on, src:[x,y,闊,高], q:[左上x,y, 右上x,y, 右下x,y, 左下x,y], shadow? }，全部係畫布百分比。
// src 係開始拉角嗰刻元素嘅外框；之後改字，平面都唔會走位。
const num = (v, lo, hi, fb) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.min(hi, Math.max(lo, Number(v))) : fb);
const r2 = (n) => Math.round(n * 100) / 100;
export const PIN_MIN = -200, PIN_MAX = 300, CORNERS = ['tl', 'tr', 'br', 'bl'];

// 四隻角要順時針、向外凸，唔可以交叉、反摺或者壓成一條線
export function quadOk(q, minArea = 0.05) {
  if (!Array.isArray(q) || q.length !== 8 || !q.every((v) => Number.isFinite(Number(v)))) return false;
  let area = 0;
  for (let i = 0; i < 4; i++) {
    const a = i * 2, b = ((i + 1) % 4) * 2, c = ((i + 2) % 4) * 2;
    if ((q[b] - q[a]) * (q[c + 1] - q[b + 1]) - (q[b + 1] - q[a + 1]) * (q[c] - q[b]) <= 0.02) return false;
    area += q[a] * q[b + 1] - q[b] * q[a + 1];
  }
  return area / 2 > minArea;
}
export const rectQuad = ([x, y, w, h]) => [x, y, x + w, y, x + w, y + h, x, y + h].map(r2);
export const moveQuad = (q, dx, dy) => q.map((v, i) => r2(v + (i % 2 ? dy : dx)));

export function normalizeShadow(d) {
  if (!d || typeof d !== 'object') return undefined;
  return { on: d.on !== false, angle: Math.round(num(d.angle, -180, 180, 45)), dist: r2(num(d.dist, 0, 20, 1.2)), blur: r2(num(d.blur, 0, 20, 1.5)), opacity: Math.round(num(d.opacity, 0, 100, 45)), color: /^#[0-9a-f]{6}$/i.test(String(d.color || '')) ? String(d.color).toLowerCase() : '#000000' };
}
export function normalizePin(raw) {
  if (!raw || typeof raw !== 'object') return undefined;
  const s = Array.isArray(raw.src) && raw.src.length === 4 ? raw.src : [0, 0, 100, 100];
  const src = [num(s[0], PIN_MIN, PIN_MAX, 0), num(s[1], PIN_MIN, PIN_MAX, 0), num(s[2], 0.5, 500, 100), num(s[3], 0.5, 500, 100)].map(r2);
  const q = (Array.isArray(raw.q) && raw.q.length === 8 ? raw.q : rectQuad(src)).map((v) => r2(num(v, PIN_MIN, PIN_MAX, NaN)));
  if (!quadOk(q)) return undefined;
  const d = raw.shadow && typeof raw.shadow === 'object' ? raw.shadow : null;
  return {
    on: raw.on !== false, src, q,
    ...(d ? { shadow: normalizeShadow(d) } : {}),
  };
}

// 平面 → 畫面嘅矩陣（畫布像素）。呢個函數會原文寫入匯出頁，所以唔可以用外面任何嘢
export function quadMatrix(src, q, w, h) {
  var X = [q[0] * w / 100, q[2] * w / 100, q[4] * w / 100, q[6] * w / 100], Y = [q[1] * h / 100, q[3] * h / 100, q[5] * h / 100, q[7] * h / 100];
  var x0 = src[0] * w / 100, y0 = src[1] * h / 100, sw = src[2] * w / 100, sh = src[3] * h / 100;
  for (var i = 0; i < 4; i++) { var b = (i + 1) % 4, c = (i + 2) % 4; if ((X[b] - X[i]) * (Y[c] - Y[b]) - (Y[b] - Y[i]) * (X[c] - X[b]) <= 1e-6) return null; }
  var ax = X[1] - X[2], ay = Y[1] - Y[2], bx = X[3] - X[2], by = Y[3] - Y[2], sx = X[0] - X[1] + X[2] - X[3], sy = Y[0] - Y[1] + Y[2] - Y[3], det = ax * by - bx * ay;
  if (!det) return null;
  var g = (sx * by - bx * sy) / det, k = (ax * sy - sx * ay) / det;
  var a = X[1] - X[0] + g * X[1], d = Y[1] - Y[0] + g * Y[1], e = X[3] - X[0] + k * X[3], f = Y[3] - Y[0] + k * Y[3];
  return [a / sw, e / sh, X[0] - a * x0 / sw - e * y0 / sh, d / sw, f / sh, Y[0] - d * x0 / sw - f * y0 / sh, g / sw, k / sh, 1 - g * x0 / sw - k * y0 / sh];
}
export function matrixCss(m) {
  if (!m) return 'scale(0)';
  var n = function (v) { return String(Number(v.toPrecision(10))); };
  return 'matrix3d(' + [n(m[0]), n(m[3]), 0, n(m[6]), n(m[1]), n(m[4]), 0, n(m[7]), 0, 0, 1, 0, n(m[2]), n(m[5]), 0, n(m[8])].join(',') + ')';
}
export const pinCss = (pin, w, h, q = pin.q) => matrixCss(quadMatrix(pin.src, q, w, h));
export function mapPoint(m, x, y) { const z = m[6] * x + m[7] * y + m[8]; return { x: (m[0] * x + m[1] * y + m[2]) / z, y: (m[3] * x + m[4] * y + m[5]) / z }; }

// 影喺平面上面，會跟住牆身一齊斜；距離同柔化係畫布闊度嘅百分比
export function pinShadowCss(pin, w) {
  const s = pin?.shadow; if (!s?.on || !s.opacity) return '';
  const a = (s.angle * Math.PI) / 180, k = w / 100, hex = s.color + Math.round(s.opacity * 2.55).toString(16).padStart(2, '0');
  return `drop-shadow(${r2(Math.cos(a) * s.dist * k)}px ${r2(Math.sin(a) * s.dist * k)}px ${r2(s.blur * k)}px ${hex})`;
}
export const pinWrap = (id, pin, w, h, inner, moveCss = '') => `<div id="${id}-pin" data-pin-plane="1" style="position:absolute;inset:0;width:100%;height:100%;transform-origin:0 0;transform:${pinCss(pin, w, h)};${pinShadowCss(pin, w) ? `filter:${pinShadowCss(pin, w)};` : ''}pointer-events:none;"><div id="${id}-mv" style="position:absolute;inset:0;width:100%;height:100%;${moveCss}">${inner}</div></div>`;

// 關鍵影格：四隻角逐格郁。用 setter 寫入，跳去任何時間都會計啱，唔靠播放事件
export function pinTweens(id, pin, points, offset, w, h, easeOf) {
  const at = points.map((p) => (quadOk(p.pin) ? p.pin : pin.q)); if (at.every((q) => q.every((v, i) => v === at[0][i]))) return at[0].every((v, i) => v === pin.q[i]) ? '' : `(function(e){if(e)e.style.transform=${JSON.stringify(pinCss(pin, w, h, at[0]))};})(document.getElementById(${JSON.stringify(id + '-pin')}));`;
  const v = `pin_${String(id).replace(/\W/g, '_')}`, props = (q) => q.map((n, i) => `c${i}:${n}`).join(','), z = (n) => Number(n).toFixed(3);
  let s = `var ${v}=(function(el,src,w,h){var M=${quadMatrix.toString()},C=${matrixCss.toString()},q=${JSON.stringify(at[0])},o={};for(var i=0;i<8;i++)(function(i){Object.defineProperty(o,'c'+i,{enumerable:true,get:function(){return q[i]},set:function(n){q[i]=+n;if(el)el.style.transform=C(M(src,q,w,h));}})})(i);return o;})(document.getElementById(${JSON.stringify(id + '-pin')}),${JSON.stringify(pin.src)},${w},${h});tl.set(${v},{${props(at[0])}},${(Math.floor(Number(offset) * 1000 + 1e-6) / 1000).toFixed(3)});`;
  for (let i = 0; i < points.length - 1; i++) s += `tl.to(${v},{${props(at[i + 1])},duration:${z(Math.max(0.01, points[i + 1].t - points[i].t))},ease:${easeOf(points[i], points[i + 1])}},${z(offset + points[i].t)});`;
  return s;
}

// 拖緊嗰陣即時改畫面，唔使重建舞台；放手先儲存
export function previewPin(doc, id, pin, w, h) {
  const el = doc?.getElementById(`${id}-pin`); if (!el) return false;
  el.style.transform = pinCss(pin, w, h); el.style.filter = pinShadowCss(pin, w); return true;
}

// 影片片段：畫面、停格同人像遮罩要用同一個平面，先唔會錯位
export const livePin = (o) => { const p = normalizePin(o?.pin); return p?.on ? p : null; };
// 片會填滿畫面，超出邊嘅部分平時睇唔到；貼上平面之後都要照樣裁走，四隻角先等於見到嗰四隻角
export const clipPlane = (id, pin, w, h, inner) => (pin && inner ? pinWrap(id, pin, w, h, inner, 'overflow:hidden;') : inner);
export const clipPlaneTweens = (ids, pin, kf, at, w, h, easeOf) => (pin && kf?.enabled && kf.points?.length ? ids.map((id) => pinTweens(id, pin, kf.points, at, w, h, easeOf)).join('') : '');
