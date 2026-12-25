// Direct manipulation on the preview: camera bubble, zoom focus, annotation boxes,
// arrow ends and click points. Positions follow the live zoom state at the playhead.
import React, { useMemo, useRef, useState } from 'react';
import { canvasSize } from '../model.mjs';
import { applySkUpdate, normalizeScreenKit, recordingPieces, tlToSrc, srcToTl } from '../screen-kit.mjs';
import { frameLayout, cameraLayout, zoomPlan, zoomSegments, zoomStateAt, zoomTarget } from '../screen-kit-runtime.mjs';
import { useSkSelection, skSelection } from './ScreenKitControls.jsx';
import { say } from './CardTools.jsx';

const pct = (v, total) => `${(v / total) * 100}%`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function ScreenKitStageOverlay({ p, timeSec = 0, ratios = {}, commit, lang = 0, active = true }) {
  const ui = useSkSelection();
  const root = useRef(null);
  const [drag, setDrag] = useState(null);
  const sk = useMemo(() => (p.screenKit ? normalizeScreenKit(p.screenKit) : null), [p.screenKit]);
  const pieces = useMemo(() => (sk ? recordingPieces({ ...p, screenKit: sk }) : []), [p, sk]);
  if (!sk || !sk.enabled || !sk.recordingId || !pieces.length || !active) return null;
  const [w, h] = canvasSize(p);
  const L = frameLayout(sk, w, h);
  const segs = zoomSegments(zoomPlan(sk, pieces), L);
  const zs = zoomStateAt(segs, timeSec);
  // recording-normalised (0..1) -> canvas px under the current zoom
  const toCanvas = (nx, ny) => [L.fx + L.px + zs.x + zs.scale * nx * L.pw, L.fy + L.py + zs.y + zs.scale * ny * L.ph];
  const fromCanvas = (cx, cy) => [(cx - L.fx - L.px - zs.x) / (zs.scale * L.pw), (cy - L.fy - L.py - zs.y) / (zs.scale * L.ph)];
  const srcT = tlToSrc(pieces, timeSec);
  const T = (...a) => say(lang, ...a);

  const pointToCanvas = (e) => {
    const r = root.current.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * h];
  };
  const begin = (e, kind, data) => {
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const [cx, cy] = pointToCanvas(e);
    setDrag({ kind, data, cx, cy, dx: 0, dy: 0, moved: false });
  };
  const move = (e) => {
    if (!drag) return;
    const [cx, cy] = pointToCanvas(e);
    setDrag((d) => ({ ...d, dx: cx - d.cx, dy: cy - d.cy, moved: d.moved || Math.hypot(cx - d.cx, cy - d.cy) > 2 }));
  };
  const end = () => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    if (!d.moved) return;
    const next = result(d);
    if (next) commit(applySkUpdate(p, next), true);
  };
  // Translate a drag into a screen-kit update.
  const result = (d) => {
    if (d.kind === 'cam') {
      const C = cameraLayout({ ...sk.camera, ratio: ratios[sk.camera.mediaId] || 16 / 9 }, w, h);
      const cx = clamp(C.cx + d.dx, C.bw / 2, w - C.bw / 2), cy = clamp(C.cy + d.dy, C.bh / 2, h - C.bh / 2);
      const m = (Math.min(w, h) * sk.camera.margin) / 100;
      // snap to a corner when released close to it
      const snapX = cx - C.bw / 2 < m * 2.2 ? 'l' : w - (cx + C.bw / 2) < m * 2.2 ? 'r' : '';
      const snapY = cy - C.bh / 2 < m * 2.2 ? 't' : h - (cy + C.bh / 2) < m * 2.2 ? 'b' : '';
      if (snapX && snapY) return { section: 'camera', patch: { corner: snapY + snapX } };
      return { section: 'camera', patch: { corner: 'custom', x: (cx / w) * 100, y: (cy / h) * 100 } };
    }
    const nd = [d.dx / (zs.scale * L.pw) * 100, d.dy / (zs.scale * L.ph) * 100];
    if (d.kind === 'zoom') {
      const z = d.data;
      // The marker shows the zoom target in unzoomed recording space.
      return { section: 'zooms', action: 'update', item: { id: z.id, x: clamp(z.x + (d.dx / (L.pw * zs.scale)) * 100, 0, 100), y: clamp(z.y + (d.dy / (L.ph * zs.scale)) * 100, 0, 100) } };
    }
    if (d.kind === 'click') return { section: 'clicks', action: 'update', item: { id: d.data.id, x: clamp(d.data.x + nd[0], 0, 100), y: clamp(d.data.y + nd[1], 0, 100) } };
    const a = d.data;
    if (d.kind === 'ann') return { section: 'annotations', action: 'update', item: { id: a.id, x: clamp(a.x + nd[0], 0, 100), y: clamp(a.y + nd[1], 0, 100), x2: clamp(a.x2 + nd[0], 0, 100), y2: clamp(a.y2 + nd[1], 0, 100) } };
    if (d.kind === 'ann-size') return { section: 'annotations', action: 'update', item: { id: a.id, w: clamp(a.w + nd[0], 2, 100), h: clamp(a.h + nd[1], 2, 100) } };
    if (d.kind === 'arrow-a') return { section: 'annotations', action: 'update', item: { id: a.id, x: clamp(a.x + nd[0], 0, 100), y: clamp(a.y + nd[1], 0, 100) } };
    if (d.kind === 'arrow-b') return { section: 'annotations', action: 'update', item: { id: a.id, x2: clamp(a.x2 + nd[0], 0, 100), y2: clamp(a.y2 + nd[1], 0, 100) } };
    return null;
  };
  const live = (kind, id) => drag && drag.kind === kind && (!id || drag.data?.id === id) ? drag : null;

  const handles = [];
  const renderHandles = () => null;
  // camera bubble
  if (sk.camera.enabled && sk.camera.mediaId) (() => {
    const C = cameraLayout({ ...sk.camera, ratio: ratios[sk.camera.mediaId] || 16 / 9 }, w, h);
    const d = live('cam');
    // Mirror the render: during a zoom the bubble shrinks (or hides) toward its corner.
    const zk = Math.max(0, Math.min(1, (zs.scale - 1) / 0.6));
    if (sk.camera.zoomBehavior === 'hide' && zk > 0.98 && !d) return renderHandles();
    const f = !d && sk.camera.zoomBehavior === 'shrink' ? 1 - 0.32 * zk : 1;
    const ox = sk.camera.corner === 'custom' ? 0.5 : sk.camera.corner.includes('l') ? 0 : 1, oy = sk.camera.corner === 'custom' ? 0.5 : sk.camera.corner.includes('t') ? 0 : 1;
    const left = clamp(C.left + (d?.dx || 0), 0, w - C.bw) + C.bw * (1 - f) * ox, top = clamp(C.top + (d?.dy || 0), 0, h - C.bh) + C.bh * (1 - f) * oy;
    C.bw *= f; C.bh *= f;
    handles.push(
      <button key="cam" type="button" className={`sk-ov-cam ${d ? 'is-dragging' : ''} ${ui.tab === 'camera' ? 'is-on' : ''}`} aria-label={T('拖曳人像鏡頭', 'Drag camera bubble', '카메라 버블 드래그', 'カメラをドラッグ')}
        style={{ left: pct(left, w), top: pct(top, h), width: pct(C.bw, w), height: pct(C.bh, h), borderRadius: C.radius === '50%' ? '50%' : `${(parseFloat(C.radius) / C.bw) * 100}% / ${(parseFloat(C.radius) / C.bh) * 100}%` }}
        onPointerDown={(e) => { skSelection.set({ tab: 'camera' }); begin(e, 'cam'); }} onPointerMove={move} onPointerUp={end} onPointerCancel={() => setDrag(null)} />
    );
    return null;
  })();
  // selected zoom: focus marker + target region (drawn in unzoomed frame coordinates)
  const z = sk.zooms.find((x) => x.id === ui.zoomId);
  if (z && ui.tab === 'zoom') {
    const d = live('zoom');
    const zx = clamp(z.x + ((d?.dx || 0) / (L.pw * zs.scale)) * 100, 0, 100), zy = clamp(z.y + ((d?.dy || 0) / (L.ph * zs.scale)) * 100, 0, 100);
    // Visible window after zooming: invert the clamped zoom target (same maths as the render).
    const tg = zoomTarget({ ...z, x: zx, y: zy }, L);
    const vw = L.fw / tg.scale, vh = L.fh / tg.scale;
    // pan-local u is visible when fx + px + tg.x + s*u lies inside the frame; drawn on the unzoomed canvas at fx + px + u.
    const rx = L.fx + L.px + (-L.px - tg.x) / tg.scale, ry = L.fy + L.py + (-L.py - tg.y) / tg.scale;
    const [cx, cy] = toCanvas(zx / 100, zy / 100);
    if (zs.scale < 1.02 || d) handles.push(<div key="zr" className="sk-ov-zoomrect" style={{ left: pct(rx, w), top: pct(ry, h), width: pct(vw, w), height: pct(vh, h) }} aria-hidden="true"><span>{z.scale}×</span></div>);
    handles.push(
      <button key="zf" type="button" className="sk-ov-focus" aria-label={T('拖曳放大焦點', 'Drag zoom focus', '줌 초점 드래그', 'ズーム焦点をドラッグ')} style={{ left: pct(cx, w), top: pct(cy, h) }}
        onPointerDown={(e) => begin(e, 'zoom', z)} onPointerMove={move} onPointerUp={end} onPointerCancel={() => setDrag(null)}><i /></button>
    );
  }
  // selected click point
  const ck = sk.clicks.find((x) => x.id === ui.clickId);
  if (ck && ui.tab === 'clicks') {
    const d = live('click');
    const [cx, cy] = toCanvas(ck.x / 100, ck.y / 100);
    handles.push(
      <button key="ck" type="button" className="sk-ov-dot" aria-label={T('拖曳點擊位置', 'Drag click point', '클릭 위치 드래그', 'クリック位置をドラッグ')} style={{ left: pct(cx + (d?.dx || 0), w), top: pct(cy + (d?.dy || 0), h), borderColor: ck.color }}
        onPointerDown={(e) => begin(e, 'click', ck)} onPointerMove={move} onPointerUp={end} onPointerCancel={() => setDrag(null)} />
    );
  }
  // selected annotation
  const an = sk.annotations.find((x) => x.id === ui.annId);
  if (an && ui.tab === 'notes') {
    const off = (k) => { const d = live(k); return d ? [d.dx, d.dy] : [0, 0]; };
    if (an.kind === 'arrow') {
      const [m0, m1] = off('ann');
      const [a0, a1] = off('arrow-a');
      const [b0, b1] = off('arrow-b');
      const [ax, ay] = toCanvas(an.x / 100, an.y / 100), [bx, by] = toCanvas(an.x2 / 100, an.y2 / 100);
      handles.push(
        <svg key="al" className="sk-ov-line" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
          <line x1={ax + m0 + a0} y1={ay + m1 + a1} x2={bx + m0 + b0} y2={by + m1 + b1} />
        </svg>,
        <button key="aa" type="button" className="sk-ov-dot is-small" aria-label={T('箭嘴起點', 'Arrow start', '화살표 시작', '矢印の始点')} style={{ left: pct(ax + m0 + a0, w), top: pct(ay + m1 + a1, h) }} onPointerDown={(e) => begin(e, 'arrow-a', an)} onPointerMove={move} onPointerUp={end} />,
        <button key="ab" type="button" className="sk-ov-dot is-small is-head" aria-label={T('箭嘴終點', 'Arrow end', '화살표 끝', '矢印の終点')} style={{ left: pct(bx + m0 + b0, w), top: pct(by + m1 + b1, h) }} onPointerDown={(e) => begin(e, 'arrow-b', an)} onPointerMove={move} onPointerUp={end} />,
        <button key="am" type="button" className="sk-ov-move" aria-label={T('移動箭嘴', 'Move arrow', '화살표 이동', '矢印を移動')} style={{ left: pct((ax + bx) / 2 + m0, w), top: pct((ay + by) / 2 + m1, h) }} onPointerDown={(e) => begin(e, 'ann', an)} onPointerMove={move} onPointerUp={end}><i /></button>
      );
    } else {
      const [m0, m1] = off('ann');
      const [s0, s1] = off('ann-size');
      const [x0, y0] = toCanvas(an.x / 100, an.y / 100);
      const bw = (an.w / 100) * L.pw * zs.scale + s0, bh = an.kind === 'text' ? Math.max(24, (an.fontSize / 100) * L.ph * zs.scale * 2.1) : (an.h / 100) * L.ph * zs.scale + s1;
      handles.push(
        <div key="ab" className="sk-ov-box" style={{ left: pct(x0 + m0, w), top: pct(y0 + m1, h), width: pct(Math.max(12, bw), w), height: pct(Math.max(12, bh), h) }}>
          <button type="button" className="sk-ov-box-move" aria-label={T('移動標示', 'Move annotation', '주석 이동', '注釈を移動')} onPointerDown={(e) => begin(e, 'ann', an)} onPointerMove={move} onPointerUp={end} />
          {an.kind !== 'text' && <button type="button" className="sk-ov-box-size" aria-label={T('調整大小', 'Resize', '크기 조절', 'サイズ変更')} onPointerDown={(e) => begin(e, 'ann-size', an)} onPointerMove={move} onPointerUp={end} />}
        </div>
      );
    }
  }
  if (!handles.length) return null;
  return <div ref={root} className="sk-overlay">{handles}</div>;
}

// Timeline time of a recording-source time, exported for the lane.
export const skSrcToTl = srcToTl;
