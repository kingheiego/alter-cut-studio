import React, { useEffect, useRef, useState } from 'react';
import { Icons } from './icons.jsx';

const DENSITY_KEY = 'altercut-fx-density';
const DENSITY_EVENT = 'altercut:fx-density';
const DENSITIES = ['standard', 'dense', 'cozy'];

const LANG_INDEX = { zh: 0, 'zh-Hant': 0, en: 1, ko: 2, ja: 3 };

function resolveLang(lang) {
  if (typeof lang === 'number' && lang >= 0 && lang <= 3) return lang;
  if (typeof lang === 'string' && lang in LANG_INDEX) return LANG_INDEX[lang];
  if (typeof document !== 'undefined') {
    const docLang = document.documentElement?.lang;
    if (docLang && docLang in LANG_INDEX) return LANG_INDEX[docLang];
  }
  return 0;
}

function readStoredDensity() {
  try {
    const val = window.localStorage.getItem(DENSITY_KEY);
    if (DENSITIES.includes(val)) return val;
  } catch {
    // ignore storage access errors
  }
  return 'standard';
}

export function useFxDensity() {
  const [density, setDensityState] = useState(readStoredDensity);

  useEffect(() => {
    const onSync = (e) => {
      const next = e?.detail;
      if (DENSITIES.includes(next)) {
        setDensityState((prev) => (prev === next ? prev : next));
      }
    };
    window.addEventListener(DENSITY_EVENT, onSync);
    return () => window.removeEventListener(DENSITY_EVENT, onSync);
  }, []);

  const setDensity = (nextOrUpdater) => {
    setDensityState((prev) => {
      const candidate = typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
      const next = DENSITIES.includes(candidate) ? candidate : 'standard';
      try {
        window.localStorage.setItem(DENSITY_KEY, next);
      } catch {
        // ignore storage access errors
      }
      window.dispatchEvent(new CustomEvent(DENSITY_EVENT, { detail: next }));
      return next;
    });
  };

  return [density, setDensity];
}

export function fxGridDensityClass(density, base = 'ac-fx-grid is-waterfall') {
  const safe = DENSITIES.includes(density) ? density : 'standard';
  return `${base} is-density-${safe}`;
}

export function FxDensityButton({ density: propDensity, onChange, lang, className = '' }) {
  const [hookDensity, setHookDensity] = useFxDensity();
  const density = propDensity || hookDensity;
  const idx = resolveLang(lang);

  const labels = {
    standard: ['標準', 'Std', '표준', '標準'][idx],
    dense: ['緊湊', 'Compact', '촘촘', '高密度'][idx],
    cozy: ['大卡', 'Large', '크게', '大きめ'][idx],
  };

  const titlePrefix = ['卡片密度', 'Card density', '카드 밀도', 'カード密度'][idx];
  const nextDensity = DENSITIES[(DENSITIES.indexOf(density) + 1) % DENSITIES.length];
  const nextLabel = labels[nextDensity];
  const currentLabel = labels[density] || labels.standard;

  const handleCycle = () => {
    if (typeof onChange === 'function') onChange(nextDensity);
    else setHookDensity(nextDensity);
  };

  return (
    <button
      type="button"
      className={`ac-density-btn is-${density} ${className}`.trim()}
      data-density={density}
      aria-label={`${titlePrefix}: ${currentLabel}`}
      title={idx === 0 ? `${titlePrefix}: ${currentLabel}（點擊切換至${nextLabel}）` : `${titlePrefix}: ${currentLabel} -> ${nextLabel}`}
      onClick={handleCycle}
    >
      <Icons.Grid size={13} />
      <span>{currentLabel}</span>
    </button>
  );
}

export function FilterPillBar({ children, ariaLabel, className = '', lang }) {
  const wrapRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);
  const idx = resolveLang(lang);

  const expandText = ['展開全部分類', 'Show all filters', '필터 모두 보기', 'すべて表示'][idx];
  const collapseText = ['收合分類列', 'Collapse filters', '필터 접기', '折りたたむ'][idx];

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;

    const measure = () => {
      if (!el || expanded) return;
      setCanExpand(el.scrollWidth > el.clientWidth + 4);
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [React.Children.count(children), expanded, idx]);

  // 選中嗰個一定要成個見到：右邊有 28px 漸隱同展開掣，唔計埋就會遮住一半
  const chosen = React.Children.toArray(children).findIndex((c) => c?.props?.['aria-pressed'] === true || c?.props?.['aria-selected'] === true || /\bactive\b/.test(c?.props?.className || ''));
  useEffect(() => {
    const el = wrapRef.current, on = el?.children[chosen];
    if (!on || expanded) return undefined;
    const show = () => {
      if (el.scrollWidth <= el.clientWidth + 4) return;
      const box = el.getBoundingClientRect(), b = on.getBoundingClientRect(), right = box.right - 36;
      if (b.right > right) el.scrollLeft += b.right - right;
      else if (b.left < box.left) el.scrollLeft -= box.left - b.left + 8;
    };
    show();
    // 數目遲啲先載入，粒掣會變闊；闊度一變就再對位一次
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(show) : null;
    ro?.observe(on); ro?.observe(el);
    return () => ro?.disconnect();
  }, [chosen, canExpand, expanded, idx]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || expanded) return undefined;
    const onWheel = (e) => {
      if (el.scrollWidth <= el.clientWidth + 2) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.deltaY !== 0) {
        el.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [expanded]);

  return (
    <div className={`ac-pill-row ${expanded ? 'is-expanded' : ''} ${(canExpand || expanded) ? 'has-more' : ''} ${className}`.trim()}>
      <div
        ref={wrapRef}
        className={`ac-pill-wrap ${expanded ? 'is-expanded' : ''}`.trim()}
        role={ariaLabel ? 'group' : undefined}
        aria-label={ariaLabel}
      >
        {children}
      </div>
      {(canExpand || expanded) && (
        <span className="ac-pill-more-slot">
          <button
            type="button"
            className="ac-pill-more-btn"
            aria-expanded={expanded}
            aria-label={expanded ? collapseText : expandText}
            title={expanded ? collapseText : expandText}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? <Icons.ChevronUp size={11} /> : <Icons.ChevronDown size={11} />}
          </button>
        </span>
      )}
    </div>
  );
}
