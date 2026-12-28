import { rigOf } from './surface-map.mjs';
import { toneCss, toneMarkup, sweepCss, sweepTween, sweepEdge, sweepEdgeTween } from './filter-sweep.mjs';
import { canvasSize, clipSpeedOf, frames, effectiveFor, layerZ } from './model.mjs';
import { mediaSlotSpec, fieldsFor, glPresets, igFilters } from './presets-taxonomy.mjs';
import { placement, clipStyle } from './edit-geometry.mjs';
import { normalizeKeyframeTrack, baseValuesForLayer, baseValuesForClip } from './keyframes.mjs';
import { normalizeSpeedCurve } from './speed-curve.mjs';
import { normalizeVolumeCurve } from './volume-curve.mjs';
import { buildColorAdjustCssFilter, renderColorAdjustOverlays } from './color-adjust.mjs';
import {separatePasses} from './depth-scenes.mjs';
import {legacyBase,legacyScene} from './legacy-scenes.mjs';
import {filmProgram} from './film-treatment.mjs';
import {seamPlan,seamTween,atlasMarkup} from './visual-seam.mjs';
import {seamOverlayMarkup} from './seam-library.mjs';
import {atlasMask,maskMarkup} from './atlas-masks.mjs';
import {overlapPlan,overlapMarkup,overlapScript} from './overlap-seams.mjs';
import {pictureFilters,pictureMotion} from './picture-fx.mjs';
import { cropCss } from './crop.mjs';
import { stillUrl } from './still-url.mjs';
import { liveCutout, clipShade } from './cutout-clip.mjs';
import {setMarkup} from './presenter-sets.mjs';
import { normalizePin, pinWrap, pinTweens, livePin, clipPlane, clipPlaneTweens } from './corner-pin.mjs';
import {isCameraMove,cameraTimeline} from './camera-moves.mjs';
import {grades,backdrop,blurOf} from './workspace-options.mjs';
import {validTitleSpec,renderTitleTemplate} from './title-templates.mjs';
import {captionStack,creativeStack,typeCSS,usedTypes,fitFonts,facesIn} from './creative-fonts.mjs';
import {renderDeviceMockup,renderAtmosphere} from './mockup-atmosphere.mjs';
import {layerBlend} from './ac-primitives.mjs';
import {isAcComponent,renderAcComponent,AC_FONTS,AC_TEXT_FX} from './ac-components.mjs';
import {isAnyIgMotionOrVariant,renderIgMotionScene} from './ig-motion-pack.mjs';
import {isCutoutTemplate,renderCutoutBackdropScene} from './cutout-backdrop-templates.mjs';
import {isStickerPreset,renderStickerScene} from './stickers-svg-catalog.mjs';
import {isV7,renderV7,withSpeech,saidByEffect} from './v7/index.mjs';
import {isBrand,kitScene} from './brand-scenes.mjs';
import {defaultCaptionStyle, effectiveCaptionTrackStyle, normalizeCaptionStyle, normalizeCaptionTracks, normalizeColorAdjust} from './model.mjs';
import {buildScreenKitScene,captionOnlyTweens} from './screen-kit-runtime.mjs';

export const escAttr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const EASE_MAP = {
  'apple-out': 'power3.out',
  smooth: 'sine.inOut',
  punch: 'back.out(1.7)',
  spring: 'elastic.out(1, 0.65)',
  'expo-out': 'expo.out',
  linear: 'none',
};

function kfSegmentEaseExpr(a, b) {
  if (b.ease === 'custom' && Array.isArray(b.bezier) && b.bezier.length === 4) {
    const [x1, y1, x2, y2] = b.bezier.map((v) => Number(v));
    return `function(p){p=p<0?0:p>1?1:p;var l=0,h=1,s=p,c1=${x1},c2=${x2},d1=${y1},d2=${y2};for(var i=0;i<8;i++){var u=1-s,x=3*u*u*s*c1+3*u*s*s*c2+s*s*s-p;if(x<0)l=s;else h=s;var dx=3*u*u*c1+6*u*s*(c2-c1)+3*s*s*(1-c2);var nx=Math.abs(dx)>1e-5?s-x/dx:(l+h)*.5;s=nx>l&&nx<h?nx:(l+h)*.5;}var u=1-s;return 3*u*u*s*d1+3*u*s*s*d2+s*s*s;}`;
  }
  if ((a.smooth || b.smooth) && b.ease !== 'custom') {
    const span = Math.max(0.001, b.t - a.t);
    const x1 = Math.max(0.01, Math.min(0.99, (a.smooth ? (a.outDu ?? span * 0.38) : span * 0.25) / span));
    const y1 = a.smooth ? (a.outDy ?? 0) : 0;
    const x2 = Math.max(0.01, Math.min(0.99, 1 + (b.smooth ? (b.inDu ?? -span * 0.38) : -span * 0.25) / span));
    const y2 = 1 + (b.smooth ? (b.inDy ?? 0) : 0);
    return `function(p){p=p<0?0:p>1?1:p;var l=0,h=1,s=p,c1=${x1.toFixed(4)},c2=${x2.toFixed(4)},d1=${y1.toFixed(4)},d2=${y2.toFixed(4)};for(var i=0;i<8;i++){var u=1-s,x=3*u*u*s*c1+3*u*s*s*c2+s*s*s-p;if(x<0)l=s;else h=s;var dx=3*u*u*c1+6*u*s*(c2-c1)+3*s*s*(1-c2);var nx=Math.abs(dx)>1e-5?s-x/dx:(l+h)*.5;s=nx>l&&nx<h?nx:(l+h)*.5;}var u=1-s;return 3*u*u*s*d1+3*u*s*s*d2+s*s*s;}`;
  }
  return `'${EASE_MAP[b.ease] || 'power3.out'}'`;
}

export const kfEaseExpr = kfSegmentEaseExpr;
export function buildKeyframeGsapScript(targetSel, kfTrack, dur, offsetSec = 0, brSel = '', opts = {}) {
  if (!kfTrack?.enabled || !Array.isArray(kfTrack.points) || !kfTrack.points.length) return '';
  const pts = kfTrack.points;
  const p0 = pts[0];
  const centered = Boolean(opts?.centeredVideo);
  const sxSign = centered && opts?.flipH ? -1 : 1;
  const sySign = centered && opts?.flipV ? -1 : 1;
  const cropped = centered && pts.some((pt) => pt.crop), cropOf = (pt) => (cropped ? `,clipPath:'${cropCss(pt.crop, pt.borderRadius)}'` : '');
  const fmtProps = (pt) => centered
    ? `x:0,y:0,left:'${(50 + Number(pt.x || 0)).toFixed(2)}%',top:'${(50 + Number(pt.y || 0)).toFixed(2)}%',xPercent:-50,yPercent:-50,scaleX:${+(Number(pt.scaleX ?? 1) * sxSign).toFixed(4)},scaleY:${+(Number(pt.scaleY ?? 1) * sySign).toFixed(4)},rotation:${Number(pt.rotate || 0)},opacity:${Number(pt.opacity ?? 1)}${cropOf(pt)}`
    : `xPercent:${pt.x},yPercent:${pt.y},scaleX:${pt.scaleX},scaleY:${pt.scaleY},rotation:${pt.rotate},opacity:${pt.opacity}`;
  // 起步值向下取整：片段用準確時間出現，四捨五入會遲零點幾毫秒，第一格就會閃出未擺位嘅畫面
  const from = (Math.floor(Number(offsetSec) * 1000 + 1e-6) / 1000).toFixed(3);
  // 由零秒開始嘅片段同圖層：時間軸本身企喺零，唔會補畫起步值，所以要即時套用
  let script = `tl.set(${JSON.stringify(targetSel)},{${fmtProps(p0)}${Number(from) === 0 ? ',immediateRender:true' : ''}},${from});`;
  if (brSel) {
    script += `tl.set(${JSON.stringify(brSel)},{borderRadius:'${p0.borderRadius}px'},${from});`;
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const segDur = Math.max(0.01, b.t - a.t);
    const gsEase = kfSegmentEaseExpr(a, b);
    const at = Number(offsetSec) + a.t;
    script += `tl.to(${JSON.stringify(targetSel)},{${fmtProps(b)},duration:${segDur.toFixed(3)},ease:${gsEase}},${at.toFixed(3)});`;
    if (brSel && b.borderRadius !== a.borderRadius) {
      script += `tl.to(${JSON.stringify(brSel)},{borderRadius:'${b.borderRadius}px',duration:${segDur.toFixed(3)},ease:${gsEase}},${at.toFixed(3)});`;
    }
  }
  return script;
}

export function formatCueText(cue, cs) {
  let raw = String(cue?.text || '');
  const hw = String(cue?.highlightWord || '').trim();
  const hiColor = escAttr(cs?.accentColor || '#818cf8');
  if (/\*[^*]+\*/.test(raw)) {
    return raw.split(/(\*[^*]+\*)/g).map((part) => {
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return `<em class="ac-cue-hi" style="font-style:normal;color:${hiColor};">${escHtml(part.slice(1, -1))}</em>`;
      }
      return escHtml(part);
    }).join('');
  }
  if (hw && raw.includes(hw)) {
    const idx = raw.indexOf(hw);
    return `${escHtml(raw.slice(0, idx))}<em class="ac-cue-hi" style="font-style:normal;color:${hiColor};">${escHtml(hw)}</em>${escHtml(raw.slice(idx + hw.length))}`;
  }
  return escHtml(raw);
}

export function captionPlan(p, duration, trackId = null) {
  const ts = p.trackStates || {};
  const rawCues = Array.isArray(p.captionCues) && p.captionCues.length
    ? p.captionCues.filter((c) => c && c.text && Number(c.end) > Number(c.start))
    : (effectiveFor(p.clips?.[0], p).caption !== 'off' && p.text ? [{ id: '__project_caption__', track: 'T', start: 0, end: duration, text: p.text }] : []);
  return rawCues
    .map((c) => ({ ...c, track: /^T([2-6])?$/.test(String(c.track || '').toUpperCase()) ? String(c.track).toUpperCase() : 'T' }))
    .filter((c) => (!trackId || c.track === trackId) && !ts[c.track]?.hidden && !saidByEffect(p, c));
}

export function activeCaptionTracksFor(p) {
  const tracks = normalizeCaptionTracks(p.captionTracks, p.captionStyle);
  const cueTracks = new Set((p.captionCues || []).map((c) => (typeof c?.track === 'string' && /^T([2-6])?$/.test(c.track.trim().toUpperCase()) ? c.track.trim().toUpperCase() : 'T')));
  const out = [...tracks];
  for (const tid of cueTracks) {
    if (!out.some((x) => x.id === tid)) {
      const base = normalizeCaptionStyle(p.captionStyle);
      const idx = out.length;
      out.push({ id: tid, label: tid === 'T' ? '主字幕 T1' : `字幕軌 ${tid}`, style: normalizeCaptionStyle({ ...base, yPct: Math.max(12, Math.min(88, base.yPct - 10 * idx)) }) });
    }
  }
  return out;
}

const hexToRgb = (hex, fallback = '0,0,0') => {
  const s = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(s)) return fallback;
  return `${parseInt(s.slice(0, 2), 16)},${parseInt(s.slice(2, 4), 16)},${parseInt(s.slice(4, 6), 16)}`;
};

// 系統 CJK 字體：以 local() 宣告，令 HyperFrames lint 知道來源；本機渲染用已安裝字體
export const SYSTEM_FONT_FACES = `@font-face { font-family: 'PingFang TC'; src: local('PingFang TC'), local('PingFangTC-Regular'); } @font-face { font-family: 'PingFang HK'; src: local('PingFang HK'), local('PingFangHK-Regular'); } @font-face { font-family: 'Noto Sans TC'; src: local('Noto Sans TC'), local('NotoSansTC-Regular'); } @font-face { font-family: 'Noto Sans CJK TC'; src: local('Noto Sans CJK TC'); } @font-face { font-family: 'Microsoft JhengHei'; src: local('Microsoft JhengHei'); } @font-face { font-family: 'Songti TC'; src: local('Songti TC'), local('STSongti-TC-Regular'); } @font-face { font-family: 'Noto Serif TC'; src: local('Noto Serif TC'); } @font-face { font-family: 'Yuanti TC'; src: local('Yuanti TC'); } @font-face { font-family: 'SF Pro Rounded'; src: local('SF Pro Rounded'); } @font-face { font-family: 'Avenir Next Condensed'; src: local('Avenir Next Condensed'); } @font-face { font-family: 'SF Mono'; src: local('SF Mono'), local('SFMono-Regular'); } @font-face { font-family: 'Hiragino Sans'; src: local('Hiragino Sans'); }`;
export const EDITORIAL_FACES=`
@font-face{font-family:CutMing;font-weight:400 600;src:local('NotoSerifTC-Medium'),local('STSongti-TC-Regular')}
@font-face{font-family:CutMing;font-weight:601 900;src:local('NotoSerifTC-Bold'),local('STSongti-TC-Bold')}
@font-face{font-family:CutGothic;font-weight:300 550;src:local('NotoSansTC-Medium'),local('PingFangTC-Medium')}
@font-face{font-family:CutGothic;font-weight:551 750;src:local('NotoSansTC-Bold'),local('PingFangTC-Semibold')}
@font-face{font-family:CutGothic;font-weight:751 950;src:local('NotoSansTC-Black'),local('PingFangTC-Semibold')}`;

// 內建風格字體（開源，精簡為常用繁中字，見 public/assets/fonts/LICENSES.md）。prefix：舞台用 /assets/fonts/，匯出用 media/fonts/。
export const STYLE_FONT_FILES = [['AC Iansui','ac-iansui'],['AC Huninn','ac-huninn'],['AC ChenYu','ac-chenyu'],['AC Marker Gothic','ac-lxgw-marker'],['AC Cubic11','ac-cubic11'],['AC WenKai','ac-wenkai'],['AC Chocolate','ac-chocolate'],['AC Caveat','ac-caveat'],['AC Permanent Marker','ac-permanent-marker'],['AC Special Elite','ac-special-elite']];
export const styleFontFaces = (prefix = '/assets/fonts/', code = null) => STYLE_FONT_FILES.filter(([n]) => code === null || code.includes(n)).map(([n, f]) => `@font-face { font-family: '${n}'; src: url('${prefix}${f}.woff2') format('woff2'); font-display: block; }`).join(' ');
export function captionStyles(w, h, rawStyle, trackId = null) {
  const cs = normalizeCaptionStyle(rawStyle || defaultCaptionStyle());
  const baseSize = Math.max(12, Math.min(w * 0.055, h * 0.085));
  const size = Math.round(baseSize * (cs.sizePct / 100));
  const fam = captionStack(cs.font);
  const alpha = (cs.bgOpacity / 100).toFixed(2);
  const bgRgb = hexToRgb(cs.bgColor || '#0c0e16', '12,14,22');
  const rad = `${Math.round(cs.bgRadius ?? 12)}px`;
  const padY = `${((cs.bgPadding ?? 10) * 0.024).toFixed(2)}em`;
  const padX = `${((cs.bgPadding ?? 10) * 0.062).toFixed(2)}em`;
  let pillCss = `background:rgba(${bgRgb},${alpha});padding:${padY} ${padX};border-radius:${rad};`;
  if (cs.style === 'outline') {
    pillCss = `background:transparent;padding:.14em .32em;`;
  } else if (cs.style === 'glass') {
    pillCss = `background:rgba(${bgRgb},${Math.min(0.76, cs.bgOpacity / 100).toFixed(2)});backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,0.22);padding:${padY} ${padX};border-radius:${rad};`;
  } else if (cs.style === 'editorial') {
    pillCss = `background:rgba(255,255,255,${Math.max(0.85, cs.bgOpacity / 100).toFixed(2)});color:#0f172a;padding:${padY} ${padX};border-radius:${rad};letter-spacing:-0.01em;`;
  } else if (cs.style === 'karaoke') {
    pillCss = `background:rgba(${bgRgb},${alpha});border-bottom:3px solid ${cs.accentColor};padding:${padY} ${padX};border-radius:${rad};`;
  }
  const strokeCss = cs.strokeWidth > 0 ? `-webkit-text-stroke:${cs.strokeWidth}px ${escAttr(cs.strokeColor)};paint-order:stroke fill;` : '';
  const shOp = Math.max(0, Math.min(1, (cs.shadowOpacity ?? 75) / 100));
  const shRgb = hexToRgb(cs.shadowColor || '#000000', '0,0,0');
  const shX = Number(cs.shadowX || 0);
  const shY = Number(cs.shadowDist ?? 2);
  const shBlur = Number(cs.shadowBlur ?? 8);
  const shadowParts = [];
  if (cs.style === 'outline') {
    shadowParts.push('0 2px 0 rgba(0,0,0,.92)', '0 -2px 0 rgba(0,0,0,.92)', '2px 0 0 rgba(0,0,0,.92)', '-2px 0 0 rgba(0,0,0,.92)');
  }
  if ((shBlur > 0 || shY !== 0 || shX !== 0) && shOp > 0.01) {
    shadowParts.push(`${shX}px ${shY}px ${shBlur}px rgba(${shRgb},${shOp.toFixed(2)})`);
  }
  const shadowCss = shadowParts.length ? `text-shadow:${shadowParts.join(',')};` : '';
  const weight = cs.bold === false ? 400 : 700;
  const fStyle = cs.italic ? 'italic' : 'normal';
  const deco = cs.underline ? 'text-decoration:underline;' : '';
  const vert = cs.direction === 'vertical' ? 'writing-mode:vertical-rl;text-orientation:upright;margin:0 auto;' : '';
  const ls = cs.letterSpacing ? `letter-spacing:${cs.letterSpacing}px;` : '';
  const lh = Number(cs.lineHeight || 1.32).toFixed(2);
  const sel = trackId ? `.ac-cue-stack[data-sub-track="${trackId}"]` : '.ac-cue-stack';
  return `${sel}{position:absolute;left:7%;right:7%;top:${cs.yPct}%;transform:translateY(-50%);z-index:${trackId === 'T2' ? 101 : 100};pointer-events:none;text-align:center;font:${fStyle} ${weight} ${size}px/${lh} ${fam};${ls}${deco}color:${escAttr(cs.textColor)};}
  ${sel} .ac-cue-line{max-width:100%;overflow-wrap:anywhere;white-space:pre-wrap}${sel} .ac-cue-line span{display:inline-block;max-width:100%;box-sizing:border-box;${pillCss}${strokeCss}${shadowCss}${vert}}`;
}

export function allCaptionStylesCss(w, h, p) {
  const tracks = activeCaptionTracksFor(p);
  return tracks.map((tr) => captionStyles(w, h, effectiveCaptionTrackStyle(tr.id, p), tr.id)).join('\n');
}

export function buildCaptionStacksInnerHtml(p, totalDur, forExport = false) {
  const tracks = activeCaptionTracksFor(p);
  const stacks = [];
  let flatIdx = 0;
  for (const tr of tracks) {
    const effStyle = effectiveCaptionTrackStyle(tr.id, p);
    const cues = captionPlan(p, totalDur, tr.id);
    const linesHtml = cues.map((c) => {
      const idAttr = forExport ? `id="caption-${flatIdx++}"` : `data-cue-id="${escAttr(c.id || '__project_caption__')}"`;
      const styleOrHidden = forExport ? 'style="display:none"' : `hidden data-in="${Number(c.start)}" data-out="${Number(c.end)}"`;
      return `<div ${idAttr} class="ac-cue-line" data-sub-track="${escAttr(tr.id)}" ${styleOrHidden}><span>${formatCueText(c, effStyle)}</span></div>`;
    }).join('');
    stacks.push(`<div class="ac-cue-stack" data-sub-track="${escAttr(tr.id)}">${linesHtml}</div>`);
  }
  return stacks.join('');
}

export const toneId = (layer) => `ac-tone-${String(layer?.id || 'x').replace(/[^\w-]/g, '_')}`;
export function filterLayerCssFor(layer, width = 540) {
  const look = layer?.props?.look || 'none';
  const base = filterCssFor({ filter: look }, { look });
  const adj = layer?.props?.adjust ? normalizeColorAdjust(layer.props.adjust) : null;
  const f = buildColorAdjustCssFilter(adj, base === 'none' ? '' : base, '', width);
  return [f && f !== 'none' ? f : '', toneCss(layer?.props?.tone, toneId(layer))].filter(Boolean).join(' ');
}
const SLOT_PALETTE = ['#e8875a','#4f8cff','#2fbf71','#f2c94c','#8b5cf6','#ec4899','#0ea5e9','#64748b'];

export function filterCssFor(clip, eff) {
  const baseLook = {
    mono: 'grayscale(1)',
    warm: 'sepia(0.35) saturate(1.22) contrast(1.06)',
    noir: 'grayscale(1) contrast(1.42) brightness(0.92)',
  }[eff.look] || '';
  const f = clip?.filter || 'none';
  const extra = {
    'deep-glow': 'brightness(1.08) contrast(1.08) saturate(1.18) drop-shadow(0 0 18px rgba(251,191,36,0.35))',
    bloom: 'brightness(1.12) saturate(1.12)',
    'light-sweep': 'contrast(1.06)',
    'rgb-split': 'saturate(1.24) contrast(1.12)',
    'digital-glitch': 'contrast(1.25) hue-rotate(-8deg)',
    'vhs-tape': 'saturate(0.86) contrast(1.15) sepia(0.14)',
    'film-stock': 'sepia(0.22) contrast(1.12) saturate(1.08)',
    halation: 'contrast(1.08) saturate(1.25)',
    halftone: 'contrast(1.3) grayscale(0.15)',
    'flash-blink': 'brightness(1.05)',
    'camera-wiggle': 'contrast(1.08) saturate(.92)',
    'radial-blur': 'contrast(1.05)',
    'motion-trail': 'saturate(1.1)',
    'posterize-time': 'contrast(1.1)',
    vignette: 'contrast(1.06)',
  }[f] || grades.find(g=>g[0]===f)?.[3] || igFilters.find(x=>x.id===f)?.css || '';
  return [baseLook, extra].filter(Boolean).join(' ') || 'none';
}

export function legacyLook(root, props = {}) {
  const font = AC_FONTS[props.lookFont] ? AC_FONTS[props.lookFont][1] : '';
  const fx = AC_TEXT_FX[props.lookTextFx] ? props.lookTextFx : 'none';
  const col = /^#[0-9a-f]{6}$/i.test(String(props.lookFxColor || '')) ? props.lookFxColor : '';
  const tr = Number.isFinite(Number(props.lookTracking)) && props.lookTracking !== '' && props.lookTracking !== undefined ? Math.max(-0.08, Math.min(0.4, Number(props.lookTracking))) : null;
  const sel = `${root} :is(h1,h2,h3,h4,p,span,b,strong,em,div,li,small,figcaption,i,label)`;
  let css = '';
  if (font) css += `${root},${sel}{font-family:${font}!important}`;
  if (tr !== null) css += `${sel}{letter-spacing:${tr}em!important}`;
  const c = col || '#111111';
  const T = {
    outline: `-webkit-text-stroke:.12em ${c};paint-order:stroke fill`,
    'outline-thick': `-webkit-text-stroke:.2em ${col || '#ffffff'};paint-order:stroke fill`,
    'shadow-hard': `text-shadow:.06em .06em 0 ${col || '#ff5a36'}!important`,
    'shadow-soft': `text-shadow:0 .08em .4em ${col ? col + '99' : 'rgba(0,0,0,.55)'}!important`,
    glow: `text-shadow:0 0 .12em ${col || '#ffffff'},0 0 .45em ${col || '#8b5cf6'},0 0 .9em ${col || '#8b5cf6'}!important`,
    band: `background:${col || '#111111'}!important;color:#fff!important;-webkit-text-fill-color:#fff!important;padding:.05em .3em;border-radius:.12em;box-decoration-break:clone;-webkit-box-decoration-break:clone`,
    cutout: `background:#fffdf5!important;color:#111!important;-webkit-text-fill-color:#111!important;padding:.04em .2em;box-shadow:.05em .07em 0 rgba(0,0,0,.3);transform:rotate(-1.5deg);display:inline-block`,
  };
  if (fx !== 'none') {
    const leaf = `${root} :is(h1,h2,h3,h4,p,span,b,strong,em,li,small,figcaption,label):not(:has(*))`;
    css += `${leaf}{${T[fx]}}`;
  }
  return css;
}

export function buildLayerDomAndGsap(scId, layer, resolveMediaSrc, isStageMode, depthPass = 'all', subjectSrc='',captionFont='sans', mockupVeil = false, ratio = 9/16, canvas = null) {
  const pid = String(layer.presetId || layer.kind || 'fx');
  const props = layer.props || {};
  const spec = mediaSlotSpec[pid];
  const themeDark = props.theme !== 'light';
  // 使用者揀咗主色就用佢；舊效果入面寫死嘅紫色，用色相旋轉整體換成同一色系（只作用喺效果圖層，唔郁底片）。
  const userAccent = /^#[0-9a-f]{6}$/i.test(String(props.accent || '')) ? String(props.accent) : '';
  const accent = userAccent || glPresets.find((g) => g.id === pid)?.accent || '#4f46e5';
  const hueOf = (h) => { const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return null; let x = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (x * 60 + 360) % 360; };
  const satOf = (h) => { const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx ? (mx - mn) / mx : 0; };
  const recolor = userAccent && !isV7(pid) && !String(pid).startsWith('ac-') ? (() => { const h = hueOf(userAccent); const sat = satOf(userAccent); if (h === null || sat < 0.12) return 'saturate(0.05)'; const base = hueOf(glPresets.find((g) => g.id === pid)?.accent || '#7c6fd0') ?? 250; return `hue-rotate(${Math.round(h - base)}deg) saturate(${Math.min(1.6, 0.6 + sat).toFixed(2)})`; })() : '';
  const items = fieldsFor(pid,layer.label,props.items);
  const slotMedia = Array.isArray(props.slotMedia) ? props.slotMedia : [];
  const opacity = Number(layer.opacity ?? 1);
  const scale = Number(layer.scale ?? 1);
  const scaleX = Number.isFinite(Number(layer.scaleX)) ? Number(layer.scaleX) : scale;
  const scaleY = Number.isFinite(Number(layer.scaleY)) ? Number(layer.scaleY) : scale;
  const offsetX = Number(layer.x ?? 0);
  const offsetY = Number(layer.y ?? 0);
  const rot = Number(layer.rotate ?? 0);
  const dur = Math.max(0.4, Number(layer.duration) || 3.2);

  let html = '';
  let css = '';
  let gsapScript = '';

  const slotCard = (i, total, extraStyle = '', extraClass = 'ac-slot-card') => {
    const mId = slotMedia[i] || '';
    const src = mId ? resolveMediaSrc(mId) : '';
    const col = SLOT_PALETTE[i % SLOT_PALETTE.length];
    const mediaHtml = src
      ? `<video src="${escAttr(src)}" muted playsinline loop preload="auto" style="width:100%;height:100%;object-fit:cover;display:block;"></video>`
      : `<svg viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true"><rect width="100" height="140" fill="${col}"/><g transform="rotate(${(i%4)*35} 50 70)" fill="none" stroke="#eeeaff" opacity=".56">${[16,28,40,52,64].map(r=>`<circle cx="${i%2?70:24}" cy="74" r="${r}" stroke-width="1.8"/>`).join('')}</g><rect x="10" y="119" width="21" height="2" fill="#eeeaff"/></svg>`;
    return `<div id="${scId}-slot-${i}" class="${extraClass}" data-slot-idx="${i}" data-depth-pass="${depthPass}" style="${extraStyle}">${mediaHtml}</div>`;
  };

  const legacy = { pid, props, spec, themeDark, accent, items, slotMedia, opacity, dur, scId, depthPass, subjectSrc, isStageMode, slotCard, escHtml, escAttr };
  ({ html, css, gsapScript } = legacyBase(legacy));

  if (isBrand(pid)) {
    ({html,css,gsapScript}=kitScene(scId,layer,slotCard,escHtml,dur,captionFont));
  } else if (isV7(pid)) {
    ({ html, css, gsapScript } = renderV7({ id: pid, sc: scId, lines: props.items, lang: props.lang ?? 0, ratio, opacity, props, accent: userAccent, speech: layer.speech, space: layer.space, dur }));
  } else if (isAnyIgMotionOrVariant(pid)) {
    const _ig = renderIgMotionScene({ id: pid, sc: scId, lines: Array.isArray(props.items) ? props.items : [], esc: escHtml, accent, opacity, duration: dur, lang: props.lang ?? 0, fontFamily: creativeStack(props.typeface) || '', slotMedia, stage: isStageMode, hud: props.hud === true });
    if (_ig) ({ html, css, gsapScript } = _ig);
  } else if (isCutoutTemplate(pid)) {
    const _ct = renderCutoutBackdropScene({ id: pid, sc: scId, pass: depthPass === 'front' ? 'front' : 'rear', lines: Array.isArray(props.items) ? props.items : [], esc: escHtml, opacity, duration: dur, lang: props.lang ?? 0, subjectSrc, stage: isStageMode });
    if (_ct) ({ html, css, gsapScript } = _ct);
  } else if (isStickerPreset(pid)) {
    const _sk = renderStickerScene({ id: pid, sc: scId, accent, opacity, duration: dur, lines: Array.isArray(props.items) ? props.items : [], esc: escHtml });
    if (_sk) ({ html, css, gsapScript } = _sk);
  } else if (isAcComponent(pid)) {
    ({ html, css, gsapScript } = renderAcComponent(scId, layer, escHtml, dur, opacity, resolveMediaSrc, ratio));
  } else if (pid.startsWith('mockup-') || props.mockup) {
    ({ html, css, gsapScript } = renderDeviceMockup(scId, layer, props, resolveMediaSrc, escAttr, escHtml, dur, opacity, themeDark, mockupVeil ? { veil: true } : null));
  } else if (pid.startsWith('atmo-') || props.atmosphere) {
    ({ html, css, gsapScript } = renderAtmosphere(scId, layer, props, dur, opacity));
  } else if (validTitleSpec(props.titleSpec)) {
    const tplLines = Array.isArray(props.items) && props.items.length ? props.items : props.titleSpec.fields.map((f) => f.defaultText);
    ({ html, css, gsapScript } = renderTitleTemplate(scId, props.titleSpec, tplLines, escHtml, dur, opacity, themeDark));
  } else {
    ({ html, css, gsapScript } = legacyScene(legacy, { html, css, gsapScript }));
  }
  const override=creativeStack(props.typeface);
  if(override&&!isBrand(pid)&&!isAcComponent(pid)&&!isV7(pid))css+=`#${scId},#${scId} *{font-family:${override}!important}`;
  // 舊效果、標題樣板的「文字外觀」：字體、文字加工、字距；已選「標題字體」時以該字體為準。
  if(!isBrand(pid)&&!isAcComponent(pid)&&!isV7(pid))css+=legacyLook(`#${scId}`,override?{...props,lookFont:''}:props);
  // 齊字保護：按呢個圖層真正會顯示嘅字，換走缺字字體（四語通用）
  const shownText = [html.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ''), gsapScript.replace(/[\x00-\x7f]+/g, ''), ...(Array.isArray(props.items) ? props.items : [])].join('');
  if (!isV7(pid)) { css = fitFonts(css, shownText); html = fitFonts(html, shownText); }
  const hasBR = props.borderRadius !== undefined && props.borderRadius !== null && props.borderRadius !== '' && Number.isFinite(Number(props.borderRadius));
  if (hasBR) {
    const br = Math.max(0, Math.min(200, Number(props.borderRadius)));
    if (isAcComponent(pid)) {
      css += `#${scId}-ac{--rad:${br}px!important;}#${scId}-ac :is(.acc,.cardish,.pcard,.frame,.card,.box,.pill,.panel,.paper,.sheet,.win,.row){border-radius:${br}px!important;overflow:hidden;}`;
    } else {
      css += `#${scId} :is(.ac-slot-card,.ac-step-row,.panel,.card,.box,.frame,.tile,.sheet,.window,.win,.row,.board,.plate,.photo,.media,.thumb,.mk-frame,.mk-screen,.kit-card,.kit-box,.kit-img,img,video),#${scId}-card,#${scId}-dev,#${scId}-wrap > :is(div,section,article,figure):not([style*="inset:0"]){border-radius:${br}px!important;overflow:hidden;}`;
    }
  }
  const kfTrack = normalizeKeyframeTrack(props.keyframes, baseValuesForLayer(layer), dur);
  const kf = kfTrack?.enabled && kfTrack.points?.length ? kfTrack : null;
  const savedPin = normalizePin(layer.pin), pin = savedPin?.on ? savedPin : null, [cw, ch] = canvas || (ratio >= 1 ? [1920, 1920 / ratio] : [1080, 1080 / ratio]);
  const brSel = kf
    ? (isAcComponent(pid)
        ? `#${scId}-ac .acc,#${scId}-ac .cardish,#${scId}-ac .pcard,#${scId}-ac .frame`
        : `#${scId} .ac-slot-card,#${scId} .panel,#${scId} .card,#${scId} .box,#${scId}-card,#${scId}-dev`)
    : '';
  const outDur = Math.max(0, Math.min(dur * 0.45, Number(props.outDur ?? 0)));
  const extraMotionScript = kf
    ? buildKeyframeGsapScript(pin ? `#${scId}-mv` : `#${scId}`, kf, dur, 0, brSel) + (pin ? pinTweens(scId, pin, kf.points, 0, cw, ch, kfSegmentEaseExpr) : '')
    : (outDur > 0.05 && dur > (Number(props.inDur ?? 0.45) + outDur + 0.05))
      ? `tl.to('#${scId}', { opacity: 0, duration: ${outDur.toFixed(3)}, ease: 'power2.in' }, ${(dur - outDur).toFixed(3)});`
      : '';
  const scaleCss = Math.abs(scaleX - scaleY) < 0.001 ? `scale(${scaleX})` : `scale(${scaleX},${scaleY})`;
  const baseTransform = kf ? '' : `transform:translate(${offsetX}%,${offsetY}%) rotate(${rot}deg) ${scaleCss};`;
  const fontPrefix = isStageMode ? '/assets/' : '../media/';
  return `<template>
  <div id="${scId}" data-composition-id="${scId}" style="width:100%;height:100%;position:relative;pointer-events:none;${pin ? '' : baseTransform}${recolor ? `filter:${recolor};` : ''}">
    <style${isStageMode ? ' data-faces' : ''}>
      @font-face { font-family: 'AlterInter'; src: url('${fontPrefix}Inter.ttf') format('truetype'); }
      @font-face { font-family: 'AlterLora'; src: url('${fontPrefix}Lora.ttf') format('truetype'); }
      @font-face { font-family: 'AlterMono'; src: url('${fontPrefix}JetBrainsMono.ttf') format('truetype'); }
      ${SYSTEM_FONT_FACES}${EDITORIAL_FACES}
      ${styleFontFaces(isStageMode ? '/assets/fonts/' : '../media/fonts/', css + html)}${isStageMode ? '\n    </style>\n    <style>' : ''}
      ${css}
    </style>
    ${pin ? `<style>#${scId}-mv svg[id$="-v7"]{overflow:visible!important}</style>${pinWrap(scId, pin, cw, ch, html, baseTransform)}` : html}
    <script>
      (function () {
        window.__timelines = window.__timelines || {};
        var tl = gsap.timeline({ paused: true });
        ${gsapScript}
        ${extraMotionScript}
        window.__timelines['${scId}'] = tl;
      })();
    </script>
  </div>
</template>
`;
}

export function buildLiveStageHtml(p, urlsMap = {}, personUrlsMap = {}, ratios = {}, opts = {}) {
  const initialTimeSec = Math.max(0, Number(opts?.initialTimeSec) || 0);
  const [w, h] = canvasSize(p),FPS=p.fps||30;
  const clips = p.clips || [];
  const layers = Array.isArray(p?.layers) ? p.layers : [];

  let cursorSec = 0;
  const videoHtml = [];
  const gradeTweens=[];
  const clipKfTweens = [];
  const personHtml = [];
  const entries=placement(p),{seams,holds}=seamPlan(entries,p),overlaps=overlapPlan(entries);
  const orderedEntries = [...entries].sort((a, b) => a.track - b.track || a.at - b.at || a.idx - b.idx);
  const ts = p.trackStates || {};
  for (const {clip:c,idx:i,at,track,duration:entryDur} of orderedEntries) {
    const vHidden = Boolean(c.hidden || ts[`V${track}`]?.hidden);
    const aMuted = Boolean(c.detached || (c.muted ?? p.muted) || ts[`V${track}`]?.muted || ts[`A${c.audioTrack || track}`]?.muted);
    const spd = clipSpeedOf(c, p);
    const srcDur = Math.max(0.05, Number(c.end) - Number(c.start));
    const dur = Math.max(0.05, Number(entryDur) || (frames(c, spd, FPS) / FPS));
    const eff = effectiveFor(c, p);
    const treatment=filmProgram(c.filter,i,dur),base=filterCssFor(c,eff);
    const adjCss = buildColorAdjustCssFilter(c.adjust, base === 'none' ? '' : base, `clip_adj_${i}-sharp`, w);
    const adjOverlays = renderColorAdjustOverlays(`clip_adj_${i}`, c.adjust);
    const gradeCss=[adjCss === 'none' ? '' : adjCss, treatment.extra].filter(Boolean).join(' ');
    gradeTweens.push(treatment.motion.replaceAll('AT',String(at)));
    const blendMode = ['normal', 'screen', 'multiply', 'overlay', 'lighten'].includes(c.blendMode) ? c.blendMode : (c.blend === 'screen' ? 'screen' : 'normal');
    // 移除咗背景就播透明片；佢由已去背嗰段開始計時
    const whole = urlsMap[c.id] || `/showcase-media/${c.id}.mp4`, cut = liveCutout(c), src = cut ? `/fxmedia/${cut.file}` : whole, mIn = cut ? Math.max(0, c.start - cut.from) : c.start;
    const picture = cut?.file.endsWith('.png') ? src : cut ? '' : stillUrl(whole), shade = clipShade(c, w, Boolean(cut) || /#png$/.test(whole)), fCss = [gradeCss, shade].filter(Boolean).join(' ') || 'none';
    const clipBr = Number(c.borderRadius) > 0 ? `;border-radius:${Math.min(200, Number(c.borderRadius))}px;overflow:hidden` : '';
    const clipOp = Number.isFinite(Number(c.opacity)) ? Math.max(0, Math.min(1, Number(c.opacity))) : 1;
    const clipKf = c.keyframes?.enabled ? normalizeKeyframeTrack(c.keyframes, baseValuesForClip(c), dur) : null;
    const cPin = livePin(c);
    if (cPin) clipKfTweens.push(clipPlaneTweens([`clip-${i}`], cPin, clipKf, at, w, h, kfSegmentEaseExpr));
    const hasVideoKf = Boolean(clipKf?.enabled && clipKf.points?.length && !c.mockup);
    const styleClip = hasVideoKf
      ? { ...c, panX: 0, panY: 0, zoom: 1, scaleX: 1, scaleY: 1, rotate: 0, flipH: false, flipV: false }
      : c;
    const css=clipStyle(styleClip,ratios[c.id],w/h)+(ratios[c.id]?'':';object-fit:cover')+clipBr+`;opacity:${clipOp}`;
    const normSc = c.speedCurve?.enabled ? normalizeSpeedCurve(c.speedCurve) : null;
    const curveAttrs = normSc?.enabled ? ` data-speed-curve="${escAttr(JSON.stringify(normSc.points))}" data-src-dur="${srcDur.toFixed(4)}"` : '';
    const clipVolCurve = c.volumeCurve?.enabled ? normalizeVolumeCurve(c.volumeCurve) : null;
    const clipGainDb = Number(c.gainDb || 0);
    const volAttrs = ` data-gain-db="${clipGainDb}" data-fade-in="${Number(c.fadeIn || 0)}" data-fade-out="${Number(c.fadeOut || 0)}"${clipVolCurve?.enabled ? ` data-vol-curve="${escAttr(JSON.stringify(clipVolCurve.points))}"` : ''}`;
    if (clipKf?.enabled && clipKf.points?.length) {
      const kfSel = c.mockup ? rigOf(`clip_mk_${i}`, c.mockup) : `#v-${i}`;
      clipKfTweens.push(buildKeyframeGsapScript(kfSel, clipKf, dur, at, c.mockup ? '' : kfSel, hasVideoKf ? { centeredVideo: true, flipH: Boolean(c.flipH), flipV: Boolean(c.flipV) } : {}));
    }
    if (c.mockup) {
      const mkScId = `clip_mk_${i}`;
      const posterizeAttr = c.filter === 'posterize-time' ? ' data-posterize="12"' : '';
      const flipCss = `${c.flipH ? 'scaleX(-1)' : ''}${c.flipV ? ' scaleY(-1)' : ''}`.trim();
      const screenEl = picture
        ? `<img id="v-${i}" data-clip-idx="${i}" class="ac-grade-window ac-stage-still" src="${escAttr(picture)}" alt="" data-start="${at}" data-dur="${(dur + (holds.get(i) || 0)).toFixed(3)}" style="width:100%;height:100%;display:block;filter:${escAttr(fCss)};opacity:${clipOp};${flipCss ? `transform:${flipCss};` : ''}">`
        : `<video id="v-${i}" data-clip-idx="${i}" class="ac-stage-vid"${posterizeAttr}${curveAttrs}${volAttrs} src="${escAttr(src)}" data-start="${at}" data-dur="${dur.toFixed(3)}" data-hold="${holds.get(i)||0}" data-mstart="${mIn}" data-rate="${spd}" ${aMuted ? 'muted' : ''} playsinline preload="auto" style="width:100%;height:100%;display:block;filter:${escAttr(fCss)};opacity:${clipOp};${flipCss ? `transform:${flipCss};` : ''}"></video>`;
      const screenVid = `${screenEl}${adjOverlays.svg}${adjOverlays.overlay ? `<div class="ac-grade-window" data-start="${at}" data-dur="${dur}" style="position:absolute;inset:0;pointer-events:none;">${adjOverlays.overlay}</div>` : ''}`;
      const mkRes = renderDeviceMockup(mkScId, { presetId: c.mockup.presetId }, { mockup: c.mockup }, (id) => urlsMap[id] || `/showcase-media/${id}.mp4`, escAttr, escHtml, dur, 1, p.look !== 'clean', { videoHtml: screenVid, sourceRatio: ratios[c.id], canvasAspect: w / h,viewport:[w,h] });
      const bgHtml = c.mockup.bgMode === 'blur'
        ? `<video class="ac-stage-bg-still" src="${escAttr(whole)}" data-start="${at}" data-dur="${dur.toFixed(3)}" data-mstart="${c.start}" muted playsinline preload="metadata" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.14) translateZ(0);filter:blur(18px) brightness(0.42);"></video>`
        : c.mockup.bgMode === 'solid'
          ? `<div class="ac-grade-window" data-start="${at}" data-dur="${dur.toFixed(3)}" style="position:absolute;inset:0;background:${backdrop(p)};"></div>`
          : '';
      const mkHtml = `<div class="ac-stage-layer" data-scid="${mkScId}" data-start="${at}" data-dur="${dur.toFixed(3)}" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;"><style>${mkRes.css}</style>${mkRes.html}<script>(function(){window.__timelines=window.__timelines||{};var tl=gsap.timeline({paused:true});${mkRes.gsapScript}window.__timelines['${mkScId}']=tl;})();</script></div>`;
      videoHtml.push(`<div id="seam-${i}" style="position:absolute;inset:0;pointer-events:none;z-index:${track};mix-blend-mode:${blendMode};${vHidden?'visibility:hidden':''}">${bgHtml}${clipPlane(`clip-${i}`, cPin, w, h, mkHtml)}</div>`);
    } else {
      const posterAttr = c.filter === 'posterize-time' ? ' data-posterize="12"' : '';
      const adjOvl = adjOverlays.overlay ? `<div class="ac-grade-window" data-start="${at}" data-dur="${dur}" style="position:absolute;inset:0;pointer-events:none;">${adjOverlays.overlay}</div>` : '';
      const trOvl = treatment.overlay ? `<div class="ac-grade-window" data-start="${at}" data-dur="${dur}" style="position:absolute;inset:0;pointer-events:none;">${treatment.overlay}</div>` : '';
      const bg=vHidden?'':setMarkup(c,i,at,dur+(holds.get(i)||0));
      videoHtml.push(`<div id="seam-${i}" style="position:absolute;inset:0;pointer-events:none;z-index:${track};mix-blend-mode:${blendMode};${vHidden?'visibility:hidden':''}">${bg}<div id="cam-${i}" style="position:absolute;inset:0">${clipPlane(`clip-${i}`, cPin, w, h, picture ? `<img id="v-${i}" data-clip-idx="${i}" class="ac-grade-window ac-stage-still" src="${escAttr(picture)}" alt="" data-start="${at}" data-dur="${(dur + (holds.get(i) || 0)).toFixed(3)}" style="position:absolute;${css};z-index:${track};filter:${escAttr(fCss)};">` : `<video id="v-${i}" data-clip-idx="${i}" class="ac-stage-vid"${posterAttr}${curveAttrs}${volAttrs} src="${escAttr(src)}" data-start="${at}" data-dur="${dur.toFixed(3)}" data-hold="${holds.get(i)||0}" data-mstart="${mIn}" data-rate="${spd}" ${aMuted ? 'muted' : ''} playsinline preload="auto" style="position:absolute;${css};z-index:${track};filter:${escAttr(fCss)};"></video>`)}</div>${adjOverlays.svg}${adjOvl}${treatment.svg}${trOvl}</div>`);
    }
    const veil=atlasMask(seams.get(i)?.id);
    if(!vHidden&&veil&&!seams.get(i).reveal)videoHtml.splice(-1,0,maskMarkup(i,veil,track,false,c.veilInk));
    if(!vHidden&&overlaps.has(i)){const lap=overlapMarkup(i,overlaps.get(i),track,w,h);videoHtml.splice(-1,0,lap.under);videoHtml.push(lap.over);clipKfTweens.push(overlapScript(i,overlaps.get(i),w,h));}
    if(!vHidden)videoHtml.push(atlasMarkup(i,seams.get(i),track),seamOverlayMarkup(i,seams.get(i),track));
    if(blurOf(p)&&!vHidden&&!cut&&!/#png$/.test(whole))videoHtml.push(`<video class="ac-stage-vid"${curveAttrs} src="${escAttr(src)}" data-start="${at}" data-dur="${dur}" data-mstart="${mIn}" data-rate="${spd}" muted playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.14);filter:blur(${blurOf(p)}px);z-index:0"></video>`);
    const pSrc = !vHidden&&(personUrlsMap[c.id] || (c.person ? `/fxmedia/${c.person}` : ''));
    const needsPerson = layers.some((l) => !l.hidden && l.behindPerson);
    if (needsPerson && pSrc) {
      personHtml.push(`<div id="pcam-${i}" style="position:absolute;inset:0;z-index:30;pointer-events:none">${clipPlane(`pclip-${i}`, cPin && { ...cPin, shadow: undefined }, w, h, `<video id="p-${i}" class="ac-stage-person"${curveAttrs} src="${escAttr(pSrc)}" data-start="${at}" data-dur="${dur.toFixed(3)}" data-mstart="0" data-rate="${spd}" muted playsinline style="position:absolute;${css};z-index:30;pointer-events:none;"></video>`)}</div>`);
      if (cPin) clipKfTweens.push(clipPlaneTweens([`pclip-${i}`], cPin, clipKf, at, w, h, kfSegmentEaseExpr));
      if (clipKf?.enabled && clipKf.points?.length) {
        clipKfTweens.push(buildKeyframeGsapScript(`#p-${i}`, clipKf, dur, at, '', hasVideoKf ? { centeredVideo: true, flipH: Boolean(c.flipH), flipV: Boolean(c.flipV) } : {}));
      }
    }
    cursorSec = Math.max(cursorSec,at+dur);
  }

  const layerBlocks = [];
  const audioBlocks = [];
  let maxLayerEnd = 0;
  layers.forEach((l, idx) => {
    const trkState = ts[l.track || 'FX'] || {};
    if (l.hidden || (l.kind !== 'sfx' && trkState.hidden)) return;
    const start = Math.max(0, Number(l.start) || 0);
    const dur = Math.max(0.2, Number(l.duration) || 3);
    if(l.kind!=='sfx') gradeTweens.push(isCameraMove(l.presetId)?cameraTimeline(l,entries,w/h,holds):pictureMotion(l,entries));
    maxLayerEnd = Math.max(maxLayerEnd, start + dur);

    if (l.kind === 'sfx') {
      if(l.muted || trkState.muted || trkState.hidden)return;
      const aUrl = urlsMap[l.sourceMedia] || (/^pack-[a-f0-9]{28}$/.test(l.presetId)?`/extra/${l.presetId}/asset`:l.audioUrl) || '/assets/whoosh.wav';
      const sfxRate = Math.max(0.1, Math.min(8, Number(l.sourceRate || 1)));
      const sfxBaseDur = Math.max(0.05, Number(l.baseDuration) || dur * sfxRate);
      const sfxCurve = l.speedCurve?.enabled ? normalizeSpeedCurve(l.speedCurve) : null;
      const sfxCurveAttrs = sfxCurve?.enabled ? ` data-speed-curve="${escAttr(JSON.stringify(sfxCurve.points))}" data-src-dur="${sfxBaseDur.toFixed(4)}"` : '';
      const sfxVolCurve = l.volumeCurve?.enabled ? normalizeVolumeCurve(l.volumeCurve) : null;
      const sfxVolAttrs = sfxVolCurve?.enabled ? ` data-vol-curve="${escAttr(JSON.stringify(sfxVolCurve.points))}"` : '';
      audioBlocks.push(`<audio id="a-${idx}" data-layer-id="${escAttr(l.id)}" class="ac-stage-aud"${sfxCurveAttrs}${sfxVolAttrs} src="${escAttr(aUrl)}" data-start="${start.toFixed(3)}" data-dur="${dur.toFixed(3)}" data-offset="${Number(l.sourceIn||0)}" data-rate="${sfxRate}" data-gain="${Number(l.gainDb ?? 0)}" data-fade-in="${Number(l.fadeIn ?? 0)}" data-fade-out="${Number(l.fadeOut ?? 0)}"></audio>`);
      return;
    }

    if (l.kind === 'filter') {
      const fCss = filterLayerCssFor(l, w);
      const op = Number.isFinite(Number(l.opacity)) ? Math.max(0, Math.min(1, Number(l.opacity))) : 1;
      gradeTweens.push(sweepTween(`[data-sweep="${toneId(l)}"]`, l.props?.sweep, start, dur) + sweepEdgeTween(`[data-sweep-edge="${toneId(l)}"]`, l.props?.sweep, start, dur));
      layerBlocks.push(`${toneMarkup(l.props?.tone, toneId(l))}<div class="ac-filter-window" data-sweep="${toneId(l)}" data-layer-id="${escAttr(l.id)}" data-start="${start.toFixed(3)}" data-dur="${dur.toFixed(3)}" style="position:absolute;inset:0;width:100%;height:100%;z-index:24;pointer-events:none;display:none;${fCss ? `backdrop-filter:${escAttr(fCss)};-webkit-backdrop-filter:${escAttr(fCss)};` : ''}opacity:${op.toFixed(2)};${sweepCss(l.props?.sweep)}"></div>${sweepEdge(l.props?.sweep, toneId(l), '', 'z-index:24;')}`);
      return;
    }

    const splitOrbit = l.behindPerson && separatePasses(l.presetId);
    if (splitOrbit) {
      for (const pass of ['rear', 'front']) {
        const scId = `stg_l_${idx}_${pass}`;
        const activeClip=entries.filter(e=>start>=e.at&&start<e.at+e.duration).sort((a,b)=>b.track-a.track)[0]?.clip;
        const src=activeClip&&(personUrlsMap[activeClip.id]||(activeClip.person?'/fxmedia/'+activeClip.person:''));
        const tplRaw = buildLayerDomAndGsap(scId, l, (id) => urlsMap[id] || `/showcase-media/${id}.mp4`, true, pass,src,p.captionStyle?.font,false,w/h,[w,h])
          .replace(/^<template>/, '')
          .replace(/<\/template>\s*$/, '');
        const zIdx = pass === 'rear' ? 29 : 31;
        layerBlocks.push(`<div class="ac-stage-layer" data-layer-id="${escAttr(l.id)}" data-preset-id="${escAttr(l.presetId || '')}" data-z-index="${zIdx}" data-depth-pass="${pass}" data-scid="${scId}" data-start="${start.toFixed(3)}" data-dur="${dur.toFixed(3)}" style="position:absolute;inset:0;width:100%;height:100%;z-index:${zIdx};pointer-events:none;">${tplRaw}</div>`);
      }
    } else {
      const scId = `stg_l_${idx}`;
      const mkMedia = l.props?.mockup?.mediaId || l.props?.slotMedia?.[0];
      const sameClipUnder = Boolean(l.props?.mockup && mkMedia && entries.some((e) => e.at < start + dur && e.at + e.duration > start && !e.clip.hidden && e.clip.id === mkMedia));
      const tplRaw = buildLayerDomAndGsap(scId, withSpeech(p, l), (id) => urlsMap[id] || `/showcase-media/${id}.mp4`, true, 'all','',p.captionStyle?.font, sameClipUnder && l.props.mockup.hideBackdrop !== false,w/h,[w,h])
        .replace(/^<template>/, '')
        .replace(/<\/template>\s*$/, '');
      const zIdx = layerZ(l);
      layerBlocks.push(`<div class="ac-stage-layer" data-layer-id="${escAttr(l.id)}" data-preset-id="${escAttr(l.presetId || '')}" data-z-index="${zIdx}" data-depth-pass="all" data-scid="${scId}" data-start="${start.toFixed(3)}" data-dur="${dur.toFixed(3)}" style="position:absolute;inset:0;width:100%;height:100%;z-index:${zIdx};${layerBlend(l)}pointer-events:none;">${tplRaw}</div>`);
    }
  });

  const totalDur = Math.max(1, cursorSec, maxLayerEnd,...(p.captionCues||[]).map(c=>c.end));
  const cues=captionPlan(p,totalDur);
  const capStyle = normalizeCaptionStyle(p.captionStyle);
  const skScene=buildScreenKitScene(p,{w,h,mode:'stage',resolve:(id)=>urlsMap[id]||`/showcase-media/${id}.mp4`,fileUrl:(u)=>u,totalDur,cues,info:(id)=>(ratios[id]?{ratio:ratios[id]}:null)});

  const cueText=cues.map(c=>c.text||'').join('');
  const capCss=fitFonts(allCaptionStylesCss(w,h,p),cueText);
  const faceKeys=[...new Set([...usedTypes(p),...facesIn(layerBlocks.join('')),...facesIn(capCss)])];
  // 效果圖層、字體同起始時間先留空位：填返就係成個舞台，唔填就用嚟對比有冇其他嘢變咗（見 stage-swap.mjs）
  const F = '\u0001F', L = '\u0001L', T0 = '\u0001T', fill = { [F]: typeCSS('/type/',faceKeys), [L]: layerBlocks.join('\n'), [T0]: initialTimeSec.toFixed(3) };
  const shell = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    @font-face { font-family: 'AlterInter'; src: url('/assets/Inter.ttf') format('truetype'); }
    @font-face { font-family: 'AlterLora'; src: url('/assets/Lora.ttf') format('truetype'); }
    @font-face { font-family: 'AlterMono'; src: url('/assets/JetBrainsMono.ttf') format('truetype'); }
    ${SYSTEM_FONT_FACES}${EDITORIAL_FACES}${F}
    ${styleFontFaces('/assets/fonts/')}
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #090a11; }
    /* Match the exporter's grayscale text rasterization on macOS. The editor's
       own smoothing does not cross the preview iframe boundary. */
    #stage-root { -webkit-font-smoothing:antialiased; position: relative; width:${w}px;height:${h}px;transform-origin:0 0;overflow:hidden;background:${backdrop(p)};/* 第一格就要用啱倍率：遲咗先縮放，瀏覽器會用低解像畫有濾鏡嘅字，第一次開會朦 */transform:scale(calc(100vw / ${w}px),calc(100vh / ${h}px));will-change:transform; }
    .ac-stage-vid { will-change: transform; }
    ${clips.map((c,i)=>(c.hidden||ts[`V${c.track||1}`]?.hidden)?`#seam-${i}{visibility:hidden}`:'').join('')}
  </style>
  <style id="ac-caption-css">${capCss}</style>
  <style id="ac-viewmode-css"></style>
  <script>window.__timelines = window.__timelines || {};</script>
  <script src="/vendor/gsap.min.js"></script>
</head>
<body>
  <div id="stage-root" data-width="${w}" data-height="${h}" data-duration="${totalDur.toFixed(3)}">
    ${pictureFilters}${skScene?skScene.html(videoHtml):videoHtml.join('\n')}
    ${L}
    ${personHtml.join('\n')}
    ${skScene?skScene.overlay:''}
    <div id="ac-cue-stacks-host">${buildCaptionStacksInnerHtml(p, totalDur, false)}</div>
    ${audioBlocks.join('\n')}
  </div>
  <script>
    (function () {
      var root=document.getElementById('stage-root');
      function fit(){root.style.transform='scale('+innerWidth/${w}+','+innerHeight/${h}+')';}
      fit();new ResizeObserver(fit).observe(document.documentElement);
      var totalDur = ${totalDur.toFixed(3)};
      var vids = Array.from(document.querySelectorAll('.ac-stage-vid, .ac-stage-person'));
      var bgStills = Array.from(document.querySelectorAll('.ac-stage-bg-still'));
      var gradeWindows = Array.from(document.querySelectorAll('.ac-grade-window'));
      var filterWindows = Array.from(document.querySelectorAll('.ac-filter-window'));
      var cueLines = Array.from(document.querySelectorAll('.ac-cue-line'));
      var layers = Array.from(document.querySelectorAll('.ac-stage-layer'));
      var layerSlotVids = layers.map(function (el) { return Array.from(el.querySelectorAll('[data-slot-idx] video:not(.ac-stage-vid)')); });
      var auds = Array.from(document.querySelectorAll('.ac-stage-aud'));
      var currentTime = ${T0};
      var activeSeekId = 0;
      var viewMode = 'composite';
      var playing = false;
      var origin = 0;
      var raf = null;
      var lastPostTs = 0;
      window.__alterStageSeekCount = 0;

      var tl=gsap.timeline({paused:true});${gradeTweens.join('\n')}${clipKfTweens.join('\n')}${skScene?skScene.tweens:captionOnlyTweens(p,cues)}${[...seams].map(([i,s])=>seamTween('#seam-'+i,s,s.at)).join('\n')}
      function evalBezNorm(u0, y0, outDu, outDy, u1, y1, inDu, inDy, u) {
        var span = Math.max(1e-6, u1 - u0);
        var cu1 = Math.min(u1, Math.max(u0, u0 + (Number.isFinite(outDu) ? outDu : span * 0.35)));
        var cu2 = Math.min(u1, Math.max(u0, u1 + (Number.isFinite(inDu) ? inDu : -span * 0.35)));
        var cy1 = y0 + (Number.isFinite(outDy) ? outDy : 0);
        var cy2 = y1 + (Number.isFinite(inDy) ? inDy : 0);
        var lo = 0, hi = 1, s = (u - u0) / span;
        for (var k = 0; k < 8; k++) {
          var om = 1 - s;
          var xv = om*om*om*u0 + 3*om*om*s*cu1 + 3*om*s*s*cu2 + s*s*s*u1 - u;
          if (Math.abs(xv) < 1e-5) break;
          if (xv < 0) lo = s; else hi = s;
          var dx = 3*om*om*(cu1 - u0) + 6*om*s*(cu2 - cu1) + 3*s*s*(u1 - cu2);
          var nx = Math.abs(dx) > 1e-5 ? s - xv / dx : (lo + hi) * 0.5;
          s = nx > lo && nx < hi ? nx : (lo + hi) * 0.5;
        }
        var om = 1 - s;
        return om*om*om*y0 + 3*om*om*s*cy1 + 3*om*s*s*cy2 + s*s*s*y1;
      }
      function buildSpeedTable(rawJson, srcDur) {
        try {
          var pts = JSON.parse(rawJson);
          if (!Array.isArray(pts) || pts.length < 2) return null;
          var n = 48, times = [0], rates = [];
          var logMin = Math.log2(0.1), logSpan = Math.log2(8) - logMin;
          var rToY = function (r) { return (Math.log2(Math.min(8, Math.max(0.1, r || 1))) - logMin) / logSpan; };
          var yToR = function (y) { return Math.min(8, Math.max(0.1, Math.pow(2, logMin + Math.min(1, Math.max(0, y)) * logSpan))); };
          var sampleR = function (u) {
            u = Math.min(1, Math.max(0, u));
            if (u <= pts[0].t || pts.length === 1) return pts[0].rate;
            var last = pts[pts.length - 1];
            if (u >= last.t) return last.rate;
            for (var i = 0; i < pts.length - 1; i++) {
              var a = pts[i], b = pts[i + 1];
              if (u >= a.t && u <= b.t) {
                var span = Math.max(0.0001, b.t - a.t);
                if (a.smooth || b.smooth) {
                  var outDu = a.smooth ? (a.outDu ?? span * 0.35) : span * 0.25;
                  var outDy = a.smooth ? (a.outDy ?? 0) : 0;
                  var inDu = b.smooth ? (b.inDu ?? -span * 0.35) : -span * 0.25;
                  var inDy = b.smooth ? (b.inDy ?? 0) : 0;
                  return yToR(evalBezNorm(a.t, rToY(a.rate), outDu, outDy, b.t, rToY(b.rate), inDu, inDy, u));
                }
                var f = (u - a.t) / span;
                var s = f * f * (3 - 2 * f);
                return a.rate + (b.rate - a.rate) * s;
              }
            }
            return 1;
          };
          rates[0] = sampleR(0);
          var acc = 0, dSrc = Math.max(0.05, srcDur) / n;
          for (var i = 1; i <= n; i++) {
            var r = Math.max(0.1, sampleR(i / n));
            rates[i] = r;
            acc += dSrc / Math.max(0.1, (rates[i - 1] + r) * 0.5);
            times[i] = acc;
          }
          return { n: n, times: times, rates: rates, acc: acc, srcDur: Math.max(0.05, srcDur) };
        } catch (e) { return null; }
      }
      function evalSpeedTable(tbl, localT) {
        if (!tbl) return null;
        var n = tbl.n, times = tbl.times, rates = tbl.rates;
        var tVal = Math.min(tbl.acc, Math.max(0, localT));
        for (var i = 0; i < n; i++) {
          if (tVal <= times[i + 1] || i === n - 1) {
            var f = Math.min(1, Math.max(0, (tVal - times[i]) / Math.max(0.0001, times[i + 1] - times[i])));
            var u = (i + f) / n;
            var rate = rates[i] + (rates[i + 1] - rates[i]) * f;
            return { offset: u * tbl.srcDur, rate: Math.min(8, Math.max(0.1, rate)) };
          }
        }
        return { offset: tbl.srcDur, rate: Math.min(8, Math.max(0.1, rates[n] || 1)) };
      }
      function evalVolCurve(pts, u) {
        if (!Array.isArray(pts) || !pts.length) return 1;
        u = Math.min(1, Math.max(0, Number(u) || 0));
        if (u <= pts[0].t) return Math.min(2, Math.max(0, Number(pts[0].vol) || 0));
        var last = pts[pts.length - 1];
        if (u >= last.t) return Math.min(2, Math.max(0, Number(last.vol) || 0));
        for (var i = 0; i < pts.length - 1; i++) {
          var a = pts[i], b = pts[i + 1];
          if (u >= a.t && u <= b.t) {
            var span = Math.max(0.0001, b.t - a.t);
            if (a.smooth || b.smooth) {
              var outDu = a.smooth ? (a.outDu ?? span * 0.35) : span * 0.25;
              var outDy = a.smooth ? (a.outDy ?? 0) : 0;
              var inDu = b.smooth ? (b.inDu ?? -span * 0.35) : -span * 0.25;
              var inDy = b.smooth ? (b.inDy ?? 0) : 0;
              return Math.min(2, Math.max(0, evalBezNorm(a.t, a.vol / 2, outDu, outDy, b.t, b.vol / 2, inDu, inDy, u) * 2));
            }
            var frac = (u - a.t) / span;
            return Math.min(2, Math.max(0, a.vol + (b.vol - a.vol) * frac));
          }
        }
        return 1;
      }
      vids.forEach(function (v) {
        // 影片仲跳緊嗰陣收到嘅新位置唔可以掉走，跳完即刻補返最後嗰個
        v.addEventListener('seeked', function () {
          var want = v._want; v._want = null;
          if (want != null && !playing && Math.abs(v.currentTime - want) > 0.01) { v._again = false; try { v.currentTime = want; } catch (e) {} return; }
          // 貼咗喺斜面或者螢幕入面嘅片，瀏覽器有時唔更新畫面、停喺舊格；停定之後原地再跳一次就會畫返啱
          if (playing || v._again) { v._again = false; return; }
          v._again = true;
          requestAnimationFrame(function () { requestAnimationFrame(function () { if (playing || v.seeking) { v._again = false; return; } try { v.currentTime = v.currentTime + 0.0004; } catch (e) { v._again = false; } }); });
        });
        if (v.dataset.speedCurve) v._scTable = buildSpeedTable(v.dataset.speedCurve, Number(v.dataset.srcDur || (Number(v.dataset.dur || 4) * (Number(v.dataset.rate) || 1))));
        if (v.dataset.volCurve) { try { v._volPts = JSON.parse(v.dataset.volCurve); } catch (e) {} }
      });
      auds.forEach(function (a) {
        if (a.dataset.speedCurve) a._scTable = buildSpeedTable(a.dataset.speedCurve, Number(a.dataset.srcDur || (Number(a.dataset.dur || 1) * (Number(a.dataset.rate) || 1))));
        if (a.dataset.volCurve) { try { a._volPts = JSON.parse(a.dataset.volCurve); } catch (e) {} }
      });

      function syncAt(t) {
        currentTime = Math.max(0, Math.min(totalDur, Number(t) || 0));
        // GSAP 本身停喺 0 秒，再叫佢去 0 秒佢唔會做嘢；要行過少少先會套用零秒嘅設定
        if (!tl._primed) { tl._primed = true; tl.seek(0.001, false); }
        tl.seek(currentTime,false);
        for (var gi = 0; gi < gradeWindows.length; gi++) {
          var gw = gradeWindows[gi];
          var gs = Number(gw.dataset.start || 0), gd = Number(gw.dataset.dur || 0);
          var gHidden = currentTime < gs || currentTime >= gs + gd;
          if (gw.hidden !== gHidden) gw.hidden = gHidden;
        }
        for (var fi = 0; fi < filterWindows.length; fi++) {
          var fw = filterWindows[fi];
          var fs0 = Number(fw.dataset.start || 0), fd0 = Number(fw.dataset.dur || 0);
          var fOn = viewMode !== 'raw' && fw.dataset.hidden !== '1' && currentTime >= fs0 && currentTime < fs0 + fd0;
          var fDisp = fOn ? 'block' : 'none';
          if (fw.style.display !== fDisp) fw.style.display = fDisp;
        }
        for (var bi = 0; bi < bgStills.length; bi++) {
          var bg = bgStills[bi];
          var bs = Number(bg.dataset.start || 0), bd = Number(bg.dataset.dur || 4);
          var bActive = currentTime >= bs && currentTime < bs + bd;
          var nextDisp = bActive ? 'block' : 'none';
          if (bg.style.display !== nextDisp) bg.style.display = nextDisp;
          if (bActive && !bg._bgPrimed && bg.readyState >= 1) {
            try { bg.currentTime = Number(bg.dataset.mstart || 0); bg._bgPrimed = true; } catch (e) {}
          }
          if (!bg.paused) bg.pause();
        }
        for (var ci = 0; ci < cueLines.length; ci++) {
          var cl = cueLines[ci];
          var cHidden = !(currentTime >= Number(cl.dataset.in) && currentTime < Number(cl.dataset.out));
          if (cl.hidden !== cHidden) cl.hidden = cHidden;
        }
        for (var vi = 0; vi < vids.length; vi++) {
          var v = vids[vi];
          var st = Number(v.dataset.start || 0), d = Number(v.dataset.dur || 4), ms = Number(v.dataset.mstart || 0), r = Number(v.dataset.rate || 1);
          var active = currentTime >= st && currentTime < st + d;
          if (v.classList.contains('ac-stage-person')) {
            var hasBehind = false;
            for (var li0 = 0; li0 < layers.length; li0++) {
              var l0 = layers[li0];
              if (l0.style.zIndex === '29' && currentTime >= Number(l0.dataset.start || 0) && currentTime < Number(l0.dataset.start || 0) + Number(l0.dataset.dur || 0)) { hasBehind = true; break; }
            }
            if (!hasBehind) active = false;
          }
          var hold = !active && currentTime >= st + d && currentTime < st + d + Number(v.dataset.hold || 0);
          var vDisp = active || hold ? 'block' : 'none';
          if (v.style.display !== vDisp) v.style.display = vDisp;
          if (hold) {
            if (!v.paused) v.pause();
            var last = ms + (v.dataset.srcDur ? Number(v.dataset.srcDur) : Math.max(0, d - 0.035) * r);
            v._want = v.seeking ? last : null;
            if (!v.seeking && v.readyState >= 1 && Math.abs(v.currentTime - last) > 0.06) { try { v.currentTime = last; } catch (e) {} }
          } else if (active) {
            var localT = currentTime - st;
            var mapped = v._scTable ? evalSpeedTable(v._scTable, localT) : null;
            var curRate = Math.min(8, Math.max(0.1, mapped ? mapped.rate : r));
            var targetT = ms + (mapped ? mapped.offset : localT * r);
            if (v.dataset.posterize) {
              if (!v.paused) v.pause();
              var snapped = ms + Math.floor(localT * 12) * r / 12;
              v._want = v.seeking ? snapped : null;
              if (!v.seeking && Math.abs(v.currentTime - snapped) > 0.01) { try { v.currentTime = snapped; } catch (e) {} }
              continue;
            }
            if (Math.abs((v.playbackRate || 1) - curRate) > 0.02) {
              try { v.playbackRate = curRate; } catch (e) {}
            }
            var vBase = Math.pow(10, Number(v.dataset.gainDb || 0) / 20);
            var vMul = v._volPts ? evalVolCurve(v._volPts, Math.max(0, Math.min(1, localT / Math.max(0.05, d)))) : 1;
            var vFi = Number(v.dataset.fadeIn || 0), vFo = Number(v.dataset.fadeOut || 0);
            var vFade = 1;
            if (vFi > 0.01 && localT < vFi) vFade *= Math.max(0, Math.min(1, localT / vFi));
            if (vFo > 0.01 && d - localT < vFo) vFade *= Math.max(0, Math.min(1, (d - localT) / vFo));
            var vGain = v.dataset.gain ? Number(v.dataset.gain) : 1;
            v.volume = Math.max(0, Math.min(1, vBase * vMul * vFade * vGain));
            var seekTol = playing ? (v._scTable ? 0.16 : Math.max(0.28, 0.25 * curRate)) : 0.04;
            v._want = v.seeking ? targetT : null;
            if (!v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - targetT) > seekTol) {
              try {
                v.currentTime = targetT;
                if (playing) window.__alterStageSeekCount++;
              } catch (e) {}
            }
            if (playing && v.paused) v.play().catch(function(){});
            if (!playing && !v.paused) v.pause();
          } else if (!v.paused) {
            v.pause();
          }
        }
        for (var li = 0; li < layers.length; li++) {
          var el = layers[li];
          var lSt = Number(el.dataset.start || 0), lD = Number(el.dataset.dur || 3), id = el.dataset.scid;
          var lActive = viewMode !== 'raw' && el.dataset.hidden !== '1' && currentTime >= lSt && currentTime <= lSt + lD;
          var lDisp = lActive ? 'block' : 'none';
          if (el.style.display !== lDisp) el.style.display = lDisp;
          var ltl = window.__timelines[id];
          if (ltl && lActive) { if (!ltl._primed) { ltl._primed = true; ltl.seek(0.001, false); } ltl.seek(Math.max(0, currentTime - lSt), false); }
          var svs = layerSlotVids[li];
          for (var si = 0; si < svs.length; si++) {
            var sv = svs[si];
            if (lActive && sv.readyState >= 2 && Number.isFinite(sv.duration)) {
              var stOff = Number(sv.dataset.mediaStart || 0); var stT = (stOff + Math.max(0, currentTime - lSt)) % sv.duration;
              var stTol = playing ? 0.26 : 0.06;
              if (!sv.seeking && Math.abs(sv.currentTime - stT) > stTol) { try { sv.currentTime = stT; } catch (e) {} }
              if (playing && sv.paused) sv.play().catch(function(){});
              else if (!playing && !sv.paused) sv.pause();
            } else if (!sv.paused) {
              sv.pause();
            }
          }
        }
        for (var ai = 0; ai < auds.length; ai++) {
          var a = auds[ai];
          var aSt = Number(a.dataset.start || 0), aD = Number(a.dataset.dur || 1);
          var aActive = playing && currentTime >= aSt && currentTime < aSt + aD;
          if (aActive) {
            var ar = Number(a.dataset.rate) || 1;
            var aLocalT = currentTime - aSt;
            var aMapped = a._scTable ? evalSpeedTable(a._scTable, aLocalT) : null;
            var rate = Math.min(8, Math.max(0.1, aMapped ? aMapped.rate : ar));
            var target = Number(a.dataset.offset || 0) + (aMapped ? aMapped.offset : aLocalT * rate);
            var aTol = a._scTable ? 0.14 : Math.max(0.22, 0.22 * rate);
            if (!a.seeking && a.readyState >= 1 && (a.paused || Math.abs(a.currentTime - target) > aTol)) {
              try { a.currentTime = target; } catch (e) {}
            }
            if (Math.abs((a.playbackRate || 1) - rate) > 0.02) {
              try { a.playbackRate = rate; } catch (e) {}
            }
            var aBase = Math.pow(10, Number(a.dataset.gain || 0) / 20);
            var aMul = a._volPts ? evalVolCurve(a._volPts, Math.max(0, Math.min(1, aLocalT / Math.max(0.05, aD)))) : 1;
            var aFi = Number(a.dataset.fadeIn || 0), aFo = Number(a.dataset.fadeOut || 0);
            var aFade = 1;
            if (aFi > 0.01 && aLocalT < aFi) aFade *= Math.max(0, Math.min(1, aLocalT / aFi));
            if (aFo > 0.01 && aD - aLocalT < aFo) aFade *= Math.max(0, Math.min(1, (aD - aLocalT) / aFo));
            a.volume = Math.max(0, Math.min(1, aBase * aMul * aFade));
            if (a.paused && !a.ended) a.play().catch(function(){});
          } else if (!a.paused) {
            a.pause();
          }
        }
      }

      function postTime(force) {
        var now = performance.now();
        if (!force && now - lastPostTs < 65) return;
        lastPostTs = now;
        window.parent.postMessage({ type: 'alter-stage-time', time: currentTime }, '*');
      }

      function loop(ts) {
        if (!playing) return;
        var next = (Math.max(0,ts-origin)/1000)%totalDur;
        syncAt(next);
        postTime(false);
        raf = requestAnimationFrame(loop);
      }

      function notifyReady(seekId) {
        if (!seekId) return;
        var activeV = null;
        for (var vi = 0; vi < vids.length; vi++) {
          var v = vids[vi];
          var st = Number(v.dataset.start || 0), d = Number(v.dataset.dur || 4);
          if (v.classList.contains('ac-stage-vid') && currentTime >= st && currentTime < st + d) { activeV = v; break; }
        }
        var emit = function () {
          if (seekId !== activeSeekId) return;
          window.parent.postMessage({ type: 'alter-stage-ready', seekId: seekId, time: currentTime, ready: true }, '*');
        };
        if (!activeV || (activeV.readyState >= 2 && !activeV.seeking)) {
          requestAnimationFrame(emit);
          return;
        }
        var done = false;
        var onOk = function () {
          if (done) return;
          done = true;
          activeV.removeEventListener('seeked', onOk);
          activeV.removeEventListener('loadeddata', onOk);
          requestAnimationFrame(emit);
        };
        activeV.addEventListener('seeked', onOk, { once: true });
        activeV.addEventListener('loadeddata', onOk, { once: true });
        setTimeout(onOk, 450);
      }

      function applyHotUpdate(patch, opId) {
        if (!patch || typeof patch !== 'object') return;
        if (typeof patch.captionCss === 'string') {
          var csEl = document.getElementById('ac-caption-css');
          if (csEl) csEl.textContent = patch.captionCss;
        }
        if (typeof patch.captionHtml === 'string') {
          var chEl = document.getElementById('ac-cue-stacks-host');
          if (chEl) {
            chEl.innerHTML = patch.captionHtml;
            cueLines = Array.from(document.querySelectorAll('.ac-cue-line'));
          }
        }
        if (patch.viewMode) {
          viewMode = patch.viewMode;
          var vmEl = document.getElementById('ac-viewmode-css');
          if (vmEl) {
            vmEl.textContent = viewMode === 'no-subs'
              ? '#ac-cue-stacks-host{display:none!important}'
              : viewMode === 'raw'
                ? '#ac-cue-stacks-host,.ac-stage-layer,.ac-filter-window,.ac-stage-person{display:none!important}'
                : '';
          }
        }
        if (Array.isArray(patch.clips)) {
          for (var i = 0; i < patch.clips.length; i++) {
            var cp = patch.clips[i];
            var vid = document.getElementById('v-' + cp.idx);
            var seam = document.getElementById('seam-' + cp.idx);
            if (seam && typeof cp.hidden === 'boolean') seam.style.visibility = cp.hidden ? 'hidden' : 'visible';
            if (vid) {
              if (typeof cp.muted === 'boolean') vid.muted = cp.muted;
              if (cp.gainDb !== undefined) vid.dataset.gainDb = String(cp.gainDb);
              if (cp.fadeIn !== undefined) vid.dataset.fadeIn = String(cp.fadeIn);
              if (cp.fadeOut !== undefined) vid.dataset.fadeOut = String(cp.fadeOut);
              if (cp.filter !== undefined && viewMode !== 'raw') vid.style.filter = cp.filter || 'none';
              if (cp.opacity !== undefined) vid.style.opacity = String(cp.opacity);
              var pvid = document.getElementById('p-' + cp.idx);
              if (pvid && cp.css !== undefined) { var pShow = pvid.style.display; pvid.style.cssText = 'position:absolute;' + cp.css + ';z-index:30;pointer-events:none;display:' + (pShow || 'none') + ';'; }
              if (cp.css !== undefined) vid.style.cssText = 'position:absolute;' + cp.css + ';z-index:' + (cp.track || 1) + ';filter:' + (viewMode === 'raw' ? 'none' : (cp.filter || 'none')) + ';';
            }
          }
        }
        if (Array.isArray(patch.filters)) {
          for (var fi = 0; fi < patch.filters.length; fi++) {
            var fp = patch.filters[fi];
            var fw = filterWindows.find(function (el) { return el.dataset.layerId === fp.id; });
            if (fw) {
              fw.dataset.start = String(fp.start);
              fw.dataset.dur = String(fp.dur);
              fw.dataset.hidden = fp.hidden ? '1' : '0';
              fw.style.backdropFilter = fp.css || 'none';
              fw.style.webkitBackdropFilter = fp.css || 'none';
              fw.style.opacity = String(fp.opacity ?? 1);
            }
          }
        }
        if (Array.isArray(patch.audios)) {
          for (var ai = 0; ai < patch.audios.length; ai++) {
            var ap = patch.audios[ai];
            var aEl = auds.find(function (el) { return el.dataset.layerId === ap.id; });
            if (aEl) {
              if (ap.muted !== undefined) aEl.muted = !!ap.muted;
              if (ap.gainDb !== undefined) aEl.dataset.gain = String(ap.gainDb);
              if (ap.fadeIn !== undefined) aEl.dataset.fadeIn = String(ap.fadeIn);
              if (ap.fadeOut !== undefined) aEl.dataset.fadeOut = String(ap.fadeOut);
            }
          }
        }
        if (Array.isArray(patch.layers)) {
          for (var li = 0; li < patch.layers.length; li++) {
            var lp = patch.layers[li];
            var lEl = layers.find(function (el) { return el.dataset.layerId === lp.id; });
            if (lEl) {
              if (lp.hidden !== undefined) lEl.dataset.hidden = lp.hidden ? '1' : '0';
              if (lp.start !== undefined) lEl.dataset.start = String(lp.start);
              if (lp.dur !== undefined) lEl.dataset.dur = String(lp.dur);
              var sc = lEl.dataset.scid;
              var inner = sc && document.getElementById(sc + '-wrap');
              if (inner && lp.transform !== undefined) inner.style.transform = lp.transform;
              if (inner && lp.opacity !== undefined) inner.style.opacity = String(lp.opacity);
            }
          }
        }
        syncAt(currentTime);
        if (opId) {
          window.parent.postMessage({ type: 'alter-op-ack', opId: opId, time: currentTime, renderedAt: performance.now() }, '*');
        }
      }

      window.__alterStage = {
        seek: function (sec, seekId) {
          if (seekId) activeSeekId = seekId;
          syncAt(sec);
          if (playing) origin = performance.now() - currentTime * 1000;
          if (seekId) notifyReady(seekId);
        },
        hotUpdate: applyHotUpdate,
        setPlaying: function (flag) {
          playing = !!flag;
          origin = performance.now() - currentTime * 1000;
          if (playing) { cancelAnimationFrame(raf); lastPostTs = 0; raf = requestAnimationFrame(loop); }
          else { cancelAnimationFrame(raf); syncAt(currentTime); postTime(true); }
        },
        getState: function () { return { time: currentTime, playing: playing, duration: totalDur, seeks: window.__alterStageSeekCount, viewMode: viewMode }; }
      };
      window.addEventListener('message', function (ev) {
        if (!ev.data) return;
        if (ev.data.type === 'alter-seek') window.__alterStage.seek(ev.data.time, ev.data.seekId);
        if (ev.data.type === 'alter-play') window.__alterStage.setPlaying(ev.data.playing);
        if (ev.data.type === 'alter-hot-update') applyHotUpdate(ev.data.patch, ev.data.opId);
      });
      syncAt(${T0});
      notifyReady(1);
    })();
  </script>
</body>
</html>`;
  opts?.onParts?.({ shell, blocks: layerBlocks });
  return shell.replace(/\u0001[FLT]/g, (k) => fill[k]);
}
