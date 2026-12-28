// Small form controls + a tiny shared selection store for the screen-recording toolkit.
import React, { useRef, useSyncExternalStore } from 'react';

// ---- shared selection (panel <-> stage overlay <-> timeline lane) ----
let sel = { tab: 'source', zoomId: '', annId: '', clickId: '', speedId: '', dragging: false };
const subs = new Set();
export const skSelection = {
  get: () => sel,
  set: (patch) => { sel = { ...sel, ...patch }; subs.forEach((f) => f()); },
  subscribe: (f) => { subs.add(f); return () => subs.delete(f); },
};
export const useSkSelection = () => useSyncExternalStore(skSelection.subscribe, skSelection.get, skSelection.get);

export const fmtSec = (s) => {
  const v = Math.max(0, Number(s) || 0);
  const m = Math.floor(v / 60);
  return `${m}:${(v % 60).toFixed(1).padStart(4, '0')}`;
};

// Range slider + numeric readout. `commit(value, push)` – push=false while dragging past the first step.
export function SkSlider({ label, value, min, max, step = 1, unit = '', onChange, format, disabled }) {
  const pushed = useRef(false);
  const id = useRef(`sk-r-${Math.random().toString(36).slice(2, 8)}`).current;
  const fire = (v) => { onChange(Number(v), !pushed.current); pushed.current = true; };
  return (
    <div className="sk-slider">
      <label htmlFor={id}>
        <span>{label}</span>
        <output>{format ? format(value) : `${Math.round(Number(value) * 100) / 100}${unit}`}</output>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onPointerDown={() => { pushed.current = false; }}
        onKeyDown={() => { pushed.current = false; }}
        onChange={(e) => fire(e.target.value)}
      />
    </div>
  );
}

export function SkSeg({ label, value, options, onChange, cols }) {
  return (
    <div className="sk-seg-field">
      {label && <span className="sk-label">{label}</span>}
      <div className="sk-seg" role="radiogroup" aria-label={label} style={cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
        {options.map(([v, text, icon]) => (
          <button key={String(v)} type="button" role="radio" aria-checked={value === v} className={`sk-seg-btn ${value === v ? 'is-on' : ''}`} onClick={() => onChange(v)}>
            {icon}
            <span>{text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function SkToggle({ label, checked, onChange, hint }) {
  return (
    <label className="sk-toggle">
      <span className="sk-toggle-text">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <i aria-hidden="true" />
    </label>
  );
}

export function SkColor({ label, value, onChange }) {
  return (
    <label className="sk-color">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} />
      <span>{label}</span>
    </label>
  );
}

export function SkGroup({ title, children, aside }) {
  return (
    <section className="sk-group">
      <header>
        <h3>{title}</h3>
        {aside}
      </header>
      <div className="sk-group-body">{children}</div>
    </section>
  );
}

export function SkFileButton({ label, accept, onFile, icon, primary, disabled }) {
  return (
    <label className={`sk-btn ${primary ? 'is-primary' : ''} ${disabled ? 'is-disabled' : ''}`}>
      {icon}
      <span>{label}</span>
      <input
        type="file"
        accept={accept}
        hidden
        disabled={disabled}
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }}
      />
    </label>
  );
}

export function SkBtn({ children, onClick, primary, danger, disabled, title, pressed }) {
  return (
    <button type="button" title={title} aria-label={title} aria-pressed={pressed} disabled={disabled} className={`sk-btn ${primary ? 'is-primary' : ''} ${danger ? 'is-danger' : ''} ${pressed ? 'is-on' : ''}`} onClick={onClick}>
      {children}
    </button>
  );
}

// Compact numeric time input (seconds).
export function SkTime({ label, value, onChange, min = 0, max = 36000 }) {
  return (
    <label className="sk-time">
      <span>{label}</span>
      <input
        type="number"
        inputMode="decimal"
        step="0.1"
        min={min}
        max={max}
        value={Math.round(Number(value) * 100) / 100}
        onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v)) onChange(Math.max(min, Math.min(max, v))); }}
      />
    </label>
  );
}
