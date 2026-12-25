// Alter Cut Studio v6.13.0 — 48 款非長方形創意商業行業動效（10 種雕塑級幾何造型 × 10 大潛在客戶行業，真人＋商品實拍混搭）
// 零單調長方形卡片！包含：真實吊牌價錢牌、會走動的實時時鐘碼錶、超大字體分層步驟、美妝色票圓環、圓形健身／數據儀錶、
// 旋轉齒邊星章與絲帶、貝茲曲線發光拉線、12° 斜切對比帶、建築藍圖尺規、手繪墨水筆刷。全支援中英雙語零孤字與參數自由編輯！

const noOrphan = (raw) => {
  const s = String(raw || '').trim();
  // Prevent single orphan English word at end when multi-word
  if (/^[A-Za-z0-9\s.,!?$%+\-/·:&@#]+$/.test(s)) {
    const words = s.split(/\s+/);
    if (words.length >= 3 && words[words.length - 1].length <= 6) {
      return words.slice(0, -2).join(' ') + ' ' + words[words.length - 2] + '\u00A0' + words[words.length - 1];
    }
  }
  return s;
};

const fitSz = (txt, max = 10.6, min = 5.4) => {
  const vLen = Array.from(String(txt || '')).reduce((a, ch) => a + (/[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1.0 : 0.56), 0);
  if (vLen <= 4) return max;
  return Math.max(min, Math.min(max, Number((max * 4.4 / vLen).toFixed(2))));
};

// 圖形旁邊淨返幾多闊就用幾多：唔設最細限制去迫爆版面
const fitRow = (txt, max, room = 62) => { const v = Array.from(String(txt || '')).reduce((a, ch) => a + (/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(ch) ? 1.0 : 0.6), 0); return Number(Math.min(max, room / Math.max(1, v)).toFixed(2)); };

const ind = (id, shape, vertical, accent, sec, font, bgKey, zh, en, descZh, descEn, sampleZh, sampleEn, extra = {}) => ({
  id,
  alias: id.replace(/^(?:tm-|ind-)/, ''),
  category: 'ig-industry',
  family: 'industry',
  shape,
  vertical,
  accent,
  sec,
  font,
  bgKey,
  dur: 3.2,
  slots: 0,
  defaultBehind: false,
  labels: [zh, en, en, en],
  desc: [descZh, descEn, descEn, descEn],
  sampleZh,
  sampleEn,
  defaultItems: [sampleZh],
  releaseWeek: '2026-W52',
  isNew: true,
  ...extra,
});

// 48 Sculptural, Non-Rectangular Industry Effects (replacing the 16 rectangular v6.12 IDs + adding 32 brand-new industry effects!)
export const INDUSTRY_SCENE_PRESETS = [
  // === 1. DIE-CUT HANGING PRICE TAGS (6) — Real beveled tag + punched hole + cord + pendulum swing ===
  
  
  
  
  
  

  // === 2. LIVE ANIMATED CLOCK / STOPWATCH DIALS (5) — Rotating clock hand + circular progress arc ===
  ind('tm-recipe-timer-bar', 'clock-dial', '餐飲料理', '#f97316', '#fef08a', "'ACFace_pottaone','Noto Sans TC',sans-serif", 'ind-scene-01.jpg',
    '料理計時鐘・中火快炒 90 秒', 'Live Cooking Clock · 90s Sear', '真實轉動時鐘錶盤配時間進度弧，料理教學專用', 'Animated ticking clock dial with sweeping recipe timer',
    '90 秒｜大火收汁起鍋', '90 SEC｜SEAR & SERVE', { timeVal: '01:30' }),
  
  
  
  

  // === 3. OVERSIZED LAYERED STEP TYPOGRAPHY (5) — Giant watermark number + diagonal slash + open text ===
  
  
  
  
  

  // === 4. GLOSSY CIRCULAR COSMETIC / FLAVOR SWATCH RINGS (5) — 3D circular color orb + floating serif ===
  ind('tm-makeup-shade-tag', 'swatch-ring', '美妝試色', '#e11d48', '#fda4af', "'ACFace_shipporiminchob1','Noto Serif TC',serif", 'ind-scene-04.jpg',
    '美妝色票圓環・#04 烏龍烤奶', 'Cosmetic Swatch · #04 Milk Tea', '立體圓形口紅色票配無框優雅字體，零硬框感', 'Glossy circular lipstick shade orb with open serif text',
    '#04 烏龍烤奶｜黃皮秒顯白', '#04 ROASTED TEA｜VELVET', { swatch: '#c96a5b' }),
  
  
  
  

  // === 5. ANIMATED CIRCULAR PROGRESS / FITNESS / DATA GAUGE RINGS (5) — Radial SVG arc ===
  
  
  
  
  

  // === 6. NOTCHED AWARD RIBBON + ROTATING STARBURST SEAL (5) ===
  
  
  
  
  

  // === 7. GLOWING BEZIER CALLOUT PIN & LEADER WIRE (5) — Zero heavy box, floating wireframe typography ===
  
  
  
  
  

  // === 8. HIGH-ENERGY 12° DIAGONAL SPLIT SLASH (4) — Before/After & VS comparisons ===
  
  
  
  

  // === 9. ARCHITECTURAL HAIRLINE BLUEPRINT SPEC RULES (4) — Zero solid box, thin dimension lines ===
  
  
  
  

  // === 10. HAND-PAINTED BRUSH SWASH & CAPSULE SEARCH / ALERT (4) — Organic ink stroke, zero box ===
  
  ind('tm-search-type-bar', 'capsule-search', '知識引流', '#6366f1', '#e0e7ff', "'ACFace_zenmarugothicb','Noto Sans TC',sans-serif", 'own-scene-14.jpg',
    '圓潤搜尋膠囊・觀眾痛點逐字打出', 'Search Capsule · Live Query', '全圓弧光暈膠囊逐字敲出搜尋關鍵詞＋放大鏡脈動', 'Pill search capsule typing viewer query with pulsing lens',
    '如何剪出電影感短片？', 'How to edit cinema reels?', {}),
  
  
];

export const INDUSTRY_SCENE_MAP = new Map(INDUSTRY_SCENE_PRESETS.map((p) => [p.id, p]));
export const isIndustryScenePreset = (id) => INDUSTRY_SCENE_MAP.has(String(id || ''));

export function renderIndustryScene({ id, sc, lines = [], esc, accent, opacity = 1, duration = 3.0, lang = 0, fontFamily = '' }) {
  const meta = INDUSTRY_SCENE_MAP.get(String(id || ''));
  if (!meta) return null;
  const effAccent = accent || meta.accent || '#f97316';
  const sec = meta.sec || '#fef08a';
  const fam = fontFamily || meta.font || "'PingFang TC','Noto Sans TC',sans-serif";
  const isEn = Number(lang) === 1;
  const raw = (lines[0] && String(lines[0]).trim()) || (isEn ? meta.sampleEn : meta.sampleZh);
  const parts = raw.split(/[｜|]+/).map((s) => s.trim()).filter(Boolean);
  const mainT = noOrphan(parts[0] || raw);
  const subT = noOrphan(parts[1] || (lines[1] && String(lines[1]).trim()) || '');
  const root = `#${sc}-ind`;
  const q = (s = '') => JSON.stringify(`${root}${s}`);

  let css = `${root}{position:absolute;inset:0;display:flex;align-items:flex-start;justify-content:center;padding-top:11%;pointer-events:none;overflow:hidden;container-type:size;opacity:${opacity};font-family:${fam};}`;
  let html = '';
  let gsapScript = '';

  switch (meta.shape) {
    case 'hangtag': {
      // Genuine Die-Cut Chamfered Hanging Price Tag with eyelet hole, cord, and physics pendulum swing!
      const pParts = mainT.split(/[→>]+/).map((s) => s.trim()).filter(Boolean);
      const oldP = pParts.length >= 2 ? pParts[0] : '';
      const newP = pParts.length >= 2 ? pParts[1] : mainT;
      const sz = fitSz(newP, 11.2, 6.2);
      html = `<div id="${sc}-ind"><div class="ht-swing"><div class="ht-cord"></div><div class="ht-body"><svg class="ht-svg" viewBox="0 0 300 200" preserveAspectRatio="none"><path d="M52,18 L248,18 L292,62 L292,186 Q292,196 282,196 L18,196 Q8,196 8,186 L8,62 Z" fill="rgba(16,18,26,.92)" stroke="${effAccent}" stroke-width="5"/><circle cx="150" cy="40" r="11" fill="#0b0d13" stroke="${sec}" stroke-width="4"/></svg><div class="ht-in"><span class="ht-badge">${esc(meta.badge || 'SALE')}</span>${oldP ? `<span class="ht-old">${esc(oldP)}<i></i></span>` : ''}<strong class="ht-new" style="font-size:clamp(18px,${sz}cqmin,96px);">${esc(newP)}</strong>${subT ? `<em class="ht-sub">${esc(subT)}</em>` : ''}</div></div></div></div>`;
      css += `${root} .ht-swing{display:flex;flex-direction:column;align-items:center;transform-origin:50% 0%;}` +
        `${root} .ht-cord{width:3px;height:8cqmin;background:linear-gradient(180deg,rgba(255,255,255,.2),${sec});margin-bottom:-2.5cqmin;z-index:2;}` +
        `${root} .ht-body{position:relative;width:72cqmin;padding:9cqmin 5cqmin 5.5cqmin;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 16px 32px rgba(0,0,0,.5));}` +
        `${root} .ht-svg{position:absolute;inset:0;width:100%;height:100%;}` +
        `${root} .ht-in{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:1.2cqmin;text-align:center;}` +
        `${root} .ht-badge{padding:.18em .75em;border-radius:999px;background:${effAccent};color:#fff;font:900 3.2cqmin/1 ui-monospace,monospace;letter-spacing:.14em;}` +
        `${root} .ht-old{position:relative;font-size:clamp(12px,4.4cqmin,34px);font-weight:700;color:rgba(255,255,255,.68);white-space:nowrap;}` +
        `${root} .ht-old i{position:absolute;left:-6%;right:-6%;top:50%;height:3px;background:${effAccent};transform:rotate(-6deg) scaleX(0);transform-origin:left;}` +
        `${root} .ht-new{font-weight:900;color:${sec};white-space:nowrap;line-height:1.05;}` +
        `${root} .ht-sub{font-style:normal;font-size:clamp(11px,3.6cqmin,28px);font-weight:700;color:#fff;opacity:.92;white-space:nowrap;}`;
      gsapScript = `tl.fromTo(${q(' .ht-swing')},{y:-40,rotation:-14,opacity:0},{y:0,rotation:3,opacity:1,duration:0.75,ease:'elastic.out(1.1,0.42)'},0.04);` +
        `tl.to(${q(' .ht-swing')},{rotation:-2.5,duration:0.9,yoyo:true,repeat:1,ease:'sine.inOut'},0.78);` +
        `if(document.querySelector(${q(' .ht-old i')})){tl.to(${q(' .ht-old i')},{scaleX:1,duration:0.38,ease:'power3.out'},0.42);}`;
      break;
    }
    case 'clock-dial': {
      // Live animated SVG Stopwatch / Clock Dial right next to floating bold kinetic typography (NO box!)
      const sz = fitRow(mainT, 10.6);
      const ssz = fitRow(subT, 5.4);
      html = `<div id="${sc}-ind"><div class="ck-row"><div class="ck-dial"><svg viewBox="0 0 120 120"><rect x="52" y="4" width="16" height="8" rx="3" fill="${sec}"/><circle cx="60" cy="64" r="46" fill="rgba(12,15,24,.78)" stroke="rgba(255,255,255,.28)" stroke-width="5"/><circle class="ck-arc" cx="60" cy="64" r="46" fill="none" stroke="${effAccent}" stroke-width="7" stroke-linecap="round" stroke-dasharray="289" stroke-dashoffset="289" transform="rotate(-90 60 64)"/>${[0,30,60,90,120,150,180,210,240,270,300,330].map(a=>{const r=a*Math.PI/180;return `<line x1="${60+Math.cos(r)*36}" y1="${64+Math.sin(r)*36}" x2="${60+Math.cos(r)*40}" y2="${64+Math.sin(r)*40}" stroke="rgba(255,255,255,.55)" stroke-width="2"/>`;}).join('')}<line class="ck-hand" x1="60" y1="64" x2="60" y2="28" stroke="${sec}" stroke-width="4.5" stroke-linecap="round"/><circle cx="60" cy="64" r="5" fill="#fff"/></svg><span class="ck-dig">${esc(meta.timeVal || '00:45')}</span></div><div class="ck-txt"><strong style="font-size:clamp(18px,${sz}cqmin,88px);">${esc(mainT)}</strong>${subT ? `<span style="font-size:clamp(13px,${ssz}cqmin,48px);">${esc(subT)}</span>` : ''}</div></div></div>`;
      css += `${root} .ck-row{display:flex;align-items:center;gap:3.6cqmin;max-width:92%;}` +
        `${root} .ck-dial{position:relative;width:24cqmin;height:24cqmin;flex:none;filter:drop-shadow(0 8px 20px rgba(0,0,0,.5));}` +
        `${root} .ck-dial svg{width:100%;height:100%;}` +
        `${root} .ck-dig{position:absolute;left:50%;bottom:-3cqmin;transform:translateX(-50%);padding:.18em .55em;border-radius:999px;background:${effAccent};color:#fff;font:900 3cqmin/1 ui-monospace,monospace;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.45);}` +
        `${root} .ck-txt{display:flex;flex-direction:column;align-items:flex-start;gap:.8cqmin;text-align:left;text-shadow:0 5px 22px rgba(0,0,0,.68);}` +
        `${root} .ck-txt strong{font-weight:900;color:${sec};white-space:nowrap;line-height:1.05;}` +
        `${root} .ck-txt span{font-weight:800;color:#fff;white-space:nowrap;line-height:1.15;}`;
      gsapScript = `tl.fromTo(${q(' .ck-dial')},{scale:0.35,opacity:0,rotation:-20},{scale:1,opacity:1,rotation:0,duration:0.48,ease:'back.out(1.8)'},0.05);` +
        `tl.to(${q(' .ck-arc')},{strokeDashoffset:42,duration:1.55,ease:'power2.inOut'},0.2);` +
        `tl.to(${q(' .ck-hand')},{rotation:310,transformOrigin:'60px 64px',duration:1.55,ease:'power2.inOut'},0.2);` +
        `tl.fromTo(${q(' .ck-txt')},{x:24,opacity:0},{x:0,opacity:1,duration:0.5,ease:'expo.out'},0.18);`;
      break;
    }
    case 'hero-step': {
      // Giant translucent layered Step Number + angled slash + open floating creative typography (NO box!)
      const sNum = meta.stepNum || (mainT.match(/\d+/)?.[0] || '01');
      const titleTxt = subT || mainT;
      const sz = fitSz(titleTxt, 8.6, 5.2);
      html = `<div id="${sc}-ind"><div class="hs-wrap"><span class="hs-bg">${esc(sNum)}</span><div class="hs-fg"><span class="hs-k">STEP ${esc(sNum)}</span><i class="hs-slash"></i><strong style="font-size:clamp(9px,${sz}cqmin,74px);">${esc(titleTxt)}</strong></div></div></div>`;
      css += `${root} .hs-wrap{position:relative;display:flex;align-items:center;justify-content:center;width:92%;padding-top:3cqmin;}` +
        `${root} .hs-bg{font-size:32cqmin;font-weight:900;line-height:.82;color:${effAccent};opacity:.34;letter-spacing:-.04em;user-select:none;text-shadow:0 10px 30px rgba(0,0,0,.35);}` +
        `${root} .hs-fg{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.2cqmin;text-align:center;}` +
        `${root} .hs-k{font:900 3.4cqmin/1 ui-monospace,monospace;letter-spacing:.26em;color:${sec};text-shadow:0 2px 10px rgba(0,0,0,.7);}` +
        `${root} .hs-slash{width:18cqmin;height:3.5px;border-radius:99px;background:linear-gradient(90deg,transparent,${effAccent},transparent);}` +
        `${root} .hs-fg strong{font-weight:900;color:#fff;white-space:nowrap;text-shadow:0 6px 26px rgba(0,0,0,.72),0 2px 6px rgba(0,0,0,.6);}`;
      gsapScript = `tl.fromTo(${q(' .hs-bg')},{scale:1.45,opacity:0},{scale:1,opacity:0.36,duration:0.55,ease:'expo.out'},0.04);` +
        `tl.fromTo(${q(' .hs-slash')},{scaleX:0},{scaleX:1,duration:0.42,ease:'power3.out'},0.18);` +
        `tl.fromTo(${q(' .hs-fg strong')},{y:20,opacity:0},{y:0,opacity:1,duration:0.5,ease:'back.out(1.6)'},0.22);`;
      break;
    }
    case 'swatch-ring': {
      // Glossy 3D circular color/flavor/material orb + open floating serif typography (NO box!)
      const sz = fitRow(mainT, 8.8, 64);
      const ssz = fitRow(subT, 5.2, 64);
      const sw = meta.swatch || effAccent;
      html = `<div id="${sc}-ind"><div class="sw-row"><div class="sw-orb"><i class="sw-ring"></i><b class="sw-dot" style="background:radial-gradient(circle at 30% 28%,#fff 0%,${sw} 38%,#1f1412 125%);"></b></div><div class="sw-txt"><strong style="font-size:clamp(9px,${sz}cqmin,76px);">${esc(mainT)}</strong>${subT ? `<span style="font-size:clamp(8px,${ssz}cqmin,44px);">${esc(subT)}</span>` : ''}</div></div></div>`;
      css += `${root} .sw-row{display:flex;align-items:center;gap:3.6cqmin;max-width:92%;}` +
        `${root} .sw-orb{position:relative;width:19cqmin;height:19cqmin;display:grid;place-items:center;flex:none;}` +
        `${root} .sw-ring{position:absolute;inset:0;border-radius:50%;border:2.5px dashed ${sec};}` +
        `${root} .sw-dot{width:13.5cqmin;height:13.5cqmin;border-radius:50%;border:3px solid #fff;box-shadow:0 10px 26px rgba(0,0,0,.42);}` +
        `${root} .sw-txt{display:flex;flex-direction:column;align-items:flex-start;gap:.7cqmin;text-align:left;text-shadow:0 5px 22px rgba(0,0,0,.68);}` +
        `${root} .sw-txt strong{font-weight:900;color:#fff;white-space:nowrap;line-height:1.08;}` +
        `${root} .sw-txt span{font-weight:700;color:${sec};white-space:nowrap;letter-spacing:.06em;}`;
      gsapScript = `tl.fromTo(${q(' .sw-dot')},{scale:0},{scale:1,duration:0.5,ease:'back.out(2)'},0.06);` +
        `tl.to(${q(' .sw-ring')},{rotation:360,duration:${duration.toFixed(2)},ease:'none'},0);` +
        `tl.fromTo(${q(' .sw-txt')},{x:20,opacity:0},{x:0,opacity:1,duration:0.48,ease:'expo.out'},0.2);`;
      break;
    }
    case 'gauge-ring': {
      // Circular animated radial SVG gauge ring + central bold figure + open label!
      const pct = Math.max(20, Math.min(98, Number(meta.pct || 85)));
      const dashOff = Math.round(289 * (1 - pct / 100));
      const bigNum = meta.big || mainT;
      const gValSz = String(bigNum).length >= 5 ? '5.2cqmin' : String(bigNum).length >= 4 ? '6.2cqmin' : '7.4cqmin';
      const lbl = subT || mainT;
      const lsz = fitSz(lbl, 6.2, 4.2);
      html = `<div id="${sc}-ind"><div class="gr-wrap"><div class="gr-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="46" fill="rgba(10,12,20,.62)" stroke="rgba(255,255,255,.18)" stroke-width="9"/><circle class="gr-arc" cx="60" cy="60" r="46" fill="none" stroke="${effAccent}" stroke-width="9" stroke-linecap="round" stroke-dasharray="289" stroke-dashoffset="289" transform="rotate(-90 60 60)"/></svg><b class="gr-val" style="font-size:clamp(14px,${gValSz},56px);">${esc(bigNum)}</b></div><span class="gr-lbl" style="font-size:clamp(13px,${lsz}cqmin,48px);">${esc(lbl)}</span></div></div>`;
      css += `${root} .gr-wrap{display:flex;flex-direction:column;align-items:center;gap:2.2cqmin;max-width:92%;}` +
        `${root} .gr-ring{position:relative;width:30cqmin;height:30cqmin;display:grid;place-items:center;filter:drop-shadow(0 10px 26px rgba(0,0,0,.5));}` +
        `${root} .gr-ring svg{position:absolute;inset:0;width:100%;height:100%;}` +
        `${root} .gr-val{position:relative;z-index:2;font-weight:900;color:${sec};white-space:nowrap;text-shadow:0 3px 12px rgba(0,0,0,.6);}` +
        `${root} .gr-lbl{font-weight:900;color:#fff;white-space:nowrap;text-shadow:0 5px 20px rgba(0,0,0,.78);}`;
      gsapScript = `tl.fromTo(${q(' .gr-ring')},{scale:0.45,opacity:0},{scale:1,opacity:1,duration:0.46,ease:'back.out(1.7)'},0.05);` +
        `tl.to(${q(' .gr-arc')},{strokeDashoffset:${dashOff},duration:1.35,ease:'expo.out'},0.2);` +
        `tl.fromTo(${q(' .gr-lbl')},{y:14,opacity:0},{y:0,opacity:1,duration:0.45,ease:'power2.out'},0.32);`;
      break;
    }
    case 'ribbon-seal': {
      // Rotating scalloped starburst seal + notched ribbon pennant banner!
      const sealTxt = meta.seal || 'TOP 1';
      const bannerTxt = subT || mainT;
      const bsz = fitSz(bannerTxt, 6.8, 4.4);
      html = `<div id="${sc}-ind"><div class="rs-row"><div class="rs-seal"><svg class="rs-star" viewBox="0 0 120 120"><polygon points="60,4 72,22 94,16 94,38 114,48 102,66 112,86 90,90 82,112 60,100 38,112 30,90 8,86 18,66 6,48 26,38 26,16 48,22" fill="${effAccent}" stroke="#fff" stroke-width="3"/></svg><b>${esc(sealTxt)}</b></div><div class="rs-rib"><span style="font-size:clamp(13px,${bsz}cqmin,50px);">${esc(bannerTxt)}</span></div></div></div>`;
      css += `${root} .rs-row{display:flex;align-items:center;max-width:94%;filter:drop-shadow(0 12px 26px rgba(0,0,0,.48));}` +
        `${root} .rs-seal{position:relative;width:21cqmin;height:21cqmin;display:grid;place-items:center;flex:none;z-index:2;margin-right:-4cqmin;}` +
        `${root} .rs-star{position:absolute;inset:0;width:100%;height:100%;}` +
        `${root} .rs-seal b{position:relative;z-index:2;font-size:4.2cqmin;font-weight:900;color:${sec};white-space:nowrap;}` +
        `${root} .rs-rib{padding:2.4cqmin 6.5cqmin 2.4cqmin 6.5cqmin;background:linear-gradient(95deg,rgba(15,23,42,.92),rgba(15,23,42,.82));border-top:2px solid ${effAccent};border-bottom:2px solid ${effAccent};clip-path:polygon(0 0,100% 0,93% 50%,100% 100%,0 100%);}` +
        `${root} .rs-rib span{font-weight:900;color:#fff;white-space:nowrap;}`;
      gsapScript = `tl.fromTo(${q(' .rs-seal')},{scale:0,rotation:-40},{scale:1,rotation:0,duration:0.5,ease:'back.out(2)'},0.05);` +
        `tl.to(${q(' .rs-star')},{rotation:360,duration:${(duration * 2.2).toFixed(2)},ease:'none'},0);` +
        `tl.fromTo(${q(' .rs-rib')},{scaleX:0,opacity:0,transformOrigin:'left center'},{scaleX:1,opacity:1,duration:0.52,ease:'expo.out'},0.22);`;
      break;
    }
    case 'bezier-pin': {
      // Glowing target pulse dot + curved SVG bezier leader wire + open floating typography (ZERO box!)
      const sz = fitSz(mainT, 8.2, 5.2);
      const ssz = fitSz(subT, 5.2, 3.8);
      html = `<div id="${sc}-ind"><div class="bp-wrap"><svg class="bp-svg" viewBox="0 0 110 70"><circle class="bp-ring" cx="16" cy="54" r="11" fill="none" stroke="${effAccent}" stroke-width="2.5"/><circle cx="16" cy="54" r="5.5" fill="${effAccent}"/><path class="bp-wire" d="M22,48 Q42,14 106,14" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg><div class="bp-txt"><strong style="font-size:clamp(15px,${sz}cqmin,70px);">${esc(mainT)}</strong>${subT ? `<span style="font-size:clamp(11px,${ssz}cqmin,40px);">${esc(subT)}</span>` : ''}</div></div></div>`;
      css += `${root} .bp-wrap{display:flex;align-items:flex-start;gap:1.5cqmin;max-width:94%;padding-top:4cqmin;}` +
        `${root} .bp-svg{width:22cqmin;height:14cqmin;flex:none;overflow:visible;filter:drop-shadow(0 3px 10px rgba(0,0,0,.6));}` +
        `${root} .bp-txt{display:flex;flex-direction:column;align-items:flex-start;gap:.6cqmin;text-align:left;text-shadow:0 5px 22px rgba(0,0,0,.78),0 2px 6px rgba(0,0,0,.7);}` +
        `${root} .bp-txt strong{font-weight:900;color:#fff;white-space:nowrap;line-height:1.1;border-bottom:2.5px solid ${effAccent};padding-bottom:.4cqmin;}` +
        `${root} .bp-txt span{font-weight:700;color:${sec};white-space:nowrap;letter-spacing:.04em;}`;
      gsapScript = `tl.fromTo(${q(' .bp-ring')},{scale:0.6,opacity:1,transformOrigin:'16px 54px'},{scale:1.5,opacity:0.25,duration:0.7,yoyo:true,repeat:2,ease:'sine.inOut'},0.05);` +
        `tl.fromTo(${q(' .bp-wire')},{strokeDasharray:140,strokeDashoffset:140},{strokeDashoffset:0,duration:0.55,ease:'power2.out'},0.1);` +
        `tl.fromTo(${q(' .bp-txt')},{x:16,opacity:0},{x:0,opacity:1,duration:0.46,ease:'expo.out'},0.35);`;
      break;
    }
    case 'diag-slash': {
      // Dynamic 10° opposing diagonal ribbons with center arrow (NO stacked rectangles!)
      const sp = mainT.split(/[→>]+/).map((s) => s.trim()).filter(Boolean);
      const l1 = sp[0] || mainT;
      const l2 = sp[1] || subT || (isEn ? 'AFTER' : '升級後');
      const sz = fitSz(l1.length > l2.length ? l1 : l2, 6.8, 4.4);
      html = `<div id="${sc}-ind"><div class="ds-wrap"><div class="ds-top"><span style="font-size:clamp(13px,${sz}cqmin,52px);">${esc(l1)}</span></div><div class="ds-bot"><span style="font-size:clamp(13px,${sz}cqmin,52px);">${esc(l2)}</span></div></div></div>`;
      css += `${root} .ds-wrap{display:flex;flex-direction:column;align-items:center;gap:2.2cqmin;width:96%;transform:rotate(-5deg);}` +
        `${root} .ds-top{align-self:flex-start;padding:1.8cqmin 6cqmin 1.8cqmin 4.5cqmin;background:rgba(15,23,42,.86);color:rgba(255,255,255,.88);clip-path:polygon(0 0,94% 0,100% 100%,0 100%);border-left:5px solid rgba(255,255,255,.5);}` +
        `${root} .ds-bot{align-self:flex-end;padding:2cqmin 4.5cqmin 2cqmin 6.5cqmin;background:${effAccent};color:#fff;clip-path:polygon(6% 0,100% 0,100% 100%,0 100%);box-shadow:0 12px 28px rgba(0,0,0,.45);}` +
        `${root} span{font-weight:900;white-space:nowrap;}`;
      gsapScript = `tl.fromTo(${q(' .ds-top')},{x:-60,opacity:0},{x:0,opacity:1,duration:0.46,ease:'expo.out'},0.06);` +
        `tl.fromTo(${q(' .ds-bot')},{x:60,opacity:0},{x:0,opacity:1,duration:0.5,ease:'back.out(1.5)'},0.28);`;
      break;
    }
    case 'blueprint-rule': {
      // Open architectural hairline dimension ruler + giant typographic figure (ZERO box!)
      const sz = fitSz(mainT, 10.2, 5.8);
      const ssz = fitSz(subT, 5.6, 3.8);
      html = `<div id="${sc}-ind"><div class="br-wrap"><div class="br-axis"><i></i><span></span><i></i></div><strong style="font-size:clamp(18px,${sz}cqmin,86px);">${esc(mainT)}</strong>${subT ? `<em style="font-size:clamp(8px,${ssz}cqmin,44px);">${esc(subT)}</em>` : ''}<div class="br-axis br-b"><i></i><span></span><i></i></div></div></div>`;
      css += `${root} .br-wrap{display:flex;flex-direction:column;align-items:center;gap:1.4cqmin;width:88%;text-align:center;text-shadow:0 6px 24px rgba(0,0,0,.78);}` +
        `${root} .br-axis{display:flex;align-items:center;width:100%;}` +
        `${root} .br-axis i{width:2px;height:3.2cqmin;background:${effAccent};flex:none;}` +
        `${root} .br-axis span{flex:1;height:1.5px;background:linear-gradient(90deg,${effAccent},rgba(255,255,255,.7),${effAccent});}` +
        `${root} strong{font-weight:900;color:${effAccent};white-space:nowrap;line-height:1.06;}` +
        `${root} em{font-style:normal;font-weight:800;color:#fff;white-space:nowrap;letter-spacing:.08em;}`;
      gsapScript = `tl.fromTo(${q(' .br-axis')},{scaleX:0,opacity:0},{scaleX:1,opacity:1,duration:0.52,ease:'expo.out'},0.05);` +
        `tl.fromTo(${q(' strong')},{y:14,opacity:0},{y:0,opacity:1,duration:0.46,ease:'power3.out'},0.2);` +
        `tl.fromTo(${q(' em')},{y:-10,opacity:0},{y:0,opacity:1,duration:0.44,ease:'power2.out'},0.32);`;
      break;
    }
    case 'capsule-search': {
      // Full rounded glowing pill search capsule with live character typing & pulsing lens!
      const chars = Array.from(mainT);
      const sz = fitSz(mainT, 5.8, 3.8);
      html = `<div id="${sc}-ind"><div class="cs-pill"><svg class="cs-ico" viewBox="0 0 24 24" fill="none" stroke="${effAccent}" stroke-width="2.6"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg><span class="cs-t" style="font-size:clamp(13px,${sz}cqmin,44px);">${chars.map((c)=>`<span class="cs-tw">${esc(c===' '?'\u00a0':c)}</span>`).join('')}<i class="cs-cur"></i></span></div></div>`;
      css += `${root} .cs-pill{display:flex;align-items:center;gap:2.4cqmin;padding:2.8cqmin 5cqmin;border-radius:999px;background:rgba(255,255,255,.94);box-shadow:0 14px 36px rgba(0,0,0,.38),0 0 0 3px ${effAccent};max-width:92%;}` +
        `${root} .cs-ico{width:5.4cqmin;height:5.4cqmin;flex:none;}` +
        `${root} .cs-t{font-weight:900;color:#111827;white-space:nowrap;}` +
        `${root} .cs-tw{display:inline-block;opacity:0;}` +
        `${root} .cs-cur{display:inline-block;width:2.5px;height:1.05em;margin-left:3px;background:${effAccent};vertical-align:middle;}`;
      gsapScript = `tl.fromTo(${q(' .cs-pill')},{scale:0.8,opacity:0,y:16},{scale:1,opacity:1,y:0,duration:0.4,ease:'back.out(1.7)'},0.05);` +
        `tl.fromTo(${q(' .cs-tw')},{opacity:0},{opacity:1,duration:0.01,stagger:${Math.min(0.08,1.15/Math.max(1,chars.length)).toFixed(3)}},0.25);` +
        `tl.fromTo(${q(' .cs-cur')},{opacity:1},{opacity:0,duration:0.3,repeat:5,yoyo:true,ease:'steps(1)'},0.1);`;
      break;
    }
    default: {
      // 'brush-swash' — Hand-painted organic SVG ink brush stroke behind open creative typography (ZERO box!)
      const sz = fitSz(mainT, 7.8, 4.8);
      html = `<div id="${sc}-ind"><div class="bs-wrap"><svg class="bs-stroke" viewBox="0 0 420 90" preserveAspectRatio="none"><path class="bs-path" d="M16,52 Q110,20 215,44 T404,40" fill="none" stroke="${effAccent}" stroke-width="46" stroke-linecap="round" opacity=".82"/></svg><strong style="font-size:clamp(15px,${sz}cqmin,64px);">${esc(mainT)}</strong>${subT ? `<span class="bs-sub">${esc(subT)}</span>` : ''}</div></div>`;
      css += `${root} .bs-wrap{position:relative;display:flex;flex-direction:column;align-items:center;gap:1.4cqmin;max-width:92%;padding:3cqmin 4cqmin;text-align:center;}` +
        `${root} .bs-stroke{position:absolute;left:0;right:0;top:1cqmin;width:100%;height:14cqmin;z-index:0;filter:drop-shadow(0 8px 20px rgba(0,0,0,.35));}` +
        `${root} strong{position:relative;z-index:2;font-weight:900;color:#fff;white-space:nowrap;text-shadow:0 4px 18px rgba(0,0,0,.65);}` +
        `${root} .bs-sub{position:relative;z-index:2;margin-top:2.2cqmin;padding:.3em .9em;border-radius:999px;background:rgba(10,14,24,.68);font:800 3.3cqmin/1.2 ui-monospace,monospace;letter-spacing:.18em;color:${sec};text-shadow:0 2px 10px rgba(0,0,0,.8);}`;
      gsapScript = `tl.fromTo(${q(' .bs-path')},{strokeDasharray:520,strokeDashoffset:520},{strokeDashoffset:0,duration:0.75,ease:'power3.out'},0.06);` +
        `tl.fromTo(${q(' strong')},{y:16,opacity:0},{y:0,opacity:1,duration:0.5,ease:'power2.out'},0.22);`;
      break;
    }
  }
  return { css, html, gsapScript, meta };
}
