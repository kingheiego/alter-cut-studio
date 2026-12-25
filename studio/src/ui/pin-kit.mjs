// 四角變形介面用嘅共用計算：邊個可以拉、平面喺邊、指標點樣反算返平面入面。
import { quadMatrix, matrixCss, mapPoint, normalizePin, previewPin, rectQuad, quadOk, moveQuad, PIN_MIN, PIN_MAX } from '../corner-pin.mjs';
import { normalizeKeyframeTrack, sampleKeyframes, upsertKeyframeAt, baseValuesForLayer, baseValuesForClip } from '../keyframes.mjs';
import { layerBoxesAt, hitTargetsAt } from '../canvas-geometry.mjs';
import { visibleBox } from '../crop.mjs';
import { placement } from '../edit-geometry.mjs';
import { uiLang } from './tr.mjs';

// 四語：繁中、英、韓、日
const TX = {
  distort: ['四角變形', 'Distort', '네 모서리 왜곡', '四隅の変形'],
  distortEdit: ['調整四角', 'Edit corners', '모서리 조정', '四隅を調整'],
  done: ['完成', 'Done', '완료', '完了'],
  cancel: ['取消', 'Cancel', '취소', 'キャンセル'],
  reset: ['重設', 'Reset', '초기화', 'リセット'],
  copy: ['複製平面', 'Copy plane', '평면 복사', '面をコピー'],
  paste: ['貼上平面', 'Paste plane', '평면 붙여넣기', '面を貼り付け'],
  shadow: ['陰影', 'Shadow', '그림자', '影'],
  pair: ['兩邊一齊拉', 'Pull both sides', '양쪽 함께', '両側を同時に'],
  hint: ['拖動四角，對齊牆面、地面或招牌。', 'Drag the corners onto a wall, floor or sign.', '모서리를 벽, 바닥, 간판에 맞춰 끌어 주세요.', '四隅をドラッグして壁・床・看板に合わせます。'],
  keys: ['按住 Shift 拖動，兩邊一齊拉。方向鍵微調。', 'Hold Shift while dragging to pull both sides. Arrow keys nudge.', 'Shift를 누르고 끌면 양쪽이 함께 움직입니다. 방향키로 미세 조정.', 'Shift を押しながらドラッグで両側を同時に。矢印キーで微調整。'],
  keyed: ['關鍵幀已開啟：改動會記錄在目前時間。', 'Keyframes are on: changes are saved at the current time.', '키프레임 켜짐: 현재 시간에 변화가 기록됩니다.', 'キーフレームがオン：現在の時間に記録します。'],
  angle: ['方向', 'Direction', '방향', '方向'],
  dist: ['距離', 'Distance', '거리', '距離'],
  blur: ['柔和度', 'Softness', '부드러움', 'ぼかし'],
  opacity: ['濃度', 'Strength', '진하기', '濃さ'],
  color: ['顏色', 'Colour', '색상', '色'],
  numbers: ['精確數值', 'Exact numbers', '정확한 수치', '正確な数値'],
  tl: ['左上角', 'Top left corner', '왼쪽 위 모서리', '左上の角'],
  tr: ['右上角', 'Top right corner', '오른쪽 위 모서리', '右上の角'],
  br: ['右下角', 'Bottom right corner', '오른쪽 아래 모서리', '右下の角'],
  bl: ['左下角', 'Bottom left corner', '왼쪽 아래 모서리', '左下の角'],
  t: ['上邊', 'Top edge', '위쪽 가장자리', '上の辺'],
  r: ['右邊', 'Right edge', '오른쪽 가장자리', '右の辺'],
  b: ['下邊', 'Bottom edge', '아래쪽 가장자리', '下の辺'],
  l: ['左邊', 'Left edge', '왼쪽 가장자리', '左の辺'],
  plane: ['整個平面', 'Whole plane', '평면 전체', '面全体'],
  copied: ['已複製平面', 'Plane copied', '평면을 복사했습니다', '面をコピーしました'],
  noPaste: ['這個平面套用後形狀不成立，請先移動元素再試。', 'That plane does not fit here. Move the element and try again.', '이 평면은 여기에 맞지 않습니다. 요소를 옮긴 뒤 다시 시도하세요.', 'この面はここに合いません。要素を動かしてからもう一度お試しください。'],
  noBox: ['請先把時間移到看得見這個元素的位置。', 'Move the playhead to where this element is visible.', '요소가 보이는 시간으로 이동해 주세요.', '要素が表示される時間に移動してください。'],
};
export const tx = (k) => TX[k][uiLang()] || TX[k][1];

export const SHADOW = { on: true, angle: 45, dist: 1.2, blur: 1.5, opacity: 45, color: '#000000' };
// 兩邊一齊拉：主要打橫拉就連埋同一條橫邊嗰隻角，打直拉就連埋同一條直邊嗰隻，行相反方向
export const PAIR = { x: [1, 0, 3, 2], y: [3, 2, 1, 0] };
export function pairCorners(q, i, axis, d) {
  const j = PAIR[axis][i], o = axis === 'x' ? 0 : 1, to = [...q];
  to[i * 2 + o] += d; to[j * 2 + o] -= d;
  return to;
}
export const EDGES = { t: [0, 1], r: [1, 2], b: [2, 3], l: [3, 0] };
const r2 = (n) => Math.round(n * 100) / 100;
const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.011);

export const canPinLayer = (l) => Boolean(l && !['sfx', 'filter', 'caption'].includes(l.kind));

export function findTarget(p, t) {
  if (!t) return null;
  if (t.kind === 'layer') return (p.layers || []).find((l) => l.id === t.id) || null;
  const i = t.uid ? (p.clips || []).findIndex((c) => c.uid === t.uid) : t.idx;
  return p.clips?.[i] ? Object.assign({}, p.clips[i], { _idx: i }) : null;
}
export function timing(p, t, item) {
  if (t.kind === 'layer') return { at: Number(item.start) || 0, dur: Math.max(0.2, Number(item.duration) || 3) };
  const e = placement(p).find((v) => v.idx === item._idx);
  return { at: e?.at || 0, dur: e?.duration || Math.max(0.2, item.end - item.start) };
}
export const kfOf = (t, item) => (t.kind === 'layer' ? item.props?.keyframes : item.keyframes);
export const baseOf = (t, item) => (t.kind === 'layer' ? baseValuesForLayer(item) : baseValuesForClip(item));
export const isKeyed = (t, item) => Boolean(kfOf(t, item)?.enabled && kfOf(t, item).auto !== false);

// 換走目標嘅 pin／關鍵影格
export function withFields(proj, t, item, pin, kf) {
  const put = (o, keys) => { const n = { ...o, ...keys }; if (n.pin === undefined) delete n.pin; return n; };
  if (t.kind === 'layer') return { ...proj, layers: proj.layers.map((l) => (l.id === t.id ? put(l, { pin, ...(kf !== undefined ? { props: { ...(l.props || {}), keyframes: kf } } : {}) }) : l)) };
  return { ...proj, clips: proj.clips.map((c, i) => (i === item._idx ? put(c, { pin, ...(kf !== undefined ? { keyframes: kf } : {}) }) : c)) };
}

// 四隻角一改：開咗關鍵影格就喺播放頭記一格，否則改底層
export function applyQuad(proj, t, sec, q, extra = {}) {
  const it = findTarget(proj, t);
  if (!it?.pin) return proj;
  let cur = { ...normalizePin(it.pin), ...extra };
  if (!q || !isKeyed(t, it)) return withFields(proj, t, it, { ...cur, ...(q ? { q } : {}) });
  const { at, dur } = timing(proj, t, it);
  const kf = upsertKeyframeAt(kfOf(t, it), Math.max(0, Math.min(dur, sec - at)), { pin: q }, baseOf(t, it), dur);
  // 所有關鍵影格同一形狀時，舞台只睇底層四角，所以底層要跟住
  if (kf.points.every((pt) => pt.pin && same(pt.pin, q))) cur = { ...cur, q };
  return withFields(proj, t, it, cur, kf);
}

// 播放頭嗰刻嘅四隻角
export function liveQuad(p, t, item, sec) {
  const pin = normalizePin(item?.pin);
  if (!pin?.on) return null;
  if (!kfOf(t, item)?.enabled) return pin.q;
  const { at, dur } = timing(p, t, item), base = baseOf(t, item);
  const s = sampleKeyframes(normalizeKeyframeTrack(kfOf(t, item), base, dur), Math.max(0, Math.min(dur, sec - at)), base);
  return quadOk(s.pin) ? s.pin : pin.q;
}

export function isFlat(pin, kf) {
  if (!pin) return true;
  const flat = rectQuad(pin.src);
  return same(pin.q, flat) && !(pin.shadow?.on && pin.shadow.opacity) && (kf?.points || []).every((pt) => !pt.pin || same(pt.pin, flat));
}

// 整個平面平移；撞到數值上限就一齊停，唔好拉歪
export function moveQuadBy(q, dx, dy) {
  const clampD = (d, o) => { const v = q.filter((_, i) => i % 2 === o); return Math.max(PIN_MIN - Math.min(...v), Math.min(PIN_MAX - Math.max(...v), d)); };
  return moveQuad(q, clampD(dx, 0), clampD(dy, 1));
}

// 最後一個合法形狀：由 from 行向 to，撞到唔合法就停喺邊界
const margin = (q) => quadOk(q) && [0, 1, 2, 3].every((i) => {
  const a = i * 2, b = ((i + 1) % 4) * 2, c = ((i + 2) % 4) * 2;
  return (q[b] - q[a]) * (q[c + 1] - q[b + 1]) - (q[b + 1] - q[a + 1]) * (q[c] - q[b]) > 1;
});
export function lastValid(from, to) {
  const want = to.map((v) => r2(Math.max(PIN_MIN, Math.min(PIN_MAX, v))));
  if (margin(want)) return want;
  let lo = 0, hi = 1, best = from;
  for (let i = 0; i < 14; i++) {
    const k = (lo + hi) / 2, q = from.map((v, n) => r2(v + (want[n] - v) * k));
    if (margin(q)) { lo = k; best = q; } else hi = k;
  }
  return best;
}

function invert(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C;
  if (!det) return null;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((v) => v / det);
}
// 平面座標（未變形）同畫面座標互換；w、h 係舞台顯示像素
export function planeMap(src, q, w, h) {
  const m = quadMatrix(src, q, w, h), inv = m && invert(m);
  return inv ? { css: matrixCss(m), to: (x, y) => mapPoint(m, x, y), from: (x, y) => mapPoint(inv, x, y) } : null;
}
export function mapFor(p, t, item, sec, w, h) {
  const q = item && liveQuad(p, t, item, sec);
  return q ? planeMap(normalizePin(item.pin).src, q, w, h) : null;
}

// 暫時攤平所有平面量度，同一格入面即刻還原，畫面唔會見到
export function withFlat(doc, fn) {
  const planes = [...(doc?.querySelectorAll('[data-pin-plane]') || [])], was = planes.map((el) => el.style.transform);
  planes.forEach((el) => { el.style.transform = 'none'; });
  try { return fn(); } finally { planes.forEach((el, i) => { el.style.transform = was[i]; }); }
}

export const hostsOf = (doc, id) => [...(doc?.querySelectorAll('.ac-stage-layer') || [])].filter((el) => el.dataset.layerId === id);

// 拖緊嗰陣直接改預覽；景深效果有前後兩件，全部一齊改
export function paintPin(doc, t, item, pin, cw, ch) {
  if (t.kind === 'layer') hostsOf(doc, t.id).forEach((el) => previewPin(doc, el.dataset.scid, pin, cw, ch));
  else {
    previewPin(doc, `clip-${item._idx}`, pin, cw, ch);
    previewPin(doc, `pclip-${item._idx}`, { ...pin, shadow: undefined }, cw, ch);
  }
}

// 元素未變形時喺畫布上嘅外框（百分比）
export function measureSrc(doc, p, t, item, w, h) {
  return withFlat(doc, () => {
    let box = null;
    // 超出畫布嘅部分唔計入起始框，四隻角一開波就喺畫面內（完全喺外面就照原本）
    const inCanvas = ([x, y, bw, bh]) => { const x0 = Math.max(0, x), y0 = Math.max(0, y), cw = Math.min(w, x + bw) - x0, ch = Math.min(h, y + bh) - y0; return cw > 8 && ch > 8 ? [x0, y0, cw, ch] : [x, y, bw, bh]; };
    if (t.kind === 'layer') {
      const m = layerBoxesAt(doc, p, { width: w, height: h }).find((n) => n.id === t.id);
      if (m) box = m.isFullCanvas ? [0, 0, w, h] : inCanvas([m.x, m.y, m.r - m.x, m.b - m.y]);
    } else {
      // 裁剪過就由見到嗰部分開始拉
      const el = doc?.getElementById(`v-${item._idx}`), v = el && visibleBox(el);
      if (v && v.r - v.x > 4) box = inCanvas([v.x, v.y, v.r - v.x, v.b - v.y]);
    }
    if (!box || box[2] < 2 || box[3] < 2) return null;
    return [r2((box[0] / w) * 100), r2((box[1] / h) * 100), r2(Math.max(1, (box[2] / w) * 100)), r2(Math.max(1, (box[3] / h) * 100))];
  });
}

// 元素喺平面上面郁過：用同一個矩陣重算四角，令控制點返到元素身上，畫面唔變
export function refit(pin, src, kf) {
  if (!src || kf?.points?.some((pt) => pt.pin && !same(pt.pin, pin.q))) return pin;
  if (same(src, pin.src)) return pin;
  const m = quadMatrix(pin.src, pin.q, 100, 100), flat = rectQuad(src), q = [];
  if (!m) return pin;
  for (let i = 0; i < 8; i += 2) {
    if (m[6] * flat[i] + m[7] * flat[i + 1] + m[8] <= 0.05) return pin;
    const pt = mapPoint(m, flat[i], flat[i + 1]); q.push(r2(pt.x), r2(pt.y));
  }
  if (!margin(q) || q.some((v) => v <= PIN_MIN || v >= PIN_MAX) || kf?.enabled) return pin;
  return normalizePin({ ...pin, src, q }) || pin;
}

// 撳中判定：變形咗嘅元素，將指標反算返平面入面，喺攤平嘅版面度驗
export function hitPinned(doc, p, media, sec, x, y, rect, opts) {
  const pinned = [...(p.layers || []).map((l) => [`layer:${l.id}`, { kind: 'layer', id: l.id }, l]), ...(p.clips || []).map((c, i) => [`clip:${i}`, { kind: 'clip', idx: i }, Object.assign({}, c, { _idx: i })])]
    .filter(([, , item]) => item.pin?.on !== false && item.pin);
  const hits = hitTargetsAt(doc, p, media, sec, x, y, rect, opts);
  if (!pinned.length) return hits;
  const out = hits.filter((hit) => !pinned.some(([key]) => key === hit.key));
  for (const [key, t, item] of pinned) {
    const m = mapFor(p, t, item, sec, rect.width, rect.height);
    if (!m) { const hit = hits.find((h) => h.key === key); if (hit) out.push(hit); continue; }
    const at = m.from(x, y), hit = withFlat(doc, () => hitTargetsAt(doc, p, media, sec, at.x, at.y, rect, opts)).find((h) => h.key === key);
    if (!hit) continue;
    const b = hit.box, q = [[b.x, b.y], [b.r, b.y], [b.r, b.b], [b.x, b.b]].map(([u, v]) => m.to(u, v)), xs = q.map((v) => v.x), ys = q.map((v) => v.y);
    out.push({ ...hit, box: { x: Math.min(...xs), y: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) } });
  }
  return out.sort((a, b) => (b.hitPriority ?? 0) - (a.hitPriority ?? 0));
}

const CLIP_KEY = 'alter.pinPlane';
export const copyPlane = (pin, q) => { try { localStorage.setItem(CLIP_KEY, JSON.stringify({ src: pin.src, q, shadow: pin.shadow })); } catch {} };
export const readPlane = () => { try { const v = JSON.parse(localStorage.getItem(CLIP_KEY) || 'null'); return v && quadOk(v.q) ? v : null; } catch { return null; } };
// 貼上同一幅牆：用複製嗰個平面嘅透視，擺返呢個元素自己嘅位置；離晒畫面就直接用原本四角
export function quadOnPlane(plane, src) {
  const m = quadMatrix(plane.src, plane.q, 100, 100);
  if (!m) return plane.q;
  const flat = rectQuad(src), out = [];
  for (let i = 0; i < 8; i += 2) {
    const z = m[6] * flat[i] + m[7] * flat[i + 1] + m[8];
    if (z <= 0.05) return plane.q;
    const pt = mapPoint(m, flat[i], flat[i + 1]); out.push(r2(pt.x), r2(pt.y));
  }
  const cx = (out[0] + out[2] + out[4] + out[6]) / 4, cy = (out[1] + out[3] + out[5] + out[7]) / 4;
  return margin(out) && cx > 0 && cx < 100 && cy > 0 && cy < 100 ? out : plane.q;
}
