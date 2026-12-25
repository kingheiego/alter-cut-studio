// 畫布上嘅裁剪：成張原片展開，框外變暗，八個控制點，拖框內移動範圍。完成先套用。
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icons } from './icons.jsx';
import { cx, dragRect, HANDLES, RATIOS, viewBox, viewCss } from './crop-kit.mjs';

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const startOf = (r, key) => (key === 'move' ? [0, 0] : [key.includes('l') ? r.x0 : r.x1, key.includes('t') ? r.y0 : r.y1]);

export function CropRatios({ cropMode }) {
  return (
    <div className="ac-crop-ratios" role="group" aria-label={cx('ratio')}>
      {RATIOS.map(([id, k]) => (
        <button key={id} type="button" className="ac-crop-ratio" data-crop-ratio={id} aria-pressed={cropMode.session?.ratio === id} onClick={() => cropMode.setRatio(id)}>
          {k ? <i aria-hidden="true" style={{ aspectRatio: String(k), [k >= 1 ? 'width' : 'height']: 13 }} /> : <i aria-hidden="true" className="is-free" />}
          <span>{k ? id : cx('free')}</span>
        </button>
      ))}
    </div>
  );
}

export function CropOverlay({ cropMode, surface, iframe, canvasAspect, isMobile }) {
  const mode = useRef(cropMode); mode.current = cropMode;
  const [size, setSize] = useState(null), g = useRef(null), root = useRef(null);
  const [coarse] = useState(() => isMobile || window.matchMedia?.('(pointer: coarse)').matches);
  const { session, clip, index } = cropMode, view = session ? viewBox(session.aspect, canvasAspect) : null;
  const css = clip && view ? viewCss(index, clip, view) : '';
  const want = useRef(css); want.current = css;

  // 舞台可能重建，所以每格確認展開用嘅樣式仲喺度；離開模式即刻拎走
  useLayoutEffect(() => {
    let raf, last = '';
    const loop = () => {
      const doc = iframe.current?.contentDocument;
      if (doc?.head) { let el = doc.getElementById('ac-crop-view'); if (!el) { el = doc.createElement('style'); el.id = 'ac-crop-view'; doc.head.append(el); } if (el.textContent !== want.current) el.textContent = want.current; }
      const r = surface.current?.getBoundingClientRect();
      if (r) { const next = { W: r.width, H: r.height, vp: surface.current.closest('.ac-stage-viewport') }, key = `${r.width}|${r.height}`; if (key !== last) { last = key; setSize(next); } }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); g.current?.off(); iframe.current?.contentDocument?.getElementById('ac-crop-view')?.remove(); };
  }, []);

  const down = (e, key) => {
    if (e.button !== 0 || g.current) return;
    e.preventDefault(); e.stopPropagation();
    if (key !== 'move') e.currentTarget.focus({ preventScroll: true });
    const s = mode.current.session, r = surface.current.getBoundingClientRect(), box = viewBox(s.aspect, canvasAspect), r0 = s.rect, [sx, sy] = startOf(r0, key), d = { id: e.pointerId, moved: false };
    const move = (v) => {
      if (v.pointerId !== d.id) return;
      if (v.pointerType === 'mouse' && !v.buttons) { end(v, true); return; }
      const dx = (v.clientX - e.clientX) / (box.w * r.width), dy = (v.clientY - e.clientY) / (box.h * r.height);
      if (!d.moved && Math.hypot(v.clientX - e.clientX, v.clientY - e.clientY) < 2) return;
      const k = key === 'move' ? 0 : mode.current.unit(mode.current.session.ratio) || (v.shiftKey ? (r0.x1 - r0.x0) / (r0.y1 - r0.y0) : 0);
      mode.current.setRect(dragRect(r0, key, sx + dx, sy + dy, k), !d.moved); d.moved = true;
    };
    const end = (v, keep) => { if (v.pointerId !== d.id) return; d.off(); g.current = null; if (!keep && d.moved) mode.current.back(); };
    const up = (v) => end(v, true), lost = (v) => end(v, false);
    d.off = () => { window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', lost, true); };
    window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', lost, true);
    g.current = d;
  };

  useEffect(() => {
    const key = (e) => {
      const el = e.target;
      if (document.querySelector('dialog[open]') || el.closest?.('[role="dialog"]') || el.closest?.('input,textarea,select,[contenteditable="true"]')) return;
      const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      if (e.key === 'Escape') { stop(); mode.current.cancel(); return; }
      // 復原只退返裁剪入面嘅一步
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { stop(); if (!e.shiftKey) mode.current.back(); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { stop(); return; }
      const on = el.closest?.('[data-crop-key]')?.dataset.cropKey;
      if (e.key === 'Enter') { if (!on && el.closest?.('button,a,[role="button"]')) return; stop(); mode.current.done(); return; }
      const dir = ARROWS[e.key], s = mode.current.session;
      if (!dir || !on || !s || e.metaKey || e.ctrlKey) return;
      stop(); const step = e.shiftKey ? 0.02 : 0.002, [sx, sy] = startOf(s.rect, on);
      mode.current.setRect(dragRect(s.rect, on, sx + dir[0] * step, sy + dir[1] * step, mode.current.unit(s.ratio)));
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);
  useEffect(() => { if (size && !coarse) root.current?.querySelector('[data-crop-key="tl"]')?.focus({ preventScroll: true }); }, [Boolean(size)]);

  if (!size || !session || !clip) return null;
  const { W, H } = size, { rect: r } = session, X = (v) => (view.x + v * view.w) * W, Y = (v) => (view.y + v * view.h) * H, x0 = X(r.x0), x1 = X(r.x1), y0 = Y(r.y0), y1 = Y(r.y1), hit = coarse ? 44 : 26;
  const at = (k) => [k.includes('l') ? x0 : k.includes('r') ? x1 : (x0 + x1) / 2, k.includes('t') ? y0 : k.includes('b') ? y1 : (y0 + y1) / 2];
  const thirds = [1, 2].map((n) => `M${x0 + ((x1 - x0) * n) / 3} ${y0}V${y1}M${x0} ${y0 + ((y1 - y0) * n) / 3}H${x1}`).join('');
  const shown = HANDLES.filter((k) => k.length === 2 || (k === 't' || k === 'b' ? x1 - x0 > hit * 2.2 : y1 - y0 > hit * 2.2));
  const bar = (
    <div className="ac-pin-bar ac-crop-bar is-bottom" role="toolbar" aria-label={cx('crop')} onPointerDown={(e) => e.stopPropagation()}>
      <CropRatios cropMode={cropMode} />
      <button type="button" className="ac-pin-btn is-icon" data-crop-act="reset" aria-label={cx('reset')} title={cx('reset')} onClick={cropMode.reset}><Icons.Maximize2 size={14} /></button>
      <button type="button" className="ac-pin-btn" data-crop-act="cancel" onClick={cropMode.cancel}>{cx('cancel')}</button>
      <button type="button" className="ac-pin-btn is-main" data-crop-act="done" onClick={cropMode.done}>{cx('done')}</button>
    </div>
  );
  return (
    <div ref={root} className="ac-pin-layer ac-crop-layer" data-pin-mode="1" data-crop-mode="1" onContextMenu={(e) => e.preventDefault()} onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
      <svg width={W} height={H} aria-hidden="true">
        <path className="shade" fillRule="evenodd" d={`M0 0H${W}V${H}H0ZM${x0} ${y0}V${y1}H${x1}V${y0}Z`} />
        <path className="thirds" d={thirds} />
        <rect className="frame" x={x0} y={y0} width={x1 - x0} height={y1 - y0} />
      </svg>
      <div className="ac-crop-move" data-crop-key="move" tabIndex={0} role="group" aria-label={cx('move')} style={{ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }} onPointerDown={(e) => down(e, 'move')} />
      {shown.map((k) => { const [x, y] = at(k); return <button key={k} type="button" className={`ac-crop-handle is-${k}`} data-crop-key={k} aria-label={cx(k)} title={cx('keys')} style={{ left: x, top: y, width: hit, height: hit }} onPointerDown={(e) => down(e, k)}><i /></button>; })}
      {!isMobile && (size.vp ? createPortal(bar, size.vp) : bar)}
    </div>
  );
}

export function CropButton({ cropMode, idx, cropped, disabled = false }) {
  return (
    <button type="button" className="ac-secondary-btn sm" data-crop-open="panel" aria-pressed={cropped} disabled={disabled} onClick={() => cropMode.open(idx)}><Icons.Crop size={14} /><span>{cx('crop')}</span></button>
  );
}
export function CropPanel({ cropMode }) {
  return <div className="ac-pin-panel" data-crop-panel="1"><p className="ac-pin-hint">{cx('hint')}</p>{cropMode.keyed && <p className="ac-pin-hint is-key"><Icons.DiamondFilled size={11} /> {cx('keyed')}</p>}</div>;
}
export function CropDock({ cropMode }) {
  return (
    <section className="ac-pin-dock ac-crop-dock" aria-label={cx('crop')}>
      <p className="ac-pin-hint">{cropMode.keyed ? cx('keyed') : cx('hint')}</p>
      <CropRatios cropMode={cropMode} />
      <div className="ac-pin-dock-main">
        <button type="button" className="ac-pin-btn is-icon" data-crop-act="reset" aria-label={cx('reset')} title={cx('reset')} onClick={cropMode.reset}><Icons.Maximize2 size={18} /></button>
        <button type="button" className="ac-pin-btn" data-crop-act="cancel" onClick={cropMode.cancel}>{cx('cancel')}</button>
        <button type="button" className="ac-pin-btn is-main" data-crop-act="done" onClick={cropMode.done}>{cx('done')}</button>
      </div>
    </section>
  );
}
