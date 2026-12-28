import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function ContextMenu({ x = 0, y = 0, items = [], onClose }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const pad = 8;
    const left = Math.max(pad, Math.min(window.innerWidth - rect.width - pad, x));
    const top = Math.max(pad, Math.min(window.innerHeight - rect.height - pad, y));
    setPos({ left, top });
  }, [x, y, items.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    let active = false;
    const raf = requestAnimationFrame(() => { active = true; });
    const onDown = (e) => {
      if (!active) return;
      if (ref.current && ref.current.contains(e.target)) return;
      onClose?.();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose?.();
      }
    };
    const onCloseEvt = () => { if (active) onClose?.(); };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onCloseEvt);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', onCloseEvt);
    };
  }, [onClose]);

  if (typeof document === 'undefined' || !items.length) return null;

  return createPortal(
    <div
      ref={ref}
      role="menu"
      className="ac-ctx-menu"
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map((it, idx) => {
        if (it?.type === 'sep') {
          return <div key={`sep-${idx}`} className="ac-ctx-sep" role="separator" />;
        }
        return (
          <button
            key={it.id || `${it.label}-${idx}`}
            type="button"
            role="menuitem"
            disabled={Boolean(it.disabled)}
            className={`ac-ctx-item ${it.danger ? 'is-danger' : ''}`}
            onClick={() => {
              if (it.disabled) return;
              onClose?.();
              it.onClick?.();
            }}
          >
            <span className="ac-ctx-label">{it.label}</span>
            {it.shortcut && <kbd className="ac-ctx-kbd">{it.shortcut}</kbd>}
          </button>
        );
      })}
    </div>,
    document.body
  );
}
