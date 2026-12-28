// 四角變形嘅面板部分：開始按鈕、陰影、精確數值，同手機底部工具列。
import React, { useEffect, useRef, useState } from 'react';
import { rectQuad } from '../corner-pin.mjs';
import { Icons } from './icons.jsx';
import { ValueField } from './ValueField.jsx';
import { lastValid, tx, SHADOW } from './pin-kit.mjs';

export function PinButton({ pinMode, target, pinned, disabled = false }) {
  return (
    <div className="ac-pin-entry">
      <button type="button" className="ac-secondary-btn sm" data-pin-open="panel" disabled={disabled} onClick={() => pinMode.open(target)}>
        <Icons.Distort size={14} />
        <span>{pinned ? tx('distortEdit') : tx('distort')}</span>
      </button>
      {pinned && <button type="button" className="ac-ghost-btn xs" data-pin-remove="1" disabled={disabled} onClick={() => pinMode.remove(target)}>{tx('reset')}</button>}
    </div>
  );
}

// 揀色途中只預覽，關掉色板先記一步復原
function ShadowColor({ value, onPreview, onCommit }) {
  const ref = useRef(null), commit = useRef(onCommit), [draft, setDraft] = useState(null);
  commit.current = onCommit;
  useEffect(() => {
    const el = ref.current, done = () => { setDraft(null); commit.current(el.value); };
    el.addEventListener('change', done);
    return () => el.removeEventListener('change', done);
  }, []);
  return (
    <label className="ac-field ac-color-field">
      <span>{tx('color')}</span>
      <span className="ac-color-row">
        <input ref={ref} type="color" data-pin-color="1" aria-label={tx('color')} value={draft ?? value} onChange={(e) => { setDraft(e.target.value); onPreview(e.target.value); }} />
        <code>{draft ?? value}</code>
      </span>
    </label>
  );
}

export function ShadowFields({ shadow: s, onPreview, onCommit }) {
  const on = Boolean(s?.on);
  const full = { ...SHADOW, ...(s || {}) };
  const set = (patch) => onCommit({ ...full, ...patch });
  const field = (k, min, max, step, unit = '') => (
    <ValueField label={tx(k)} unit={unit} min={min} max={max} step={step} reset={SHADOW[k]} withSlider value={full[k]}
      onPreview={(v) => onPreview(v === null ? full : { ...full, [k]: v })} onCommit={(v) => set({ [k]: v })} />
  );
  return (
    <>
      <label className="ac-toggle-row ac-pin-shadow-toggle">
        <span>{tx('shadow')}</span>
        <input type="checkbox" role="switch" data-pin-shadow="1" checked={on} onChange={(e) => set({ on: e.target.checked })} />
      </label>
      {on && (
        <div className="ac-pin-shadow">
          {field('angle', -180, 180, 1, '°')}
          {field('dist', 0, 20, 0.1, '%')}
          {field('blur', 0, 20, 0.1, '%')}
          {field('opacity', 0, 100, 1, '%')}
          <ShadowColor value={full.color} onPreview={(color) => onPreview({ ...full, color })} onCommit={(color) => { if (color !== full.color) set({ color }); }} />
        </div>
      )}
    </>
  );
}
const Shadow = ({ pinMode }) => <ShadowFields shadow={pinMode.pin?.shadow} onPreview={(v) => pinMode.paint(null, v)} onCommit={pinMode.setShadow} />;

function Numbers({ pinMode }) {
  const [open, setOpen] = useState(false), q = pinMode.quad, flat = pinMode.pin && rectQuad(pinMode.pin.src);
  return (
    <div className="ac-pin-numbers">
      <button type="button" className="ac-pin-fold" data-pin-numbers="1" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{tx('numbers')}</span><Icons.ChevronDown size={13} />
      </button>
      {open && q && ['tl', 'tr', 'br', 'bl'].map((k, i) => (
        <div key={k} className="ac-pin-number-row">
          <span>{tx(k)}</span>
          <div className="ac-param-grid-2">
            {['X', 'Y'].map((axis, n) => (
              <ValueField key={axis} label={axis} unit="%" min={-200} max={300} step={0.1} reset={flat[i * 2 + n]} value={q[i * 2 + n]}
                onCommit={(v) => pinMode.setQuad(lastValid(q, q.map((old, at) => (at === i * 2 + n ? v : old))))} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function PinPanel({ pinMode }) {
  return (
    <div className="ac-pin-panel" data-pin-panel="1">
      <p className="ac-pin-hint">{tx('hint')}</p>
      {pinMode.keyed && <p className="ac-pin-hint is-key"><Icons.DiamondFilled size={11} /> {tx('keyed')}</p>}
      <Shadow pinMode={pinMode} />
      <Numbers pinMode={pinMode} />
    </div>
  );
}

// 手機：時間軸讓位，底部只留呢一塊
export function PinDock({ pinMode }) {
  const [more, setMore] = useState(false);
  const btn = (key, icon, onClick, extra = {}) => (
    <button type="button" className="ac-pin-btn" data-pin-act={key} onClick={onClick} {...extra}>{icon}<span>{tx(key)}</span></button>
  );
  return (
    <section className={`ac-pin-dock ${more ? 'is-more' : ''}`} aria-label={tx('distort')}>
      <p className="ac-pin-hint">{pinMode.keyed ? tx('keyed') : tx('hint')}</p>
      {more && <div className="ac-pin-dock-body"><Shadow pinMode={pinMode} /><Numbers pinMode={pinMode} /></div>}
      <div className="ac-pin-dock-tools">
        <button type="button" className="ac-pin-btn is-icon" data-pin-act="pair" aria-pressed={pinMode.pair} aria-label={tx('pair')} title={tx('pair')} onClick={pinMode.togglePair}><Icons.PullBoth size={21} /></button>
        {btn('reset', <Icons.RotateCcw size={17} />, pinMode.reset)}
        {btn('copy', <Icons.Copy size={17} />, pinMode.copy)}
        {btn('paste', <Icons.Paste size={17} />, pinMode.paste, { disabled: !pinMode.canPaste() })}
        {btn('shadow', <Icons.Sliders size={17} />, () => setMore(!more), { 'aria-expanded': more })}
      </div>
      <div className="ac-pin-dock-main">
        <button type="button" className="ac-pin-btn" data-pin-act="cancel" onClick={pinMode.cancel}><Icons.Close size={17} /><span>{tx('cancel')}</span></button>
        <button type="button" className="ac-pin-btn is-main" data-pin-act="done" onClick={pinMode.done}><Icons.Check size={17} /><span>{tx('done')}</span></button>
      </div>
    </section>
  );
}
