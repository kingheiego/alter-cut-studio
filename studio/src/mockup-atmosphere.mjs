// Deterministic Vector Device Mockups & Seeded Particle Atmospheres (Live Stage + HyperFrames MP4 parity)

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEVICE_PRESETS = [
  { id: 'mockup-iphone', device: 'iphone', label: 'iPhone Pro 直屏框', desc: '動態島高解析 vector 外框，適合 IG App / Reels 示範' },
  { id: 'mockup-macbook', device: 'macbook', label: 'MacBook Pro 筆電框', desc: '鋁金屬機身＋瀏海螢幕＋角度微仰展示' },
  { id: 'mockup-browser', device: 'browser', label: '桌面瀏覽器視窗', desc: '極簡控制列＋網址欄，適合 SaaS / AI 工具錄屏' },
  { id: 'mockup-ipad', device: 'ipad', label: 'iPad Pro 創作平板', desc: '輕薄等寬邊框＋柔和投影，適合手繪／設計展示' },
];

export const ATMO_PRESETS = [
  { id: 'atmo-sparkles', kind: 'sparkles', color: '#e0e7ff', label: '微光星塵 Sparkles', desc: '輕盈閃爍微粒，提升人物／產品質感' },
  { id: 'atmo-bokeh', kind: 'bokeh', color: '#818cf8', label: '柔和景深光斑 Bokeh', desc: '半透明散景圓斑，營造電影氛圍' },
  { id: 'atmo-embers', kind: 'embers', color: '#fbbf24', label: '暖金餘燼 Embers', desc: '上升暖金火星粒子，適合高能開頭' },
  { id: 'atmo-snow', kind: 'snow', color: '#f8fafc', label: '細雪飄落 Snow', desc: '柔和垂直飄雪，配合冬日／節慶畫面' },
  { id: 'atmo-confetti', kind: 'confetti', color: '#4f46e5', label: '節慶彩紙 Confetti', desc: '斜向飛舞彩色紙片，適合開箱與發布會' },
];

import {surfaceRender} from './surface-map.mjs';
export function renderDeviceMockup(scId, layer, props, resolveMediaSrc, escAttr, escHtml, dur, opacity, themeDark, screenOpts = null) {
  const mk = props.mockup || {};
  const device = ['iphone', 'macbook', 'browser', 'ipad'].includes(mk.device)
    ? mk.device
    : (String(layer.presetId || '').replace('mockup-', '') || 'iphone');
  const finish = ['obsidian', 'silver', 'titanium'].includes(mk.finish) ? mk.finish : 'titanium';
  const camera = ['float-tilt', 'zoom-push', 'hero-turn', 'static'].includes(mk.camera) ? mk.camera : 'float-tilt';
  const glare = Math.max(0, Math.min(100, Number(mk.glare ?? 35)));
  const shadow = Math.max(0, Math.min(100, Number(mk.shadow ?? 55)));
  const urlText = String(mk.url || 'altercut.studio').slice(0, 60);
  const mediaId = mk.mediaId || props.slotMedia?.[0] || '';
  const src = mediaId ? resolveMediaSrc(mediaId) : '';

  const hwRatio = device === 'iphone' ? (9 / 19.5) : device === 'ipad' ? (mk.aspect === '4:3' ? 4 / 3 : 0.75) : 1.6;
  const ratioPresets = {
    '9:19.5': 9 / 19.5,
    '9:16': 9 / 16,
    '3:4': 3 / 4,
    '4:3': 4 / 3,
    '1:1': 1,
    '16:10': 16 / 10,
    '16:9': 16 / 9,
  };
  const aspectMode = String(mk.aspect || 'auto') === 'source' ? 'auto' : String(mk.aspect || 'auto');
  let screenRatio = hwRatio;
  if (aspectMode === 'custom') {
    const rawCustom = Number(mk.customAspect) || hwRatio;
    screenRatio = Math.min(2.6, Math.max(0.35, rawCustom));
  } else if (ratioPresets[aspectMode]) {
    screenRatio = ratioPresets[aspectMode];
  }
  // Lock physical device chassis orientation so MacBook/Browser never flip vertical and iPhone stays portrait.
  if (device === 'macbook' || device === 'browser') screenRatio = Math.max(1.15, screenRatio);
  if (device === 'iphone') screenRatio = Math.min(0.92, screenRatio);

  const scalePct = Math.min(125, Math.max(50, Number(mk.scale ?? 100))) / 100;
  const screenFit = mk.screenFit === 'cover' ? 'cover' : 'contain';
  const screenScale = Math.max(30, Math.min(300, Number(mk.screenScale ?? 100)));
  const screenX = Math.max(-100, Math.min(100, Number(mk.screenX ?? 0)));
  const screenY = Math.max(-100, Math.min(100, Number(mk.screenY ?? 0)));
  const screenBgMode = ['black', 'color', 'image', 'blur'].includes(mk.screenBgMode) ? mk.screenBgMode : 'black';
  const screenBgColor = /^#[0-9a-f]{6}$/i.test(String(mk.screenBgColor || '')) ? String(mk.screenBgColor) : '#000000';
  const rawBgImg = typeof mk.screenBgImage === 'string' ? mk.screenBgImage.trim() : '';
  const screenBgUrl = screenOpts?.bgImageUrl
    || (rawBgImg.startsWith('/') ? rawBgImg : (rawBgImg ? resolveMediaSrc(rawBgImg) : ''));

  const chassisPal = {
    obsidian: { frame: '#111319', border: 'rgba(255,255,255,0.20)', base: '#1e222d', edge: 'linear-gradient(135deg,#3a3f4b 0%,#0b0d12 38%,#2b303b 62%,#07080b 100%)', rim: '#5b6170' },
    silver: { frame: '#e2e8f0', border: 'rgba(15,23,42,0.22)', base: '#cbd5e1', edge: 'linear-gradient(135deg,#ffffff 0%,#b8c0cc 36%,#eef2f6 60%,#9aa3b0 100%)', rim: '#f8fafc' },
    titanium: { frame: '#2a2e39', border: 'rgba(255,255,255,0.26)', base: '#3f4554', edge: 'linear-gradient(135deg,#8a8f99 0%,#2b2f38 34%,#6e737d 58%,#1b1e25 100%)', rim: '#a3a8b2' },
  }[finish];
  // 立體感：機身用金屬斜光漸變做外框（模擬側邊厚度）、內圈高光、玻璃反光，加地面接觸陰影。
  const depthCss = (id) => `
      #${id}::before { content:''; position:absolute; inset:0; border-radius:inherit; padding:2.2%; background:${chassisPal.edge};
        -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0); -webkit-mask-composite:xor; mask-composite:exclude; pointer-events:none; z-index:5; }
      #${id}::after { content:''; position:absolute; inset:0.6%; border-radius:inherit; box-shadow:inset 0 0 0 1px ${chassisPal.rim}55, inset 0 1.5cqmin 2cqmin -1cqmin rgba(255,255,255,.28), inset 0 -2cqmin 3cqmin -1.5cqmin rgba(0,0,0,.55); pointer-events:none; z-index:6; }`;
  const groundShadow = (id) => `<div id="${id}-ground" style="position:absolute;left:12%;right:12%;bottom:-6%;height:9%;border-radius:50%;background:radial-gradient(ellipse at center,rgba(0,0,0,${(0.18 + shadow / 260).toFixed(2)}) 0%,rgba(0,0,0,0) 70%);filter:blur(6px);transform:translateZ(-40px);pointer-events:none;z-index:-1"></div>`;
  const glassSheen = `<div style="position:absolute;inset:0;pointer-events:none;z-index:4;background:linear-gradient(115deg,rgba(255,255,255,0) 38%,rgba(255,255,255,${(0.06 + glare / 900).toFixed(3)}) 46%,rgba(255,255,255,0) 56%);mix-blend-mode:screen"></div>`;

  let screenBgHtml = `<div id="${scId}-scrbg" style="position:absolute;inset:0;background:#000000;z-index:0;"></div>`;
  if (screenBgMode === 'color') {
    screenBgHtml = `<div id="${scId}-scrbg" style="position:absolute;inset:0;background:${escAttr(screenBgColor)};z-index:0;"></div>`;
  } else if (screenBgMode === 'image' && screenBgUrl) {
    screenBgHtml = `<div id="${scId}-scrbg" style="position:absolute;inset:0;background:#000 url('${escAttr(screenBgUrl)}') center/cover no-repeat;z-index:0;"></div>`;
  } else if (screenBgMode === 'blur') {
    if (screenOpts?.blurPosterUrl) {
      screenBgHtml = `<div id="${scId}-scrbg" style="position:absolute;inset:-12%;background:#090b10 url('${escAttr(screenOpts.blurPosterUrl)}') center/cover no-repeat;filter:blur(22px) brightness(0.72);transform:scale(1.12);z-index:0;"></div>`;
    } else if (src) {
      screenBgHtml = `<video class="ac-stage-bg-still" src="${escAttr(src)}" muted playsinline preload="metadata" style="position:absolute;inset:-10%;width:120%;height:120%;object-fit:cover;filter:blur(22px) brightness(0.72);transform:scale(1.1);z-index:0;pointer-events:none;"></video>`;
    }
  }

  const screenInner = screenOpts?.videoHtml
    ? screenOpts.videoHtml
    : src
      ? `<video src="${escAttr(src)}" muted playsinline loop preload="auto" style="width:100%;height:100%;object-fit:${screenFit};display:block;"></video>`
      : `<div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:linear-gradient(155deg,#1e1b4b 0%,#0f172a 55%,#1e293b 100%);color:#e0e7ff;font-family:'AlterInter',sans-serif;padding:18px;text-align:center;">
          <div style="font-size:11px;letter-spacing:0.14em;opacity:0.75;text-transform:uppercase;">ALTER CUT MOCKUP</div>
          <div style="font-size:20px;font-weight:800;">請於右側挑選多格素材</div>
         </div>`;
  const dimension = v => Number.isFinite(Number(v)) ? Math.max(30, Math.min(300, Number(v))) : 100;
  const innerW=dimension(mk.screenWidth),innerH=dimension(mk.screenHeight);
  const wrappedScreenContent = `${screenBgHtml}<div id="${scId}-media-inner" style="position:absolute;left:${(100-innerW)/2+screenX}%;top:${(100-innerH)/2+screenY}%;z-index:1;width:${innerW}%;height:${innerH}%;transform:scale(${(screenScale / 100).toFixed(3)});transform-origin:center center;overflow:hidden;">${screenInner}</div>`;

  const mapped=surfaceRender(scId,mk,screenOpts?{...screenOpts,duration:dur}:null,wrappedScreenContent);
  if(mapped)return mapped;
  const veilCss = screenOpts?.veil
    ? `background:rgba(10,12,18,0.82);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);`
    : '';

  const glareOverlay = glare > 0
    ? `<div style="position:absolute;inset:0;pointer-events:none;z-index:3;background:linear-gradient(122deg,rgba(255,255,255,${(glare / 260).toFixed(3)}) 0%,rgba(255,255,255,0) 48%);"></div>`
    : '';

  let bodyHtml = '';
  let bodyCss = '';
  const boxShadow = `0 ${Math.round(shadow * 0.45)}px ${Math.round(shadow * 1.1)}px rgba(0,0,0,${(shadow / 145).toFixed(2)})`;
  const wrapCss = `position:absolute;inset:0;display:flex;align-items:center;justify-content:center;perspective:900px;pointer-events:none;container-type:size;backface-visibility:hidden;-webkit-backface-visibility:hidden;isolation:isolate;contain:layout style;${veilCss}`;
  const mediaOverrideCss = `#${scId}-media-inner > video, #${scId}-media-inner > img { width:100% !important;height:100% !important;object-fit:${screenFit} !important;background:transparent !important;display:block;transform:translateZ(0);backface-visibility:hidden; }`;

  if (device === 'iphone') {
    const outerRatio = Math.min(2.6, Math.max(0.36, screenRatio * 1.072)).toFixed(4);
    const maxW = +(86 * scalePct).toFixed(2);
    const maxH = +(84 * scalePct).toFixed(2);
    const insetPct = screenRatio > 1 ? '2.4% 3.2%' : '3.2%';
    const islandW = screenRatio > 0.85 ? '18%' : '28%';
    const islandH = screenRatio > 0.85 ? '4.8%' : '3.6%';
    bodyCss = `
      #${scId}-wrap { ${wrapCss} }
      #${scId}-dev { width:min(${maxW}cqw, calc(${maxH}cqh * ${outerRatio}));height:auto;aspect-ratio:${outerRatio};border-radius:34px;background:${chassisPal.frame};border:2px solid ${chassisPal.border};box-shadow:${boxShadow};position:relative;transform-style:preserve-3d;backface-visibility:hidden;-webkit-backface-visibility:hidden;isolation:isolate;will-change:transform;box-sizing:border-box;overflow:hidden; }
      #${scId}-scr { position:absolute;inset:${insetPct};border-radius:26px;overflow:hidden;background:#000;transform:translateZ(0);backface-visibility:hidden; }
      #${scId}-isl { position:absolute;top:2.8%;left:50%;transform:translateX(-50%);width:${islandW};height:${islandH};border-radius:999px;background:#090a0f;z-index:4;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.08); }
      #${scId}-wrap #${scId}-dev { overflow:visible !important; }
      ${depthCss(scId + '-dev')}
      ${mediaOverrideCss}
    `;
    bodyHtml = `<div id="${scId}-wrap" style="opacity:${opacity};"><div id="${scId}-dev">${groundShadow(scId)}<div id="${scId}-scr" data-slot-idx="0">${wrappedScreenContent}${glareOverlay}${glassSheen}<div id="${scId}-isl"></div></div></div></div>`;
  } else if (device === 'macbook') {
    const lidRatio = Math.min(2.6, Math.max(1.15, screenRatio)).toFixed(4);
    const maxW = +(88 * scalePct).toFixed(2);
    const maxH = +(76 * scalePct).toFixed(2);
    bodyCss = `
      #${scId}-wrap { ${wrapCss} }
      #${scId}-dev { width:min(${maxW}cqw, calc(${maxH}cqh * ${lidRatio} / 0.92));display:flex;flex-direction:column;align-items:center;transform-style:preserve-3d;backface-visibility:hidden;-webkit-backface-visibility:hidden;isolation:isolate;will-change:transform;filter:drop-shadow(${boxShadow}); }
      #${scId}-lid { width:92%;height:auto;aspect-ratio:${lidRatio};flex:0 0 auto;min-height:0;border-radius:14px 14px 4px 4px;background:${chassisPal.frame};border:1.5px solid ${chassisPal.border};position:relative;box-sizing:border-box;overflow:hidden; }
      #${scId}-scr { position:absolute;inset:3.4% 2.4% 4.2%;border-radius:7px;overflow:hidden;background:#000;transform:translateZ(0);backface-visibility:hidden; }
      #${scId}-notch { position:absolute;top:0;left:50%;transform:translateX(-50%);width:14%;height:5%;border-radius:0 0 6px 6px;background:${chassisPal.frame};z-index:4; }
      #${scId}-base { width:100%;height:12px;flex:0 0 12px;border-radius:2px 2px 10px 10px;background:linear-gradient(180deg,${chassisPal.base} 0%,${chassisPal.frame} 100%);border:1px solid ${chassisPal.border};position:relative; }
      #${scId}-lip { position:absolute;top:0;left:50%;transform:translateX(-50%);width:15%;height:4px;border-radius:0 0 4px 4px;background:rgba(0,0,0,0.3); }
      #${scId}-base { background:${chassisPal.edge}; height:clamp(8px,2.4cqh,18px); flex-basis:clamp(8px,2.4cqh,18px); transform:perspective(600px) rotateX(58deg); transform-origin:top center; box-shadow:0 6px 10px -4px rgba(0,0,0,.5); }
      ${depthCss(scId + '-lid')}
      ${mediaOverrideCss}
    `;
    bodyHtml = `<div id="${scId}-wrap" style="opacity:${opacity};"><div id="${scId}-dev">${groundShadow(scId)}<div id="${scId}-lid"><div id="${scId}-scr" data-slot-idx="0">${wrappedScreenContent}${glareOverlay}${glassSheen}<div id="${scId}-notch"></div></div></div><div id="${scId}-base"><div id="${scId}-lip"></div></div></div></div>`;
  } else if (device === 'browser') {
    const chromeBg = themeDark ? '#141722' : '#f1f5f9';
    const chromeInk = themeDark ? '#94a3b8' : '#475569';
    const urlBg = themeDark ? '#0b0d14' : '#ffffff';
    const outerRatio = Math.min(2.6, Math.max(1.1, screenRatio / 1.07)).toFixed(4);
    const maxW = +(88 * scalePct).toFixed(2);
    const maxH = +(82 * scalePct).toFixed(2);
    bodyCss = `
      #${scId}-wrap { ${wrapCss} }
      #${scId}-dev { width:min(${maxW}cqw, calc(${maxH}cqh * ${outerRatio}));height:auto;aspect-ratio:${outerRatio};border-radius:12px;overflow:hidden;border:1.5px solid ${chassisPal.border};box-shadow:${boxShadow};background:${chromeBg};display:flex;flex-direction:column;transform-style:preserve-3d;backface-visibility:hidden;-webkit-backface-visibility:hidden;isolation:isolate;will-change:transform; }
      #${scId}-bar { height:28px;min-height:24px;flex:0 0 28px;display:flex;align-items:center;gap:10px;padding:0 12px;border-bottom:1px solid ${chassisPal.border};font-family:'AlterInter',sans-serif; }
      #${scId}-dots { display:flex;gap:5px; }
      #${scId}-dots span { width:8px;height:8px;border-radius:99px;display:block; }
      #${scId}-url { flex:1;height:18px;border-radius:6px;background:${urlBg};color:${chromeInk};font-size:10px;display:flex;align-items:center;justify-content:center;padding:0 10px;border:1px solid ${chassisPal.border};overflow:hidden;white-space:nowrap; }
      #${scId}-scr { flex:1 1 0%;min-height:0;position:relative;overflow:hidden;background:#000;transform:translateZ(0);backface-visibility:hidden; }
      ${mediaOverrideCss}
    `;
    bodyHtml = `<div id="${scId}-wrap" style="opacity:${opacity};"><div id="${scId}-dev"><div id="${scId}-bar"><div id="${scId}-dots"><span style="background:#ef4444"></span><span style="background:#f59e0b"></span><span style="background:#10b981"></span></div><div id="${scId}-url">${escHtml(urlText)}</div></div><div id="${scId}-scr" data-slot-idx="0">${wrappedScreenContent}${glareOverlay}</div></div></div>`;
  } else {
    const outerRatio = Math.min(2.6, Math.max(0.4, screenRatio)).toFixed(4);
    const maxW = +(86 * scalePct).toFixed(2);
    const maxH = +(84 * scalePct).toFixed(2);
    bodyCss = `
      #${scId}-wrap { ${wrapCss} }
      #${scId}-dev { width:min(${maxW}cqw, calc(${maxH}cqh * ${outerRatio}));height:auto;aspect-ratio:${outerRatio};border-radius:20px;background:${chassisPal.frame};border:2px solid ${chassisPal.border};box-shadow:${boxShadow};position:relative;transform-style:preserve-3d;backface-visibility:hidden;-webkit-backface-visibility:hidden;isolation:isolate;will-change:transform;box-sizing:border-box;overflow:hidden; }
      #${scId}-scr { position:absolute;inset:2.8%;border-radius:10px;overflow:hidden;background:#000;transform:translateZ(0);backface-visibility:hidden; }
      #${scId}-wrap #${scId}-dev { overflow:visible !important; }
      ${depthCss(scId + '-dev')}
      ${mediaOverrideCss}
    `;
    bodyHtml = `<div id="${scId}-wrap" style="opacity:${opacity};"><div id="${scId}-dev">${groundShadow(scId)}<div id="${scId}-scr" data-slot-idx="0">${wrappedScreenContent}${glareOverlay}${glassSheen}</div></div></div>`;
  }

  const isMergedClip = Boolean(screenOpts?.videoHtml);
  const startOp = isMergedClip ? 1 : 0;
  let gsapScript = isMergedClip
    ? `tl.fromTo('#${scId}-dev', { opacity: 1, y: 0, scale: 1 }, { opacity: 1, y: 0, scale: 1, duration: ${Math.max(0.5, dur).toFixed(3)}, ease: 'none' }, 0);`
    : `tl.fromTo('#${scId}-dev', { opacity: 0, y: 28, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: 'power3.out' }, 0);`;
  if (camera === 'float-tilt') {
    gsapScript = `
      tl.fromTo('#${scId}-dev', { opacity: ${startOp}, rotationY: ${isMergedClip ? -14 : -24}, rotationX: ${isMergedClip ? 8 : 14}, y: ${isMergedClip ? 0 : 26}, scale: ${isMergedClip ? 1 : 0.92} }, { opacity: 1, rotationY: -14, rotationX: 8, y: 0, scale: 1, duration: ${isMergedClip ? 0.05 : 0.65}, ease: 'power3.out' }, 0);
      tl.to('#${scId}-dev', { rotationY: 12, rotationX: 3, y: -6, duration: ${Math.max(0.8, dur - (isMergedClip ? 0.05 : 0.65))}, ease: 'sine.inOut' }, ${isMergedClip ? 0.05 : 0.65});
    `;
  } else if (camera === 'zoom-push') {
    gsapScript = `
      tl.fromTo('#${scId}-dev', { opacity: ${startOp}, scale: ${isMergedClip ? 1 : 0.86}, y: ${isMergedClip ? 0 : 20} }, { opacity: 1, scale: 1, y: 0, duration: ${isMergedClip ? 0.05 : 0.5}, ease: 'power3.out' }, 0);
      tl.to('#${scId}-dev', { scale: 1.09, duration: ${Math.max(0.8, dur - (isMergedClip ? 0.05 : 0.5))}, ease: 'sine.out' }, ${isMergedClip ? 0.05 : 0.5});
    `;
  } else if (camera === 'hero-turn') {
    gsapScript = `
      tl.fromTo('#${scId}-dev', { opacity: ${startOp}, rotationY: ${isMergedClip ? 14 : 28}, scale: ${isMergedClip ? 0.98 : 0.85} }, { opacity: 1, rotationY: -8, scale: 1.02, duration: ${Math.max(0.9, dur * 0.7)}, ease: 'power2.out' }, 0);
    `;
  }
  return { html: bodyHtml, css: bodyCss, gsapScript };
}

export function renderAtmosphere(scId, layer, props, dur, opacity) {
  const atmo = props.atmosphere || {};
  const kind = ['sparkles', 'bokeh', 'embers', 'snow', 'confetti'].includes(atmo.kind)
    ? atmo.kind
    : (String(layer.presetId || '').replace('atmo-', '') || 'sparkles');
  const density = Math.max(8, Math.min(72, Math.round(Number(atmo.density ?? 26))));
  const speed = Math.max(0.3, Math.min(2.5, Number(atmo.speed ?? 1)));
  const baseColor = /^#[0-9a-f]{6}$/i.test(atmo.color || '')
    ? atmo.color
    : (ATMO_PRESETS.find((a) => a.kind === kind)?.color || '#818cf8');

  const rand = mulberry32(kind.length * 9187 + density * 131);
  const confettiColors = ['#4f46e5', '#818cf8', '#f59e0b', '#10b981', '#ec4899', '#38bdf8'];

  const nodes = [];
  const tweens = [];
  for (let i = 0; i < density; i++) {
    const xPct = (rand() * 94 + 3).toFixed(1);
    const yPct = (rand() * 90 + 5).toFixed(1);
    const sz = kind === 'bokeh' ? Math.round(18 + rand() * 44) : kind === 'confetti' ? Math.round(7 + rand() * 8) : Math.round(4 + rand() * 8);
    const col = kind === 'confetti' ? confettiColors[i % confettiColors.length] : baseColor;
    const delay = (rand() * Math.max(0.4, dur * 0.35)).toFixed(2);
    const pid = `${scId}-pt-${i}`;

    if (kind === 'sparkles') {
      nodes.push(`<svg id="${pid}" viewBox="0 0 24 24" style="position:absolute;left:${xPct}%;top:${yPct}%;width:${sz * 2}px;height:${sz * 2}px;opacity:0;"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="${col}"/></svg>`);
      const span = Math.max(0.5, (1.2 / speed));
      tweens.push(`tl.fromTo('#${pid}',{opacity:0,scale:0.2,rotation:-30},{opacity:0.9,scale:1.1,rotation:25,duration:${span.toFixed(2)},yoyo:true,repeat:2,ease:'sine.inOut'},${delay});`);
    } else if (kind === 'bokeh') {
      nodes.push(`<div id="${pid}" style="position:absolute;left:${xPct}%;top:${yPct}%;width:${sz}px;height:${sz}px;border-radius:999px;background:${col};opacity:0;filter:blur(${Math.round(sz * 0.18)}px);"></div>`);
      const driftY = Math.round((rand() - 0.5) * 45 * speed);
      tweens.push(`tl.fromTo('#${pid}',{opacity:0,scale:0.75,y:0},{opacity:0.26,scale:1.12,y:${driftY},duration:${dur.toFixed(2)},ease:'sine.inOut'},${(rand() * 0.3).toFixed(2)});`);
    } else if (kind === 'embers') {
      nodes.push(`<div id="${pid}" style="position:absolute;left:${xPct}%;top:${(65 + rand() * 34).toFixed(1)}%;width:${sz}px;height:${sz}px;border-radius:999px;background:${col};box-shadow:0 0 ${sz * 2}px ${col};opacity:0;"></div>`);
      const rise = -Math.round((140 + rand() * 260) * speed);
      const sway = Math.round((rand() - 0.5) * 70);
      tweens.push(`tl.fromTo('#${pid}',{opacity:0,y:0,x:0,scale:0.6},{opacity:0.92,y:${rise},x:${sway},scale:0.25,duration:${Math.max(0.7, dur - Number(delay)).toFixed(2)},ease:'power1.out'},${delay});`);
    } else if (kind === 'snow') {
      nodes.push(`<div id="${pid}" style="position:absolute;left:${xPct}%;top:-6%;width:${sz}px;height:${sz}px;border-radius:999px;background:${col};opacity:0;"></div>`);
      const fall = Math.round((260 + rand() * 440) * speed);
      const drift = Math.round((rand() - 0.5) * 80);
      tweens.push(`tl.fromTo('#${pid}',{opacity:0,y:0,x:0},{opacity:0.85,y:${fall},x:${drift},duration:${Math.max(0.7, dur - Number(delay)).toFixed(2)},ease:'none'},${delay});`);
    } else {
      nodes.push(`<div id="${pid}" style="position:absolute;left:${xPct}%;top:-8%;width:${sz}px;height:${Math.round(sz * 1.6)}px;border-radius:2px;background:${col};opacity:0;"></div>`);
      const fall = Math.round((280 + rand() * 460) * speed);
      const rot = Math.round((rand() - 0.5) * 540);
      tweens.push(`tl.fromTo('#${pid}',{opacity:0,y:0,rotation:0},{opacity:0.95,y:${fall},rotation:${rot},duration:${Math.max(0.7, dur - Number(delay)).toFixed(2)},ease:'power1.in'},${delay});`);
    }
  }

  return {
    html: `<div id="${scId}-wrap" style="position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:${opacity};">${nodes.join('')}</div>`,
    css: `#${scId}-wrap { position:absolute; inset:0; overflow:hidden; pointer-events:none; }`,
    gsapScript: tweens.join('\n'),
  };
}
