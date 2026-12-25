// 裁剪介面用嘅計算：展開成張原片、拉邊拉角、鎖比例、寫返片段或者關鍵影格。
import { cropPoint, normalizeCrop } from '../crop.mjs';
import { normalizeKeyframeTrack, sampleKeyframes, upsertKeyframeAt } from '../keyframes.mjs';
import { findTarget, timing, kfOf, baseOf, isKeyed } from './pin-kit.mjs';
import { uiLang } from './tr.mjs';

const TX = {
  crop: ['裁剪', 'Crop', '자르기', '切り抜き'],
  done: ['完成', 'Done', '완료', '完了'],
  cancel: ['取消', 'Cancel', '취소', 'キャンセル'],
  reset: ['顯示全部', 'Show all', '전체 표시', '全体を表示'],
  free: ['自由', 'Free', '자유', '自由'],
  ratio: ['裁剪比例', 'Crop ratio', '자르기 비율', '切り抜き比率'],
  hint: ['原片完整保留，隨時可以再展開。', 'Your original stays whole. Open it up again any time.', '원본은 그대로 남아 언제든 다시 펼칠 수 있습니다.', '元の素材はそのまま。いつでも広げ直せます。'],
  keyed: ['關鍵幀已開啟：改動會記錄在目前時間。', 'Keyframes are on: changes are saved at the current time.', '키프레임 켜짐: 현재 시간에 변화가 기록됩니다.', 'キーフレームがオン：現在の時間に記録します。'],
  keys: ['方向鍵微調，Enter 完成，Esc 取消。', 'Arrow keys nudge. Enter to finish, Esc to cancel.', '방향키로 미세 조정, Enter 완료, Esc 취소.', '矢印キーで微調整、Enter で完了、Esc で取消。'],
  l: ['左', 'Left', '왼쪽', '左'], t: ['上', 'Top', '위', '上'], r: ['右', 'Right', '오른쪽', '右'], b: ['下', 'Bottom', '아래', '下'],
  tl: ['左上角', 'Top left', '왼쪽 위', '左上'], tr: ['右上角', 'Top right', '오른쪽 위', '右上'], br: ['右下角', 'Bottom right', '오른쪽 아래', '右下'], bl: ['左下角', 'Bottom left', '왼쪽 아래', '左下'],
  move: ['移動裁剪範圍', 'Move the crop area', '자르기 영역 이동', '切り抜き範囲を移動'],
  device: ['裝置外框內的影片，請在「裝置」分頁調整取景。', 'For a clip inside a device frame, use the Device tab.', '기기 프레임 안의 영상은 기기 탭에서 조정하세요.', 'デバイス枠内の動画は「デバイス」タブで調整します。'],
};
export const cx = (k) => TX[k][uiLang()] || TX[k][1];
export const RATIOS = [['free', 0], ['1:1', 1], ['4:5', 4 / 5], ['9:16', 9 / 16], ['16:9', 16 / 9]];
export const HANDLES = ['tl', 't', 'tr', 'r', 'br', 'b', 'bl', 'l'];
const MIN = 0.03, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// 裁剪嗰陣，成張原片縮到畫布入面，四邊留少少位俾手指
export function viewBox(media, canvas, room = 0.9) {
  const w = media > canvas ? room : (room * media) / canvas, h = media > canvas ? (room * canvas) / media : room;
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}
export const viewCss = (i, clip, box) => `#seam-${i}{z-index:2147483000!important;background:#0b0d13!important;mix-blend-mode:normal!important;visibility:visible!important}#seam-${i} :is(#cam-${i},#clip-${i}-pin,#clip-${i}-mv){transform:none!important;filter:none!important;opacity:1!important}`
  + `#v-${i}{inset:auto!important;left:50%!important;top:50%!important;width:${(box.w * 100).toFixed(3)}%!important;height:${(box.h * 100).toFixed(3)}%!important;clip-path:none!important;opacity:1!important;border-radius:0!important;transform:translate(-50%,-50%)${clip.flipH ? ' scaleX(-1)' : ''}${clip.flipV ? ' scaleY(-1)' : ''}!important}`;

// 畫面上嘅長方形（0 至 1）同素材四邊百分比互換；反轉咗嘅片左右上下對調
const swap = (c, k) => [k?.flipH ? c[2] : c[0], k?.flipV ? c[3] : c[1], k?.flipH ? c[0] : c[2], k?.flipV ? c[1] : c[3]];
export const toRect = (crop, clip) => { const c = swap(cropPoint(crop) || [0, 0, 0, 0], clip); return { x0: c[0] / 100, y0: c[1] / 100, x1: 1 - c[2] / 100, y1: 1 - c[3] / 100 }; };
export const toCrop = (r, clip) => cropPoint(swap([r.x0 * 100, r.y0 * 100, (1 - r.x1) * 100, (1 - r.y1) * 100], clip));

// k＝鎖比例時，長方形闊除高（以素材嘅 0 至 1 計）；0 即係自由
export function dragRect(r0, key, x, y, k = 0) {
  const r = { ...r0 };
  if (key === 'move') { const dx = clamp(x, -r0.x0, 1 - r0.x1), dy = clamp(y, -r0.y0, 1 - r0.y1); return { x0: r0.x0 + dx, y0: r0.y0 + dy, x1: r0.x1 + dx, y1: r0.y1 + dy }; }
  const L = key.includes('l'), T = key.includes('t'), R = key.includes('r'), B = key.includes('b');
  if (L) r.x0 = clamp(x, 0, r0.x1 - MIN); if (R) r.x1 = clamp(x, r0.x0 + MIN, 1);
  if (T) r.y0 = clamp(y, 0, r0.y1 - MIN); if (B) r.y1 = clamp(y, r0.y0 + MIN, 1);
  if (!k) return r;
  const low = Math.max(MIN, MIN * k);
  if ((L || R) && (T || B)) {
    const ax = L ? r0.x1 : r0.x0, ay = T ? r0.y1 : r0.y0, w = clamp(Math.max(r.x1 - r.x0, (r.y1 - r.y0) * k), low, Math.min(L ? ax : 1 - ax, (T ? ay : 1 - ay) * k)), h = w / k;
    return { x0: L ? ax - w : ax, x1: L ? ax : ax + w, y0: T ? ay - h : ay, y1: T ? ay : ay + h };
  }
  if (L || R) { const c = (r0.y0 + r0.y1) / 2, w = clamp(r.x1 - r.x0, low, 2 * Math.min(c, 1 - c) * k), h = w / k; return { x0: L ? r0.x1 - w : r0.x0, x1: L ? r0.x1 : r0.x0 + w, y0: c - h / 2, y1: c + h / 2 }; }
  const c = (r0.x0 + r0.x1) / 2, w = clamp((r.y1 - r.y0) * k, low, 2 * Math.min(c, 1 - c)), h = w / k;
  return { x0: c - w / 2, x1: c + w / 2, y0: T ? r0.y1 - h : r0.y0, y1: T ? r0.y1 : r0.y0 + h };
}
export function fitRatio(r, k) {
  if (!k) return r;
  const x = (r.x0 + r.x1) / 2, y = (r.y0 + r.y1) / 2, w = Math.min(2 * Math.min(x, 1 - x), 2 * Math.min(y, 1 - y) * k), h = w / k;
  return { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 };
}

// 播放頭嗰刻嘅裁剪
export function liveCrop(p, t, clip, sec) {
  if (!kfOf(t, clip)?.enabled) return cropPoint(clip.crop) || [0, 0, 0, 0];
  const { at, dur } = timing(p, t, clip), base = baseOf(t, clip);
  return cropPoint(sampleKeyframes(normalizeKeyframeTrack(clip.keyframes, base, dur), clamp(sec - at, 0, dur), base).crop) || [0, 0, 0, 0];
}
export function applyCrop(proj, t, sec, crop) {
  const it = findTarget(proj, t); if (!it) return proj;
  const next = normalizeCrop(crop), strip = (kf) => (kf?.points?.some((q) => q.crop) ? { ...kf, points: kf.points.map(({ crop: _, ...q }) => q) } : kf);
  let base = next, kf = it.keyframes;
  if (isKeyed(t, it)) {
    const { at, dur } = timing(proj, t, it);
    kf = upsertKeyframeAt(kf, clamp(sec - at, 0, dur), { crop: cropPoint(crop) }, baseOf(t, it), dur);
    const same = kf.points.every((q) => JSON.stringify(q.crop) === JSON.stringify(kf.points[0].crop));
    if (same) kf = strip(kf); else base = normalizeCrop(it.crop);
  } else kf = strip(kf);
  return { ...proj, clips: proj.clips.map((c, i) => { if (i !== it._idx) return c; const n = { ...c, ...(kf ? { keyframes: kf } : {}) }; if (base) n.crop = base; else delete n.crop; return n; }) };
}
