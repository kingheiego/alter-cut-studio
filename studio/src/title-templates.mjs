export const TITLE_ARCHETYPES = [
  'box-title',
  'lower-third',
  'callout',
  'brush-title',
  'simple-title',
  'description-card',
  'list-steps',
  'youtube-cta',
  'text-chars',
  'text-words',
  'text-lines',
  'noir-cinema',
];

const VARIANTS = ['flat', 'gradient', 'outline', 'minimal', 'split', 'editorial', 'badge'];
const MOTIONS = ['slide', 'pop', 'wipe', 'fade', 'rotate', 'blur', 'tracking', 'bounce', 'elastic', 'skew', 'wave', 'split'];
const EASES = ['quint', 'back', 'expo', 'power3', 'power2', 'sine', 'elastic'];
const FONT_STYLES = ['sans', 'serif', 'mono'];
const ALIGNS = ['left', 'center', 'right'];
const ANCHORS = ['center', 'bottom-left', 'bottom-center', 'top-center'];
const HEX_RE = /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/;

export function validTitleSpec(spec) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return false;
  if (!TITLE_ARCHETYPES.includes(spec.archetype)) return false;
  if (!VARIANTS.includes(spec.variant)) return false;
  if (!MOTIONS.includes(spec.motion)) return false;
  if (!EASES.includes(spec.ease)) return false;
  if (!['dark', 'light'].includes(spec.theme)) return false;
  if (!FONT_STYLES.includes(spec.fontStyle)) return false;
  if (!ALIGNS.includes(spec.align)) return false;
  if (!ANCHORS.includes(spec.anchor)) return false;
  for (const k of ['duration', 'inTime', 'pause', 'outTime']) {
    if (!Number.isFinite(Number(spec[k]))) return false;
  }
  const duration = Number(spec.duration);
  const inTime = Number(spec.inTime);
  const pause = Number(spec.pause);
  const outTime = Number(spec.outTime);
  if (duration < 0.5 || duration > 60 || inTime < 0.08 || pause < 0 || outTime < 0) return false;
  const pal = spec.palette;
  if (!pal || typeof pal !== 'object') return false;
  for (const ck of ['primary', 'secondary', 'bg', 'accent']) {
    if (typeof pal[ck] !== 'string' || !HEX_RE.test(pal[ck])) return false;
  }
  if (!Array.isArray(spec.fields) || spec.fields.length < 1 || spec.fields.length > 8) return false;
  for (const f of spec.fields) {
    if (!f || typeof f !== 'object') return false;
    if (typeof f.label !== 'string' || !f.label.trim() || f.label.length > 40) return false;
    if (typeof f.defaultText !== 'string' || f.defaultText.length > 120) return false;
    const w = Number(f.weight ?? 700);
    const sc = Number(f.sizeScale ?? 1);
    if (!Number.isFinite(w) || w < 400 || w > 900) return false;
    if (!Number.isFinite(sc) || sc < 0.4 || sc > 2.0) return false;
  }
  return true;
}

const FONT_STACKS = {
  sans: "'AlterInter','PingFang TC','Noto Sans TC','Hiragino Sans',system-ui,sans-serif",
  serif: "'Songti TC','Noto Serif TC',Georgia,serif",
  mono: "'SF Mono',ui-monospace,'PingFang TC',monospace",
};

const GSAP_EASE = {
  quint: 'power4.out',
  back: 'back.out(1.7)',
  expo: 'expo.out',
  power3: 'power3.out',
  power2: 'power2.out',
  sine: 'sine.inOut',
  elastic: 'elastic.out(1,0.55)',
};

function splitChars(text, escHtml) {
  return Array.from(text || '').map((ch) =>
    ch === ' ' ? '<span class="tt-sp">&nbsp;</span>' : `<span class="tt-ch">${escHtml(ch)}</span>`
  ).join('');
}

function splitWords(text, escHtml) {
  const tokens = String(text || '').match(/[A-Za-z0-9'._-]+|[\u3400-\u9FFF\uF900-\uFAFF]+|[^\sA-Za-z0-9\u3400-\u9FFF]+|\s+/g) || [];
  const out = [];
  for (const tok of tokens) {
    if (/^\s+$/.test(tok)) {
      out.push('<span class="tt-sp">&nbsp;</span>');
    } else if (/^[\u3400-\u9FFF\uF900-\uFAFF]+$/.test(tok) && tok.length > 2) {
      for (let i = 0; i < tok.length; i += 2) {
        out.push(`<span class="tt-wd">${escHtml(tok.slice(i, i + 2))}</span>`);
      }
    } else {
      out.push(`<span class="tt-wd">${escHtml(tok)}</span>`);
    }
  }
  return out.join('');
}

function anchorLayoutCss(anchor, align) {
  const ta = align || 'center';
  if (anchor === 'bottom-left') {
    return `justify-content:flex-end;align-items:flex-start;padding:7% 7% 11% 7%;text-align:left;`;
  }
  if (anchor === 'bottom-center') {
    return `justify-content:flex-end;align-items:center;padding:7% 7% 11% 7%;text-align:${ta};`;
  }
  if (anchor === 'top-center') {
    return `justify-content:flex-start;align-items:center;padding:11% 7% 7% 7%;text-align:${ta};`;
  }
  return `justify-content:center;align-items:center;padding:8% 7%;text-align:${ta};`;
}

function unitFromVars(motion) {
  switch (motion) {
    case 'pop': return { opacity: 0, scale: 0.45, y: 12 };
    case 'rotate': return { opacity: 0, rotation: -18, y: 18, scale: 0.85 };
    case 'blur': return { opacity: 0, filter: 'blur(10px)', scale: 1.08 };
    case 'bounce': return { opacity: 0, y: -34, scale: 0.86 };
    case 'elastic': return { opacity: 0, scale: 0.3, y: 20 };
    case 'skew': return { opacity: 0, skewX: 24, x: -24 };
    case 'wave': return { opacity: 0, y: 22, rotation: 6 };
    case 'tracking': return { opacity: 0, letterSpacing: '0.32em', y: 8 };
    case 'wipe': return { opacity: 0, clipPath: 'inset(0 100% 0 0)' };
    case 'fade': return { opacity: 0, scale: 0.96 };
    case 'split': return { opacity: 0, y: 26, scaleY: 0.65 };
    default: return { opacity: 0, y: 24 };
  }
}

export function renderTitleTemplate(scId, spec, rawLines, escHtml, dur = 3.5, opacity = 1, themeDark = true) {
  const fields = spec.fields || [];
  const lines = fields.map((f, i) => {
    const v = rawLines?.[i];
    return v !== undefined && String(v).trim().length > 0 ? String(v) : f.defaultText;
  });
  const wrapId = `${scId}-wrap`;
  const cardId = `${scId}-card`;
  const pal = spec.palette;
  const darkMode = themeDark ?? (spec.theme !== 'light');
  const fg = darkMode ? '#f8fafc' : '#0f172a';
  const subFg = darkMode ? '#cbd5e1' : '#334155';
  const cardBg = darkMode ? 'rgba(13,15,25,0.84)' : 'rgba(255,255,255,0.92)';
  const accent = pal.accent || '#6366f1';
  const primary = darkMode ? (pal.primary === '#0f172a' ? '#f8fafc' : pal.primary) : '#0f172a';
  const secondary = darkMode ? pal.secondary : '#475569';
  const font = FONT_STACKS[spec.fontStyle] || FONT_STACKS.sans;
  const ease = GSAP_EASE[spec.ease] || 'power3.out';
  const totalDur = Math.max(0.8, Number(dur) || Number(spec.duration) || 3.5);
  const enterDur = Math.max(0.32, Math.min(1.05, Number(spec.inTime) || 0.6));
  const exitAt = Math.max(enterDur + 0.35, totalDur - 0.36);

  const l0 = lines[0] || '';
  const l1 = lines[1] || '';
  const l2 = lines[2] || '';

  let body = '';
  let rules = '';
  let motion = '';

  const a = spec.archetype;
  const v = spec.variant;

  if (a === 'box-title') {
    const isGrad = v === 'gradient';
    const isOutline = v === 'outline';
    const boxBg = isGrad
      ? `linear-gradient(135deg,${pal.bg},${accent}cc)`
      : isOutline
        ? 'rgba(12,14,24,0.42)'
        : cardBg;
    const borderCss = isOutline ? `2.5px solid ${accent}` : `1.5px solid ${accent}88`;
    body = `
      <div class="tt-bar"></div>
      ${l0 ? `<div class="tt-kicker">${escHtml(l0)}</div>` : ''}
      <div class="tt-title">${escHtml(l1 || l0)}</div>
      ${l2 ? `<div class="tt-sub">${escHtml(l2)}</div>` : ''}
    `;
    rules = `
      #${cardId}{max-width:86%;background:${boxBg};border:${borderCss};border-radius:clamp(8px,2.2cqw,16px);padding:clamp(10px,3cqw,22px) clamp(14px,4cqw,28px);color:${fg};box-shadow:0 16px 38px rgba(0,0,0,0.42);position:relative;overflow:hidden;}
      #${cardId} .tt-bar{height:clamp(3px,0.7cqw,5px);width:clamp(28px,10cqw,58px);background:${accent};border-radius:99px;margin:${spec.align === 'center' ? '0 auto clamp(6px,1.5cqw,10px)' : '0 0 clamp(6px,1.5cqw,10px)'};transform-origin:left;}
      #${cardId} .tt-kicker{font-size:clamp(10px,2.5cqw,15px);font-weight:700;letter-spacing:.14em;color:${secondary};margin-bottom:4px;text-transform:uppercase;}
      #${cardId} .tt-title{font-size:clamp(17px,5.6cqw,38px);font-weight:${fields[1]?.weight || 850};line-height:1.15;color:${primary};overflow-wrap:anywhere;}
      #${cardId} .tt-sub{margin-top:6px;font-size:clamp(11px,2.8cqw,18px);font-weight:500;color:${subFg};line-height:1.35;overflow-wrap:anywhere;}
    `;
    motion = `
      tl.fromTo('#${cardId}',{opacity:0,clipPath:'inset(0 100% 0 0)',y:10},{opacity:1,clipPath:'inset(0 0% 0 0)',y:0,duration:${enterDur.toFixed(2)},ease:'${ease}'},0);
      tl.fromTo('#${cardId} .tt-bar',{scaleX:0},{scaleX:1,duration:${(enterDur * 0.8).toFixed(2)},ease:'power3.out'},0.08);
      tl.fromTo('#${cardId} .tt-title',{opacity:0,y:14},{opacity:1,y:0,duration:${(enterDur * 0.85).toFixed(2)},ease:'${ease}'},0.12);
      tl.to('#${cardId}',{opacity:0,y:-8,duration:0.28,ease:'power2.in'},${exitAt.toFixed(2)});
    `;
  } else if (a === 'lower-third') {
    body = `
      <div class="tt-lt-rail"></div>
      <div class="tt-lt-body">
        <div class="tt-title">${escHtml(l0)}</div>
        ${l1 ? `<div class="tt-sub">${escHtml(l1)}</div>` : ''}
      </div>
    `;
    rules = `
      #${cardId}{display:inline-flex;align-items:stretch;gap:clamp(8px,2cqw,14px);max-width:88%;background:${cardBg};border:1px solid rgba(255,255,255,0.18);border-radius:clamp(8px,2cqw,14px);padding:clamp(8px,2.2cqw,14px) clamp(12px,3.2cqw,22px);color:${fg};box-shadow:0 14px 32px rgba(0,0,0,0.44);}
      #${cardId} .tt-lt-rail{width:clamp(4px,1.1cqw,6px);border-radius:99px;background:${accent};flex-shrink:0;transform-origin:bottom;}
      #${cardId} .tt-lt-body{display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0;text-align:left;}
      #${cardId} .tt-title{font-size:clamp(15px,4.5cqw,29px);font-weight:800;line-height:1.18;color:${primary};overflow-wrap:anywhere;}
      #${cardId} .tt-sub{font-size:clamp(11px,2.8cqw,17px);font-weight:600;color:${secondary};line-height:1.25;overflow-wrap:anywhere;}
    `;
    motion = `
      tl.fromTo('#${cardId} .tt-lt-rail',{scaleY:0},{scaleY:1,duration:${(enterDur * 0.65).toFixed(2)},ease:'power3.out'},0);
      tl.fromTo('#${cardId}',{opacity:0,x:-26},{opacity:1,x:0,duration:${enterDur.toFixed(2)},ease:'${ease}'},0.05);
      tl.to('#${cardId}',{opacity:0,x:-18,duration:0.28,ease:'power2.in'},${exitAt.toFixed(2)});
    `;
  } else if (a === 'callout') {
    body = `
      <div class="tt-co-row">
        <svg class="tt-co-svg" viewBox="0 0 88 46" aria-hidden="true">
          <circle cx="10" cy="36" r="5" fill="${accent}" />
          <circle cx="10" cy="36" r="9" fill="none" stroke="${accent}" stroke-width="1.8" opacity="0.55" />
          <path class="tt-co-line" d="M14 32 L38 10 L86 10" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="96" stroke-dashoffset="96" />
        </svg>
        <div class="tt-co-box">
          <div class="tt-title">${escHtml(l0)}</div>
          ${l1 ? `<div class="tt-sub">${escHtml(l1)}</div>` : ''}
        </div>
      </div>
    `;
    rules = `
      #${cardId}{max-width:90%;}
      #${cardId} .tt-co-row{display:inline-flex;align-items:flex-start;gap:0;}
      #${cardId} .tt-co-svg{width:clamp(48px,13cqw,88px);height:auto;flex-shrink:0;margin-top:8px;}
      #${cardId} .tt-co-box{background:${cardBg};border:1.5px solid ${accent};border-radius:clamp(8px,2cqw,12px);padding:clamp(7px,2cqw,13px) clamp(10px,2.8cqw,18px);color:${fg};box-shadow:0 12px 30px rgba(0,0,0,0.42);text-align:left;min-width:0;}
      #${cardId} .tt-title{font-size:clamp(14px,4.1cqw,26px);font-weight:800;line-height:1.2;color:${primary};overflow-wrap:anywhere;}
      #${cardId} .tt-sub{margin-top:3px;font-size:clamp(10px,2.5cqw,15px);color:${subFg};line-height:1.3;overflow-wrap:anywhere;}
    `;
    motion = `
      tl.fromTo('#${cardId} .tt-co-line',{strokeDashoffset:96},{strokeDashoffset:0,duration:${(enterDur * 0.85).toFixed(2)},ease:'power3.out'},0);
      tl.fromTo('#${cardId} .tt-co-box',{opacity:0,scale:0.84,x:-10},{opacity:1,scale:1,x:0,duration:${(enterDur * 0.75).toFixed(2)},ease:'${ease}'},0.16);
      tl.to('#${cardId}',{opacity:0,duration:0.26,ease:'power2.in'},${exitAt.toFixed(2)});
    `;
  } else if (a === 'brush-title') {
    body = `
      ${l1 ? `<div class="tt-kicker">${escHtml(l1)}</div>` : ''}
      <div class="tt-brush-wrap">
        <div class="tt-title">${escHtml(l0)}</div>
        <svg class="tt-brush-svg" viewBox="0 0 260 28" preserveAspectRatio="none" aria-hidden="true">
          <path class="tt-brush-path" d="M6 19 C64 8, 188 10, 254 16" fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-dasharray="280" stroke-dashoffset="280" opacity="0.88" />
        </svg>
      </div>
    `;
    rules = `
      #${cardId}{max-width:86%;padding:8px 14px;text-shadow:0 4px 18px rgba(0,0,0,0.62);}
      #${cardId} .tt-kicker{font-size:clamp(11px,2.7cqw,16px);font-weight:700;letter-spacing:.16em;color:#f8fafc;opacity:0.9;margin-bottom:4px;}
      #${cardId} .tt-brush-wrap{position:relative;display:inline-block;}
      #${cardId} .tt-title{position:relative;z-index:2;font-size:clamp(20px,6.4cqw,46px);font-weight:900;line-height:1.12;color:#ffffff;overflow-wrap:anywhere;}
      #${cardId} .tt-brush-svg{position:absolute;left:-4%;right:-4%;bottom:-4px;width:108%;height:clamp(12px,3.2cqw,22px);z-index:1;pointer-events:none;}
    `;
    motion = `
      tl.fromTo('#${cardId} .tt-title',{opacity:0,y:16,scale:0.92},{opacity:1,y:0,scale:1,duration:${(enterDur * 0.8).toFixed(2)},ease:'${ease}'},0);
      tl.fromTo('#${cardId} .tt-brush-path',{strokeDashoffset:280},{strokeDashoffset:0,duration:${enterDur.toFixed(2)},ease:'power3.out'},0.1);
      tl.to('#${cardId}',{opacity:0,y:-8,duration:0.28,ease:'power2.in'},${exitAt.toFixed(2)});
    `;
  } else if (a === 'simple-title') {
    body = `
      <div class="tt-title">${escHtml(l0)}</div>
      <div class="tt-rule"></div>
      ${l1 ? `<div class="tt-sub">${escHtml(l1)}</div>` : ''}
    `;
    rules = `
      #${cardId}{max-width:86%;padding:10px 18px;text-shadow:0 4px 20px rgba(0,0,0,0.68);}
      #${cardId} .tt-title{font-size:clamp(20px,6.5cqw,46px);font-weight:${fields[0]?.weight || 850};font-style:${fields[0]?.italic ? 'italic' : 'normal'};line-height:1.1;color:#ffffff;letter-spacing:0.02em;overflow-wrap:anywhere;}
      #${cardId} .tt-rule{height:2px;width:clamp(42px,18cqw,96px);background:${accent};margin:clamp(6px,1.5cqw,12px) ${spec.align === 'center' ? 'auto' : '0'};transform-origin:center;}
      #${cardId} .tt-sub{font-size:clamp(12px,3.1cqw,20px);font-weight:600;color:#e2e8f0;letter-spacing:.08em;line-height:1.35;overflow-wrap:anywhere;}
    `;
    motion = `
      tl.fromTo('#${cardId} .tt-title',{opacity:0,y:18,letterSpacing:'0.18em'},{opacity:1,y:0,letterSpacing:'0.02em',duration:${enterDur.toFixed(2)},ease:'${ease}'},0);
      tl.fromTo('#${cardId} .tt-rule',{scaleX:0},{scaleX:1,duration:${(enterDur * 0.75).toFixed(2)},ease:'power3.out'},0.14);
      tl.fromTo('#${cardId} .tt-sub',{opacity:0,y:10},{opacity:1,y:0,duration:${(enterDur * 0.75).toFixed(2)},ease:'power2.out'},0.2);
      tl.to('#${cardId}',{opacity:0,duration:0.28,ease:'power2.in'},${exitAt.toFixed(2)});
    `;
  } else if (a === 'description-card') {
    body = `
      <div class="tt-dc-top"><span class="tt-dc-dot"></span><span>${escHtml(l0)}</span></div>
      <div class="tt-dc-body">${escHtml(l1 || l0)}</div>
    `;
    rules = `
      #${cardId}{max-width:86%;background:${cardBg};border:1px solid ${accent}66;border-left:clamp(4px,1.1cqw,6px) solid ${accent};border-radius:clamp(8px,2cqw,14px);padding:clamp(10px,2.8cqw,18px) clamp(12px,3.4cqw,22px);color:${fg};text-align:left;box-shadow:0 16px 36px rgba(0,0,0,0.42);}
      #${cardId} .tt-dc-top{display:inline-flex;align-items:center;gap:6px;font-size:clamp(11px,2.8cqw,16px);font-weight:800;color:${accent};letter-spacing:.08em;margin-bottom:6px;}
      #${cardId} .tt-dc-dot{width:7px;height:7px;border-radius:99px;background:${accent};display:inline-block;}
      #${cardId} .tt-dc-body{font-size:clamp(13px,3.6cqw,23px);font-weight:700;line-height:1.42;color:${primary};overflow-wrap:anywhere;}
    `;
    motion = `
      tl.fromTo('#${cardId}',{opacity:0,x:-20,scale:0.95},{opacity:1,x:0,scale:1,duration:${enterDur.toFixed(2)},ease:'${ease}'},0);
      tl.to('#${cardId}',{opacity:0,y:8,duration:0.26,ease:'power2.in'},${exitAt.toFixed(2)});
    `;
  } else if (a === 'list-steps') {
    const visibleSteps = lines.filter(Boolean).slice(0, 5);
    body = visibleSteps.map((txt, idx) => `
      <div class="tt-step-row">
        <span class="tt-step-num">${String(idx + 1).padStart(2, '0')}</span>
        <span class="tt-step-txt">${escHtml(txt)}</span>
      </div>
    `).join('');
    rules = `
      #${cardId}{width:84%;max-width:88%;display:flex;flex-direction:column;gap:clamp(6px,1.6cqw,10px);}
      #${cardId} .tt-step-row{display:flex;align-items:center;gap:clamp(8px,2cqw,12px);background:${cardBg};border:1px solid ${accent}88;border-radius:clamp(8px,2cqw,12px);padding:clamp(7px,2cqw,12px) clamp(10px,2.6cqw,16px);color:${fg};box-shadow:0 10px 26px rgba(0,0,0,0.36);text-align:left;}
      #${cardId} .tt-step-num{font-size:clamp(10px,2.5cqw,14px);font-weight:800;color:#fff;background:${accent};border-radius:6px;padding:3px 7px;flex-shrink:0;font-variant-numeric:tabular-nums;}
      #${cardId} .tt-step-txt{font-size:clamp(12px,3.3cqw,20px);font-weight:700;line-height:1.28;color:${primary};overflow-wrap:anywhere;}
    `;
    motion = `
      tl.fromTo('#${cardId} .tt-step-row',{opacity:0,x:-26,scale:0.94},{opacity:1,x:0,scale:1,duration:0.42,stagger:0.16,ease:'${ease}'},0);
      tl.to('#${cardId}',{opacity:0,duration:0.26,ease:'power2.in'},${exitAt.toFixed(2)});
    `;
  } else if (a === 'youtube-cta') {
    body = `
      <div class="tt-yt-pill">
        <span class="tt-yt-play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><polygon points="8,5 19,12 8,19"></polygon></svg>
        </span>
        <div class="tt-yt-copy">
          <div class="tt-title">${escHtml(l0)}</div>
          ${l1 ? `<div class="tt-sub">${escHtml(l1)}</div>` : ''}
        </div>
        <span class="tt-yt-btn">${escHtml(l2 || '訂閱')}</span>
      </div>
    `;
    rules = `
      #${cardId}{max-width:90%;}
      #${cardId} .tt-yt-pill{display:inline-flex;align-items:center;gap:clamp(8px,2cqw,14px);background:${cardBg};border:1.5px solid rgba(255,255,255,0.2);border-radius:999px;padding:clamp(6px,1.8cqw,10px) clamp(10px,2.6cqw,16px);color:${fg};box-shadow:0 14px 34px rgba(0,0,0,0.45);}
      #${cardId} .tt-yt-play{width:clamp(26px,6.8cqw,38px);height:clamp(26px,6.8cqw,38px);border-radius:999px;background:#ef4444;color:#fff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}
      #${cardId} .tt-yt-copy{text-align:left;min-width:0;}
      #${cardId} .tt-title{font-size:clamp(12px,3.3cqw,20px);font-weight:800;line-height:1.15;color:${primary};overflow-wrap:anywhere;}
      #${cardId} .tt-sub{font-size:clamp(9px,2.2cqw,13px);color:${subFg};line-height:1.2;overflow-wrap:anywhere;}
      #${cardId} .tt-yt-btn{background:${accent};color:#fff;font-size:clamp(11px,2.7cqw,15px);font-weight:800;padding:clamp(5px,1.4cqw,8px) clamp(10px,2.6cqw,16px);border-radius:999px;flex-shrink:0;}
    `;
    motion = `
      tl.fromTo('#${cardId}',{opacity:0,y:28,scale:0.86},{opacity:1,y:0,scale:1,duration:${enterDur.toFixed(2)},ease:'back.out(1.7)'},0);
      tl.fromTo('#${cardId} .tt-yt-btn',{scale:0.85},{scale:1.06,duration:0.24,yoyo:true,repeat:1,ease:'sine.inOut'},${(enterDur + 0.15).toFixed(2)});
      tl.to('#${cardId}',{opacity:0,y:16,duration:0.26,ease:'power2.in'},${exitAt.toFixed(2)});
    `;
  } else if (a === 'text-chars' || a === 'text-words') {
    const splitter = a === 'text-chars' ? splitChars : splitWords;
    const unitSel = a === 'text-chars' ? '.tt-ch' : '.tt-wd';
    const fromVars = spec.layout&&spec.motion==='slide'?{opacity:0,x:-72}:unitFromVars(spec.motion);
    const hasBadge = v === 'gradient' || v === 'badge';
    body = `
      ${l1 ? `<div class="tt-kicker">${escHtml(l1)}</div>` : ''}
      <div class="tt-kinetic-main">${splitter(l0, escHtml)}</div>
    `;
    rules = `
      #${cardId}{max-width:88%;padding:clamp(10px,2.8cqw,20px) clamp(12px,3.4cqw,24px);${hasBadge ? `background:${cardBg};border:1.5px solid ${accent}88;border-radius:16px;box-shadow:0 16px 38px rgba(0,0,0,0.44);` : 'text-shadow:0 5px 22px rgba(0,0,0,0.72);'}}
      #${cardId} .tt-kicker{font-size:clamp(10px,2.6cqw,16px);font-weight:800;letter-spacing:.16em;color:${secondary};margin-bottom:6px;text-transform:uppercase;}
      #${cardId} .tt-kinetic-main{font-size:clamp(22px,7cqw,48px);font-weight:900;line-height:1.18;color:${primary};overflow-wrap:anywhere;}
      #${cardId} ${unitSel}, #${cardId} .tt-sp{display:inline-block;will-change:transform,opacity;}
    `;
    const stag = a === 'text-chars' ? 0.032 : 0.085;
    motion = `
      tl.fromTo('#${cardId} ${unitSel}',${JSON.stringify(fromVars)},{opacity:1,x:0,y:0,scale:1,scaleY:1,rotation:0,skewX:0,letterSpacing:'0.01em',clipPath:'inset(0 0% 0 0)',filter:'blur(0px)',duration:${Math.min(0.62, enterDur).toFixed(2)},stagger:${stag},ease:'${ease}'},0);
      ${l1 ? `tl.fromTo('#${cardId} .tt-kicker',{opacity:0,y:8},{opacity:1,y:0,duration:0.35,ease:'power2.out'},0.05);` : ''}
      tl.to('#${cardId}',{opacity:0,y:-10,duration:0.26,ease:'power2.in'},${exitAt.toFixed(2)});
    `;
  } else if (a === 'text-lines') {
    const visibleLines = lines.filter(Boolean).slice(0, 3);
    body = visibleLines.map((txt, idx) => `
      <div class="tt-ln-mask"><span class="tt-ln ${idx === 0 ? 'is-main' : 'is-sub'}">${escHtml(txt)}</span></div>
    `).join('');
    rules = `
      #${cardId}{max-width:88%;padding:12px 18px;text-shadow:0 4px 18px rgba(0,0,0,0.68);display:flex;flex-direction:column;gap:4px;}
      #${cardId} .tt-ln-mask{overflow:hidden;display:block;}
      #${cardId} .tt-ln{display:inline-block;overflow-wrap:anywhere;}
      #${cardId} .tt-ln.is-main{font-size:clamp(22px,6.8cqw,46px);font-weight:900;line-height:1.12;color:#ffffff;}
      #${cardId} .tt-ln.is-sub{font-size:clamp(13px,3.6cqw,24px);font-weight:700;line-height:1.25;color:${secondary};}
    `;
    motion = `
      tl.fromTo('#${cardId} .tt-ln',${JSON.stringify(spec.layout?spec.motion==='slide'?{xPercent:-105,opacity:0}:unitFromVars(spec.motion):{yPercent:115,opacity:0})},{xPercent:0,yPercent:0,y:0,rotation:0,scale:1,opacity:1,duration:${Math.min(0.7, enterDur).toFixed(2)},stagger:0.14,ease:'${ease}'},0);
      tl.to('#${cardId}',{opacity:0,duration:0.26,ease:'power2.in'},${exitAt.toFixed(2)});
    `;
  } else {
    // noir-cinema
    body = `
      <div class="tt-noir-frame">
        ${l0 ? `<div class="tt-noir-eyebrow">${escHtml(l0)}</div>` : ''}
        <div class="tt-noir-rule"></div>
        <div class="tt-noir-title">${escHtml(l1 || l0)}</div>
        ${l2 ? `<div class="tt-noir-sub">${escHtml(l2)}</div>` : ''}
        <div class="tt-noir-rule"></div>
      </div>
    `;
    rules = `
      #${cardId}{max-width:86%;font-family:${FONT_STACKS.serif};}
      #${cardId} .tt-noir-frame{background:rgba(10,10,12,0.82);border:1px solid rgba(244,240,230,0.42);outline:1px solid rgba(244,240,230,0.16);outline-offset:5px;padding:clamp(14px,3.8cqw,26px) clamp(16px,4.5cqw,32px);color:#f5f0e4;text-align:center;box-shadow:0 20px 48px rgba(0,0,0,0.65);}
      #${cardId} .tt-noir-eyebrow{font-size:clamp(9px,2.4cqw,14px);letter-spacing:.26em;text-transform:uppercase;color:#d6cbb5;margin-bottom:8px;}
      #${cardId} .tt-noir-rule{height:1px;width:54%;margin:8px auto;background:linear-gradient(90deg,transparent,#e7decb,transparent);opacity:0.65;}
      #${cardId} .tt-noir-title{font-size:clamp(20px,6cqw,42px);font-weight:800;line-height:1.18;letter-spacing:.08em;color:#fffdf8;overflow-wrap:anywhere;}
      #${cardId} .tt-noir-sub{margin-top:8px;font-size:clamp(11px,2.9cqw,18px);letter-spacing:.12em;color:#d6cbb5;overflow-wrap:anywhere;}
    `;
    motion = `
      tl.fromTo('#${cardId}',{opacity:0,scale:0.96},{opacity:1,scale:1,duration:${(enterDur * 0.9).toFixed(2)},ease:'power2.out'},0);
      tl.fromTo('#${cardId} .tt-noir-title',{opacity:0,letterSpacing:'0.22em'},{opacity:1,letterSpacing:'0.08em',duration:${Math.min(1.0, enterDur * 1.1).toFixed(2)},ease:'power3.out'},0.1);
      tl.to('#${cardId}',{opacity:0,duration:0.32,ease:'power2.in'},${exitAt.toFixed(2)});
    `;
  }

  if(spec.layout){
    const start=({right:{xPercent:115},open:{clipPath:'inset(48% 0 48% 0)'},credits:{xPercent:-110},curtain:{clipPath:'inset(0 50% 0 50%)'},roll:{yPercent:110},steps:{yPercent:45},note:{xPercent:-100}})[spec.layout];
    const root='#'+wrapId;
    if(['right','point'].includes(spec.layout))rules+=`${root}{align-items:flex-end}`;
    if(['note','list'].includes(spec.layout))rules+=`${root}{align-items:flex-start} #${cardId}{max-width:54%}`;
    if(spec.layout==='right')rules+=`#${cardId}{border-left:0;border-right:5px solid ${accent};text-align:right}`;
    if(['roll','credits','open'].includes(spec.layout)){
      rules+=`#${cardId} .tt-noir-frame{background:none;border:none;outline:none;text-shadow:0 2px 8px #000,0 0 18px #000;text-align:${spec.layout==='credits'?'left':'center'}}`;
      if(spec.layout==='credits')rules+=`#${cardId} .tt-noir-rule{margin-left:0} #${cardId} .tt-noir-title{font-size:4.2cqmin}`;
    }
    if(start){
      const dest={xPercent:0,yPercent:spec.layout==='roll'?-105:0,clipPath:'inset(0 0 0 0)',duration:spec.layout==='roll'?totalDur:0.67,ease:spec.layout==='roll'?'none':'power3.out'};
      motion=`tl.fromTo('#${cardId}',${JSON.stringify(start)},${JSON.stringify(dest)},0);tl.to('#${cardId}',{opacity:0,duration:.28},${exitAt});`;
      if(spec.layout==='credits'||spec.layout==='steps')motion+=`tl.fromTo('#${cardId} ${spec.layout==='credits'?'.tt-noir-frame > div':'.tt-step-row'}',{opacity:0,y:16},{opacity:1,y:0,stagger:.12,duration:.34},.18);`;
    }
    const box='#'+cardId,serif=spec.fontStyle==='serif';
    const type=serif?`'AlterLora','CutMing','Songti TC',serif`:`'AlterInter','CutGothic','PingFang TC',sans-serif`;
    const ink=spec.motion==='pop'||spec.motion==='rotate'?'#ffed89':'#fffaf1';
    rules+=`${root}{font-family:${type};container-type:size;font-kerning:normal}
    ${box}{text-shadow:0 .18cqmin .65cqmin #000b,0 .6cqmin 2cqmin #0008;line-break:strict;text-wrap:balance}
    ${box} :is(.tt-sub,.tt-kicker,.tt-noir-sub,.tt-noir-eyebrow,.tt-dc-top,.tt-ln.is-sub){font:500 4.1cqmin/1.5 'AlterInter','CutGothic',sans-serif;letter-spacing:.13em;color:#fff9ec}
    ${box} :is(.tt-title,.tt-noir-title,.tt-ln.is-main,.tt-kinetic-main){font-size:clamp(18px,9.3cqmin,12cqmin);font-weight:${serif?600:900};line-height:1.25;color:${serif?'#fff8ed':ink};letter-spacing:${serif?'.08em':'-.025em'}}
    ${box} :is(.tt-step-txt,.tt-dc-body){font-size:5.2cqmin;line-height:1.32;font-weight:600;color:white}
    ${box} .tt-step-num{font:700 4cqmin/1.15 'AlterInter',sans-serif;color:#fff;background:#424358}
    ${box} .tt-noir-rule{margin:2.1cqmin auto;height:.32cqmin}
    ${box} .tt-noir-title{font-size:12cqmin}
    ${box} .tt-noir-frame{padding:4cqmin 6cqmin}
    ${box} .tt-kicker{margin-bottom:1.6cqmin}
    ${box} .tt-kinetic-main{font-size:11.2cqmin}
    ${box} .tt-ln.is-sub{font-size:5.2cqmin}
    ${box} .tt-ln-mask{padding:.45cqmin 0}
    ${box} .tt-lt-rail{background:#e5c082}
    ${box} .tt-lt-body .tt-title,${box} .tt-co-box .tt-title,${box} .tt-yt-copy .tt-title{font-size:6.1cqmin;letter-spacing:.025em;color:white}
    ${box} .tt-yt-copy .tt-sub,${box} .tt-co-box .tt-sub{font-size:3.6cqmin;letter-spacing:.04em}
    ${box} .tt-co-row{align-items:center}
    ${box} .tt-co-svg{width:21cqmin}
    ${box} .tt-title,${box} .tt-sub{overflow-wrap:break-word}
    ${box} .tt-dc-body{letter-spacing:.04em}
    ${box} .tt-step-row{padding:1.35cqmin 2cqmin}
    ${box} .tt-yt-btn{font-size:3.5cqmin}
    ${box} .tt-brush-wrap .tt-title{font-size:10cqmin}
    ${box} .tt-noir-eyebrow{letter-spacing:.28em}
    ${box} .tt-noir-sub{letter-spacing:.18em}`;
    if(spec.layout==='credits')rules+=`${box} .tt-noir-title{font-size:6.8cqmin;letter-spacing:.06em}${box} .tt-noir-rule{margin-left:0}${box} .tt-noir-frame{padding:0}`;
    if(spec.layout==='point')rules+=`${box} .tt-co-svg{width:36cqmin}`;
    if(a==='simple-title'||spec.motion==='fade')rules+=`${box}{background:none;box-shadow:none;border:none;padding:0;text-shadow:0 1px 4px #182c46,0 2px 14px #16264199}${box} :is(.tt-title,.tt-kinetic-main,.tt-ln.is-main){color:#162d45;text-shadow:0 1px 5px #ffffffa6}`;
    if(a==='text-words')rules+=`${box} .tt-wd{padding:.1em .18em;background:#18222bd9;color:#fff;border-radius:.12em;margin:.05em;font-size:.83em;text-shadow:none}${box} .tt-wd:nth-child(2){background:#ffdf79;color:#181d28}`;
    if(a==='text-lines')rules+=`${box}{border-left:.9cqmin solid #ffdc79;padding:1cqmin 3cqmin;text-align:left;background:#0f151dba;gap:1cqmin}${box} .tt-ln.is-main{color:#fff;text-shadow:none}`;
  }
  return {
    css: `#${wrapId}{position:absolute;inset:0;display:flex;flex-direction:column;${anchorLayoutCss(spec.anchor, spec.align)}pointer-events:none;container-type:inline-size;font-family:${font};}${rules}`,
    html: `<div id="${wrapId}" style="opacity:${opacity};"><div id="${cardId}">${body}</div></div>`,
    gsapScript: motion,
  };
}
