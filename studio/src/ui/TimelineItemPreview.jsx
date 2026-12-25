// Visual previews drawn inside timeline blocks so FX / FL / caption items read like
// V1 clips (a picture of what is on screen) instead of a truncated text name.
// Pure CSS + text, no images or iframes, so hundreds of blocks stay cheap to render.
import React, { memo } from 'react';
import { acTokens, normalizeAc, isAcComponent } from '../ac-components.mjs';
import { normalizeColorAdjust } from '../color-adjust.mjs';
import { filterLayerCssFor } from '../stage.mjs';

const FONT_STACK = {
  sans: "'AlterInter', -apple-system, 'PingFang TC', sans-serif",
  serif: "Georgia, 'Songti TC', serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
};

const firstText = (...vals) => {
  for (const v of vals) {
    const s = typeof v === 'string' ? v.trim() : '';
    if (s) return s;
  }
  return '';
};

// Short readable summary of what an effect layer shows on screen.
export function layerPreviewText(layer) {
  const ac = layer?.props?.ac;
  const f = ac?.fields || {};
  const d = layer?.props?.design || {};
  return firstText(
    f.message,
    f.title && f.subtitle && layer?.presetId === 'ac-person-lower-third' ? `${f.title} · ${f.subtitle}` : '',
    f.price,
    f.title,
    f.sender,
    d.title,
    Array.isArray(layer?.props?.items) ? layer.props.items[0] : '',
    layer?.label,
  );
}

function AcMini({ layer }) {
  let tk;
  let ac;
  try {
    ac = normalizeAc(layer.presetId, layer.props?.ac);
    tk = acTokens(ac);
  } catch {
    return null;
  }
  const f = ac.fields || {};
  const id = layer.presetId;
  const card = tk.card || tk.bg || '#ffffff';
  const ink = tk.inkC || tk.fg || '#111111';
  const acc = (f.accentColor && /^#[0-9a-f]{6}$/i.test(f.accentColor)) ? f.accentColor : tk.acc;
  const style = { '--pv-card': card, '--pv-ink': ink, '--pv-acc': acc };
  if (id === 'ac-ui-client-bubble') {
    return (
      <span className="ac-tlpv ac-tlpv-bubble" style={style}>
        <i className="ac-tlpv-avatar">{String(f.badgeText || f.sender || '').slice(0, 2)}</i>
        <b>{f.message || f.sender || layer.label}</b>
      </span>
    );
  }
  if (id === 'ac-ui-price-tag') {
    return (
      <span className="ac-tlpv ac-tlpv-price" style={style}>
        <small>{f.title}</small>
        <b>{f.price || f.badge || layer.label}</b>
      </span>
    );
  }
  if (id === 'ac-person-lower-third') {
    return (
      <span className="ac-tlpv ac-tlpv-lt" style={style}>
        <i className="ac-tlpv-bar" />
        <b>{f.title || layer.label}</b>
        {f.subtitle ? <small>{f.subtitle}</small> : null}
      </span>
    );
  }
  if (id === 'ac-doc-recipe-card') {
    const rows = (ac.rows || []).map((r) => r.label).filter(Boolean).slice(0, 4);
    return (
      <span className="ac-tlpv ac-tlpv-recipe" style={style}>
        <b>{f.title || layer.label}</b>
        {rows.map((r, i) => <small key={i}><i>{i + 1}</i>{r}</small>)}
      </span>
    );
  }
  return (
    <span className="ac-tlpv ac-tlpv-card" style={style}>
      <i className="ac-tlpv-bar" />
      <b>{layerPreviewText(layer)}</b>
    </span>
  );
}

function TitleMini({ layer, captionFont }) {
  const d = layer.props?.design || {};
  const color = Array.isArray(d.colors) && d.colors[0] ? d.colors[0] : '#ffffff';
  return (
    <span className="ac-tlpv ac-tlpv-title" style={{ '--pv-ink': color, fontFamily: FONT_STACK[captionFont] || FONT_STACK.sans }}>
      <b>{d.title || layer.label}</b>
    </span>
  );
}

export const FxItemPreview = memo(function FxItemPreview({ layer, captionFont }) {
  if (isAcComponent(layer.presetId)) return <AcMini layer={layer} />;
  if (layer.props?.design?.title) return <TitleMini layer={layer} captionFont={captionFont} />;
  return null;
});

// FL: a strip of neutral swatches seen through the layer's real CSS filter.
export const FilterItemPreview = memo(function FilterItemPreview({ layer }) {
  let css = '';
  try { css = filterLayerCssFor(layer) || ''; } catch { css = ''; }
  const adj = normalizeColorAdjust(layer.props?.adjust) || {};
  const vignette = Number(adj.vignette || 0);
  return (
    <span className="ac-tlpv-grade" aria-hidden="true">
      <span className="ac-tlpv-grade-swatch is-before" />
      <span className="ac-tlpv-grade-swatch is-after" style={{ filter: css || undefined, opacity: Number(layer.opacity ?? 1) }}>
        {vignette > 0 && <i style={{ opacity: Math.min(0.9, vignette / 100) }} />}
      </span>
    </span>
  );
});

// Caption cue drawn with its track's real text style.
export const CaptionItemPreview = memo(function CaptionItemPreview({ cue, style }) {
  const st = style || {};
  const shadow = Number(st.shadowOpacity || 0) > 0
    ? `${Number(st.shadowX || 0) / 4}px ${Number(st.shadowDist || 0) / 4}px ${Math.max(1, Number(st.shadowBlur || 0) / 4)}px ${st.shadowColor || '#000'}`
    : 'none';
  const hasBg = Number(st.bgOpacity || 0) > 8 && st.style !== 'outline';
  const css = {
    '--pv-ink': st.textColor || '#ffffff',
    '--pv-bg': hasBg ? (st.bgColor || '#0c0e16') : 'transparent',
    fontFamily: FONT_STACK[st.font] || FONT_STACK.sans,
    fontWeight: st.bold === false ? 500 : 750,
    fontStyle: st.italic ? 'italic' : 'normal',
    textShadow: shadow,
    WebkitTextStroke: Number(st.strokeWidth || 0) > 0 ? `${Math.min(1, Number(st.strokeWidth) / 4)}px ${st.strokeColor || '#000'}` : undefined,
  };
  return (
    <span className="ac-tlpv-cue" style={css}>
      <span>{cue.text}</span>
    </span>
  );
});
