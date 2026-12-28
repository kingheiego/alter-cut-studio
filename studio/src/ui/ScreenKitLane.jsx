// Timeline lane for the screen-recording toolkit: zoom regions (drag to move,
// drag edges to trim), speed segments and click markers.
import React, { useMemo, useState } from 'react';
import { applySkUpdate, normalizeScreenKit, recordingPieces, srcToTl, tlToSrc, spanToTl } from '../screen-kit.mjs';
import { useSkSelection, skSelection } from './ScreenKitControls.jsx';

export const SK_LANE_HEIGHT = 40;
export const hasScreenKitLane = (p) => !!(p?.screenKit?.enabled && p.screenKit.recordingId && p.clips?.some((c) => c.id === p.screenKit.recordingId));

export function ScreenKitLane({ p, pxPerSec, commit, onSeek, isMobile }) {
  const ui = useSkSelection();
  const [drag, setDrag] = useState(null);
  const sk = useMemo(() => normalizeScreenKit(p.screenKit), [p.screenKit]);
  const pieces = useMemo(() => recordingPieces({ ...p, screenKit: sk }), [p, sk]);
  if (!pieces.length) return null;

  const start = (e, z, mode) => {
    e.stopPropagation();
    e.preventDefault();
    skSelection.set({ tab: 'zoom', zoomId: z.id });
    const span = spanToTl(pieces, z.start, z.end);
    if (!span) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag({ id: z.id, mode, x0: e.clientX, a: span[0], b: span[1], dt: 0, moved: false });
  };
  const move = (e) => drag && setDrag((d) => ({ ...d, dt: (e.clientX - d.x0) / pxPerSec, moved: d.moved || Math.abs(e.clientX - d.x0) > 3 }));
  const end = () => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    if (!d.moved) { onSeek?.(d.a + 0.05); return; }
    const [a, b] = span(d);
    const s0 = tlToSrc(pieces, Math.max(0, a)), s1 = tlToSrc(pieces, Math.max(0, b - 0.001));
    if (s0 === null || s1 === null || s1 - s0 < 0.3) return;
    commit(applySkUpdate(p, { section: 'zooms', action: 'update', item: { id: d.id, start: s0, end: s1 } }), true);
  };
  const span = (d) => {
    if (d.mode === 'move') return [d.a + d.dt, d.b + d.dt];
    if (d.mode === 'l') return [Math.min(d.b - 0.3, d.a + d.dt), d.b];
    return [d.a, Math.max(d.a + 0.3, d.b + d.dt)];
  };

  return (
    <div className="sk-lane" style={{ height: SK_LANE_HEIGHT }}>
      {sk.speeds.map((s) => {
        const sp = spanToTl(pieces, s.start, s.end);
        if (!sp) return null;
        return (
          <button key={s.id} type="button" className={`sk-lane-speed ${s.rate > 1 ? 'is-fast' : 'is-slow'} ${ui.speedId === s.id ? 'is-on' : ''}`} style={{ left: sp[0] * pxPerSec, width: Math.max(10, (sp[1] - sp[0]) * pxPerSec) }}
            onPointerDown={(e) => e.stopPropagation()} onClick={() => { skSelection.set({ tab: 'speed', speedId: s.id }); onSeek?.(sp[0]); }}>
            {s.rate}×
          </button>
        );
      })}
      {sk.zooms.map((z) => {
        const sp0 = spanToTl(pieces, z.start, z.end);
        if (!sp0) return null;
        const sp = drag?.id === z.id ? span(drag) : sp0;
        const width = Math.max(18, (sp[1] - sp[0]) * pxPerSec);
        const ein = Math.min(width / 2, z.easeIn * pxPerSec), eout = Math.min(width / 2, z.easeOut * pxPerSec);
        return (
          <div key={z.id} role="button" tabIndex={0} aria-label={`${z.scale}x ${z.start.toFixed(1)}s`} className={`sk-lane-zoom ${ui.zoomId === z.id ? 'is-on' : ''} ${drag?.id === z.id ? 'is-dragging' : ''}`}
            style={{ left: sp[0] * pxPerSec, width, '--ein': `${ein}px`, '--eout': `${eout}px` }}
            onPointerDown={(e) => start(e, z, 'move')} onPointerMove={move} onPointerUp={end} onPointerCancel={() => setDrag(null)}
            onKeyDown={(e) => { if (e.key === 'Delete' || e.key === 'Backspace') commit(applySkUpdate(p, { section: 'zooms', action: 'remove', id: z.id }), true); }}>
            <i className="sk-lane-edge is-l" onPointerDown={(e) => start(e, z, 'l')} onPointerMove={move} onPointerUp={end} />
            <span>{z.scale}×{z.tilt !== 'flat' ? ' · 3D' : ''}</span>
            <i className="sk-lane-edge is-r" onPointerDown={(e) => start(e, z, 'r')} onPointerMove={move} onPointerUp={end} />
          </div>
        );
      })}
      {sk.clicks.map((c) => {
        const t = srcToTl(pieces, c.t);
        if (t === null) return null;
        return <button key={c.id} type="button" className={`sk-lane-click ${ui.clickId === c.id ? 'is-on' : ''}`} style={{ left: t * pxPerSec, background: c.color }} aria-label={`click ${t.toFixed(1)}s`}
          onPointerDown={(e) => e.stopPropagation()} onClick={() => { skSelection.set({ tab: 'clicks', clickId: c.id }); onSeek?.(t + 0.08); }} />;
      })}
    </div>
  );
}
