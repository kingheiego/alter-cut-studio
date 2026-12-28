// 畫布上嘅四角變形控制：四角、四邊、拖平面、透視格、放大鏡同完成列。
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icons } from './icons.jsx';
import { quadMatrix, mapPoint } from '../corner-pin.mjs';
import { canvasSize } from '../model.mjs';
import { lastValid, moveQuadBy, pairCorners, EDGES, tx, paintPin } from './pin-kit.mjs';

const CORNER = ['tl', 'tr', 'br', 'bl'];
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const indexesOf = (key) => (key === 'plane' ? [0, 1, 2, 3] : EDGES[key] || [CORNER.indexOf(key)]);
const shifted = (q0, key, dx, dy, from) => {
  if (key === 'plane') return moveQuadBy(q0, dx, dy);
  const at = indexesOf(key), to = q0.map((v, i) => (at.includes(i >> 1) ? v + (i % 2 ? dy : dx) : v));
  return lastValid(from, to);
};

const LOUPE = 124, ZOOM = 2.6;

// 手指旁邊嘅放大鏡：另一個靜音舞台，跟住同一個平面
function Loupe({ html, setup, sec, frame, at, size, quad, corner, shown, onDoc }) {
  const ref = useRef(null), [src] = useState(html), secRef = useRef(sec);
  secRef.current = sec;
  useEffect(() => { ref.current?.contentWindow?.__alterStage?.seek(sec); }, [sec]);
  let left = 0, top = 0;
  if (at) {
    const gap = 36, vw = window.innerWidth, vh = window.innerHeight;
    // 先放手指上面，唔夠位就放左右
    left = Math.max(6, Math.min(vw - LOUPE - 6, at.fx - LOUPE / 2)); top = at.fy - LOUPE - gap - 16;
    if (top < 6 || (at.py < top + LOUPE + 14 && at.py > top - 14 && at.px > left - 14 && at.px < left + LOUPE + 14)) {
      top = Math.max(6, Math.min(vh - LOUPE - 6, at.fy - LOUPE / 2));
      left = Math.min(at.fx, at.px) - LOUPE - gap;
      if (left < 6) left = Math.max(at.fx, at.px) + gap;
      left = Math.max(6, Math.min(vw - LOUPE - 6, left));
    }
  }
  const [cx, cy] = corner >= 0 && quad ? [(quad[corner * 2] / 100) * size.W, (quad[corner * 2 + 1] / 100) * size.H] : [0, 0];
  const lines = quad && corner >= 0 ? [1, 3].map((step) => { const j = (corner + step) % 4; return [(quad[j * 2] / 100) * size.W, (quad[j * 2 + 1] / 100) * size.H]; }) : [];
  const h = LOUPE / 2;
  return createPortal(
    <div className="ac-pin-loupe" data-pin-loupe="1" aria-hidden="true" style={{ left, top, width: LOUPE, height: LOUPE, visibility: shown && at ? 'visible' : 'hidden' }}>
      <iframe ref={ref} title="" tabIndex={-1} srcDoc={src} sandbox="allow-scripts allow-same-origin"
        style={{ width: frame.w, height: frame.h, transform: `translate(${h - cx * ZOOM}px, ${h - cy * ZOOM}px) scale(${ZOOM})` }}
        onLoad={(e) => { const win = e.currentTarget.contentWindow; setup?.(win); win?.__alterStage?.seek(secRef.current); onDoc(win?.document); }} />
      <svg width={LOUPE} height={LOUPE}>
        {lines.map(([x, y], i) => <line key={i} x1={h} y1={h} x2={h + (x - cx) * ZOOM} y2={h + (y - cy) * ZOOM} />)}
        <path d={`M${h - 9} ${h}H${h + 9}M${h} ${h - 9}V${h + 9}`} className="cross" />
      </svg>
    </div>,
    document.body,
  );
}

export function PinOverlay({ pinMode, surface, iframe, p, isMobile, loupe }) {
  const mode = useRef(pinMode);
  mode.current = pinMode;
  const [box, setBox] = useState(null), [dragQ, setDragQ] = useState(null), [grab, setGrab] = useState(null);
  const g = useRef(null), loupeDoc = useRef(null), keyMove = useRef(null), root = useRef(null);
  const [coarse] = useState(() => isMobile || window.matchMedia?.('(pointer: coarse)').matches);
  const quad = dragQ || pinMode.quad;
  const project = useRef(p);
  project.current = p;

  // 跟住舞台大細同可見範圍
  useLayoutEffect(() => {
    let raf, last = '';
    const loop = () => {
      const el = surface.current;
      if (el) {
        const o = el.getBoundingClientRect(), slot = el.closest('.ac-stage-canvas-slot')?.getBoundingClientRect() || o, vp = el.closest('.ac-stage-viewport');
        const next = { W: o.width, H: o.height, fw: iframe.current?.clientWidth || o.width, fh: iframe.current?.clientHeight || o.height, x0: slot.left - o.left, y0: slot.top - o.top, x1: slot.right - o.left, y1: slot.bottom - o.top, vp, side: false };
        // 工具列擺邊度只睇可用空間大細，唔睇舞台而家幾大，先唔會來回跳
        const v = vp?.getBoundingClientRect();
        if (v) next.side = v.width - (v.height - 40) * (o.width / Math.max(1, o.height)) >= 330;
        const bar = !isMobile && vp?.querySelector(':scope > .ac-pin-bar')?.getBoundingClientRect();
        if (bar && next.side) next.x1 = Math.min(next.x1, bar.left - o.left - 4);
        const key = JSON.stringify({ ...next, vp: Boolean(vp) });
        if (key !== last) { last = key; setBox(next); }
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);

  const paint = (q) => {
    const m = mode.current;
    m.paint(q);
    if (loupeDoc.current && m.item && m.pin) { const [cw, ch] = canvasSize(project.current); paintPin(loupeDoc.current, m.target, m.item, { ...m.pin, q: q || m.quad }, cw, ch); }
  };
  useEffect(() => { if (!g.current && quad) paint(quad); }, [pinMode.pin && JSON.stringify(pinMode.pin), pinMode.sec]);

  const finishDrag = (commit) => {
    const d = g.current;
    if (!d) return;
    g.current = null;
    d.off();
    setGrab(null); setDragQ(null);
    if (commit && d.moved) mode.current.setQuad(d.last);
    else if (d.moved) paint(d.q0);
  };

  // snap＝呢隻角直接跟指標（Ctrl 拖入模式嗰下，舞台大細同角點位置都可能唔同咗）
  const startDrag = (key, pointerId, x, y, touch, snap = false) => {
    const m = mode.current;
    if (g.current || !m.quad || !surface.current) return;
    const size = surface.current.getBoundingClientRect();
    const d = { key, id: pointerId, x, y, q0: m.quad, last: m.quad, moved: false, axis: '', touch };
    const move = (e) => {
      if (e.pointerId !== d.id) return;
      // 放手嗰下漏咗（例如 Ctrl 撳一下就放）：唔好冇撳住都跟住行
      if (e.pointerType === 'mouse' && !e.buttons) { finishDrag(true); return; }
      e.preventDefault();
      let px = e.clientX - d.x, py = e.clientY - d.y;
      if (!d.moved && Math.hypot(px, py) < 2) return;
      d.moved = true;
      const r = surface.current.getBoundingClientRect();
      if (snap) { const i = CORNER.indexOf(d.key); px = e.clientX - r.left - (d.q0[i * 2] / 100) * r.width; py = e.clientY - r.top - (d.q0[i * 2 + 1] / 100) * r.height; }
      const corner = CORNER.indexOf(d.key), both = corner >= 0 && e.shiftKey !== Boolean(mode.current.pair);
      // 按住 Shift（或者開咗掣）：兩隻角對稱咁拉；每次都由起點計，中途按放都唔會留低誤差
      if (both || (corner < 0 && e.shiftKey)) d.axis ||= Math.abs(px) > Math.abs(py) ? 'x' : 'y'; else d.axis = '';
      if (corner < 0 && d.axis) { if (d.axis === 'x') py = 0; else px = 0; }
      const dx = (px / r.width) * 100, dy = (py / r.height) * 100;
      d.last = both ? lastValid(d.q0, pairCorners(d.q0, corner, d.axis, d.axis === 'x' ? dx : dy)) : shifted(d.q0, d.key, dx, dy, d.last);
      setDragQ(d.last);
      paint(d.last);
      place(e.clientX, e.clientY, d.last, r);
    };
    const place = (fx, fy, q, r) => {
      const at = indexesOf(d.key);
      if (at.length > 2) return;
      // 拉邊就放大第一隻角
      const i = at[0];
      setGrab({ corner: i, touch: d.touch, at: { fx, fy, px: r.left + (q[i * 2] / 100) * r.width, py: r.top + (q[i * 2 + 1] / 100) * r.height } });
    };
    const up = (e) => { if (e.pointerId === d.id) finishDrag(e.type === 'pointerup'); };
    d.off = () => { window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); };
    window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
    g.current = d;
    place(x, y, m.quad, size);
  };

  const down = (e, key) => {
    if (e.button !== 0) return;
    e.stopPropagation(); e.preventDefault();
    if (key !== 'plane') e.currentTarget.focus({ preventScroll: true });
    startDrag(key, e.pointerId, e.clientX, e.clientY, e.pointerType === 'touch');
  };

  // Ctrl／Cmd 拖普通角點：入模式即刻接住同一下拖動
  useEffect(() => {
    const d = pinMode.session?.drag;
    if (!d || !quad) return;
    pinMode.session.drag = null;
    startDrag(d.corner, d.pointerId, d.x, d.y, d.touch, true);
  }, [Boolean(quad)]);
  useEffect(() => () => g.current?.off(), []);
  // 焦點放喺左上角：方向鍵同 Enter 即刻用得
  useEffect(() => { if (box && quad && !coarse) root.current?.querySelector('[data-pin-key="tl"]')?.focus({ preventScroll: true }); }, [Boolean(box && quad)]);

  // 鍵盤：方向鍵微調焦點角點，Enter 完成，Esc 還原
  useEffect(() => {
    const flush = () => {
      const k = keyMove.current;
      if (!k) return;
      keyMove.current = null; setDragQ(null); mode.current.setQuad(k.q);
    };
    const down = (e) => {
      const el = e.target, typing = el.closest?.('input,textarea,select,[contenteditable="true"]');
      if (document.querySelector('dialog[open]') || el.closest?.('[role="dialog"]')) return;
      if (e.key === 'Escape') {
        e.preventDefault(); e.stopImmediatePropagation();
        if (typing) { el.blur(); return; }
        keyMove.current = null; finishDrag(false); mode.current.cancel();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey) return;
      // 變形途中唔好一下 Delete 就刪咗成個圖層
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); return; }
      const key = el.closest?.('[data-pin-key]')?.dataset.pinKey;
      if (e.key === 'Enter') {
        if (!key && el.closest?.('button,a,[role="button"]')) return;
        e.preventDefault(); e.stopImmediatePropagation(); flush(); mode.current.done();
        return;
      }
      const dir = ARROWS[e.key];
      if (!dir || !key || !mode.current.quad) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const from = keyMove.current?.key === key ? keyMove.current.q : mode.current.quad, step = e.shiftKey ? 2 : 0.2;
      const q = shifted(from, key, dir[0] * step, dir[1] * step, from);
      keyMove.current = { key, q };
      setDragQ(q); paint(q);
    };
    const up = (e) => { if (ARROWS[e.key]) flush(); };
    window.addEventListener('keydown', down, true); window.addEventListener('keyup', up, true); window.addEventListener('blur', flush);
    return () => { window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up, true); window.removeEventListener('blur', flush); };
  }, []);

  if (!box || !quad) return null;
  const { W, H, x0, y0, x1, y1 } = box;
  const P = [0, 1, 2, 3].map((i) => [(quad[i * 2] / 100) * W, (quad[i * 2 + 1] / 100) * H]);
  const mid = [(P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4];
  const size = coarse ? 44 : 28, pad = size / 2;
  const keep = ([x, y]) => [Math.max(x0 + pad, Math.min(x1 - pad, x)), Math.max(y0 + pad, Math.min(y1 - pad, y))];
  // 平面太細時把控制點向外推，避免互相遮住
  const small = P.some((a, i) => Math.hypot(a[0] - P[(i + 1) % 4][0], a[1] - P[(i + 1) % 4][1]) < size + 6);
  const corners = P.map(([x, y]) => {
    if (!small) return keep([x, y]);
    const dx = x - mid[0], dy = y - mid[1], n = Math.hypot(dx, dy) || 1;
    return keep([x + (dx / n) * size * 0.8, y + (dy / n) * size * 0.8]);
  });
  const edges = Object.entries(EDGES).map(([key, [a, b]]) => {
    const long = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), at = keep([(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2]);
    const clear = corners.every((c) => Math.hypot(c[0] - at[0], c[1] - at[1]) >= size * 0.95);
    return { key, at, show: clear && long > size, turn: (Math.atan2(P[b][1] - P[a][1], P[b][0] - P[a][0]) * 180) / Math.PI };
  });
  const m = quadMatrix([0, 0, 100, 100], quad, W, H);
  const line = (a, b) => `M${a.x - x0} ${a.y - y0}L${b.x - x0} ${b.y - y0}`;
  const grid = m ? [0.25, 0.5, 0.75].map((k) => line(mapPoint(m, k * W, 0), mapPoint(m, k * W, H)) + line(mapPoint(m, 0, k * H), mapPoint(m, W, k * H))).join('') : '';
  const outline = `M${P.map(([x, y]) => `${x - x0} ${y - y0}`).join('L')}Z`;

  const bar = (
    <div className={`ac-pin-bar ${box.side ? 'is-side' : 'is-bottom'}`} role="toolbar" aria-label={tx('distort')} onPointerDown={(e) => e.stopPropagation()}>
      <button type="button" className="ac-pin-btn is-main" onClick={pinMode.done}><Icons.Check size={14} /><span>{tx('done')}</span></button>
      <button type="button" className="ac-pin-btn" onClick={pinMode.cancel}><Icons.Close size={14} /><span>{tx('cancel')}</span></button>
      <button type="button" className="ac-pin-btn" onClick={pinMode.reset}><Icons.RotateCcw size={14} /><span>{tx('reset')}</span></button>
      <button type="button" className="ac-pin-btn" onClick={pinMode.copy}><Icons.Copy size={14} /><span>{tx('copy')}</span></button>
      <button type="button" className="ac-pin-btn" disabled={!pinMode.canPaste()} onClick={pinMode.paste}><Icons.Paste size={14} /><span>{tx('paste')}</span></button>
    </div>
  );

  return (
    <div ref={root} className="ac-pin-layer" data-pin-mode="1" onContextMenu={(e) => e.preventDefault()} onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
      <svg className="ac-pin-svg" style={{ left: x0, top: y0, width: Math.floor(x1 - x0), height: Math.floor(y1 - y0) }}>
        <path className="plane" data-pin-key="plane" d={outline} onPointerDown={(e) => down(e, 'plane')}><title>{tx('plane')}</title></path>
        <path className="grid-under" d={grid} /><path className="grid" d={grid} />
        <path className="edge-under" d={outline} /><path className="edge" d={outline} />
        {P.map(([x, y], i) => (Math.hypot(x - corners[i][0], y - corners[i][1]) > 3 ? <path key={i} className="leader" d={`M${x - x0} ${y - y0}L${corners[i][0] - x0} ${corners[i][1] - y0}`} /> : null))}
      </svg>
      {edges.map((e) => e.show && (
        <button key={e.key} type="button" data-pin-key={e.key} className="ac-pin-handle is-edge" aria-label={tx(e.key)} style={{ left: e.at[0], top: e.at[1], width: size, height: size }} onPointerDown={(ev) => down(ev, e.key)}>
          <i style={{ transform: `rotate(${e.turn}deg)` }} />
        </button>
      ))}
      {corners.map(([x, y], i) => (
        <button key={CORNER[i]} type="button" data-pin-key={CORNER[i]} className="ac-pin-handle" aria-label={tx(CORNER[i])} title={tx('keys')} style={{ left: x, top: y, width: size, height: size }} onPointerDown={(e) => down(e, CORNER[i])}><i /></button>
      ))}
      {!isMobile && (box.vp ? createPortal(bar, box.vp) : bar)}
      {coarse && loupe && box.fw > 0 && (
        <Loupe {...loupe} sec={pinMode.sec} frame={{ w: box.fw, h: box.fh }} size={{ W, H }} quad={quad} corner={grab?.corner ?? -1} at={grab?.at} shown={Boolean(grab?.touch)} onDoc={(doc) => { loupeDoc.current = doc; paint(g.current?.last || mode.current.quad); }} />
      )}
    </div>
  );
}
