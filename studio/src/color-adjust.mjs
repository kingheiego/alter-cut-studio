// Deterministic pro-grade 12-parameter Color Adjustment engine shared across Live Stage & Export.

export const COLOR_ADJUST_FIELDS = [
  { key: 'brightness', min: -100, max: 100, def: 0, label: ['亮度', 'Brightness', '밝기', '明るさ'] },
  { key: 'contrast', min: -100, max: 100, def: 0, label: ['對比度', 'Contrast', '대비', 'コントラスト'] },
  { key: 'saturation', min: -100, max: 100, def: 0, label: ['飽和度', 'Saturation', '채도', '彩度'] },
  { key: 'exposure', min: -100, max: 100, def: 0, label: ['曝光', 'Exposure', '노출', '露出'] },
  { key: 'sharpen', min: 0, max: 100, def: 0, label: ['銳化', 'Sharpen', '선명하게', 'シャープ'] },
  { key: 'highlights', min: -100, max: 100, def: 0, label: ['高光', 'Highlights', '하이라이트', 'ハイライト'] },
  { key: 'shadows', min: -100, max: 100, def: 0, label: ['陰影', 'Shadows', '그림자', 'シャドウ'] },
  { key: 'temp', min: -100, max: 100, def: 0, label: ['色溫', 'Temp', '색온도', '色温度'] },
  { key: 'tint', min: -100, max: 100, def: 0, label: ['色調', 'Tint', '색조', '色合い'] },
  { key: 'vignette', min: 0, max: 100, def: 0, label: ['暗角', 'Vignette', '비네트', 'ビネット'] },
  { key: 'grain', min: 0, max: 100, def: 0, label: ['顆粒', 'Grain', '그레인', '粒子'] },
  { key: 'soften', min: 0, max: 100, def: 0, label: ['柔化', 'Soften', '흐림', 'ぼかし'] },
  { key: 'fade', min: 0, max: 100, def: 0, label: ['褪色', 'Fade', '페이드', 'フェード'] },
];

export function defaultColorAdjust() {
  return {
    brightness: 0,
    contrast: 0,
    saturation: 0,
    exposure: 0,
    sharpen: 0,
    highlights: 0,
    shadows: 0,
    temp: 0,
    tint: 0,
    vignette: 0,
    grain: 0,
    fade: 0,
    soften: 0,
    filterIntensity: 100,
  };
}

const clamp = (v, a, b, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(a, Math.min(b, Math.round(n))) : d;
};

export function normalizeColorAdjust(adj) {
  if (!adj || typeof adj !== 'object') return undefined;
  const def = defaultColorAdjust();
  const out = {
    brightness: clamp(adj.brightness, -100, 100, 0),
    contrast: clamp(adj.contrast, -100, 100, 0),
    saturation: clamp(adj.saturation, -100, 100, 0),
    exposure: clamp(adj.exposure, -100, 100, 0),
    sharpen: clamp(adj.sharpen, 0, 100, 0),
    highlights: clamp(adj.highlights, -100, 100, 0),
    shadows: clamp(adj.shadows, -100, 100, 0),
    temp: clamp(adj.temp, -100, 100, 0),
    tint: clamp(adj.tint, -100, 100, 0),
    vignette: clamp(adj.vignette, 0, 100, 0),
    grain: clamp(adj.grain, 0, 100, 0),
    fade: clamp(adj.fade, 0, 100, 0),
    soften: clamp(adj.soften, 0, 100, 0),
    filterIntensity: clamp(adj.filterIntensity, 0, 100, def.filterIntensity),
  };
  const allDefault = COLOR_ADJUST_FIELDS.every((f) => out[f.key] === f.def) && out.filterIntensity === 100;
  return allDefault ? undefined : out;
}

export function isIdentityAdjust(adj) {
  return !normalizeColorAdjust(adj);
}

// Blend simple preset CSS filters by filterIntensity (0..100%) and append 12-slider adjustments.
function scalePresetCssFilter(baseFilterCss, intensityPct) {
  const raw = String(baseFilterCss || '').trim();
  if (!raw || raw === 'none') return '';
  const k = Math.max(0, Math.min(1, Number(intensityPct ?? 100) / 100));
  if (k <= 0.005) return '';
  if (k >= 0.995) return raw;
  return raw.replace(/(brightness|contrast|saturate|sepia|grayscale|hue-rotate|blur|opacity)\(([^)]+)\)/g, (_, fn, arg) => {
    const num = parseFloat(arg);
    if (!Number.isFinite(num)) return `${fn}(${arg})`;
    if (fn === 'hue-rotate') return `${fn}(${(num * k).toFixed(1)}deg)`;
    if (fn === 'blur') return `${fn}(${(num * k).toFixed(2)}px)`;
    if (fn === 'sepia' || fn === 'grayscale') return `${fn}(${(num * k).toFixed(3)})`;
    // brightness, contrast, saturate, opacity default to 1.0
    return `${fn}(${(1 + (num - 1) * k).toFixed(3)})`;
  });
}

// width＝畫布闊度：柔化按畫布比例計，細預覽同大尺寸匯出先會一樣朦
export function buildColorAdjustCssFilter(adj, baseFilterCss = '', svgFilterId = '', width = 540) {
  const a = adj || defaultColorAdjust();
  const baseScaled = scalePresetCssFilter(baseFilterCss, a.filterIntensity ?? 100);
  const parts = baseScaled ? [baseScaled] : [];

  const bri = 1 + (Number(a.brightness || 0) * 0.45 + Number(a.exposure || 0) * 0.55 + Number(a.shadows || 0) * 0.2 - Number(a.highlights || 0) * 0.12 + Number(a.fade || 0) * 0.14) / 100;
  const con = 1 + (Number(a.contrast || 0) * 0.6 + Number(a.highlights || 0) * 0.16 - Number(a.shadows || 0) * 0.16 - Number(a.fade || 0) * 0.28 + Number(a.sharpen || 0) * 0.1) / 100;
  const sat = 1 + (Number(a.saturation || 0) * 0.85 - Number(a.fade || 0) * 0.18) / 100;

  if (Math.abs(bri - 1) > 0.004) parts.push(`brightness(${Math.max(0.2, Math.min(2.4, bri)).toFixed(3)})`);
  if (Math.abs(con - 1) > 0.004) parts.push(`contrast(${Math.max(0.35, Math.min(2.4, con)).toFixed(3)})`);
  if (Math.abs(sat - 1) > 0.004) parts.push(`saturate(${Math.max(0, Math.min(2.6, sat)).toFixed(3)})`);

  const temp = Number(a.temp || 0);
  if (temp > 2) {
    parts.push(`sepia(${(temp / 220).toFixed(3)})`, `hue-rotate(${(-temp * 0.08).toFixed(1)}deg)`);
  } else if (temp < -2) {
    parts.push(`hue-rotate(${(-temp * 0.22).toFixed(1)}deg)`, `saturate(${(1 + Math.abs(temp) * 0.0012).toFixed(3)})`);
  }

  const tint = Number(a.tint || 0);
  if (Math.abs(tint) > 2) {
    parts.push(`hue-rotate(${(tint * 0.35).toFixed(1)}deg)`);
  }

  if (svgFilterId && Number(a.sharpen || 0) > 4) {
    parts.push(`url(#${svgFilterId})`);
  }

  const soft = Math.max(0, Math.min(100, Number(a.soften || 0)));
  if (soft > 0) parts.push(`blur(${(soft / 100 * width * 0.05).toFixed(2)}px)`);

  return parts.filter(Boolean).join(' ') || 'none';
}

export function renderColorAdjustOverlays(scId, adj, extraStyle = '') {
  if (!adj || typeof adj !== 'object') return { svg: '', overlay: '' };
  const sharpen = Math.max(0, Math.min(100, Number(adj.sharpen || 0)));
  const vignette = Math.max(0, Math.min(100, Number(adj.vignette || 0)));
  const grain = Math.max(0, Math.min(100, Number(adj.grain || 0)));
  const fade = Math.max(0, Math.min(100, Number(adj.fade || 0)));

  let svg = '';
  if (sharpen > 4) {
    const s = +(sharpen / 140).toFixed(3);
    const center = +(1 + 4 * s).toFixed(3);
    const side = (-s).toFixed(3);
    svg = `<svg width="0" height="0" style="position:absolute;pointer-events:none;" aria-hidden="true"><defs><filter id="${scId}-sharp"><feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix="0 ${side} 0 ${side} ${center} ${side} 0 ${side} 0"/></filter></defs></svg>`;
  }

  const layers = [];
  if (fade > 2) {
    layers.push(`<div style="position:absolute;inset:0;pointer-events:none;background:rgba(28,32,48,${(fade / 340).toFixed(3)});mix-blend-mode:screen;"></div>`);
  }
  if (vignette > 2) {
    const a = Math.min(0.88, vignette / 115).toFixed(3);
    layers.push(`<div style="position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,0,0) ${Math.max(36, 72 - vignette * 0.32).toFixed(0)}%,rgba(0,0,0,${a}) 100%);"></div>`);
  }
  if (grain > 2) {
    const op = Math.min(0.28, grain / 320).toFixed(3);
    layers.push(`<div style="position:absolute;inset:0;pointer-events:none;opacity:${op};mix-blend-mode:overlay;background-image:repeating-radial-gradient(circle at 17% 32%,rgba(255,255,255,.38) 0 1px,transparent 1px 3px),repeating-radial-gradient(circle at 83% 68%,rgba(0,0,0,.45) 0 1px,transparent 1px 4px);"></div>`);
  }
  const overlay = layers.length
    ? `<div class="ac-adj-overlay" style="position:absolute;inset:0;pointer-events:none;${extraStyle}">${layers.join('')}</div>`
    : '';
  return { svg, overlay };
}
