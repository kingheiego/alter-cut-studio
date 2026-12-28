import { classicItemsFor } from './classic-4lang-samples.mjs';
// Alter Cut Studio v6.9.0 — IG Reference DhIS93uk4wl 完整重製包
// 包含 40 款無硬卡紙透明動態文字特效 + 12 款電影運鏡（全版本免費內建，繁體書面語 + English 雙語）

import { INDUSTRY_SCENE_PRESETS, isIndustryScenePreset, renderIndustryScene } from './industry-scenes-pack.mjs';
export { INDUSTRY_SCENE_PRESETS, isIndustryScenePreset, renderIndustryScene };

export const IG_MOTION_FAMILIES = {
  impact: ['衝擊系文字', 'Impact Text', 'imp'],
  switch: ['切換系文字', 'Switch Text', 'sw'],
  flow: ['流動系文字', 'Flow Text', 'flw'],
  depth: ['空間系文字', 'Depth Text', 'dpt'],
  style: ['質感系文字', 'Style Text', 'sty'],
  camera: ['電影運鏡', 'Camera Moves', 'cam'],
};

const tm = (id, family, accent, zh, en, descZh, descEn, sampleZh, sampleEn, { dur = 3.0, variant = '', behind = false } = {}) => ({
  id,
  alias: id.replace(/^tm-/, ''),
  category: `ig-${family}`,
  family,
  accent,
  dur,
  slots: 0,
  defaultBehind: behind,
  labels: [zh, en, en, en],
  desc: [descZh, descEn, descEn, descEn],
  sampleZh,
  sampleEn,
  defaultItems: [sampleZh],
  releaseWeek: '2026-W52',
  isNew: true,
  variant,
});

const cam = (id, accent, zh, en, descZh, descEn, sampleZh, sampleEn, { dur = 3.2 } = {}) => ({
  id,
  alias: id.replace(/^cam-/, ''),
  category: 'ig-camera',
  family: 'camera',
  accent,
  dur,
  slots: 0,
  defaultBehind: false,
  labels: [zh, en, en, en],
  desc: [descZh, descEn, descEn, descEn],
  sampleZh,
  sampleEn,
  defaultItems: [sampleZh],
  releaseWeek: '2026-W52',
  isNew: true,
});

export const IG_TEXT_MOTION_PRESETS = [
  // --- 衝擊系 IMPACT (01–08) ---
  tm('tm-pop-in', 'impact', '#f97316', '彈出', 'Pop In', '由零放大，輕微回彈後俐落定位', 'Scale from zero with crisp overshoot settle', '搶眼', 'BOLD', { dur: 2.6 }),
  tm('tm-text-slam', 'impact', '#ef4444', '重擊落下', 'Text Slam', '自上方高速墜落，著地瞬間震動衝擊', 'High-speed vertical slam with impact recoil', '拍板定案', 'DECIDED', { dur: 2.8 }),
  tm('tm-stagger-in', 'impact', '#f59e0b', '逐字錯開', 'Stagger In', '每個字依序間隔進場，節奏分明', 'Characters enter sequentially with crisp cadence', '一字一頓', 'BEAT BY BEAT', { dur: 3.0 }),
  
  
  
  
  

  // --- 切換系 SWITCH (09–16) ---
  tm('tm-split-flap', 'switch', '#f97316', '翻牌', 'Split Flap', '復古車站機械翻牌逐格翻出目標字', 'Mechanical airport split-flap reveal tiles', '中環', 'CENTRAL', { dur: 3.4 }),
  tm('tm-typewriter', 'switch', '#10b981', '打字機', 'Typewriter', '逐字敲擊打出，句尾游標同步閃動', 'Character-by-character typing with blinking cursor', '今晚想吃什麼？', "What's for dinner?", { dur: 3.4 }),
  
  tm('tm-rolling-counter', 'switch', '#fb923c', '數字滾動', 'Rolling Counter', '每位數字如里程錶般向上滾動至目標值', 'Odometer-style vertical digit roll counter', '8,888 讚', '8,888 LIKES', { dur: 3.2 }),
  
  
  
  

  // --- 流動系 FLOW (17–24) ---
  
  tm('tm-karaoke-highlight', 'flow', '#ea580c', '逐字高亮', 'Karaoke Highlight', '強調色隨節拍由左至右流暢填滿整句', 'Progressive left-to-right color fill wipe', '今晚唱通宵', 'SING ALL NIGHT', { dur: 3.4 }),
  
  
  
  
  tm('tm-line-reveal', 'flow', '#f97316', '逐行遮罩', 'Line Reveal', '每行文字由不可見遮罩俐落向上滑出', 'Clean baseline-masked multi-line slide up', '慢慢來／比較快', 'SLOW IS / SMOOTH', { dur: 3.2 }),
  

  // --- 空間系 DEPTH (25–32) ---
  
  tm('tm-swing-in', 'depth', '#d97706', '擺動進場', 'Swing In', '以上緣為轉軸如招牌般自然擺動至正面', 'Top-hinged pendulum swing settle into place', '盛大開幕', 'NOW OPEN', { dur: 3.2 }),
  tm('tm-blur-reveal', 'depth', '#6366f1', '模糊浮現', 'Blur Reveal', '由失焦霧化狀態平順推回極致清晰', 'Gaussian defocus-to-sharp cinematic reveal', '清晰聚焦', 'IN FOCUS', { dur: 3.0 }),
  
  
  tm('tm-tracking-in', 'depth', '#e2e8f0', '字距收攏', 'Tracking In', '寬鬆字距優雅收窄，呈現品牌高級質感', 'Expansive letter-spacing tightening cleanly', '精緻美學', 'REFINED', { dur: 3.2 }),
  
  

  // --- 質感系 STYLE (33–40) ---
  
  tm('tm-highlighter', 'style', '#fb923c', '螢光筆', 'Highlighter', '半透明螢光筆觸自左至右快速劃出重點', 'Animated editorial highlighter stroke swipe', '核心重點', 'MUST KNOW', { dur: 2.8 }),
  tm('tm-strikethrough', 'style', '#ef4444', '刪除線', 'Strikethrough', '舊文字被俐落劃掉，新價格重點隨即彈出', 'Animated strike-out revealing highlighted replacement', '原價 → 半價', 'OLD → HALF OFF', { dur: 3.0 }),
  
  
  
  
  
  // 48 Sculptural, Non-Rectangular Industry Scene Effects (Hangtags, Live Clocks, Layered Hero Steps, Swatch Orbs, Gauges, Ribbon Seals, Bezier Pins, Diagonal Slashes, Blueprint Rules, Brush Swashes)
  ...INDUSTRY_SCENE_PRESETS,
];

export const IG_CAMERA_MOVE_PRESETS = [
  cam('cam-dolly-in', '#f97316', '推軌前進', 'Dolly In', '鏡頭穩定向前靠近主體，自然強化情緒張力', 'Physical forward push amplifying emotional focus', '推軌前進 · 85mm', 'DOLLY IN · 85mm', { dur: 3.4 }),
  cam('cam-dolly-out', '#fb923c', '推軌後退', 'Dolly Out', '鏡頭緩慢向後拉遠，逐步揭示完整環境脈絡', 'Smooth backward pull revealing wider context', '推軌後退', 'DOLLY OUT', { dur: 3.4 }),
  cam('cam-pan', '#38bdf8', '水平搖鏡', 'Pan', '機位固定水平掃視場景，平穩交代空間關係', 'Steady horizontal pan sweeping the scene', '水平搖鏡 →', 'PAN RIGHT →', { dur: 3.4 }),
  cam('cam-tilt', '#0ea5e9', '垂直搖鏡', 'Tilt', '機位固定垂直仰俯搖鏡，展現建築或人物氣勢', 'Smooth vertical tilt emphasizing height and scale', '垂直搖鏡 ↑', 'TILT UP ↑', { dur: 3.4 }),
  
  
  cam('cam-orbit', '#a855f7', '環繞', 'Orbit', '圍繞主體劃出流暢弧線，打造立體產品展示感', 'Curved orbital sweep highlighting subject depth', '360° 環繞', 'ORBIT SWEEP', { dur: 3.6 }),
  cam('cam-crane-up', '#ec4899', '吊臂上升', 'Crane Up', '視角隨吊臂升高並緩慢俯視，適合開場揭示', 'Elevated crane rise with gentle downward tilt', '吊臂上升 ↗', 'CRANE UP ↗', { dur: 3.6 }),
  cam('cam-whip-pan', '#ef4444', '甩鏡', 'Whip Pan', '極速橫向甩動產生動態模糊，俐落銜接下一幕', 'Fast horizontal whip-blur transition impulse', '極速甩鏡 »', 'WHIP PAN »', { dur: 2.2 }),
  cam('cam-rack-focus', '#6366f1', '移焦', 'Rack Focus', '景深焦點由前景平滑轉移至背景主體引導視線', 'Cinematic depth-of-field focus pull shift', '前景 → 背景移焦', 'RACK FOCUS', { dur: 3.4 }),
  cam('cam-handheld', '#84cc16', '手持', 'Handheld', '加入自然細微呼吸感晃動，營造紀實臨場感', 'Organic subtle handheld micro-sway realism', '手持紀實', 'HANDHELD', { dur: 3.4 }),
  
  // v6.10.0 新增 24 款進階電影運鏡（總計 36 款，全支援前後景真實視差與景深變化）
  
  
  
  cam('cam-snap-zoom', '#eab308', '鼓點節拍三連推', 'Beat Snap Zoom', '配合音樂重拍階梯式逐格推近主體', 'Stepped three-beat rhythmic focal push', '三拍節奏推進', 'BEAT SNAP', { dur: 2.8 }),
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  // v6.11.0 新增 16 款電影運鏡（總計 52 款！）
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
];

export const ALL_IG_MOTION_PRESETS = [...IG_TEXT_MOTION_PRESETS, ...IG_CAMERA_MOVE_PRESETS];
const IG_MOTION_MAP = new Map(ALL_IG_MOTION_PRESETS.map((p) => [p.id, p]));
export const isIgMotionPreset = (id) => IG_MOTION_MAP.has(id);
export const getIgMotionPreset = (id) => IG_MOTION_MAP.get(id) || null;

// Ready-to-pick style variants for popular IG effects (multiply visual variety without hidden controls)
export const IG_STYLE_VARIANTS = [
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  // v6.10.0 新增 40 款「多字體＋真實創作場景文案」文字動效變體（文字動效總數達 96 款！）
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  // v6.11.0 新增 64 款「全新 50 款商用字體 × 真實創作場景」文字動效變體（總計 161 款文字動效！）
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
].map(([id, baseId, family, accent, zh, en, descZh, descEn, sampleZh, sampleEn, tint, font]) => ({
  id,
  baseId,
  alias: id.replace(/^tm-/, ''),
  category: `ig-${family}`,
  family,
  accent,
  tint,
  font,
  dur: 3.0,
  slots: 0,
  defaultBehind: false,
  labels: [zh, en, en, en],
  desc: [descZh, descEn, descEn, descEn],
  sampleZh,
  sampleEn,
  defaultItems: [sampleZh],
  releaseWeek: '2026-W52',
  isNew: true,
}));

const VARIANT_MAP = new Map(IG_STYLE_VARIANTS.map((v) => [v.id, v]));
export const isAnyIgMotionOrVariant = (id) => IG_MOTION_MAP.has(id) || VARIANT_MAP.has(id);

export function renderIgMotionScene({ id, sc, lines = [], esc, accent = '#f97316', opacity = 1, duration = 3, lang = 0, fontFamily = '', slotMedia = [], stage = false, hud: showHud = false }) {
  if (isIndustryScenePreset(id)) {
    return renderIndustryScene({ id, sc, lines, esc, accent, opacity, duration, lang, fontFamily });
  }
  const variant = VARIANT_MAP.get(id);
  const baseId = variant?.baseId || id;
  const meta = IG_MOTION_MAP.get(baseId);
  if (!meta) return null;

  const effAccent = variant?.accent || accent || meta.accent || '#f97316';
  const effTint = variant?.tint || '#ffffff';
  const lgIdx = Number(lang) || 0;
  const lgStack = lgIdx === 2 ? "'Noto Sans CJK KR','Apple SD Gothic Neo'," : lgIdx === 3 ? "'Noto Sans CJK JP','Hiragino Sans'," : '';
  const fam = fontFamily || (lgStack + (variant?.font || "'PingFang TC','Noto Sans CJK TC','Noto Sans TC','Hiragino Sans',system-ui,sans-serif"));
  const isEn = Number(lang) === 1;
  const clsSample = classicItemsFor(id, lgIdx)?.[0] || classicItemsFor(baseId, lgIdx)?.[0] || '';
  const rawPrimaryRaw = (lines[0] && String(lines[0]).trim()) || (lgIdx >= 2 && clsSample ? clsSample : (isEn ? (variant?.sampleEn || meta.sampleEn) : (variant?.sampleZh || meta.sampleZh)));
  // Protect BOTH Chinese & English against single-char / single-word orphan wraps
  const rawPrimary = /^[A-Za-z0-9\s.,!?$%+\-/·:&@#']+$/.test(rawPrimaryRaw)
    ? (() => { const w = rawPrimaryRaw.split(/\s+/); return w.length >= 3 && w[w.length - 1].length <= 6 ? `${w.slice(0, -2).join(' ')} ${w[w.length - 2]}\u00A0${w[w.length - 1]}` : rawPrimaryRaw; })()
    : rawPrimaryRaw;
  const rawSecondary = (lines[1] && String(lines[1]).trim()) || '';
  const root = `#${sc}-ig`;
  const dur = Math.max(1.2, Number(duration) || meta.dur || 3);
  const splitChars = (s) => Array.from(String(s)).map((ch) =>
    ch === ' ' ? `<span class="ig-sp">&nbsp;</span>` : `<span class="ig-ch">${esc(ch)}</span>`
  ).join('');

  // Bulletproof dynamic font sizing: NEVER drops a single Chinese char OR single English word onto a second line!
  const vLen = Array.from(String(rawPrimaryRaw)).reduce((a, ch) => a + (/[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1.0 : 0.56), 0);
  const autoSz = vLen <= 3.5 ? 14.5 : vLen <= 4.5 ? 12.8 : vLen <= 5.5 ? 11.2 : vLen <= 6.5 ? 9.8 : vLen <= 7.5 ? 8.6 : vLen <= 9.0 ? 7.6 : vLen <= 11 ? 6.6 : 5.8;
  const noWrapCss = vLen <= 11.5 ? 'white-space:nowrap;' : 'text-wrap:balance;';

  // 字同畫面要有對比：保留色相，但字一律提光再配深邊；淺色貼紙上面嘅字就將主色調深
  const EDGE = '#14110e', rgb = (h) => [1, 3, 5].map((i) => parseInt(String(h).slice(i, i + 2), 16) || 0), light = (h) => rgb(h).reduce((t, v, i) => t + [0.2126, 0.7152, 0.0722][i] * (v / 255) ** 2.2, 0);
  const lift = (h) => { if (!/^#[0-9a-f]{6}$/i.test(String(h))) return h; let c = rgb(h); const hex = () => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`; for (let i = 0; i < 24 && light(hex()) < 0.46; i++) c = c.map((v) => v + (255 - v) * 0.09); return hex(); }, INK = lift(effAccent), TINT = lift(effTint);
  const DEEP = (() => { let c = rgb(effAccent); const hex = () => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`; for (let i = 0; i < 24 && light(hex()) > 0.13; i++) c = c.map((v) => v * 0.92); return hex(); })();
  // Shared transparent, non-cardboard editorial typography styling (ZERO stiff boxes, ZERO orphan wraps!)
  let css = `
${root}{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;overflow:hidden;container-type:size;opacity:${opacity};font-family:${fam};}
${root} .ig-stage{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;max-width:94%;text-align:center;line-height:1.1;}
${root} .ig-big{font-size:clamp(18px,${autoSz}cqmin,132px);font-weight:900;letter-spacing:.02em;color:${TINT};text-shadow:0 6px 26px rgba(0,0,0,.46),0 2px 6px rgba(0,0,0,.38);display:inline-flex;align-items:center;justify-content:center;-webkit-text-stroke:.13em ${EDGE};paint-order:stroke fill;${noWrapCss}}
${root} .ig-ch{display:inline-block;will-change:transform,opacity;}
${root} .ig-sp{display:inline-block;width:.28em;}
${root} .ig-sub{margin-top:2.4cqmin;font-size:clamp(12px,4cqmin,32px);font-weight:700;letter-spacing:.08em;color:${INK};-webkit-text-stroke:.13em ${EDGE};paint-order:stroke fill;text-shadow:0 2px 12px rgba(0,0,0,.6);text-transform:uppercase;}
`;
  let html = '';
  let gsapScript = '';
  const q = (s = '') => JSON.stringify(`${root}${s}`);

  // ---------------- 40 TEXT ANIMATIONS (TRANSPARENT, NO CARDBOARD!) ----------------
  switch (baseId) {
    case 'tm-pop-in': {
      html = `<div id="${sc}-ig"><div class="ig-stage"><div class="ig-big">${esc(rawPrimary)}</div>${rawSecondary ? `<div class="ig-sub">${esc(rawSecondary)}</div>` : ''}</div></div>`;
      gsapScript = `tl.fromTo(${q(' .ig-big')},{scale:0.08,opacity:0,y:16},{scale:1,opacity:1,y:0,duration:0.52,ease:'back.out(2.1)'},0.06);` +
        `tl.to(${q(' .ig-big')},{scale:1.05,duration:0.9,ease:'sine.inOut',yoyo:true,repeat:1},0.7);`;
      break;
    }
    case 'tm-text-slam': {
      html = `<div id="${sc}-ig"><div class="ig-stage"><div class="ig-slam-row"><i class="ig-shock-l"></i><div class="ig-big">${esc(rawPrimary)}</div><i class="ig-shock-r"></i></div></div></div>`;
      css += `${root} .ig-slam-row{position:relative;display:inline-flex;align-items:center;gap:2.8cqmin;}` +
        `${root} .ig-shock-l,${root} .ig-shock-r{width:11cqmin;height:.55cqmin;background:linear-gradient(90deg,transparent,${effAccent});border-radius:99px;opacity:0;}` +
        `${root} .ig-shock-r{background:linear-gradient(270deg,transparent,${effAccent});}`;
      gsapScript = `tl.fromTo(${q(' .ig-big')},{y:'-58cqh',scale:1.9,opacity:0},{y:0,scale:1,opacity:1,duration:0.26,ease:'power4.in'},0.08);` +
        `tl.to(${q(' .ig-big')},{x:-7,y:5,duration:0.038,yoyo:true,repeat:5},0.34);` +
        `tl.fromTo(${q(' .ig-shock-l')},{scaleX:0,x:12,opacity:0.95},{scaleX:1.15,x:-10,opacity:0.88,duration:0.26,ease:'power3.out'},0.34);` +
        `tl.fromTo(${q(' .ig-shock-r')},{scaleX:0,x:-12,opacity:0.95},{scaleX:1.15,x:10,opacity:0.88,duration:0.26,ease:'power3.out'},0.34);` +
        `tl.to([${q(' .ig-shock-l')},${q(' .ig-shock-r')}],{opacity:0,duration:0.42},1.15);`;
      break;
    }
    case 'tm-stagger-in': {
      html = `<div id="${sc}-ig"><div class="ig-stage"><div class="ig-big">${splitChars(rawPrimary)}</div></div></div>`;
      gsapScript = `tl.fromTo(${q(' .ig-ch')},{y:'14cqmin',opacity:0,scale:0.86},{y:0,opacity:1,scale:1,duration:0.46,stagger:0.09,ease:'back.out(1.6)'},0.06);`;
      break;
    }
    
    
    
    
    
    case 'tm-split-flap': {
      const chars = Array.from(rawPrimary).slice(0, 8);
      const altPool = isEn ? ['A', 'X', '9', 'K', 'M', 'Z'] : ['港', '灣', '東', '站', '新', '景'];
      html = `<div id="${sc}-ig"><div class="ig-stage"><div class="ig-flap-row">${chars.map((c, i) => `<span class="ig-flap ig-flap-${i}"><b id="${sc}-fl-${i}">${esc(c)}</b><i class="ig-flap-line"></i></span>`).join('')}</div></div></div>`;
      css += `${root} .ig-flap-row{display:flex;gap:1.8cqmin;perspective:90cqmin;}` +
        `${root} .ig-flap{position:relative;display:grid;place-items:center;min-width:15cqmin;height:18cqmin;padding:0 2cqmin;background:linear-gradient(180deg,#fdf8f0 0 49.2%,#f2e8da 50.8% 100%);border-radius:2cqmin;box-shadow:0 10px 28px rgba(0,0,0,.44),inset 0 1px 0 rgba(255,255,255,.9);border:1px solid rgba(255,255,255,.55);}` +
        `${root} .ig-flap b{font-size:clamp(26px,11.5cqmin,96px);font-weight:900;color:${DEEP};line-height:1;text-shadow:none;}` +
        `${root} .ig-flap-line{position:absolute;left:0;right:0;top:50%;height:2px;background:rgba(28,22,16,.28);box-shadow:0 1px 0 rgba(255,255,255,.6);}`;
      gsapScript = chars.map((c, i) => {
        const d1 = altPool[(i * 2) % altPool.length];
        const d2 = altPool[(i * 2 + 1) % altPool.length];
        const t0 = 0.08 + i * 0.20;
        const idSel = JSON.stringify(`${sc}-fl-${i}`);
        return `(function(){var el=document.getElementById(${idSel});` +
          `tl.set(${q(` .ig-flap-${i}`)},{rotationX:-88,opacity:0.4},0);` +
          `tl.call(function(){if(el)el.textContent=${JSON.stringify(d1)};},null,${t0.toFixed(2)});` +
          `tl.fromTo(${q(` .ig-flap-${i}`)},{rotationX:-88,opacity:0.5},{rotationX:0,opacity:1,duration:0.22,ease:'power2.out'},${t0.toFixed(2)});` +
          `tl.call(function(){if(el)el.textContent=${JSON.stringify(d2)};},null,${(t0 + 0.24).toFixed(2)});` +
          `tl.fromTo(${q(` .ig-flap-${i}`)},{rotationX:-85},{rotationX:0,duration:0.22,ease:'power2.out'},${(t0 + 0.24).toFixed(2)});` +
          `tl.call(function(){if(el)el.textContent=${JSON.stringify(c)};},null,${(t0 + 0.48).toFixed(2)});` +
          `tl.fromTo(${q(` .ig-flap-${i}`)},{rotationX:-88},{rotationX:0,duration:0.34,ease:'back.out(1.6)'},${(t0 + 0.48).toFixed(2)});` +
          `})();`;
      }).join('');
      break;
    }
    case 'tm-typewriter': {
      const chars = Array.from(rawPrimary);
      html = `<div id="${sc}-ig"><div class="ig-stage"><div class="ig-big ig-type-wrap">${chars.map((c) => `<span class="ig-tw">${esc(c === ' ' ? '\u00a0' : c)}</span>`).join('')}<span class="ig-cur"></span></div></div></div>`;
      css += `${root} .ig-type-wrap{font-size:clamp(18px,9.2cqmin,76px);letter-spacing:.03em;}` +
        `${root} .ig-tw{display:inline-block;opacity:0;}` +
        `${root} .ig-cur{display:inline-block;width:.12em;height:1.05em;margin-left:.1em;background:${effAccent};box-shadow:0 0 12px ${effAccent};vertical-align:middle;}`;
      gsapScript = `tl.fromTo(${q(' .ig-tw')},{opacity:0},{opacity:1,duration:0.01,stagger:${Math.min(0.11, 1.35 / Math.max(1, chars.length)).toFixed(3)}},0.1);` +
        `tl.fromTo(${q(' .ig-cur')},{opacity:1},{opacity:0,duration:0.32,repeat:7,yoyo:true,ease:'steps(1)'},0.05);`;
      break;
    }
    
    case 'tm-rolling-counter': {
      const m = rawPrimary.match(/([\d,]+)(.*)/);
      const numStr = (m ? m[1] : '8,888').trim();
      const suffix = (m ? m[2] : (isEn ? ' LIKES' : ' 讚')).trim();
      const tokens = Array.from(numStr);
      let dIdx = 0;
      const digitHtml = tokens.map((ch) => {
        if (!/\d/.test(ch)) return `<span class="ig-odo-sep">${esc(ch)}</span>`;
        const idx = dIdx++;
        const d = Number(ch);
        const strip = Array.from({ length: 10 }, (_, n) => `<b>${(d + 10 - (9 - n)) % 10}</b>`).join('');
        return `<span class="ig-odo-win"><span class="ig-odo-strip ig-odo-${idx}">${strip}</span></span>`;
      }).join('');
      html = `<div id="${sc}-ig"><div class="ig-stage"><div class="ig-big ig-odo-row">${digitHtml}<span style="color:${INK};margin-left:.22em;">${esc(suffix)}</span></div></div></div>`;
      css += `${root} .ig-odo-row{display:inline-flex;align-items:center;gap:.02em;font-variant-numeric:tabular-nums;}` +
        `${root} .ig-odo-win{display:inline-block;height:1.12em;overflow:hidden;line-height:1.12;mask-image:linear-gradient(180deg,transparent 0%,#000 18%,#000 82%,transparent 100%);-webkit-mask-image:linear-gradient(180deg,transparent 0%,#000 18%,#000 82%,transparent 100%);}` +
        `${root} .ig-odo-strip{display:flex;flex-direction:column;}` +
        `${root} .ig-odo-strip b{display:block;height:1.12em;line-height:1.12;font-weight:900;}` +
        `${root} .ig-odo-sep{display:inline-block;line-height:1.12;}`;
      gsapScript = Array.from({ length: dIdx }, (_, i) =>
        `tl.fromTo(${q(` .ig-odo-${i}`)},{yPercent:0},{yPercent:-90,duration:${(0.85 + i * 0.24).toFixed(2)},ease:'expo.out'},${(0.06 + i * 0.05).toFixed(2)});`
      ).join('');
      break;
    }
    
    
    
    
    
    case 'tm-karaoke-highlight': {
      html = `<div id="${sc}-ig"><div class="ig-stage"><div class="ig-big ig-kar-wrap"><span class="ig-kar-base">${esc(rawPrimary)}</span><span class="ig-kar-fill">${esc(rawPrimary)}</span></div></div></div>`;
      css += `${root} .ig-kar-wrap{position:relative;display:inline-block;}` +
        `${root} .ig-kar-base{color:rgba(255,255,255,.36);}` +
        `${root} .ig-kar-fill{position:absolute;inset:0;color:${INK};white-space:nowrap;}`;
      gsapScript = `tl.fromTo(${q(' .ig-kar-fill')},{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:${Math.min(2.2, dur * 0.72).toFixed(2)},ease:'none'},0.18);`;
      break;
    }
    
    
    
    
    case 'tm-line-reveal': {
      const parts = rawPrimary.split(/[／/|\n]+/).map((s) => s.trim()).filter(Boolean);
      const line1 = parts[0] || (isEn ? 'SLOW IS' : '慢慢來');
      const line2 = parts[1] || (isEn ? 'SMOOTH' : '比較快');
      html = `<div id="${sc}-ig"><div class="ig-stage"><div class="ig-lmask"><div class="ig-big ig-lr-0">${esc(line1)}</div></div><div class="ig-lmask"><div class="ig-big ig-lr-1" style="color:${INK};">${esc(line2)}</div></div></div></div>`;
      css += `${root} .ig-lmask{overflow:hidden;padding:.05em .1em;}`;
      gsapScript = `tl.fromTo(${q(' .ig-lr-0')},{yPercent:115},{yPercent:0,duration:0.55,ease:'power4.out'},0.08);` +
        `tl.fromTo(${q(' .ig-lr-1')},{yPercent:115},{yPercent:0,duration:0.55,ease:'power4.out'},0.45);`;
      break;
    }
    
    
    case 'tm-swing-in': {
      html = `<div id="${sc}-ig"><div class="ig-stage" style="perspective:80cqmin;"><div class="ig-hang"><div class="ig-wires"><i></i><i></i></div><div class="ig-big" style="border:2px solid ${effAccent};padding:.22em .48em;border-radius:.22em;background:rgba(12,14,20,.55);backdrop-filter:blur(6px);">${esc(rawPrimary)}</div></div></div></div>`;
      css += `${root} .ig-hang{transform-origin:50% -18%;display:flex;flex-direction:column;align-items:center;}` +
        `${root} .ig-wires{display:flex;gap:34cqmin;height:7cqmin;}` +
        `${root} .ig-wires i{width:2px;height:100%;background:rgba(255,255,255,.7);}`;
      gsapScript = `tl.fromTo(${q(' .ig-hang')},{rotationX:-82,opacity:0},{rotationX:0,opacity:1,duration:1.35,ease:'elastic.out(1.2,0.35)'},0.05);`;
      break;
    }
    case 'tm-blur-reveal': {
      html = `<div id="${sc}-ig"><div class="ig-stage"><div class="ig-big">${esc(rawPrimary)}</div></div></div>`;
      gsapScript = `tl.fromTo(${q(' .ig-big')},{filter:'blur(24px)',scale:1.22,opacity:0},{filter:'blur(0px)',scale:1,opacity:1,duration:1.05,ease:'power3.out'},0.08);`;
      break;
    }
    
    
    case 'tm-tracking-in': {
      html = `<div id="${sc}-ig"><div class="ig-stage"><div class="ig-big">${esc(rawPrimary)}</div></div></div>`;
      gsapScript = `tl.fromTo(${q(' .ig-big')},{letterSpacing:'0.75em',opacity:0,scale:1.05},{letterSpacing:'0.08em',opacity:1,scale:1,duration:1.15,ease:'expo.out'},0.08);`;
      break;
    }
    
    
    
    case 'tm-highlighter': {
      html = `<div id="${sc}-ig"><div class="ig-stage"><div class="ig-big ig-hl-box"><span class="ig-hl-sw"></span><span class="ig-hl-txt">${esc(rawPrimary)}</span></div></div></div>`;
      css += `${root} .ig-hl-box{position:relative;padding:.08em .28em;}` +
        `${root} .ig-hl-sw{position:absolute;left:-4%;right:-4%;bottom:6%;height:62%;background:linear-gradient(95deg,#ea580c,#fb923c);opacity:.95;border-radius:.16em;transform:skewX(-12deg) scaleX(0);transform-origin:left center;z-index:0;box-shadow:0 8px 24px rgba(234,88,12,.45);}` +
        `${root} .ig-hl-txt{position:relative;z-index:1;color:#ffffff;text-shadow:0 3px 14px rgba(0,0,0,.55);}`;
      gsapScript = `tl.fromTo(${q(' .ig-hl-sw')},{scaleX:0},{scaleX:1,duration:0.68,ease:'power3.out'},0.22);` +
        `tl.fromTo(${q(' .ig-big')},{opacity:0,y:10},{opacity:1,y:0,duration:0.32,ease:'power2.out'},0.05);`;
      break;
    }
    case 'tm-strikethrough': {
      const parts = rawPrimary.split(/[→>/-]+/).map((s) => s.trim()).filter(Boolean);
      const oldT = parts[0] || (isEn ? 'OLD' : '原價');
      const newT = parts[1] || (isEn ? 'HALF OFF' : '半價');
      html = `<div id="${sc}-ig"><div class="ig-stage"><div class="ig-big" style="gap:.36em;align-items:baseline;"><span class="ig-stk-old">${esc(oldT)}<i class="ig-stk-line"></i></span><span class="ig-stk-new" style="color:${INK};font-size:1.18em;">${esc(newT)}</span></div></div></div>`;
      css += `${root} .ig-stk-old{position:relative;color:rgba(255,255,255,.68);font-size:.66em;}` +
        `${root} .ig-stk-line{position:absolute;left:-8%;right:-8%;top:52%;height:.14em;background:#f97316;border-radius:99px;transform:rotate(-8deg) scaleX(0);transform-origin:left;box-shadow:0 0 12px rgba(249,115,22,.6);}`;
      gsapScript = `tl.fromTo(${q(' .ig-stk-line')},{scaleX:0},{scaleX:1,duration:0.42,ease:'power3.out'},0.28);` +
        `tl.fromTo(${q(' .ig-stk-new')},{scale:0.35,opacity:0,x:-20},{scale:1,opacity:1,x:0,duration:0.48,ease:'back.out(2)'},0.58);`;
      break;
    }
    
    
    
    
    
    // ---------------- 16 BRAND-NEW CLIENT INDUSTRY & CREATIVE MOTION PRESETS (v6.12.0) ----------------
    case 'tm-search-type-bar': {
      const chars = Array.from(rawPrimary);
      html = `<div id="${sc}-ig"><div class="ig-sbar"><svg class="ig-sico" viewBox="0 0 24 24" fill="none" stroke="${effAccent}" stroke-width="2.5"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg><span class="ig-stxt">${chars.map((c)=>`<span class="ig-tw">${esc(c===' '?'\u00a0':c)}</span>`).join('')}<b class="ig-scur"></b></span></div></div>`;
      css += `${root} .ig-sbar{display:flex;align-items:center;gap:2.4cqmin;padding:2.8cqmin 4.5cqmin;max-width:90%;border-radius:999px;background:rgba(15,23,42,.82);border:2px solid ${effAccent};backdrop-filter:blur(10px);box-shadow:0 12px 32px rgba(0,0,0,.45);}` +
        `${root} .ig-sico{width:5.5cqmin;height:5.5cqmin;flex:none;}` +
        `${root} .ig-stxt{font-size:clamp(14px,5.2cqmin,42px);font-weight:800;color:#fff;white-space:nowrap;}` +
        `${root} .ig-tw{display:inline-block;opacity:0;}` +
        `${root} .ig-scur{display:inline-block;width:2.5px;height:1.05em;margin-left:3px;background:${effAccent};vertical-align:middle;}`;
      gsapScript = `tl.fromTo(${q(' .ig-sbar')},{scale:0.86,opacity:0,y:16},{scale:1,opacity:1,y:0,duration:0.38,ease:'back.out(1.6)'},0.04);` +
        `tl.fromTo(${q(' .ig-tw')},{opacity:0},{opacity:1,duration:0.01,stagger:${Math.min(0.09,1.2/Math.max(1,chars.length)).toFixed(3)}},0.28);` +
        `tl.fromTo(${q(' .ig-scur')},{opacity:1},{opacity:0,duration:0.3,repeat:6,yoyo:true,ease:'steps(1)'},0.1);`;
      break;
    }
    
    
    case 'tm-workout-rep-hud':
    case 'tm-recipe-timer-bar':
    case 'tm-chapter-pill-slide':
    case 'tm-cafe-rating-pill': {
      const parts = rawPrimary.split(/[・·]+/).map((s)=>s.trim()).filter(Boolean);
      const b1 = parts[0] || '01';
      const b2 = parts[1] || rawPrimary;
      html = `<div id="${sc}-ig"><div class="ig-hudbar"><span class="ig-hbadge">${esc(b1)}</span><span class="ig-htext">${esc(b2)}</span><div class="ig-hprog"><i></i></div></div></div>`;
      css += `${root} .ig-hudbar{position:relative;display:flex;align-items:center;gap:2.4cqmin;padding:2.4cqmin 3.8cqmin;border-radius:2.2cqmin;background:rgba(12,15,24,.84);border:1.5px solid rgba(255,255,255,.22);backdrop-filter:blur(10px);overflow:hidden;max-width:92%;box-shadow:0 12px 30px rgba(0,0,0,.45);}` +
        `${root} .ig-hbadge{padding:.28em .72em;border-radius:1.2cqmin;background:${effAccent};color:#111827;font-size:clamp(12px,4.2cqmin,32px);font-weight:900;white-space:nowrap;}` +
        `${root} .ig-htext{font-size:clamp(14px,5.2cqmin,40px);font-weight:800;color:#fff;white-space:nowrap;}` +
        `${root} .ig-hprog{position:absolute;left:0;right:0;bottom:0;height:3.5px;background:rgba(255,255,255,.15);}` +
        `${root} .ig-hprog i{display:block;height:100%;width:100%;background:${effAccent};transform-origin:left;transform:scaleX(0);}`;
      gsapScript = `tl.fromTo(${q(' .ig-hudbar')},{y:-22,opacity:0,scale:0.94},{y:0,opacity:1,scale:1,duration:0.44,ease:'expo.out'},0.06);` +
        `tl.to(${q(' .ig-hprog i')},{scaleX:1,duration:1.4,ease:'power1.inOut'},0.25);`;
      break;
    }
    
    
    
    
    case 'tm-makeup-shade-tag': {
      const parts = rawPrimary.split(/[・·]+/).map((s)=>s.trim()).filter(Boolean);
      const t1 = parts[0] || rawPrimary;
      const t2 = parts[1] || (isEn ? 'VELVET MATTE' : '絲絨顯白');
      html = `<div id="${sc}-ig"><div class="ig-mtag"><span class="ig-mswatch"></span><div><strong>${esc(t1)}</strong><em>${esc(t2)}</em></div></div></div>`;
      css += `${root} .ig-mtag{display:flex;align-items:center;gap:3cqmin;padding:2.4cqmin 4cqmin;border-radius:999px;background:rgba(255,250,248,.92);box-shadow:0 12px 32px rgba(0,0,0,.35);max-width:92%;}` +
        `${root} .ig-mswatch{width:9cqmin;height:9cqmin;border-radius:50%;background:radial-gradient(circle at 32% 32%,#fda4af,${effAccent} 68%,#9f1239);border:2.5px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,.22);flex:none;}` +
        `${root} .ig-mtag div{display:flex;flex-direction:column;text-align:left;}` +
        `${root} .ig-mtag strong{font-size:clamp(14px,5.2cqmin,40px);font-weight:900;color:#1c1917;white-space:nowrap;}` +
        `${root} .ig-mtag em{font-style:normal;font-size:clamp(11px,3.4cqmin,26px);font-weight:700;color:#be123c;white-space:nowrap;}`;
      gsapScript = `tl.fromTo(${q(' .ig-mtag')},{scale:0.7,opacity:0,y:14},{scale:1,opacity:1,y:0,duration:0.48,ease:'back.out(1.7)'},0.08);`;
      break;
    }
    
    default: {
      // ---------------- 12 CAMERA MOVES (GENUINE CINEMA MOTION + DUAL-PLANE PARALLAX / RACK FOCUS + VIEWFINDER HUD) ----------------
      const camCfg = {
        'cam-dolly-in': { label: isEn ? 'DOLLY IN' : '推軌前進', sub: '35mm → 85mm', from: { scale: 1.0, xPercent: 0, yPercent: 0 }, to: { scale: 1.38, xPercent: 0, yPercent: -3 }, fgFrom: { scale: 1.0, yPercent: 0 }, fgTo: { scale: 1.24, yPercent: 2 }, bgFrom: { scale: 1.02 }, bgTo: { scale: 1.44 } },
        'cam-dolly-out': { label: isEn ? 'DOLLY OUT' : '推軌後退', sub: '85mm → 24mm', from: { scale: 1.40, xPercent: 0, yPercent: -3 }, to: { scale: 1.0, xPercent: 0, yPercent: 0 }, fgFrom: { scale: 1.28, yPercent: 2 }, fgTo: { scale: 0.98, yPercent: 0 }, bgFrom: { scale: 1.44 }, bgTo: { scale: 1.02 } },
        'cam-pan': { label: isEn ? 'PAN →' : '水平搖鏡 →', sub: 'LOCKED TRIPOD', from: { scale: 1.26, xPercent: -10 }, to: { scale: 1.26, xPercent: 10 }, fgFrom: { scale: 1.15, xPercent: -8 }, fgTo: { scale: 1.15, xPercent: 8 }, bgFrom: { scale: 1.28, xPercent: -11 }, bgTo: { scale: 1.28, xPercent: 11 } },
        'cam-tilt': { label: isEn ? 'TILT ↑' : '垂直搖鏡 ↑', sub: 'LOW → HIGH', from: { scale: 1.26, yPercent: 10 }, to: { scale: 1.26, yPercent: -10 }, fgFrom: { scale: 1.18, yPercent: 9 }, fgTo: { scale: 1.18, yPercent: -7 }, bgFrom: { scale: 1.28, yPercent: 11 }, bgTo: { scale: 1.28, yPercent: -11 } },
        'cam-zoom-in': { label: isEn ? 'OPTICAL ZOOM' : '變焦推近', sub: '24mm → 85mm', liveCounter: ['24mm', 24, 85, 'mm'], from: { scale: 1.0 }, to: { scale: 1.54 }, fgFrom: { scale: 1.0, yPercent: 0 }, fgTo: { scale: 1.44, yPercent: 6 }, bgFrom: { scale: 1.02 }, bgTo: { scale: 1.54 } },
        'cam-tracking': { label: isEn ? 'TRACKING' : '並排跟拍', sub: 'GIMBAL LOCK', from: { scale: 1.24, xPercent: -9, rotation: -1.0 }, to: { scale: 1.24, xPercent: 9, rotation: 1.0 }, fgFrom: { scale: 1.06, xPercent: -2 }, fgTo: { scale: 1.06, xPercent: 2 }, bgFrom: { scale: 1.28, xPercent: -11 }, bgTo: { scale: 1.28, xPercent: 11 } },
        'cam-orbit': { label: isEn ? 'ORBIT' : '360° 環繞', sub: 'ARC MOVE', from: { scale: 1.26, xPercent: -8, rotation: -2.8 }, to: { scale: 1.28, xPercent: 8, rotation: 2.8 }, fgFrom: { scale: 1.08, xPercent: 4, rotation: -1.4 }, fgTo: { scale: 1.08, xPercent: -4, rotation: 1.4 }, bgFrom: { scale: 1.30, xPercent: -11 }, bgTo: { scale: 1.30, xPercent: 11 } },
        'cam-crane-up': { label: isEn ? 'CRANE UP ↗' : '吊臂上升 ↗', sub: 'BOOM + TILT', from: { scale: 1.36, yPercent: 10 }, to: { scale: 1.02, yPercent: -6 }, fgFrom: { scale: 1.24, yPercent: 4 }, fgTo: { scale: 0.94, yPercent: 12 }, bgFrom: { scale: 1.38, yPercent: 10 }, bgTo: { scale: 1.04, yPercent: -8 } },
        'cam-whip-pan': { label: isEn ? 'WHIP PAN »' : '極速甩鏡 »', sub: 'MOTION BLUR', from: { scale: 1.34, xPercent: -24, filter: 'blur(14px)' }, to: { scale: 1.04, xPercent: 0, filter: 'blur(0px)' }, fgFrom: { scale: 1.28, xPercent: -28, filter: 'blur(14px)' }, fgTo: { scale: 1.02, xPercent: 0, filter: 'blur(0px)' }, bgFrom: { scale: 1.36, xPercent: -34, filter: 'blur(18px)' }, bgTo: { scale: 1.04, xPercent: 0, filter: 'blur(0px)' } },
        'cam-rack-focus': { label: isEn ? 'RACK FOCUS' : '景深移焦', sub: 'FG → BG', rackFocus: true, from: { scale: 1.06, filter: 'blur(12px)' }, to: { scale: 1.0, filter: 'blur(0px)' } },
        'cam-handheld': { label: isEn ? 'HANDHELD' : '手持紀實', sub: 'ORGANIC SWAY', from: { scale: 1.12, x: -7, y: 5, rotation: -1.2 }, to: { scale: 1.14, x: 8, y: -6, rotation: 1.3 }, fgFrom: { scale: 1.10, x: -7, y: 5, rotation: -1.2 }, fgTo: { scale: 1.12, x: 8, y: -6, rotation: 1.3 }, bgFrom: { scale: 1.14, x: -10, y: 6, rotation: -1.4 }, bgTo: { scale: 1.16, x: 10, y: -7, rotation: 1.5 } },
        'cam-aerial': { label: isEn ? 'AERIAL DRONE' : '航拍俯瞰', sub: 'ALT 119m', liveCounter: ['ALT 24m', 24, 119, 'm', 'ALT '], from: { scale: 1.48, yPercent: 8 }, to: { scale: 1.0, yPercent: -6 }, fgFrom: { scale: 1.26, yPercent: 0 }, fgTo: { scale: 0.84, yPercent: 14 }, bgFrom: { scale: 1.48, yPercent: 8 }, bgTo: { scale: 1.02, yPercent: -6 } },
        // 24 NEW Cinema Camera Moves (v6.10.0)
        'cam-vertigo': { label: isEn ? 'DOLLY ZOOM' : '希區考克變焦', sub: 'VERTIGO EFFECT', from: { scale: 1.0 }, to: { scale: 1.38 }, fgFrom: { scale: 1.06, yPercent: 0 }, fgTo: { scale: 0.96, yPercent: 2 }, bgFrom: { scale: 1.04 }, bgTo: { scale: 1.56 } },
        'cam-dutch-tilt': { label: isEn ? 'DUTCH ANGLE' : '荷蘭傾斜 12°', sub: 'TENSION ROLL', from: { scale: 1.24, rotation: -8 }, to: { scale: 1.28, rotation: 10 }, fgFrom: { scale: 1.16, rotation: -6 }, fgTo: { scale: 1.20, rotation: 8 }, bgFrom: { scale: 1.30, rotation: -9 }, bgTo: { scale: 1.34, rotation: 11 } },
        'cam-crash-zoom': { label: isEn ? 'CRASH ZOOM' : '極速急推！', sub: '24→135mm SNAP', liveCounter: ['24mm', 24, 135, 'mm'], from: { scale: 1.0 }, to: { scale: 1.62 }, fgFrom: { scale: 1.0 }, fgTo: { scale: 1.52, yPercent: 8 }, bgFrom: { scale: 1.02 }, bgTo: { scale: 1.65 } },
        'cam-snap-zoom': { label: isEn ? 'BEAT SNAP' : '鼓點三連推', sub: '3-STEP PUSH', from: { scale: 1.0 }, to: { scale: 1.44 }, fgFrom: { scale: 1.0 }, fgTo: { scale: 1.34, yPercent: 5 }, bgFrom: { scale: 1.02 }, bgTo: { scale: 1.48 } },
        'cam-whip-left': { label: isEn ? '« WHIP LEFT' : '« 極速左甩', sub: 'BLUR ENTRY', from: { scale: 1.34, xPercent: 24, filter: 'blur(14px)' }, to: { scale: 1.04, xPercent: 0, filter: 'blur(0px)' }, fgFrom: { scale: 1.26, xPercent: 26, filter: 'blur(13px)' }, fgTo: { scale: 1.02, xPercent: 0, filter: 'blur(0px)' }, bgFrom: { scale: 1.36, xPercent: 32, filter: 'blur(17px)' }, bgTo: { scale: 1.04, xPercent: 0, filter: 'blur(0px)' } },
        'cam-whip-up': { label: isEn ? 'WHIP UP ↑' : '向上急甩 ↑', sub: 'VERTICAL BLUR', from: { scale: 1.34, yPercent: 24, filter: 'blur(14px)' }, to: { scale: 1.04, yPercent: 0, filter: 'blur(0px)' }, fgFrom: { scale: 1.26, yPercent: 26, filter: 'blur(12px)' }, fgTo: { scale: 1.02, yPercent: 0, filter: 'blur(0px)' }, bgFrom: { scale: 1.36, yPercent: 30, filter: 'blur(16px)' }, bgTo: { scale: 1.04, yPercent: 0, filter: 'blur(0px)' } },
        'cam-whip-down': { label: isEn ? 'WHIP DOWN ↓' : '向下急甩 ↓', sub: 'DROP REVEAL', from: { scale: 1.34, yPercent: -24, filter: 'blur(14px)' }, to: { scale: 1.04, yPercent: 0, filter: 'blur(0px)' }, fgFrom: { scale: 1.26, yPercent: -24, filter: 'blur(12px)' }, fgTo: { scale: 1.02, yPercent: 0, filter: 'blur(0px)' }, bgFrom: { scale: 1.36, yPercent: -28, filter: 'blur(16px)' }, bgTo: { scale: 1.04, yPercent: 0, filter: 'blur(0px)' } },
        'cam-rack-bg-fg': { label: isEn ? 'BG → FG FOCUS' : '背景→前景移焦', sub: 'REVERSE PULL', rackReverse: true, from: { scale: 1.06, filter: 'blur(10px)' }, to: { scale: 1.0, filter: 'blur(0px)' } },
        'cam-parallax-l': { label: isEn ? 'PARALLAX ←' : '視差左滑軌 ←', sub: 'DEPTH SLIDER', from: { scale: 1.26, xPercent: 9 }, to: { scale: 1.26, xPercent: -9 }, fgFrom: { scale: 1.08, xPercent: 3 }, fgTo: { scale: 1.08, xPercent: -3 }, bgFrom: { scale: 1.32, xPercent: 13 }, bgTo: { scale: 1.32, xPercent: -13 } },
        'cam-parallax-r': { label: isEn ? 'PARALLAX →' : '視差右滑軌 →', sub: 'DEPTH SLIDER', from: { scale: 1.26, xPercent: -9 }, to: { scale: 1.26, xPercent: 9 }, fgFrom: { scale: 1.08, xPercent: -3 }, fgTo: { scale: 1.08, xPercent: 3 }, bgFrom: { scale: 1.32, xPercent: -13 }, bgTo: { scale: 1.32, xPercent: 13 } },
        'cam-low-hero': { label: isEn ? 'HERO PUSH' : '英雄仰拍推近', sub: 'LOW ANGLE', from: { scale: 1.04, yPercent: 8 }, to: { scale: 1.36, yPercent: -4 }, fgFrom: { scale: 1.0, yPercent: 6 }, fgTo: { scale: 1.28, yPercent: -2 }, bgFrom: { scale: 1.08, yPercent: 10 }, bgTo: { scale: 1.44, yPercent: -6 } },
        'cam-high-reveal': { label: isEn ? 'BOOM DOWN' : '高機位緩降', sub: 'EYE LEVEL', from: { scale: 1.32, yPercent: -9 }, to: { scale: 1.04, yPercent: 5 }, fgFrom: { scale: 1.22, yPercent: -6 }, fgTo: { scale: 1.02, yPercent: 4 }, bgFrom: { scale: 1.38, yPercent: -12 }, bgTo: { scale: 1.06, yPercent: 6 } },
        'cam-breathe-slow': { label: isEn ? 'SOFT BREATHE' : '自然呼吸感', sub: 'TALKING HEAD', from: { scale: 1.02 }, to: { scale: 1.12 }, fgFrom: { scale: 1.01, y: 2 }, fgTo: { scale: 1.09, y: -4 }, bgFrom: { scale: 1.03 }, bgTo: { scale: 1.14 } },
        'cam-fpv-swoop': { label: isEn ? 'FPV SWOOP' : 'FPV 俯衝穿越', sub: 'DIVE ROLL', from: { scale: 1.54, rotation: -12, yPercent: -12 }, to: { scale: 1.04, rotation: 0, yPercent: 0 }, fgFrom: { scale: 1.42, rotation: -9, yPercent: -8 }, fgTo: { scale: 1.02, rotation: 0, yPercent: 0 }, bgFrom: { scale: 1.62, rotation: -14, yPercent: -14 }, bgTo: { scale: 1.06, rotation: 0, yPercent: 0 } },
        'cam-drone-orbit': { label: isEn ? 'DRONE ORBIT' : '高空環繞拉遠', sub: 'ALT 88m', liveCounter: ['ALT 18m', 18, 88, 'm', 'ALT '], from: { scale: 1.44, xPercent: -8, rotation: -3 }, to: { scale: 1.02, xPercent: 8, rotation: 3 }, fgFrom: { scale: 1.26, xPercent: 4 }, fgTo: { scale: 0.88, xPercent: -4, yPercent: 10 }, bgFrom: { scale: 1.48, xPercent: -10 }, bgTo: { scale: 1.04, xPercent: 10 } },
        'cam-macro-creep': { label: isEn ? 'MACRO CREEP' : '微距特寫推進', sub: '100mm f/2.8', from: { scale: 1.06 }, to: { scale: 1.34 }, fgFrom: { scale: 1.06 }, fgTo: { scale: 1.30, yPercent: 4 }, bgFrom: { scale: 1.10, filter: 'blur(3px)' }, bgTo: { scale: 1.42, filter: 'blur(7px)' } },
        'cam-gimbal-walk': { label: isEn ? 'GIMBAL WALK' : '步行穩定跟拍', sub: 'SMOOTH CADENCE', from: { scale: 1.06, y: 6, xPercent: -3 }, to: { scale: 1.26, y: -6, xPercent: 3 }, fgFrom: { scale: 1.04, y: 5 }, fgTo: { scale: 1.22, y: -5 }, bgFrom: { scale: 1.08, xPercent: -4 }, bgTo: { scale: 1.32, xPercent: 4 } },
        'cam-gate-weave': { label: isEn ? 'GATE WEAVE' : '16MM 膠片微顫', sub: 'ANALOG 24FPS', from: { scale: 1.08, x: -3, y: 2, rotation: -0.4 }, to: { scale: 1.09, x: 4, y: -3, rotation: 0.5 }, fgFrom: { scale: 1.06, x: -3, y: 2 }, fgTo: { scale: 1.07, x: 3, y: -2 }, bgFrom: { scale: 1.09, x: -4, y: 3 }, bgTo: { scale: 1.10, x: 4, y: -3 } },
        'cam-anamorphic': { label: isEn ? 'ANAMORPHIC' : '寬幕電影橫移', sub: '2.39:1 SCOPE', from: { scale: 1.24, xPercent: -9 }, to: { scale: 1.24, xPercent: 9 }, fgFrom: { scale: 1.12, xPercent: -5 }, fgTo: { scale: 1.12, xPercent: 5 }, bgFrom: { scale: 1.30, xPercent: -12 }, bgTo: { scale: 1.30, xPercent: 12 } },
        'cam-speed-ramp': { label: isEn ? 'SPEED RAMP' : '變速急推慢放', sub: 'FAST → 24FPS', from: { scale: 1.0 }, to: { scale: 1.46 }, fgFrom: { scale: 1.0 }, fgTo: { scale: 1.38, yPercent: 6 }, bgFrom: { scale: 1.02 }, bgTo: { scale: 1.50 } },
        'cam-impact-shake': { label: isEn ? 'BASS SHAKE' : '重音震鏡衝擊', sub: 'BEAT RECOIL', from: { scale: 1.18, x: -12, y: 8, rotation: -2.4 }, to: { scale: 1.06, x: 10, y: -7, rotation: 2.0 }, fgFrom: { scale: 1.16, x: -11, y: 7, rotation: -2.2 }, fgTo: { scale: 1.05, x: 9, y: -6, rotation: 1.8 }, bgFrom: { scale: 1.22, x: -14, y: 9 }, bgTo: { scale: 1.08, x: 12, y: -8 } },
        'cam-pendulum': { label: isEn ? 'PENDULUM' : '鐘擺弧線搖鏡', sub: 'ARC SWAY', from: { scale: 1.22, xPercent: -7, rotation: -4 }, to: { scale: 1.22, xPercent: 7, rotation: 4 }, fgFrom: { scale: 1.14, xPercent: -5, rotation: -3 }, fgTo: { scale: 1.14, xPercent: 5, rotation: 3 }, bgFrom: { scale: 1.28, xPercent: -9, rotation: -5 }, bgTo: { scale: 1.28, xPercent: 9, rotation: 5 } },
        'cam-diag-track': { label: isEn ? 'DIAGONAL 45°' : '對角斜推 45°', sub: 'TRACK + PUSH', from: { scale: 1.06, xPercent: -8, yPercent: 8 }, to: { scale: 1.36, xPercent: 8, yPercent: -6 }, fgFrom: { scale: 1.04, xPercent: -5, yPercent: 5 }, fgTo: { scale: 1.28, xPercent: 5, yPercent: -4 }, bgFrom: { scale: 1.10, xPercent: -10, yPercent: 10 }, bgTo: { scale: 1.42, xPercent: 10, yPercent: -8 } },
        'cam-reveal-pull': { label: isEn ? 'WIDE REVEAL' : '特寫拉開全貌', sub: '85→24mm PULL', liveCounter: ['85mm', 85, 24, 'mm'], from: { scale: 1.56, yPercent: 6 }, to: { scale: 1.0, yPercent: 0 }, fgFrom: { scale: 1.48, yPercent: 8 }, fgTo: { scale: 1.0, yPercent: 0 }, bgFrom: { scale: 1.60, yPercent: 4 }, bgTo: { scale: 1.02, yPercent: 0 } },
        // 16 NEW Cinema Camera Moves (v6.11.0 -> 52 total!)
        'cam-push-tilt-up': { label: isEn ? 'PUSH TILT UP' : '前推仰升 ↗', sub: 'DOLLY + TILT', from: { scale: 1.04, yPercent: 10 }, to: { scale: 1.38, yPercent: -8 }, fgFrom: { scale: 1.02, yPercent: 8 }, fgTo: { scale: 1.28, yPercent: -4 }, bgFrom: { scale: 1.08, yPercent: 12 }, bgTo: { scale: 1.44, yPercent: -10 } },
        'cam-pull-tilt-down': { label: isEn ? 'PULL TILT DOWN' : '後拉俯視 ↘', sub: 'OUTRO CRANE', from: { scale: 1.38, yPercent: -8 }, to: { scale: 1.02, yPercent: 8 }, fgFrom: { scale: 1.30, yPercent: -6 }, fgTo: { scale: 0.98, yPercent: 6 }, bgFrom: { scale: 1.42, yPercent: -10 }, bgTo: { scale: 1.04, yPercent: 10 } },
        'cam-orbit-fast': { label: isEn ? 'HYPER ORBIT' : '高速環繞 360°', sub: 'FAST ARC', from: { scale: 1.28, xPercent: -12, rotation: -4 }, to: { scale: 1.30, xPercent: 12, rotation: 4 }, fgFrom: { scale: 1.10, xPercent: 6, rotation: -2 }, fgTo: { scale: 1.10, xPercent: -6, rotation: 2 }, bgFrom: { scale: 1.36, xPercent: -15 }, bgTo: { scale: 1.36, xPercent: 15 } },
        'cam-whip-zoom-in': { label: isEn ? 'WHIP ZOOM IN' : '急甩爆推 »', sub: 'BURST SNAP', from: { scale: 1.0, xPercent: -18, filter: 'blur(12px)' }, to: { scale: 1.48, xPercent: 0, filter: 'blur(0px)' }, fgFrom: { scale: 1.0, xPercent: -20, filter: 'blur(10px)' }, fgTo: { scale: 1.38, xPercent: 0, filter: 'blur(0px)' }, bgFrom: { scale: 1.04, xPercent: -24, filter: 'blur(14px)' }, bgTo: { scale: 1.54, xPercent: 0, filter: 'blur(0px)' } },
        'cam-whip-zoom-out': { label: isEn ? 'WHIP ZOOM OUT' : '急甩爆拉 «', sub: 'WIDE BURST', from: { scale: 1.54, xPercent: 16, filter: 'blur(12px)' }, to: { scale: 1.02, xPercent: 0, filter: 'blur(0px)' }, fgFrom: { scale: 1.44, xPercent: 18, filter: 'blur(10px)' }, fgTo: { scale: 1.0, xPercent: 0, filter: 'blur(0px)' }, bgFrom: { scale: 1.60, xPercent: 22, filter: 'blur(14px)' }, bgTo: { scale: 1.04, xPercent: 0, filter: 'blur(0px)' } },
        'cam-jib-sweep-l': { label: isEn ? 'JIB SWEEP ←' : '搖臂左掃 ↶', sub: 'CRANE ARC L', from: { scale: 1.28, xPercent: 10, yPercent: -6, rotation: 2 }, to: { scale: 1.16, xPercent: -10, yPercent: 5, rotation: -2 }, fgFrom: { scale: 1.18, xPercent: 6, yPercent: -4 }, fgTo: { scale: 1.08, xPercent: -6, yPercent: 4 }, bgFrom: { scale: 1.34, xPercent: 14, yPercent: -8 }, bgTo: { scale: 1.20, xPercent: -14, yPercent: 6 } },
        'cam-jib-sweep-r': { label: isEn ? 'JIB SWEEP →' : '搖臂右掃 ↷', sub: 'CRANE ARC R', from: { scale: 1.28, xPercent: -10, yPercent: -6, rotation: -2 }, to: { scale: 1.16, xPercent: 10, yPercent: 5, rotation: 2 }, fgFrom: { scale: 1.18, xPercent: -6, yPercent: -4 }, fgTo: { scale: 1.08, xPercent: 6, yPercent: 4 }, bgFrom: { scale: 1.34, xPercent: -14, yPercent: -8 }, bgTo: { scale: 1.20, xPercent: 14, yPercent: 6 } },
        'cam-spiral-in': { label: isEn ? 'SPIRAL IN ↻' : '螺旋旋入 ↻', sub: 'ROTATE PUSH', from: { scale: 1.02, rotation: -10 }, to: { scale: 1.46, rotation: 6 }, fgFrom: { scale: 1.0, rotation: -7 }, fgTo: { scale: 1.36, rotation: 4 }, bgFrom: { scale: 1.06, rotation: -12 }, bgTo: { scale: 1.54, rotation: 8 } },
        'cam-spiral-out': { label: isEn ? 'SPIRAL OUT ↺' : '螺旋拉遠 ↺', sub: 'ROTATE PULL', from: { scale: 1.48, rotation: 10 }, to: { scale: 1.02, rotation: -4 }, fgFrom: { scale: 1.38, rotation: 7 }, fgTo: { scale: 1.0, rotation: -2 }, bgFrom: { scale: 1.54, rotation: 12 }, bgTo: { scale: 1.06, rotation: -5 } },
        'cam-tremor-micro': { label: isEn ? 'MICRO TREMOR' : '緊繃微震', sub: 'SUSPENSE', from: { scale: 1.14, x: -5, y: 4, rotation: -0.9 }, to: { scale: 1.18, x: 5, y: -4, rotation: 0.9 }, fgFrom: { scale: 1.12, x: -5, y: 3 }, fgTo: { scale: 1.16, x: 5, y: -3 }, bgFrom: { scale: 1.18, x: -7, y: 5 }, bgTo: { scale: 1.22, x: 7, y: -5 } },
        'cam-step-pull': { label: isEn ? '3-STEP PULL' : '三拍分段拉遠', sub: 'BEAT PULL', from: { scale: 1.48 }, to: { scale: 1.02 }, fgFrom: { scale: 1.38, yPercent: 5 }, fgTo: { scale: 1.0, yPercent: 0 }, bgFrom: { scale: 1.52 }, bgTo: { scale: 1.04 } },
        'cam-freeze-punch': { label: isEn ? 'FREEZE PUNCH' : '金句急推鎖定', sub: 'REACTION HIT', from: { scale: 1.02 }, to: { scale: 1.44, yPercent: 4 }, fgFrom: { scale: 1.0 }, fgTo: { scale: 1.38, yPercent: 6 }, bgFrom: { scale: 1.04 }, bgTo: { scale: 1.48 } },
        'cam-horizon-roll': { label: isEn ? 'HORIZON ROLL' : '地平線翻轉 15°', sub: 'ROLL 15 DEG', from: { scale: 1.34, rotation: -14 }, to: { scale: 1.34, rotation: 14 }, fgFrom: { scale: 1.24, rotation: -12 }, fgTo: { scale: 1.24, rotation: 12 }, bgFrom: { scale: 1.40, rotation: -16 }, bgTo: { scale: 1.40, rotation: 16 } },
        'cam-tilt-reveal-b': { label: isEn ? 'OUTFIT TILT ↑' : '穿搭仰搖登場 ↑', sub: 'LOW → FACE', from: { scale: 1.32, yPercent: 14 }, to: { scale: 1.14, yPercent: -10 }, fgFrom: { scale: 1.24, yPercent: 12 }, fgTo: { scale: 1.08, yPercent: -8 }, bgFrom: { scale: 1.36, yPercent: 16 }, bgTo: { scale: 1.18, yPercent: -12 } },
        'cam-pan-reveal-l': { label: isEn ? 'DEPTH PAN ←' : '視差左搖揭示 ←', sub: 'PARALLAX R→L', from: { scale: 1.30, xPercent: 12 }, to: { scale: 1.20, xPercent: -10 }, fgFrom: { scale: 1.12, xPercent: 4 }, fgTo: { scale: 1.06, xPercent: -4 }, bgFrom: { scale: 1.38, xPercent: 16 }, bgTo: { scale: 1.26, xPercent: -14 } },
        'cam-vignette-creep': { label: isEn ? 'MONOLOGUE PUSH' : '走心獨白慢推', sub: '50→85mm SLOW', liveCounter: ['50mm', 50, 85, 'mm'], from: { scale: 1.02 }, to: { scale: 1.24, yPercent: 3 }, fgFrom: { scale: 1.01 }, fgTo: { scale: 1.20, yPercent: 4 }, bgFrom: { scale: 1.04, filter: 'blur(2px)' }, bgTo: { scale: 1.30, filter: 'blur(6px)' } },
      }[baseId];
      if (!camCfg) return null;
      // 運鏡本身由 camera-moves.mjs 推動片段；取景框字樣預設唔出，要用家自己開
      if (!showHud) return { css: '', html: '', gsapScript: '' };
      const camHudText = (lines[0] && String(lines[0]).trim()) || (lgIdx >= 2 && clsSample ? clsSample : camCfg.label);
      const hud = `<div class="ig-vf"><i></i><i></i><i></i><i></i><span class="ig-vf-top">● ${esc(camHudText)}</span><span class="ig-vf-bot" id="${sc}-vfbot">${esc(camCfg.sub)}</span><b class="ig-vf-ret"></b></div>`;
      html = `<div id="${sc}-ig">${hud}</div>`;
      css += `${root} .ig-vf{position:absolute;inset:5%;pointer-events:none;}` +
        `${root} .ig-vf i{position:absolute;width:6cqmin;height:6cqmin;border:2.5px solid ${effAccent};opacity:.92;}` +
        `${root} .ig-vf i:nth-child(1){left:0;top:0;border-right:0;border-bottom:0;}` +
        `${root} .ig-vf i:nth-child(2){right:0;top:0;border-left:0;border-bottom:0;}` +
        `${root} .ig-vf i:nth-child(3){left:0;bottom:0;border-right:0;border-top:0;}` +
        `${root} .ig-vf i:nth-child(4){right:0;bottom:0;border-left:0;border-top:0;}` +
        `${root} .ig-vf-top{position:absolute;left:2.4cqmin;top:2cqmin;padding:.45em .85em;border-radius:99px;background:rgba(12,14,20,.68);color:#fff;font:700 2.7cqmin/1 ${lgStack}ui-monospace,SFMono-Regular,monospace;letter-spacing:.1em;backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.24);}` +
        `${root} .ig-vf-bot{position:absolute;right:2.4cqmin;bottom:2cqmin;padding:.35em .75em;border-radius:99px;background:rgba(12,14,20,.66);color:${effAccent};font:700 2.6cqmin/1 ui-monospace,SFMono-Regular,monospace;letter-spacing:.1em;font-variant-numeric:tabular-nums;}` +
        `${root} .ig-vf-ret{position:absolute;left:50%;top:50%;width:11cqmin;height:11cqmin;transform:translate(-50%,-50%);border:1.8px solid rgba(255,255,255,.72);border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.32);}`;
      const easeName = baseId === 'cam-handheld' ? 'sine.inOut' : baseId === 'cam-whip-pan' ? 'expo.out' : 'power2.inOut';
      const hhExtra = baseId === 'cam-handheld' ? { yoyo: true, repeat: 3, duration: dur / 4 } : { duration: dur };
      let extraAnim = '';
      if (camCfg.liveCounter) {
        const [, v0, v1, unit, pref = ''] = camCfg.liveCounter;
        extraAnim += `(function(){var o={v:${v0}},el=document.getElementById(${JSON.stringify(`${sc}-vfbot`)});tl.to(o,{v:${v1},duration:${dur.toFixed(2)},ease:'power2.inOut',onUpdate:function(){if(el)el.textContent=${JSON.stringify(pref)}+Math.round(o.v)+${JSON.stringify(unit)};}},0);})();`;
      }
      if (camCfg.rackFocus) {
        extraAnim += `if(typeof document!=='undefined'){var fg=document.querySelector('.cam-fg'),bg=document.querySelector('.cam-bg');if(fg&&bg){` +
          `tl.fromTo(fg,{filter:'blur(0px)',scale:1.02},{filter:'blur(10px)',scale:1.05,duration:${(dur * 0.48).toFixed(2)},ease:'power2.inOut'},0.1);` +
          `tl.fromTo(bg,{filter:'blur(10px)',scale:1.06},{filter:'blur(0px)',scale:1.02,duration:${(dur * 0.48).toFixed(2)},ease:'power2.inOut'},0.1);` +
          `tl.to(fg,{filter:'blur(0px)',scale:1.02,duration:${(dur * 0.36).toFixed(2)},ease:'power2.inOut'},${(dur * 0.62).toFixed(2)});` +
          `tl.to(bg,{filter:'blur(8px)',scale:1.05,duration:${(dur * 0.36).toFixed(2)},ease:'power2.inOut'},${(dur * 0.62).toFixed(2)});` +
          `tl.fromTo(${q(' .ig-vf-ret')},{left:'50%',top:'64%',borderColor:'#ffffff'},{left:'32%',top:'26%',borderColor:${JSON.stringify(effAccent)},duration:${(dur * 0.48).toFixed(2)},ease:'power2.inOut'},0.1);` +
          `}}`;
      } else if (camCfg.rackReverse) {
        extraAnim += `if(typeof document!=='undefined'){var fg=document.querySelector('.cam-fg'),bg=document.querySelector('.cam-bg');if(fg&&bg){` +
          `tl.fromTo(fg,{filter:'blur(11px)',scale:1.06},{filter:'blur(0px)',scale:1.02,duration:${(dur * 0.52).toFixed(2)},ease:'power2.inOut'},0.12);` +
          `tl.fromTo(bg,{filter:'blur(0px)',scale:1.02},{filter:'blur(10px)',scale:1.08,duration:${(dur * 0.52).toFixed(2)},ease:'power2.inOut'},0.12);` +
          `tl.fromTo(${q(' .ig-vf-ret')},{left:'28%',top:'24%',borderColor:${JSON.stringify(effAccent)}},{left:'50%',top:'62%',borderColor:'#ffffff',duration:${(dur * 0.52).toFixed(2)},ease:'power2.inOut'},0.12);` +
          `}}`;
      } else if (camCfg.fgFrom && camCfg.bgFrom) {
        extraAnim += `if(typeof document!=='undefined'){var fg=document.querySelector('.cam-fg'),bg=document.querySelector('.cam-bg');if(fg&&bg){` +
          `tl.fromTo(fg,${JSON.stringify(camCfg.fgFrom)},${JSON.stringify({ ...camCfg.fgTo, ...hhExtra, ease: easeName })},0);` +
          `tl.fromTo(bg,${JSON.stringify(camCfg.bgFrom)},${JSON.stringify({ ...camCfg.bgTo, ...hhExtra, ease: easeName })},0);` +
          `}}`;
      }
      gsapScript = `tl.fromTo(${q(' .ig-vf-ret')},{scale:1.35,opacity:0.45},{scale:0.92,opacity:1,duration:${(dur * 0.65).toFixed(2)},ease:'power2.out'},0);` +
        extraAnim +
        `if(typeof document!=='undefined'){var v=document.querySelector('video.ac-stage-bg, .ac-preview-bg, #stage-media video, #stage-media img, img.bg');if(v&&!document.querySelector('.cam-fg')){tl.fromTo(v,${JSON.stringify(camCfg.from)},${JSON.stringify({ ...camCfg.to, ...hhExtra, ease: easeName })},0);}}`;
    }
  }

  return { css, html, gsapScript };
}
