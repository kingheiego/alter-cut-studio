import React, { useLayoutEffect, useRef } from 'react';
import { useFxDensity, fxGridDensityClass } from './FxShelfTools.jsx';

/** Parse number or ratio string ('16 / 9', '9:16', etc.) into a safe aspect float clamped to [0.48, 2.6]. */
export function parseAspectRatio(spec, fallback = 9 / 16) {
  let ratio = fallback;
  if (typeof spec === 'number' && Number.isFinite(spec) && spec > 0) {
    ratio = spec;
  } else if (typeof spec === 'string') {
    const m = spec.trim().match(/^(\d+(?:\.\d+)?)\s*[:/x]\s*(\d+(?:\.\d+)?)$/i);
    if (m) {
      const w = Number(m[1]);
      const h = Number(m[2]);
      if (Number.isFinite(w) && Number.isFinite(h) && h > 0) ratio = w / h;
    } else {
      const n = Number(spec);
      if (Number.isFinite(n) && n > 0) ratio = n;
    }
  }
  return Math.max(0.48, Math.min(2.6, ratio));
}

/** Return responsive padding-top style so card media smoothly morphs across aspect ratios. */
export function aspectPaddingStyle(spec, fallback = 9 / 16) {
  const ratio = parseAspectRatio(spec, fallback);
  const pct = Math.round((1 / ratio) * 10000) / 100;
  return { '--card-ar': String(ratio), paddingTop: `${pct}%` };
}

/** Detect natural 'w / h' aspect string from an image or video element once metadata has loaded. */
export function detectMediaNaturalAspect(el) {
  const w = Number(el?.videoWidth || el?.naturalWidth || 0);
  const h = Number(el?.videoHeight || el?.naturalHeight || 0);
  if (w > 8 && h > 8) return `${w} / ${h}`;
  return '';
}

/** True Pinterest-style CSS Grid + 1px row-span masonry waterfall with live ResizeObserver packing. */
export function WaterfallGrid({ className = 'ac-fx-grid is-waterfall', gap = 6, children, ...rest }) {
  const ref = useRef(null);
  const [density] = useFxDensity();
  const isFxGrid = typeof className === 'string' && className.includes('ac-fx-grid');
  const resolvedClassName = isFxGrid && !className.includes('is-density-')
    ? fxGridDensityClass(density, className)
    : className;
  const effectiveGap = isFxGrid && density === 'dense' ? Math.min(gap, 4) : gap;

  useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) return undefined;

    const syncItem = (el) => {
      if (!el || el.nodeType !== 1) return;
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0) {
        const span = `span ${Math.max(20, h + effectiveGap)}`;
        if (el.style.gridRowEnd !== span) el.style.gridRowEnd = span;
      }
    };

    const syncAll = () => {
      const kids = grid.children;
      for (let i = 0; i < kids.length; i += 1) syncItem(kids[i]);
    };

    let lastGridW = Math.round(grid.getBoundingClientRect().width);
    const observed = new Set();
    const ro = new ResizeObserver((entries) => {
      let widthChanged = false;
      for (const entry of entries) {
        if (entry.target === grid) {
          const w = Math.round(entry.contentRect.width);
          if (w !== lastGridW) {
            lastGridW = w;
            widthChanged = true;
          }
        } else {
          syncItem(entry.target);
        }
      }
      if (widthChanged) syncAll();
    });
    ro.observe(grid);

    const observeChildren = () => {
      const kids = grid.children;
      for (let i = 0; i < kids.length; i += 1) {
        const el = kids[i];
        if (!observed.has(el)) {
          observed.add(el);
          ro.observe(el);
        }
        syncItem(el);
      }
    };
    observeChildren();

    const mo = new MutationObserver(() => observeChildren());
    mo.observe(grid, { childList: true });

    const raf = requestAnimationFrame(syncAll);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      ro.disconnect();
    };
  }, [effectiveGap, resolvedClassName]);

  return (
    <div ref={ref} className={resolvedClassName} {...rest}>
      {children}
    </div>
  );
}
