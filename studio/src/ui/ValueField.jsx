import React, { useContext, useId, useLayoutEffect, useRef, useState } from 'react';
import { PhoneField } from './phone-fields.jsx';
import { T } from './tr.mjs';
import { scrubAcrossRanges } from '../timeline/scrub.mjs';
import { Icons } from './icons.jsx';

const display = (n) => String(Number(Number(n).toFixed(2)));

export function ValueField({
  label,
  unit = '',
  symbol = '',
  value,
  min,
  max,
  step = 1,
  quantum,
  reset,
  withSlider = false,
  headerRight = null,
  find,
  onPreview,
  onCommit,
}) {
  const phone = useContext(PhoneField), id = useId();
  useLayoutEffect(() => { if (!phone) return undefined; phone.claim(id); return () => phone.leave(id); }, []);
  const [draft, write] = useState(null);
  const [sliding, slide] = useState(false);
  const drag = useRef(null);
  const pending = useRef(null);
  const input = useRef(null);

  const clamp = (n) => Math.min(max, Math.max(min, quantum ? Math.round(n / quantum) * quantum : n));
  const parse = (s) => (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s.trim()) ? clamp(Number(s)) : null);
  const preview = (s, n) => {
    write(s);
    pending.current = n;
    if (n !== null) onPreview?.(n);
  };
  const finish = (commit = true) => {
    const n = pending.current;
    pending.current = null;
    write(null);
    slide(false);
    onPreview?.(null);
    if (commit && n !== null && n !== value) onCommit(n);
  };
  const down = (e) => {
    if (e.pointerType === 'touch') return;
    if (e.button !== 0 || e.target.closest('.ac-value-reset') || drag.current) return;
    if (e.target === input.current && document.activeElement === input.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, base: value, moved: false, numeric: e.target === input.current };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 3) return;
    d.moved = true;
    slide(true);
    const n = clamp(
      scrubAcrossRanges({
        startValue: d.base,
        pixelDelta: dx * (e.shiftKey ? 0.1 : 1),
        ranges: [{ from: min, to: max, pixelsPerUnit: 1 / step }],
        min,
        max,
      })
    );
    preview(display(n), n);
  };
  const end = (e, commit) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.moved) finish(commit);
    else if (commit && d.numeric) {
      input.current?.focus();
      input.current?.select();
    }
  };

  const dirty = reset != null && Number(value) !== Number(reset);
  const box = (
      <div
        className={'ac-value-shell' + (sliding ? ' is-scrubbing' : '')}
        title={T('按住左右拖動；Shift 精調；點擊直接輸入')}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => end(e, true)}
        onPointerCancel={(e) => end(e, false)}
        onLostPointerCapture={(e) => end(e, false)}
      >
        {/* The visible label already names the field; an inner symbol is only kept when there is no label. */}
        {symbol && symbol !== '↔' && !label && <span className="ac-value-prefix">{symbol}</span>}
        <input
          ref={input}
          aria-label={label}
          inputMode="decimal"
          autoComplete="off"
          value={draft ?? display(value)}
          onFocus={(e) => {
            if (!drag.current) {
              pending.current = null;
              write(display(value));
              e.target.select();
            }
          }}
          onChange={(e) => preview(e.target.value, parse(e.target.value))}
          onBlur={() => {
            if (!drag.current) finish();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              pending.current = null;
              e.currentTarget.blur();
              e.stopPropagation();
            } else if (e.key === 'Enter') {
              e.preventDefault();
              e.currentTarget.blur();
            } else if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
              e.preventDefault();
              const n = clamp((pending.current ?? value) + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1));
              preview(display(n), n);
            }
          }}
        />
        {unit && <span className="ac-value-unit">{unit}</span>}
        <button
          type="button"
          className={`ac-value-reset ${dirty ? 'is-dirty' : ''}`}
          aria-label={T(`重設${label}`)}
          title={T('還原預設值')}
          disabled={!dirty}
          onClick={() => {
            finish(false);
            onCommit(reset);
          }}
        >
          <Icons.RotateCcw size={11} />
        </button>
      </div>
  );
  const shell = (
    <div className="ac-value-field" data-find-at={withSlider ? undefined : find}>
      {!withSlider && (
        <div className="ac-field-head-row">
          <span>{label}</span>
          {headerRight}
        </div>
      )}
      {box}
    </div>
  );

  const numVal = Number.isFinite(Number(draft ?? value)) ? Number(draft ?? value) : Number(value) || 0;
  const pct = max > min ? Math.max(0, Math.min(100, ((numVal - min) / (max - min)) * 100)) : 0;
  // 手機：格仔揀參數，揀中嗰項先出大滑桿；放手先寫入，所以一次拖動等於一步復原
  if (phone) {
    const on = phone.field === id;
    return (
      <>
        <button type="button" className="ac-ptile" data-find-at={find} aria-pressed={on} onClick={() => phone.pick(id)}><span>{label}</span><b className={dirty ? 'is-set' : ''}>{on && draft !== null ? draft : display(value)}{unit}</b></button>
        {on && (
          <div className="ac-pdial">
            <div className="ac-pdial-head"><strong>{label}</strong>{headerRight}{box}</div>
            <input type="range" className="ac-range-modern" style={{ '--pct': `${pct.toFixed(1)}%` }} aria-label={label} min={min} max={max} step={step} value={numVal}
              onChange={(e) => { const n = clamp(Number(e.target.value)); preview(display(n), n); }}
              onPointerUp={() => { if (pending.current !== null) finish(true); }} onPointerCancel={() => { if (pending.current !== null) finish(true); }}
              onBlur={() => { if (pending.current !== null) finish(true); }} onKeyUp={() => { if (pending.current !== null) finish(true); }} />
          </div>
        )}
      </>
    );
  }
  if (!withSlider) return shell;
  return (
    <div className="ac-field" data-find-at={find}>
      <div className="ac-field-head-row">
        <span>{label}</span>
        {headerRight}
      </div>
      <div className="ac-slider-field">
        <input
          type="range"
          className="ac-range-modern"
          style={{ '--pct': `${pct.toFixed(1)}%` }}
          aria-label={T(`${label} 滑桿`)}
          min={min}
          max={max}
          step={step}
          value={numVal}
          onChange={(e) => {
            const n = clamp(Number(e.target.value));
            if (onPreview) preview(display(n), n);
            else onCommit(n);
          }}
          onPointerUp={() => {
            if (onPreview && pending.current !== null) finish(true);
          }}
          onPointerCancel={() => {
            if (onPreview) finish(false);
          }}
          onBlur={() => {
            if (onPreview && pending.current !== null) finish(true);
          }}
          onKeyUp={(e) => {
            if (onPreview && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) {
              if (pending.current !== null) finish(true);
            }
          }}
        />
        {shell}
      </div>
    </div>
  );
}
