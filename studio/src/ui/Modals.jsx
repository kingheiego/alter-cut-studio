import { T } from './tr.mjs';
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icons } from './icons.jsx';

export function ModalDialog({ title, close, children, wide = false, fullscreen = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    const video = d?.querySelector('video[autoplay]');
    if (video) video.play().catch(() => {});
    return () => {
      if (d?.open) d.close();
    };
  }, []);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <dialog
      ref={ref}
      className={`ac-modal ${wide ? 'wide' : ''} ${fullscreen ? 'fullscreen' : ''}`}
      aria-label={title}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === ref.current) close();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="ac-modal-head">
        <h2>{title}</h2>
        <button
          type="button"
          className="ac-icon-btn sm"
          aria-label={T('關閉')}
          title={T('關閉')}
          onClick={(e) => {
            e.stopPropagation();
            close();
          }}
        >
          <Icons.Close size={16} />
        </button>
      </div>
      <div className="ac-modal-body">{children}</div>
    </dialog>,
    document.body
  );
}
