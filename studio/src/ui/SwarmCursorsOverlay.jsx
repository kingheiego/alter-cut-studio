import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLT, reducedMotion } from './LiveTheatreStore.mjs';
import { teachIsRunning } from './AgentTeachReplay.jsx';
import { T } from './tr.mjs';

const DEFAULT_CURSOR_FILL = '#6366f1';

function isVisibleRect(r) {
  return Boolean(
    r &&
      r.width > 4 &&
      r.height > 4 &&
      r.bottom > 0 &&
      r.top < window.innerHeight &&
      r.right > 0 &&
      r.left < window.innerWidth
  );
}

function getTimelineMetrics(zoom = 1) {
  const bodyEl = document.querySelector('.ac-timeline .ac-tl-body');
  const body = bodyEl?.getBoundingClientRect() || null;
  if (!isVisibleRect(body)) return null;
  const head = document.querySelector('.ac-timeline .ac-tl-headers');
  const ruler = document.querySelector('.ac-timeline .ac-tl-ruler');
  const pps = Number(document.querySelector('.ac-tl-lane[data-pps]')?.dataset.pps) || Number(document.querySelector('.lt-tl-overlay')?.dataset.ltPps) || 104 * (zoom || 1);
  const minX = body.left + (head?.getBoundingClientRect().width || 0) + 8;
  const maxX = Math.min(body.right, window.innerWidth) - 20;
  const minY = Math.max(body.top, ruler?.getBoundingClientRect().bottom || body.top, 4);
  const maxY = Math.min(body.bottom, window.innerHeight) - 4;
  return { bodyEl, body, pps, minX, maxX, minY, maxY };
}

function findTimelineElement(action, track) {
  const tlKeys = [];
  if (action.focusLayerId) {
    tlKeys.push(`layer:${action.focusLayerId}`);
    if (action.componentId) tlKeys.push(`group:${action.componentId}`);
  }
  if (action.focusCueId) tlKeys.push(`cue:${action.focusCueId}`);
  if (Number.isInteger(action.focusClipIndex)) tlKeys.push(`clip:${action.focusClipIndex}`);
  for (const key of tlKeys) {
    try {
      const el = document.querySelector(`[data-tl-key="${CSS.escape(key)}"]`);
      if (el) return { el, kind: 'item' };
    } catch {}
  }
  if (track) {
    try {
      const lane = document.querySelector(`.ac-timeline [data-lane="${CSS.escape(track)}"]`);
      if (lane) return { el: lane, kind: 'lane' };
    } catch {}
  }
  return null;
}

function isInsideTimelineViewport(r, tl) {
  if (!isVisibleRect(r)) return false;
  if (!tl) return true;
  return r.bottom > tl.minY + 4 && r.top < tl.maxY - 4 && r.right > tl.minX && r.left < tl.maxX + 12;
}

function revealTargetOnce(action, zoom = 1) {
  const track = action.track || (Number.isFinite(action.timeSec) && !action.selector ? 'V1' : '');
  const found = findTimelineElement(action, track);
  const tl = getTimelineMetrics(zoom);
  if (found?.el) {
    const er = found.el.getBoundingClientRect();
    const docEl = document.scrollingElement;
    const prevDocTop = docEl ? docEl.scrollTop : 0;
    const needsVertical = !tl || er.top < tl.minY || er.bottom > tl.maxY;
    if (needsVertical) {
      try {
        found.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } catch {}
      if (docEl && docEl.scrollTop !== prevDocTop) docEl.scrollTop = prevDocTop;
      const post = found.el.getBoundingClientRect();
      if (tl && post.top < tl.minY) {
        tl.bodyEl.scrollTop = Math.max(0, tl.bodyEl.scrollTop - (tl.minY - post.top) - 6);
      }
    }
  }
  if (tl && Number.isFinite(action.timeSec)) {
    const lane = found?.kind === 'lane' ? found.el : findTimelineElement({ track }, track)?.el;
    const lr = lane?.getBoundingClientRect();
    if (lr) {
      const rawX = lr.left + Math.max(0, Number(action.timeSec)) * tl.pps + 8;
      if (rawX < tl.minX || rawX > tl.maxX) {
        window.dispatchEvent(new CustomEvent('alter-scroll-timeline', { detail: { timeSec: Number(action.timeSec) } }));
      }
    }
  }
}

function resolveRealTarget(action, zoom = 1) {
  if (!action || typeof document === 'undefined') return null;
  const tl = getTimelineMetrics(zoom);
  const track = action.track || (Number.isFinite(action.timeSec) && !action.selector ? 'V1' : '');

  // 1. Exact timeline item by ID / index
  const tlKeys = [];
  if (action.focusLayerId) {
    tlKeys.push(`layer:${action.focusLayerId}`);
    if (action.componentId) tlKeys.push(`group:${action.componentId}`);
  }
  if (action.focusCueId) tlKeys.push(`cue:${action.focusCueId}`);
  if (Number.isInteger(action.focusClipIndex)) tlKeys.push(`clip:${action.focusClipIndex}`);
  for (const key of tlKeys) {
    let el = null;
    try {
      el = document.querySelector(`[data-tl-key="${CSS.escape(key)}"]`);
    } catch {}
    const r = el?.getBoundingClientRect();
    if (isInsideTimelineViewport(r, tl)) {
      const rawX = (Number.isFinite(action.timeSec) && tl && findTimelineElement({ track: action.track }, action.track)?.el)
        ? Math.min(r.right - 6, Math.max(r.left + 6, findTimelineElement({ track: action.track }, action.track).el.getBoundingClientRect().left + Math.max(0, Number(action.timeSec)) * tl.pps))
        : r.left + Math.min(r.width * 0.5, 48);
      if (tl && (rawX < tl.minX || rawX > tl.maxX)) continue;
      const y = r.top + r.height * 0.5;
      if (tl && (y < tl.minY || y > tl.maxY)) continue;
      return { x: rawX, y, rect: r };
    }
  }

  // 2. Exact timeline lane + timestamp (never fall back A2 -> A1)
  if (track && Number.isFinite(action.timeSec) && tl) {
    let lane = null;
    try {
      lane = document.querySelector(`.ac-timeline [data-lane="${CSS.escape(track)}"]`);
    } catch {}
    const lr = lane?.getBoundingClientRect();
    if (isVisibleRect(lr) && lr.bottom > tl.minY + 4 && lr.top < tl.maxY - 4) {
      const rawX = lr.left + Math.max(0, Number(action.timeSec)) * tl.pps + 8;
      if (rawX < tl.minX || rawX > tl.maxX) return null;
      const y = Math.min(tl.maxY - 4, Math.max(tl.minY + 4, lr.top + lr.height / 2));
      const rect = {
        left: Math.max(tl.minX, rawX - 24),
        top: Math.max(tl.minY, lr.top + 3),
        width: 64,
        height: Math.max(18, Math.min(lr.height - 6, tl.maxY - lr.top - 3)),
      };
      return { x: rawX, y, rect };
    }
  }

  // 3. Explicit real DOM selector (comma-separated fallbacks, first visible wins)
  if (action.selector) {
    const sels = String(action.selector)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const sel of sels) {
      let el = null;
      try {
        el = document.querySelector(sel);
      } catch {}
      const r = el?.getBoundingClientRect();
      if (isVisibleRect(r)) {
        const x = Math.min(window.innerWidth - 24, Math.max(8, r.left + Math.min(r.width * 0.5, 72)));
        const y = Math.min(window.innerHeight - 24, Math.max(8, r.top + Math.min(r.height * 0.5, 28)));
        return { x, y, rect: r };
      }
    }
  }

  return null;
}

export function SwarmCursorsOverlay() {
  const { live, ui, ctx, realCursor } = useLT();
  const enabled = Boolean(ui.swarmFx && ui.cursors) && !reducedMotion();
  const revealedKeyRef = useRef('');

  const activeItem = useMemo(() => {
    if (!enabled) return null;
    if (
      realCursor &&
      (realCursor.track ||
        Number.isFinite(realCursor.timeSec) ||
        realCursor.selector ||
        realCursor.focusLayerId ||
        realCursor.focusCueId ||
        Number.isInteger(realCursor.focusClipIndex))
    ) {
      return {
        id: realCursor.id || 'action',
        track: realCursor.track || '',
        timeSec: realCursor.timeSec,
        selector: realCursor.selector || '',
        focusClipIndex: realCursor.focusClipIndex,
        focusLayerId: realCursor.focusLayerId || '',
        focusCueId: realCursor.focusCueId || '',
        label: realCursor.label || '',
        detail: realCursor.detail || '',
        phase: realCursor.phase === 'done' ? 'done' : 'working',
        color: realCursor.color || DEFAULT_CURSOR_FILL,
        updatedAt: realCursor.updatedAt || 0,
      };
    }

    const agents = Object.values(live?.agents || {});
    const working = agents.find(
      (a) => a && a.status === 'working' && a.target && (a.target.track || a.target.selector)
    );
    if (!working) return null;

    return {
      id: `agent-${working.name}`,
      track: working.target?.track || '',
      timeSec: Number.isFinite(Number(working.target?.timeSec)) ? Number(working.target.timeSec) : null,
      selector: working.target?.selector || '',
      focusClipIndex: null,
      focusLayerId: '',
      focusCueId: '',
      phase: 'working',
      color: DEFAULT_CURSOR_FILL,
      updatedAt: 0,
    };
  }, [enabled, realCursor, live?.agents]);

  const [resolved, setResolved] = useState(null);
  const [pendingTarget, setPendingTarget] = useState('');
  const stableRafRef = useRef(0);

  const recompute = useCallback(() => {
    if (!activeItem) {
      revealedKeyRef.current = '';
      setResolved(null);
      setPendingTarget('');
      if (stableRafRef.current) { cancelAnimationFrame(stableRafRef.current); stableRafRef.current = 0; }
      return;
    }
    const zoom = ctx.zoom || 1;
    let hit = resolveRealTarget(activeItem, zoom);
    const actionKey = `${activeItem.id}-${activeItem.updatedAt}`;
    if (!hit && revealedKeyRef.current !== actionKey) {
      revealedKeyRef.current = actionKey;
      revealTargetOnce(activeItem, zoom);
      // Wait for 2 consecutive stable animation frames before placing cursor.
      let lastX = NaN;
      let lastY = NaN;
      let tries = 0;
      const settle = () => {
        tries += 1;
        const nextHit = resolveRealTarget(activeItem, ctx.zoom || 1);
        if (nextHit && Math.abs(nextHit.x - lastX) < 0.6 && Math.abs(nextHit.y - lastY) < 0.6) {
          setPendingTarget('');
          setResolved({ ...activeItem, x: nextHit.x, y: nextHit.y, rect: nextHit.rect });
          stableRafRef.current = 0;
          return;
        }
        if (nextHit) {
          lastX = nextHit.x;
          lastY = nextHit.y;
        }
        if (tries < 6) {
          stableRafRef.current = requestAnimationFrame(settle);
        } else {
          stableRafRef.current = 0;
          if (nextHit) {
            setPendingTarget('');
            setResolved({ ...activeItem, x: nextHit.x, y: nextHit.y, rect: nextHit.rect });
          } else {
            setResolved(null);
            setPendingTarget(activeItem.label || activeItem.track || '待定位');
          }
        }
      };
      if (stableRafRef.current) cancelAnimationFrame(stableRafRef.current);
      stableRafRef.current = requestAnimationFrame(settle);
      return;
    }
    if (hit) {
      setPendingTarget('');
      setResolved({ ...activeItem, x: hit.x, y: hit.y, rect: hit.rect });
    } else {
      setResolved(null);
      setPendingTarget(activeItem.label || activeItem.track || '待定位');
    }
  }, [activeItem, ctx.zoom]);

  useEffect(() => () => {
    if (stableRafRef.current) cancelAnimationFrame(stableRafRef.current);
  }, []);

  useLayoutEffect(() => {
    recompute();
  }, [recompute]);

  useEffect(() => {
    if (!activeItem) return undefined;
    let raf = 0;
    const scheduleRecompute = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        recompute();
      });
    };
    window.addEventListener('resize', scheduleRecompute, { passive: true });
    window.addEventListener('scroll', scheduleRecompute, { passive: true, capture: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', scheduleRecompute);
      window.removeEventListener('scroll', scheduleRecompute, true);
    };
  }, [activeItem, recompute]);

  if (!enabled || teachIsRunning()) return null;
  if (!resolved) {
    if (!pendingTarget || !activeItem) return null;
    return (
      <div className="ac-real-cursor-layer" aria-hidden="true">
        <div className="ac-real-cursor-pending">{T('待定位')} · {pendingTarget}</div>
      </div>
    );
  }

  const showRing = resolved.rect && resolved.rect.width <= 620 && resolved.rect.height <= 380;
  const badgeFlipLeft = resolved.x > window.innerWidth - 240;
  const badgeFlipTop = resolved.y > window.innerHeight - 58;
  const badgeText = [T(resolved.label), T(resolved.detail)].filter(Boolean).join(' · ');

  return (
    <div className="ac-real-cursor-layer" aria-hidden="true">
      {showRing && (
        <div
          className={`ac-real-target-ring is-${resolved.phase}`}
          style={{
            left: Math.round(resolved.rect.left),
            top: Math.round(resolved.rect.top),
            width: Math.round(resolved.rect.width),
            height: Math.round(resolved.rect.height),
          }}
        />
      )}
      <div
        className={`ac-real-cursor is-${resolved.phase}`}
        data-real-cursor={resolved.id}
        data-cursor-phase={resolved.phase}
        style={{
          transform: `translate3d(${Math.round(resolved.x - 2)}px, ${Math.round(resolved.y - 2)}px, 0)`,
        }}
      >
        <svg
          key={resolved.phase === 'done' ? `done-${resolved.updatedAt}` : 'work'}
          className="ac-real-cursor-arrow"
          width="21"
          height="21"
          viewBox="0 0 20 20"
        >
          <path
            d="M2.5 2L17 8.8L10.5 10.6L8 17.5Z"
            fill={resolved.color || DEFAULT_CURSOR_FILL}
            stroke="#ffffff"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
        {badgeText && (
          <div className={`ac-real-cursor-badge ${badgeFlipLeft ? 'is-left' : ''} ${badgeFlipTop ? 'is-top' : ''}`}>
            <span>{badgeText}</span>
          </div>
        )}
      </div>
    </div>
  );
}
