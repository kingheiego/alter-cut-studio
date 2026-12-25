// Live AI theatre entry: one hook for editor.jsx plus the components it renders.
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { useLT, setCtx, setLive, setUi, ltApi, getLT } from './LiveTheatreStore.mjs';
import { tx } from './LiveTheatreText.mjs';
import { Icons } from './icons.jsx';
import { liveIsVisible } from './LiveTheatrePanel.jsx';
export { LiveTheatrePanel, RightDockSwitch, liveIsVisible } from './LiveTheatrePanel.jsx';
export { LiveTheatreLayer, bindLiveTheatreEvents } from './LiveTheatreLayer.jsx';
export { LiveTimelineOverlay } from './LiveTheatreTimeline.jsx';

/**
 * Keeps the theatre store in sync with the editor and returns
 * { previewP, spectate } — previewP is the original project while "Original" is selected.
 */
export function useLiveTheatre({ pid, lang, zoom, isMobile, media, fps, onSeekFrame, onNotice }) {
  const { ui, live } = useLT();
  useEffect(() => {
    setCtx({ pid, lang, zoom, isMobile, media, fps, onSeekFrame, onNotice });
  });
  useEffect(() => {
    setLive(null);
    setUi({ cardQ: '', before: false, beforeP: null });
    if (!pid) return;
    ltApi(`state?projectId=${encodeURIComponent(pid)}`)
      .then((d) => { if (getLT().ctx.pid === pid) setLive(d.status === 'none' ? null : d); })
      .catch(() => {});
  }, [pid]);
  // Reduced motion turns the connector theatre off automatically.
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const sync = () => { if (mq.matches) setUi({ wires: false }); };
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);
  return { previewP: ui.before && live ? ui.beforeP : null, spectate: !!ui.spectate, visible: liveIsVisible(live) };
}

/** Thin bar shown on the stage while previewing the original. */
export function LiveBeforeBar({ lang }) {
  const { ui, ctx } = useLT();
  const [left, setLeft] = useState(null);
  useLayoutEffect(() => {
    if (!ui.before || ctx.isMobile) return undefined;
    const place = () => {
      const r = document.querySelector('.ac-stage-area')?.getBoundingClientRect();
      setLeft(r && r.width ? { left: r.left + r.width / 2, top: r.top + 12 } : null);
    };
    place();
    addEventListener('resize', place);
    return () => removeEventListener('resize', place);
  }, [ui.before, ctx.isMobile]);
  if (!ui.before) return null;
  return (
    <div className="lt-before-bar" role="status" data-lt-beforebar style={left || undefined}>
      <Icons.Compare size={12} />
      <span>{tx(lang, 'previewOriginal')}</span>
      <button type="button" onClick={() => setUi({ before: false })}>{tx(lang, 'edited')}</button>
    </div>
  );
}
