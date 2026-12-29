import { classicItemsFor } from './classic-4lang-samples.mjs';
// Alter Cut Studio v6.10.0 — 88 款真實創作場景「去背人像＋背後動態排版」模板
// 10 大真實創作者使用場景 × 各 8–10 款（總計 88 款），全部使用真實多字口播／探店／旅拍／商務／教學文案（絕非敷衍兩字）。
// 融合多元背景：16 款實景光影建築背景 ＋ 影棚漸層光暈 ＋ 質感雜誌紙紋／網格／純色背景 ＋ 16 款風格迥異開源字體。
// 基於原生 behindPerson: true + clip.person alpha matte / vf-remove 真實去背管線。

import { widthOf } from './v7/kit.mjs';
export const CUTOUT_SCENARIOS = [
  ['edu', '知識口播與教學', 'Education & Talking-Head'],
  ['biz', '商業財經與創業', 'Business & Founder'],
  ['food', '美食探店與咖啡', 'Food & Cafe'],
  ['travel', '旅遊與城市漫步', 'Travel & City Vlog'],
  ['tech', '數碼開箱與評測', 'Tech & Gear Review'],
  ['fashion', '時尚穿搭與美妝', 'Fashion & Beauty'],
  ['growth', '自律成長與健身', 'Self-Growth & Fitness'],
  ['podcast', '人物專訪與金句', 'Podcast & Quotes'],
  ['promo', '新品發布與促銷', 'Launch & Promo'],
  ['cinema', '電影敘事與章節', 'Cinema & Chapters'],
];

// Backdrop definitions: photo file ('set-XX.jpg') OR studio gradient ('grad:...') OR refined studio solid/textured ('solid:...')
const BG_STYLES = {
  'grad-peach': 'radial-gradient(circle at 22% 18%,#fed7aa 0%,#fb923c 42%,#9a3412 100%)',
  'grad-cobalt': 'radial-gradient(circle at 75% 15%,#60a5fa 0%,#1d4ed8 48%,#0f172a 100%)',
  'grad-sage': 'radial-gradient(circle at 25% 20%,#ecfccb 0%,#86efac 38%,#14532d 100%)',
  'grad-rose': 'radial-gradient(circle at 70% 20%,#fbcfe8 0%,#ec4899 45%,#4c0519 100%)',
  'grad-cyber': 'linear-gradient(155deg,#0f172a 0%,#312e81 48%,#701a75 100%)',
  'grad-cream': 'radial-gradient(circle at 50% 24%,#fffbeb 0%,#f5e6d3 55%,#d6c0a8 100%)',
  'grad-amber': 'radial-gradient(circle at 30% 15%,#fde68a 0%,#d97706 48%,#451a03 100%)',
  'grad-slate': 'linear-gradient(170deg,#e2e8f0 0%,#94a3b8 55%,#1e293b 100%)',
  'solid-cream': '#f3ece1',
  'solid-obsidian': '#111318',
  'solid-cobalt': '#1e40af',
  'solid-terracotta': '#b45329',
  'solid-matcha': '#264332',
  'solid-blush': '#f6dce4',
  'grid-paper': 'repeating-linear-gradient(0deg,rgba(15,23,42,.06) 0 1px,transparent 1px 28px),repeating-linear-gradient(90deg,rgba(15,23,42,.06) 0 1px,transparent 1px 28px),#f7f3eb',
  'grid-dark': 'repeating-linear-gradient(0deg,rgba(56,189,248,.10) 0 1px,transparent 1px 28px),repeating-linear-gradient(90deg,rgba(56,189,248,.10) 0 1px,transparent 1px 28px),#0b1120',
  'newsprint': 'repeating-linear-gradient(0deg,rgba(28,25,23,.035) 0 1px,transparent 1px 20px),#efe9dc',
  'halftone-pop': 'radial-gradient(rgba(17,24,39,.14) 1.5px,transparent 1.5px),linear-gradient(155deg,#fef08a 0%,#fb923c 100%)',
  'duel-split': 'linear-gradient(128deg,#0f172a 0 49.5%,#dc2626 50.5% 100%)',
  'duel-mint': 'linear-gradient(128deg,#111827 0 49.5%,#0d9488 50.5% 100%)',
  'grad-emerald': 'radial-gradient(circle at 25% 18%,#34d399 0%,#065f46 52%,#022c22 100%)',
  'grad-violet': 'radial-gradient(circle at 72% 18%,#c084fc 0%,#6d28d9 48%,#1e1b4b 100%)',
};

// [id, scenario, layout, bgRef, personIdx, fontKey, fg, accent, zhTitle, enTitle, zhLine1, zhLine2, enLine1, enLine2, zhKicker, enKicker]
const SPEC = [
  // ==================== 1. 知識口播與教學乾貨 (edu: 10 款) ====================
  
  
  
  
  ['cutout-05', 'edu', 'hook-banner', 'grad-cobalt', 8, 'delagothic', '#ffffff', '#fde047', '寶藍漸層・高留存開頭四公式', 'Cobalt Grad · 4 Viral Hook Formulas', '高留存開頭', '四個萬用公式', '4 VIRAL HOOK', 'FORMULAS', '前 3 秒關鍵', 'FIRST 3 SECONDS'],
  
  
  
  
  

  // ==================== 2. 商業財經與創業覆盤 (biz: 9 款) ====================
  
  
  
  
  
  
  
  
  

  // ==================== 3. 美食探店與咖啡日常 (food: 9 款) ====================
  
  
  
  
  
  
  
  
  

  // ==================== 4. 旅遊 Vlog 與城市漫步 (travel: 9 款) ====================
  
  
  
  
  
  
  
  
  

  // ==================== 5. 數碼開箱與效率評測 (tech: 9 款) ====================
  
  
  
  
  
  
  
  
  

  // ==================== 6. 時尚穿搭與美妝造型 (fashion: 9 款) ====================
  
  
  
  
  
  
  
  
  ['cutout-55', 'fashion', 'quote-stage', 'solid-cream', 7, 'luoyan', '#3f2e12', '#c2410c', '落雁手寫・衣服是穿給自己看的心情', 'Handwritten · Dress For Yourself', '好的穿搭是', '取悅自己的心情', 'STYLE IS HOW', 'YOU FEEL INSIDE', '日常靈感', 'STYLE QUOTE'],

  // ==================== 7. 自律成長與健身習慣 (growth: 8 款) ====================
  
  
  
  
  
  
  
  

  // ==================== 8. 人物專訪與 Podcast 金句 (podcast: 8 款) ====================
  
  
  
  
  
  
  
  

  // ==================== 9. 新品發布與限時活動 (promo: 9 款) ====================
  
  
  
  
  
  
  
  
  

  // ==================== 10. 電影敘事與章節序幕 (cinema: 8 款) ====================
  
  
  
  
  
  
  ['cutout-87', 'cinema', 'pillar-duo', 'set-night-stall.jpg', 3, 'yujisyuku', '#f8fafc', '#fb923c', '夜城直書・未完待續的青春篇章', 'Night Brush Pillar · To Be Continued', '未完待續', '青春篇章', 'TO BE', 'CONTINUED', '終章預告', 'EPILOGUE'],
  

  // ==================== v6.11.0 新增 60 款「八大全新差異化排版架構」去背人像模板（總計 148 款！）====================
  // A. 雜誌報頭全幅封面 (magazine-masthead: 8 款)
  ['cutout-89', 'fashion', 'magazine-masthead', 'set-shopfront.jpg', 7, 'bodonimoda', '#1c1917', '#b45309', '巴黎時尚誌・秋季街頭造型特輯', 'Paris Issue · Autumn Street Cover', 'STREET EDIT', '巴黎早秋穿搭特輯', 'STREET EDIT', 'PARIS AUTUMN STYLE', 'ISSUE 24 · 2026', 'ISSUE 24 · 2026'],
  
  
  
  
  
  
  

  // B. 超大數據 KPI 衝擊卡 (stat-hero: 8 款)
  ['cutout-97', 'biz', 'stat-hero', 'set-dusk-window.jpg', 3, 'teko', '#facc15', '#38bdf8', '爆升數據・三個月營收成長 300%', 'KPI Hero · 300% Revenue Growth', '300%', '三個月營收翻倍實戰', '300%', 'REVENUE GROWTH IN 90D', '實戰數據復盤', 'REAL GROWTH'],
  
  
  
  
  
  
  

  // C. 頭版報紙排版風格 (newspaper-front: 7 款)
  
  
  
  
  
  
  

  // D. 普普網點撞色海報 (bold-duotone-halftone: 7 款)
  
  
  
  
  
  
  

  // E. 拼貼膠帶與手寫手帳 (polaroid-scrapbook: 8 款)
  ['cutout-119', 'travel', 'polaroid-scrapbook', 'set-shopfront.jpg', 7, 'yujimai', '#292524', '#d97706', '手帳膠帶・巴黎午後陽光與可頌日記', 'Scrapbook · Paris Afternoon Diary', '巴黎午後日記', '轉角遇見熱可頌', 'PARIS AFTERNOON', 'SUNLIGHT & CROISSANT', 'OCT 2026 · PARIS', 'OCT 2026 · PARIS'],
  
  
  
  
  
  
  

  // F. 賽博霓虹 HUD 科技介面 (neon-hud: 7 款)
  
  
  
  
  
  
  

  // G. 45° 對角雙調對決卡 (diagonal-duel: 8 款)
  
  ['cutout-135', 'edu', 'diagonal-duel', 'duel-mint', 4, 'mplus1p', '#ffffff', '#5eead4', '前後對比・剪輯前後質感差多少？', 'Before/After · Raw vs Pro Edit', '原始素材', '→ 電影感成片', 'RAW CLIP', '→ FINAL EDIT', '前後實測', 'BEFORE & AFTER'],
  
  
  
  
  
  

  // H. 2.39:1 電影寬銀幕黑邊敘事 (cinema-letterbox: 7 款)
  
  
  
  
  
  
  
];

const scenMap = new Map(CUTOUT_SCENARIOS.map(([id, zh, en]) => [id, { zh, en }]));

// 免費版帶出街嗰七款要四語齊名，使用者先叫得出
const NAMES_KO_JA = {
  'cutout-05': ['코발트 그라데이션 · 오프닝 공식 4가지', 'コバルトグラデ・つかみの4公式'], 'cutout-55': ['손글씨 · 나를 위해 입는 옷', '手書き・自分のために着る服'], 'cutout-87': ['밤거리 세로 붓글씨 · 다음 이야기', '夜の街の縦書き・つづく'],
  'cutout-89': ['패션 매거진 · 가을 스트리트 특집', 'ファッション誌・秋のストリート特集'], 'cutout-97': ['숫자 강조 · 매출 300% 성장', '数字で見せる・売上300%成長'], 'cutout-119': ['스크랩북 · 파리의 오후 일기', 'スクラップ帳・パリの午後の日記'], 'cutout-135': ['전후 비교 · 원본과 완성본', 'ビフォーアフター・素材と完成版'],
};
export const CUTOUT_BACKDROP_TEMPLATES = SPEC.map(([id, scenario, layout, bgRef, personIdx, fontKey, fg, accent, zhTitle, enTitle, zhLine1, zhLine2, enLine1, enLine2, zhKicker, enKicker]) => {
  const scMeta = scenMap.get(scenario) || { zh: '去背人像', en: 'Cutout Studio' };
  const isPhoto = bgRef.endsWith('.jpg');
  return {
    id,
    name: zhTitle,
    nameEn: enTitle,
    labels: [zhTitle, enTitle, ...(NAMES_KO_JA[id] || [])],
    category: 'cutout-backdrop',
    scenario,
    scenarioZh: scMeta.zh,
    scenarioEn: scMeta.en,
    catLabel: [scMeta.zh, scMeta.en],
    bgType: isPhoto ? 'photo' : bgRef.startsWith('grad-') ? 'gradient' : bgRef.startsWith('grid-') ? 'grid' : 'solid',
    bgImage: isPhoto ? `/showcase-media/${bgRef}` : '',
    bgImgFile: isPhoto ? bgRef : '',
    bgCss: isPhoto ? '' : (BG_STYLES[bgRef] || '#111827'),
    personCutout: `/showcase-media/own-person-${String(personIdx).padStart(2, '0')}.png`,
    personFile: `own-person-${String(personIdx).padStart(2, '0')}.png`,
    fontKey,
    fg,
    accent,
    layout,
    sampleZh: `${zhLine1}／${zhLine2}`,
    sampleEn: `${enLine1} / ${enLine2}`,
    line1Zh: zhLine1,
    line2Zh: zhLine2,
    line1En: enLine1,
    line2En: enLine2,
    subZh: zhKicker,
    subEn: enKicker,
    behindPerson: true,
    requiresCutout: true,
    dur: 3.0,
    isNew: true,
    releaseWeek: '2026-W52',
    freeBuiltIn: true,
  };
});

export const CUTOUT_TEMPLATE_MAP = new Map(CUTOUT_BACKDROP_TEMPLATES.map((t) => [t.id, t]));

export function isCutoutBackdropId(id) {
  return CUTOUT_TEMPLATE_MAP.has(String(id || ''));
}
export const isCutoutTemplate = isCutoutBackdropId;

export function renderCutoutBackdropScene({
  id,
  sc,
  lines = [],
  esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
  tint,
  accent,
  bgSrcOverride = '',
  duration = 2.6,
  lang = 0,
}) {
  const tpl = CUTOUT_TEMPLATE_MAP.get(id);
  if (!tpl) return null;
  const isEn = Number(lang) === 1;
  const noOrphan = (s) => {
    const t = String(s || '').trim();
    if (!t || /[一-鿿]/.test(t)) return t;
    const words = t.split(/\s+/);
    if (words.length >= 2 && words[words.length - 1].length <= 6) {
      return `${words.slice(0, -2).join(' ')}${words.length > 2 ? ' ' : ''}${words[words.length - 2]} ${words[words.length - 1]}`;
    }
    return t;
  };
  const raw0 = lines[0] ? String(lines[0]).trim() : '';
  const clsCut = Number(lang) >= 2 ? classicItemsFor(id, Number(lang)) : null;
  let l1 = clsCut ? clsCut[0].split(' / ')[0] : (isEn ? tpl.line1En : tpl.line1Zh);
  let l2 = clsCut ? (clsCut[1] || clsCut[0].split(' / ')[1] || tpl.line2En) : (isEn ? tpl.line2En : tpl.line2Zh);
  if (raw0) {
    const split = raw0.split(/[／/|\n]+/).map((s) => s.trim()).filter(Boolean);
    l1 = split[0] || l1;
    l2 = split[1] || (lines[1] ? String(lines[1]).trim() : l2);
  }
  l1 = noOrphan(l1);
  l2 = noOrphan(l2);
  const kicker = noOrphan((lines[2] && String(lines[2]).trim()) || (clsCut ? clsCut[2] : (isEn ? tpl.subEn : tpl.subZh)));
  const fg = tint || tpl.fg;
  const acc = accent || tpl.accent;
  const cjkFb = Number(lang) === 2 ? '"Noto Sans CJK KR","Apple SD Gothic Neo",' : Number(lang) === 3 ? '"Noto Sans CJK JP","Hiragino Sans",' : '';
  const fam = Number(lang) >= 2 ? `${cjkFb}"Noto Sans CJK TC","Noto Serif CJK TC","PingFang TC",sans-serif` : `"ACFace_${tpl.fontKey}","Noto Sans CJK TC","Noto Serif CJK TC","PingFang TC",sans-serif`;
  const root = `#${sc}-cut`;
  const q = (sel) => JSON.stringify(`${root}${sel}`);
  const isLightFg = /^#(?:f|e|d|c|b|a|fff|fef|f8|f5|ec|be)/i.test(fg);
  const shadow = isLightFg ? '0 8px 28px rgba(0,0,0,.44)' : '0 3px 16px rgba(255,255,255,.28)';

  const bgUrl = bgSrcOverride || tpl.bgImage;
  const bgHtml = tpl.bgType === 'photo'
    ? `<img class="cb-photo" src="${esc(bgUrl)}" alt="" /><div class="cb-scrim"></div>`
    : `<div class="cb-surface"></div>`;

  const scrimBg = isLightFg
    ? 'linear-gradient(180deg,rgba(8,10,18,.42) 0%,rgba(8,10,18,.18) 48%,rgba(8,10,18,.46) 100%)'
    : 'linear-gradient(180deg,rgba(255,255,255,.32) 0%,rgba(255,255,255,.10) 48%,rgba(20,16,12,.22) 100%)';

  let css = `${root}{position:absolute;inset:0;overflow:hidden;font-family:${fam};}` +
    `${root} .cb-photo{position:absolute;inset:-4%;width:108%;height:108%;object-fit:cover;filter:brightness(.92) contrast(1.06);transform-origin:50% 45%;}` +
    `${root} .cb-surface{position:absolute;inset:0;background:${tpl.bgCss || '#111827'};}` +
    `${root} .cb-scrim{position:absolute;inset:0;background:${scrimBg};}` +
    `${root} .cb-grain{position:absolute;inset:0;opacity:.07;background-image:radial-gradient(rgba(255,255,255,.5) 1px,transparent 0);background-size:6px 6px;mix-blend-mode:overlay;pointer-events:none;}` +
    `${root} .cb-kick{position:absolute;left:50%;top:5.5%;transform:translateX(-50%);padding:.42em 1.2em;border-radius:999px;font-family:"Noto Sans CJK TC","PingFang TC",sans-serif;font-size:clamp(10px,3.1cqmin,20px);font-weight:800;letter-spacing:.14em;color:${fg};background:${isLightFg ? 'rgba(10,12,18,.48)' : 'rgba(255,255,255,.76)'};border:1.5px solid ${acc};backdrop-filter:blur(8px);white-space:nowrap;z-index:3;}`;

  let inner = '';
  let gsapScript = tpl.bgType === 'photo'
    ? `tl.fromTo(${q(' .cb-photo')},{scale:1.0,y:0},{scale:1.06,y:-8,duration:${duration.toFixed(2)},ease:'sine.inOut'},0);`
    : '';

  const fitSz = (txt, maxCq = 13.4, minCq = 7.8) => {
    const len = Array.from(String(txt || '')).reduce((n, ch) => n + (/[\u4e00-\u9fff\u3040-\u30ff]/.test(ch) ? 1.0 : 0.62), 0);
    // 字太長、連最細字級都放唔落先再縮；放得落嘅舊工程大細不變
    return Math.max(Math.min(minCq, 93 / Math.max(1, widthOf(String(txt || ''), tpl.fontKey, 1))), Math.min(maxCq, 82 / Math.max(4, len))).toFixed(1);
  };
  const sz1 = fitSz(l1, 14.0, 8.6);
  const sz2 = fitSz(l2, 14.6, 8.6);

  if (tpl.layout === 'two-line-hero' || tpl.layout === 'editorial-magazine') {
    inner = `<div class="cb-kick">${esc(kicker)}</div><div class="cb-stack"><div class="cb-l1">${esc(l1)}</div><div class="cb-l2">${esc(l2)}</div></div>`;
    css += `${root} .cb-stack{position:absolute;left:4%;right:4%;top:13.5%;display:flex;flex-direction:column;align-items:center;gap:1.6cqmin;text-align:center;z-index:1;}` +
      `${root} .cb-l1{font-size:clamp(22px,${sz1}cqmin,112px);font-weight:900;line-height:1.08;white-space:nowrap;color:${fg};text-shadow:${shadow};letter-spacing:.02em;}` +
      `${root} .cb-l2{font-size:clamp(24px,${sz2}cqmin,120px);font-weight:900;line-height:1.08;white-space:nowrap;color:${acc};text-shadow:${isLightFg ? '0 8px 28px rgba(0,0,0,.5)' : '0 3px 14px rgba(255,255,255,.25)'};letter-spacing:.02em;}`;
    gsapScript += `tl.fromTo(${q(' .cb-l1')},{y:32,opacity:0},{y:0,opacity:1,duration:0.58,ease:'expo.out'},0.06);` +
      `tl.fromTo(${q(' .cb-l2')},{y:38,opacity:0,scale:0.94},{y:0,opacity:1,scale:1,duration:0.65,ease:'back.out(1.4)'},0.22);` +
      `tl.fromTo(${q(' .cb-kick')},{y:-12,opacity:0},{y:0,opacity:1,duration:0.45},0.34);`;
  } else if (tpl.layout === 'kicker-hook' || tpl.layout === 'hook-banner') {
    const isBanner = tpl.layout === 'hook-banner';
    const szPill = fitSz(l2, 11.4, 7.2);
    inner = `<div class="cb-kick">${esc(kicker)}</div><div class="cb-stack"><div class="cb-l1">${esc(l1)}</div><div class="cb-l2-pill">${esc(l2)}</div></div>`;
    css += `${root} .cb-stack{position:absolute;left:4%;right:4%;top:13%;display:flex;flex-direction:column;align-items:center;gap:2.2cqmin;text-align:center;z-index:1;}` +
      `${root} .cb-l1{font-size:clamp(22px,${sz1}cqmin,114px);font-weight:900;line-height:1.08;white-space:nowrap;color:${fg};text-shadow:${shadow};}` +
      `${root} .cb-l2-pill{display:inline-block;padding:.18em .46em;border-radius:2.2cqmin;background:${acc};color:${isBanner ? '#ffffff' : '#111827'};font-size:clamp(18px,${szPill}cqmin,86px);font-weight:900;line-height:1.12;white-space:nowrap;box-shadow:0 10px 26px rgba(0,0,0,.28);transform:rotate(-1.6deg);}`;
    gsapScript += `tl.fromTo(${q(' .cb-l1')},{scale:0.86,opacity:0},{scale:1,opacity:1,duration:0.5,ease:'back.out(1.7)'},0.06);` +
      `tl.fromTo(${q(' .cb-l2-pill')},{scale:0.6,rotation:-6,opacity:0},{scale:1,rotation:-1.6,opacity:1,duration:0.55,ease:'back.out(2)'},0.26);`;
  } else if (tpl.layout === 'quote-stage') {
    const qz1 = fitSz(l1, 10.6, 7.2);
    const qz2 = fitSz(l2, 10.6, 7.2);
    inner = `<div class="cb-kick">${esc(kicker)}</div><div class="cb-qbox"><div class="cb-qmark">“</div><div class="cb-ql1">${esc(l1)}</div><div class="cb-ql2">${esc(l2)}</div></div>`;
    css += `${root} .cb-qbox{position:absolute;left:4%;right:4%;top:13.5%;display:flex;flex-direction:column;align-items:center;gap:1.4cqmin;text-align:center;z-index:1;}` +
      `${root} .cb-qmark{font-family:Georgia,serif;font-size:15cqmin;line-height:.48;color:${acc};opacity:.85;}` +
      `${root} .cb-ql1{font-size:clamp(18px,${qz1}cqmin,84px);font-weight:800;line-height:1.18;white-space:nowrap;color:${fg};text-shadow:${shadow};}` +
      `${root} .cb-ql2{font-size:clamp(18px,${qz2}cqmin,84px);font-weight:800;line-height:1.18;white-space:nowrap;color:${acc};text-shadow:${shadow};}`;
    gsapScript += `tl.fromTo(${q(' .cb-ql1')},{y:24,opacity:0},{y:0,opacity:1,duration:0.55,ease:'power3.out'},0.1);` +
      `tl.fromTo(${q(' .cb-ql2')},{y:24,opacity:0},{y:0,opacity:1,duration:0.55,ease:'power3.out'},0.32);`;
  } else if (tpl.layout === 'pillar-duo') {
    const leftChars = Array.from(l1).slice(0, 6);
    const rightChars = Array.from(l2).slice(0, 6);
    inner = `<div class="cb-kick">${esc(kicker)}</div><div class="cb-pl">${leftChars.map((c) => `<span>${esc(c)}</span>`).join('')}</div><div class="cb-pr">${rightChars.map((c) => `<span>${esc(c)}</span>`).join('')}</div>`;
    css += `${root} .cb-pl,${root} .cb-pr{position:absolute;top:14%;display:flex;flex-direction:column;gap:.8cqmin;font-size:clamp(24px,11.2cqmin,88px);font-weight:900;line-height:1.05;text-shadow:${shadow};z-index:1;}` +
      `${root} .cb-pl{left:5.5%;color:${fg};}${root} .cb-pr{right:5.5%;color:${acc};}`;
    gsapScript += `tl.fromTo(${q(' .cb-pl span')},{y:26,opacity:0},{y:0,opacity:1,stagger:0.09,duration:0.5,ease:'power3.out'},0.06);` +
      `tl.fromTo(${q(' .cb-pr span')},{y:-26,opacity:0},{y:0,opacity:1,stagger:0.09,duration:0.5,ease:'power3.out'},0.18);`;
  } else if (tpl.layout === 'kinetic-ribbon') {
    const rep1 = `${l1}  •  ${l1}  •  `;
    const rep2 = `${l2}  •  ${l2}  •  ${l2}  •  `;
    inner = `<div class="cb-kick">${esc(kicker)}</div><div class="cb-rib cb-r1"><div class="cb-rt1">${esc(rep1)}${esc(rep1)}</div></div><div class="cb-rib cb-r2"><div class="cb-rt2">${esc(rep2)}${esc(rep2)}</div></div>`;
    css += `${root} .cb-rib{position:absolute;left:-14%;right:-14%;padding:1.8cqmin 0;overflow:hidden;white-space:nowrap;border-block:2px solid ${acc};background:${isLightFg ? 'rgba(8,10,16,.52)' : 'rgba(255,255,255,.68)'};backdrop-filter:blur(6px);z-index:1;}` +
      `${root} .cb-r1{top:16%;transform:rotate(-5deg);}${root} .cb-r2{top:34%;transform:rotate(4deg);}` +
      `${root} .cb-rt1,${root} .cb-rt2{display:inline-block;font-size:clamp(18px,7.6cqmin,58px);font-weight:900;letter-spacing:.08em;}` +
      `${root} .cb-rt1{color:${fg};}${root} .cb-rt2{color:${acc};}`;
    gsapScript += `tl.fromTo(${q(' .cb-rt1')},{xPercent:0},{xPercent:-32,duration:${duration.toFixed(2)},ease:'none'},0);` +
      `tl.fromTo(${q(' .cb-rt2')},{xPercent:-28},{xPercent:4,duration:${duration.toFixed(2)},ease:'none'},0);`;
  } else if (tpl.layout === 'outline-echo') {
    const oz1 = fitSz(l1, 13.5, 8.2);
    const oz2 = fitSz(l2, 10.8, 7.2);
    inner = `<div class="cb-kick">${esc(kicker)}</div><div class="cb-ostk"><div class="cb-o1">${esc(l1)}</div><div class="cb-o2">${esc(l1)}</div><div class="cb-o3">${esc(l2)}</div></div>`;
    css += `${root} .cb-ostk{position:absolute;left:4%;right:4%;top:13.5%;display:flex;flex-direction:column;align-items:center;line-height:.96;font-size:clamp(24px,${oz1}cqmin,112px);font-weight:900;letter-spacing:.02em;white-space:nowrap;text-align:center;z-index:1;}` +
      `${root} .cb-o1{color:transparent;-webkit-text-stroke:1.8px ${acc};opacity:.85;}` +
      `${root} .cb-o2{color:${fg};text-shadow:${shadow};}` +
      `${root} .cb-o3{color:${acc};font-size:clamp(18px,${oz2}cqmin,86px);margin-top:.14em;text-shadow:${shadow};}`;
    gsapScript += `tl.fromTo(${q(' .cb-o2')},{scale:0.86,opacity:0},{scale:1,opacity:1,duration:0.55,ease:'expo.out'},0.05);` +
      `tl.fromTo(${q(' .cb-o1')},{y:20,opacity:0},{y:0,opacity:0.85,duration:0.55,ease:'power3.out'},0.18);` +
      `tl.fromTo(${q(' .cb-o3')},{y:-18,opacity:0},{y:0,opacity:1,duration:0.55,ease:'power3.out'},0.28);`;
  } else if (tpl.layout === 'magazine-masthead') {
    const mz1 = fitSz(l1, 15.0, 9.2);
    const mz2 = fitSz(l2, 9.6, 6.8);
    inner = `<div class="cb-mag"><div class="cb-mag-top"><span>${esc(kicker)}</span><span>ALTER STUDIO</span></div><div class="cb-mag-title">${esc(l1)}</div><div class="cb-mag-rule"></div><div class="cb-mag-sub">${esc(l2)}</div></div>`;
    css += `${root} .cb-mag{position:absolute;left:5%;right:5%;top:4.5%;display:flex;flex-direction:column;align-items:center;text-align:center;z-index:1;}` +
      `${root} .cb-mag-top{width:100%;display:flex;justify-content:space-between;font-family:"Noto Sans CJK TC",sans-serif;font-size:2.6cqmin;font-weight:800;letter-spacing:.18em;color:${fg};opacity:.85;padding-bottom:1.2cqmin;border-bottom:1.5px solid ${acc};}` +
      `${root} .cb-mag-title{margin-top:1.4cqmin;font-size:clamp(26px,${mz1}cqmin,126px);font-weight:900;letter-spacing:.08em;line-height:1.02;white-space:nowrap;color:${fg};text-shadow:${shadow};}` +
      `${root} .cb-mag-rule{width:38%;height:2px;margin:1.6cqmin auto;background:${acc};}` +
      `${root} .cb-mag-sub{font-size:clamp(16px,${mz2}cqmin,70px);font-weight:800;white-space:nowrap;color:${acc};text-shadow:${shadow};}`;
    gsapScript += `tl.fromTo(${q(' .cb-mag-title')},{y:-22,opacity:0,letterSpacing:'0.22em'},{y:0,opacity:1,letterSpacing:'0.08em',duration:0.65,ease:'expo.out'},0.05);` +
      `tl.fromTo(${q(' .cb-mag-sub')},{y:18,opacity:0},{y:0,opacity:1,duration:0.55,ease:'power3.out'},0.26);`;
  } else if (tpl.layout === 'stat-hero') {
    const kz2 = fitSz(l2, 10.0, 6.8);
    inner = `<div class="cb-kick">${esc(kicker)}</div><div class="cb-stat"><div class="cb-stat-num">${esc(l1)}<span class="cb-stat-arr">↗</span></div><div class="cb-stat-lbl">${esc(l2)}</div></div>`;
    css += `${root} .cb-stat{position:absolute;left:4%;right:4%;top:12.5%;display:flex;flex-direction:column;align-items:center;text-align:center;z-index:1;}` +
      `${root} .cb-stat-num{font-size:clamp(46px,26cqmin,195px);font-weight:900;line-height:.92;white-space:nowrap;color:${fg};text-shadow:0 12px 34px rgba(0,0,0,.42);letter-spacing:-.02em;}` +
      `${root} .cb-stat-arr{font-size:.55em;color:${acc};margin-left:.08em;vertical-align:super;}` +
      `${root} .cb-stat-lbl{margin-top:1.4cqmin;padding:.24em .62em;border-radius:1.4cqmin;background:rgba(10,12,18,.58);color:#fff;border:1.5px solid ${acc};font-size:clamp(16px,${kz2}cqmin,72px);font-weight:800;white-space:nowrap;backdrop-filter:blur(6px);}`;
    gsapScript += `tl.fromTo(${q(' .cb-stat-num')},{scale:0.55,opacity:0,y:28},{scale:1,opacity:1,y:0,duration:0.62,ease:'back.out(1.7)'},0.06);` +
      `tl.fromTo(${q(' .cb-stat-lbl')},{y:20,opacity:0},{y:0,opacity:1,duration:0.5,ease:'power3.out'},0.28);`;
  } else if (tpl.layout === 'newspaper-front') {
    const nz2 = fitSz(l2, 10.6, 7.0);
    inner = `<div class="cb-np"><div class="cb-np-mast">${esc(l1)}</div><div class="cb-np-bar"><span>${esc(kicker)}</span><span>EDITION 2026</span></div><div class="cb-np-head">${esc(l2)}</div></div>`;
    css += `${root} .cb-np{position:absolute;left:5%;right:5%;top:4.8%;display:flex;flex-direction:column;align-items:center;text-align:center;z-index:1;}` +
      `${root} .cb-np-mast{font-size:clamp(18px,8.2cqmin,64px);font-weight:900;letter-spacing:.12em;color:${fg};white-space:nowrap;}` +
      `${root} .cb-np-bar{width:100%;display:flex;justify-content:space-between;margin:1.2cqmin 0 1.8cqmin;padding:.9cqmin 0;border-top:2.5px solid ${fg};border-bottom:1.5px solid ${fg};font-family:"Noto Sans CJK TC",sans-serif;font-size:2.6cqmin;font-weight:800;letter-spacing:.12em;color:${acc};}` +
      `${root} .cb-np-head{font-size:clamp(20px,${nz2}cqmin,86px);font-weight:900;line-height:1.12;white-space:nowrap;color:${fg};}`;
    gsapScript += `tl.fromTo(${q(' .cb-np-mast')},{opacity:0,y:-14},{opacity:1,y:0,duration:0.45},0.04);` +
      `tl.fromTo(${q(' .cb-np-head')},{opacity:0,y:22},{opacity:1,y:0,duration:0.58,ease:'expo.out'},0.2);`;
  } else if (tpl.layout === 'bold-duotone-halftone') {
    const hz1 = fitSz(l1, 13.6, 8.2);
    const hz2 = fitSz(l2, 10.8, 7.2);
    inner = `<div class="cb-kick">${esc(kicker)}</div><div class="cb-pop"><div class="cb-pop-l1">${esc(l1)}</div><div class="cb-pop-slab">${esc(l2)}</div></div>`;
    css += `${root} .cb-pop{position:absolute;left:4%;right:4%;top:13%;display:flex;flex-direction:column;align-items:center;gap:2cqmin;z-index:1;}` +
      `${root} .cb-pop-l1{font-size:clamp(24px,${hz1}cqmin,112px);font-weight:900;white-space:nowrap;color:${fg};text-shadow:4px 4px 0 ${acc};letter-spacing:.02em;}` +
      `${root} .cb-pop-slab{padding:.2em .52em;background:${acc};color:#ffffff;font-size:clamp(18px,${hz2}cqmin,82px);font-weight:900;white-space:nowrap;transform:skewX(-8deg) rotate(-1.5deg);box-shadow:6px 6px 0 rgba(0,0,0,.35);}`;
    gsapScript += `tl.fromTo(${q(' .cb-pop-l1')},{scale:0.7,rotation:-4,opacity:0},{scale:1,rotation:0,opacity:1,duration:0.52,ease:'back.out(2)'},0.06);` +
      `tl.fromTo(${q(' .cb-pop-slab')},{x:-36,opacity:0},{x:0,opacity:1,duration:0.48,ease:'expo.out'},0.24);`;
  } else if (tpl.layout === 'polaroid-scrapbook') {
    const pz1 = fitSz(l1, 12.6, 8.0);
    const pz2 = fitSz(l2, 10.2, 7.0);
    inner = `<div class="cb-scrap"><div class="cb-tape">${esc(kicker)}</div><div class="cb-sc-card"><div class="cb-sc-l1">${esc(l1)}</div><div class="cb-sc-l2">${esc(l2)}</div></div></div>`;
    css += `${root} .cb-scrap{position:absolute;left:6%;right:6%;top:9%;display:flex;flex-direction:column;align-items:center;z-index:1;}` +
      `${root} .cb-tape{padding:.45em 1.4em;background:rgba(253,224,71,.88);color:#1c1917;font-family:"Noto Sans CJK TC",sans-serif;font-size:2.9cqmin;font-weight:900;letter-spacing:.14em;transform:rotate(-2.4deg);box-shadow:0 4px 12px rgba(0,0,0,.18);margin-bottom:-1.2cqmin;z-index:2;}` +
      `${root} .cb-sc-card{width:100%;padding:3.8cqmin 3cqmin 2.8cqmin;background:${isLightFg ? 'rgba(15,18,26,.62)' : 'rgba(255,253,248,.86)'};border:1.5px solid ${acc};border-radius:1.4cqmin;backdrop-filter:blur(8px);text-align:center;transform:rotate(1.2deg);box-shadow:0 12px 30px rgba(0,0,0,.22);}` +
      `${root} .cb-sc-l1{font-size:clamp(20px,${pz1}cqmin,96px);font-weight:900;white-space:nowrap;color:${fg};line-height:1.12;}` +
      `${root} .cb-sc-l2{margin-top:1cqmin;font-size:clamp(16px,${pz2}cqmin,78px);font-weight:800;white-space:nowrap;color:${acc};}`;
    gsapScript += `tl.fromTo(${q(' .cb-sc-card')},{y:-28,rotation:-4,opacity:0},{y:0,rotation:1.2,opacity:1,duration:0.62,ease:'back.out(1.6)'},0.06);` +
      `tl.fromTo(${q(' .cb-tape')},{scaleX:0.2,opacity:0},{scaleX:1,opacity:1,duration:0.42,ease:'power3.out'},0.24);`;
  } else if (tpl.layout === 'neon-hud') {
    const nz1 = fitSz(l1, 12.2, 7.6);
    const nz2 = fitSz(l2, 9.8, 6.8);
    inner = `<div class="cb-hud"><i></i><i></i><i></i><i></i><div class="cb-hud-tag">● ${esc(kicker)}</div><div class="cb-hud-l1">${esc(l1)}</div><div class="cb-hud-l2">${esc(l2)}</div></div>`;
    css += `${root} .cb-hud{position:absolute;left:5%;right:5%;top:7%;padding:3.6cqmin 2.5cqmin 3cqmin;display:flex;flex-direction:column;align-items:center;text-align:center;z-index:1;}` +
      `${root} .cb-hud i{position:absolute;width:4.5cqmin;height:4.5cqmin;border:2.2px solid ${acc};box-shadow:0 0 12px ${acc};}` +
      `${root} .cb-hud i:nth-child(1){left:0;top:0;border-right:0;border-bottom:0;}${root} .cb-hud i:nth-child(2){right:0;top:0;border-left:0;border-bottom:0;}${root} .cb-hud i:nth-child(3){left:0;bottom:0;border-right:0;border-top:0;}${root} .cb-hud i:nth-child(4){right:0;bottom:0;border-left:0;border-top:0;}` +
      `${root} .cb-hud-tag{font-family:ui-monospace,SFMono-Regular,monospace;font-size:2.7cqmin;font-weight:800;letter-spacing:.16em;color:${acc};margin-bottom:1.2cqmin;}` +
      `${root} .cb-hud-l1{font-size:clamp(20px,${nz1}cqmin,96px);font-weight:900;white-space:nowrap;color:${fg};text-shadow:0 0 20px ${fg};}` +
      `${root} .cb-hud-l2{margin-top:1cqmin;font-size:clamp(16px,${nz2}cqmin,74px);font-weight:800;white-space:nowrap;color:#ffffff;text-shadow:0 0 14px ${acc};}`;
    gsapScript += `tl.fromTo(${q(' .cb-hud')},{scale:0.9,opacity:0},{scale:1,opacity:1,duration:0.55,ease:'expo.out'},0.05);`;
  } else if (tpl.layout === 'diagonal-duel') {
    const dz1 = fitSz(l1, 12.6, 8.0);
    const dz2 = fitSz(l2, 11.4, 7.4);
    inner = `<div class="cb-kick">${esc(kicker)}</div><div class="cb-duel"><div class="cb-d-left">${esc(l1)}</div><div class="cb-d-right">${esc(l2)}</div></div>`;
    css += `${root} .cb-duel{position:absolute;left:5%;right:5%;top:13.5%;display:flex;flex-direction:column;gap:1.8cqmin;z-index:1;}` +
      `${root} .cb-d-left{align-self:flex-start;padding:.14em .42em;border-radius:1.4cqmin;background:rgba(15,23,42,.72);color:${fg};font-size:clamp(22px,${dz1}cqmin,100px);font-weight:900;white-space:nowrap;border-left:4px solid ${acc};}` +
      `${root} .cb-d-right{align-self:flex-end;padding:.14em .42em;border-radius:1.4cqmin;background:${acc};color:#111827;font-size:clamp(20px,${dz2}cqmin,92px);font-weight:900;white-space:nowrap;box-shadow:0 10px 24px rgba(0,0,0,.35);}`;
    gsapScript += `tl.fromTo(${q(' .cb-d-left')},{x:-45,opacity:0},{x:0,opacity:1,duration:0.5,ease:'expo.out'},0.06);` +
      `tl.fromTo(${q(' .cb-d-right')},{x:45,opacity:0},{x:0,opacity:1,duration:0.5,ease:'expo.out'},0.22);`;
  } else if (tpl.layout === 'cinema-letterbox') {
    const cz1 = fitSz(l1, 11.6, 7.4);
    const cz2 = fitSz(l2, 10.6, 7.0);
    inner = `<div class="cb-bar-t"><span>${esc(kicker)}</span></div><div class="cb-bar-b"><span>2.39 : 1 · ANAMORPHIC</span></div><div class="cb-cbox"><div class="cb-cl1">${esc(l1)}</div><div class="cb-cl2">${esc(l2)}</div></div>`;
    css += `${root} .cb-bar-t,${root} .cb-bar-b{position:absolute;left:0;right:0;height:7.5%;background:#07080c;display:flex;align-items:center;justify-content:center;font-family:ui-monospace,monospace;font-size:2.5cqmin;letter-spacing:.22em;color:rgba(255,255,255,.78);z-index:20;}` +
      `${root} .cb-bar-t{top:0;}${root} .cb-bar-b{bottom:0;color:${acc};}` +
      `${root} .cb-cbox{position:absolute;left:5%;right:5%;top:14%;display:flex;flex-direction:column;align-items:center;gap:1.4cqmin;text-align:center;z-index:1;}` +
      `${root} .cb-cl1{font-size:clamp(20px,${cz1}cqmin,94px);font-weight:900;white-space:nowrap;color:${fg};text-shadow:${shadow};letter-spacing:.06em;}` +
      `${root} .cb-cl2{font-size:clamp(18px,${cz2}cqmin,84px);font-weight:700;white-space:nowrap;color:${acc};text-shadow:${shadow};letter-spacing:.08em;}`;
    gsapScript += `tl.fromTo(${q(' .cb-cl1')},{letterSpacing:'0.22em',opacity:0},{letterSpacing:'0.06em',opacity:1,duration:0.85,ease:'expo.out'},0.06);` +
      `tl.fromTo(${q(' .cb-cl2')},{y:18,opacity:0},{y:0,opacity:1,duration:0.65,ease:'power2.out'},0.28);`;
  } else {
    // cinema-frame
    const fz1 = fitSz(l1, 12.2, 7.6);
    const fz2 = fitSz(l2, 12.8, 7.6);
    inner = `<div class="cb-frame-box"><span class="cb-f-top">${esc(kicker)}</span><div class="cb-f-l1">${esc(l1)}</div><div class="cb-f-l2">${esc(l2)}</div></div>`;
    css += `${root} .cb-frame-box{position:absolute;inset:4.8%;border:2px solid ${acc};border-radius:1.8cqmin;display:flex;flex-direction:column;align-items:center;padding:3.8cqmin 3cqmin 0;text-align:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);z-index:1;}` +
      `${root} .cb-f-top{font-family:"Noto Sans CJK TC","PingFang TC",sans-serif;font-size:clamp(10px,3cqmin,20px);font-weight:800;letter-spacing:.18em;color:${fg};padding:.35em 1.1em;border-radius:999px;background:${isLightFg ? 'rgba(10,12,18,.48)' : 'rgba(255,255,255,.76)'};border:1.5px solid ${acc};}` +
      `${root} .cb-f-l1{margin-top:3.2cqmin;font-size:clamp(20px,${fz1}cqmin,96px);font-weight:900;white-space:nowrap;color:${fg};line-height:1.1;text-shadow:${shadow};}` +
      `${root} .cb-f-l2{margin-top:1.4cqmin;font-size:clamp(20px,${fz2}cqmin,100px);font-weight:900;white-space:nowrap;color:${acc};line-height:1.1;text-shadow:${shadow};}`;
    gsapScript += `tl.fromTo(${q(' .cb-frame-box')},{scale:0.96,opacity:0},{scale:1,opacity:1,duration:0.55,ease:'power2.out'},0.04);` +
      `tl.fromTo(${q(' .cb-f-l1')},{y:24,opacity:0},{y:0,opacity:1,duration:0.58,ease:'expo.out'},0.16);` +
      `tl.fromTo(${q(' .cb-f-l2')},{y:24,opacity:0},{y:0,opacity:1,duration:0.58,ease:'expo.out'},0.30);`;
  }

  const html = `<div id="${sc}-cut">${bgHtml}<div class="cb-grain"></div>${inner}</div>`;
  return { css, html, gsapScript, meta: tpl };
}
