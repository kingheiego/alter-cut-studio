// Alter Cut Studio v6.11.0 — 120 款原創動態向量貼圖 + 60 款真實循環動態 GIF 疊層（共 180 款，零 Emoji，純商用安全）
// 支援直接疊加到時間軸作為原生可編輯圖層，並自動支援淺／深畫面高對比與 GSAP 實時動畫。

import { STICKER_NAMES } from './sticker-names.mjs';

const named = (id, zh, en) => [zh, en, ...(STICKER_NAMES[id] || [en, en])];

export const STICKER_CATEGORIES = [
  ['arrows', '手繪箭頭與圈選', 'Arrows & Callouts'],
  ['cta', '創作者互動 CTA', 'Creator CTA'],
  ['hud', '攝影取景與膠片', 'Camera HUD & Film'],
  ['impact', '漫畫衝擊與情緒', 'Comic & Impact'],
  ['data', '數據與教學圖標', 'Data & Explainer'],
  ['collage', '紙張膠帶拼貼', 'Editorial Collage'],
  ['neon', '霓虹幾何科技', 'Neon & Tech'],
  ['lifestyle', '探店與生活標牌', 'Lifestyle & Travel'],
  ['react', '情緒反應與貼紙', 'Reactions & Emphasis'],
  ['filmfx', '電影裝飾與片頭', 'Cinema & Film'],
  ['ecom', '電商促銷與開箱', 'E-Commerce & Promo'],
  ['social', '社群通知與互動', 'Social & Live UI'],
  ['social-cta', '多平台追蹤 CTA（可改帳號）', 'Editable Social Follow CTA'],
].map(([id, zh, en]) => [id, ...named(id, zh, en)]);

export const GIF_CATEGORIES = [
  ['gif-burst', '動態能量爆發 GIF', 'Kinetic Burst GIFs'],
  ['gif-badge', '旋轉徽章標牌 GIF', 'Spinning Badge GIFs'],
  ['gif-hud', '賽博取景波形 GIF', 'Cyber HUD & Wave GIFs'],
  ['gif-arrow', '手繪引導焦點 GIF', 'Kinetic Pointer GIFs'],
  ['gif-promo', '電商社群動態 GIF', 'Promo & Social GIFs'],
  ['gif-vlog', '旅拍裝飾點綴 GIF', 'Vlog & Editorial GIFs'],
].map(([id, zh, en]) => [id, ...named(id, zh, en)]);

// Compact pure-vector SVG generator for 80 genuinely distinct animated creator stickers
function buildSvg(kind, accent = '#f97316', ink = '#ffffff', sec = '#fde047') {
  const s = `stroke="${accent}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  const w = `stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  switch (kind) {
    // 1. ARROWS & CALLOUTS (10)
    case 'stk-arr-curve': return `<svg viewBox="0 0 240 240"><path class="sk-draw" d="M40,180 Q70,55 186,78" ${s}/><path class="sk-pop" d="M162,54 L194,79 L166,104" ${s}/></svg>`;
    case 'stk-arr-loop': return `<svg viewBox="0 0 240 240"><path class="sk-draw" d="M36,164 C66,80 144,104 114,142 C88,172 114,56 196,66" ${s}/><path class="sk-pop" d="M174,46 L202,67 L176,90" ${s}/></svg>`;
    case 'stk-arr-circle': return `<svg viewBox="0 0 240 240"><path class="sk-draw" d="M126,38 C186,42 214,96 198,148 C182,198 92,212 50,174 C18,144 26,64 108,46 C158,36 202,68 206,112" ${s}/></svg>`;
    case 'stk-arr-dbl-line': return `<svg viewBox="0 0 240 240"><path class="sk-draw" d="M26,118 Q120,98 214,114" ${s} stroke-width="9"/><path class="sk-draw2" d="M36,144 Q126,128 206,142" stroke="${sec}" stroke-width="6" stroke-linecap="round" fill="none"/></svg>`;
    case 'stk-arr-star-ptr': return `<svg viewBox="0 0 240 240"><polygon class="sk-spin" points="120,24 142,88 210,88 156,128 176,194 120,154 64,194 84,128 30,88 98,88" fill="${accent}" fill-opacity=".22" stroke="${accent}" stroke-width="5"/><circle cx="120" cy="116" r="14" fill="${ink}"/></svg>`;
    case 'stk-arr-bracket': return `<svg viewBox="0 0 240 240"><path class="sk-draw" d="M68,42 L40,42 L40,198 L68,198" ${s} stroke-width="8"/><path class="sk-draw" d="M172,42 L200,42 L200,198 L172,198" ${s} stroke-width="8"/><line class="sk-pulse" x1="76" y1="120" x2="164" y2="120" stroke="${ink}" stroke-width="4" stroke-dasharray="8 8"/></svg>`;
    case 'stk-arr-dashed': return `<svg viewBox="0 0 240 240"><path class="sk-dash" d="M32,166 C82,166 96,76 192,76" stroke="${ink}" stroke-width="6" stroke-dasharray="14 10" stroke-linecap="round" fill="none"/><path class="sk-pop" d="M170,54 L200,76 L170,98" ${s}/></svg>`;
    case 'stk-arr-zigzag': return `<svg viewBox="0 0 240 240"><polyline class="sk-draw" points="24,142 60,96 96,142 132,96 168,142 214,96" ${s} stroke-width="8"/></svg>`;
    case 'stk-arr-target': return `<svg viewBox="0 0 240 240"><circle class="sk-pulse" cx="120" cy="120" r="82" ${s}/><circle cx="120" cy="120" r="48" stroke="${ink}" stroke-width="4" stroke-dasharray="10 8" fill="none"/><circle class="sk-pop" cx="120" cy="120" r="14" fill="${accent}"/></svg>`;
    case 'stk-arr-check': return `<svg viewBox="0 0 240 240"><circle class="sk-pop" cx="120" cy="120" r="76" fill="${accent}" fill-opacity=".22" stroke="${accent}" stroke-width="6"/><path class="sk-draw" d="M78,124 L108,154 L168,86" stroke="${ink}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;

    // 2. CREATOR CTA & BADGES (10)
    case 'stk-cta-subscribe': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="18" y="76" width="204" height="88" rx="44" fill="${accent}"/><polygon points="44,104 44,136 68,120" fill="${ink}"/><text x="142" y="129" text-anchor="middle" fill="${ink}" font-size="22" font-weight="900">SUBSCRIBE</text></svg>`;
    case 'stk-cta-follow': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="24" y="80" width="192" height="80" rx="18" fill="rgba(15,23,42,.82)" stroke="${accent}" stroke-width="4"/><text x="120" y="129" text-anchor="middle" fill="${ink}" font-size="28" font-weight="900">+ FOLLOW</text></svg>`;
    case 'stk-cta-heart': return `<svg viewBox="0 0 240 240"><path class="sk-pulse" d="M120,196 C120,196 36,142 36,86 C36,54 62,34 88,34 C106,34 116,46 120,56 C124,46 134,34 152,34 C178,34 204,54 204,86 C204,142 120,196 120,196 Z" fill="${accent}" stroke="${ink}" stroke-width="5"/></svg>`;
    case 'stk-cta-save': return `<svg viewBox="0 0 240 240"><path class="sk-pop" d="M64,34 L176,34 L176,204 L120,164 L64,204 Z" fill="${accent}" fill-opacity=".26" stroke="${accent}" stroke-width="7" stroke-linejoin="round"/><text x="120" y="112" text-anchor="middle" fill="${ink}" font-size="24" font-weight="900">SAVE</text></svg>`;
    case 'stk-cta-bell': return `<svg viewBox="0 0 240 240"><g class="sk-swing"><path d="M120,42 C84,42 64,70 64,108 L64,146 L44,168 L196,168 L176,146 L176,108 C176,70 156,42 120,42 Z" fill="${accent}" fill-opacity=".28" stroke="${accent}" stroke-width="6"/><circle cx="120" cy="188" r="14" fill="${ink}"/></g></svg>`;
    case 'stk-cta-share': return `<svg viewBox="0 0 240 240"><path class="sk-draw" d="M40,118 L198,46 L160,198 L116,140 Z" fill="${accent}" fill-opacity=".24" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/><line x1="198" y1="46" x2="116" y2="140" stroke="${accent}" stroke-width="5"/></svg>`;
    case 'stk-cta-swipe': return `<svg viewBox="0 0 240 240"><path class="sk-float" d="M66,154 L120,104 L174,154" ${w} stroke-width="9"/><path class="sk-float2" d="M66,112 L120,62 L174,112" ${s} stroke-width="9"/><text x="120" y="196" text-anchor="middle" fill="${ink}" font-size="20" font-weight="800" letter-spacing="3">SWIPE UP</text></svg>`;
    case 'stk-cta-bio': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="20" y="82" width="200" height="76" rx="38" fill="rgba(15,23,42,.82)" stroke="${ink}" stroke-width="4"/><circle cx="56" cy="120" r="12" fill="${accent}"/><text x="132" y="128" text-anchor="middle" fill="${ink}" font-size="22" font-weight="800">LINK IN BIO</text></svg>`;
    case 'stk-cta-comment': return `<svg viewBox="0 0 240 240"><path class="sk-pop" d="M36,52 L204,52 Q216,52 216,64 L216,154 Q216,166 204,166 L104,166 L58,202 L68,166 L36,166 Q24,166 24,154 L24,64 Q24,52 36,52 Z" fill="rgba(15,23,42,.84)" stroke="${accent}" stroke-width="5"/><circle cx="84" cy="110" r="9" fill="${ink}"/><circle cx="120" cy="110" r="9" fill="${accent}"/><circle cx="156" cy="110" r="9" fill="${ink}"/></svg>`;
    case 'stk-cta-new': return `<svg viewBox="0 0 240 240"><polygon class="sk-spin" points="120,26 142,58 182,48 180,88 214,108 188,138 200,176 162,182 146,216 120,190 94,216 78,182 40,176 52,138 26,108 60,88 58,48 98,58" fill="${accent}"/><text x="120" y="131" text-anchor="middle" fill="${ink}" font-size="36" font-weight="900">NEW</text></svg>`;

    // 3. CAMERA HUD & FILM OVERLAYS (10)
    case 'stk-hud-rec': return `<svg viewBox="0 0 240 240"><rect x="26" y="82" width="188" height="76" rx="14" fill="rgba(12,14,20,.78)" stroke="rgba(255,255,255,.35)" stroke-width="3"/><circle class="sk-blink" cx="68" cy="120" r="15" fill="#ef4444"/><text x="144" y="131" text-anchor="middle" fill="${ink}" font-size="34" font-family="monospace" font-weight="900">REC</text></svg>`;
    case 'stk-hud-tc': return `<svg viewBox="0 0 240 240"><rect x="16" y="86" width="208" height="68" rx="10" fill="rgba(10,12,18,.82)" stroke="${accent}" stroke-width="3"/><text class="sk-pulse" x="120" y="130" text-anchor="middle" fill="${ink}" font-size="28" font-family="monospace" font-weight="800">00:01:24:18</text></svg>`;
    case 'stk-hud-film': return `<svg viewBox="0 0 240 240"><rect x="24" y="34" width="192" height="172" rx="8" stroke="${ink}" stroke-width="5" fill="none"/>${[48,86,124,162].map(y=>`<rect x="34" y="${y}" width="18" height="22" rx="3" fill="${accent}"/><rect x="188" y="${y}" width="18" height="22" rx="3" fill="${accent}"/>`).join('')}<text x="120" y="130" text-anchor="middle" fill="${ink}" font-size="22" font-family="monospace" font-weight="800">16MM KODAK</text></svg>`;
    case 'stk-hud-cross': return `<svg viewBox="0 0 240 240"><path d="M36,74 L36,36 L74,36 M166,36 L204,36 L204,74 M204,166 L204,204 L166,204 M74,204 L36,204 L36,166" ${s} stroke-width="6"/><line x1="120" y1="84" x2="120" y2="156" ${w} stroke-width="3"/><line x1="84" y1="120" x2="156" y2="120" ${w} stroke-width="3"/><circle class="sk-pulse" cx="120" cy="120" r="24" ${s} stroke-width="3"/></svg>`;
    case 'stk-hud-batt': return `<svg viewBox="0 0 240 240"><rect x="28" y="82" width="166" height="76" rx="12" ${w} stroke-width="5"/><rect x="198" y="102" width="14" height="36" rx="4" fill="${ink}"/><rect class="sk-pulse" x="42" y="96" width="38" height="48" rx="4" fill="${accent}"/><rect x="88" y="96" width="38" height="48" rx="4" fill="${accent}"/><rect x="134" y="96" width="38" height="48" rx="4" fill="${accent}" fill-opacity=".4"/></svg>`;
    case 'stk-hud-wave': return `<svg viewBox="0 0 240 240">${[44,68,92,116,140,164,188].map((x,i)=>{const h=[44,96,132,74,142,88,52][i];return `<rect class="sk-bar" x="${x}" y="${120-h/2}" width="14" height="${h}" rx="7" fill="${i%2?accent:ink}"/>`;}).join('')}</svg>`;
    case 'stk-hud-clap': return `<svg viewBox="0 0 240 240"><rect x="34" y="86" width="172" height="114" rx="10" fill="rgba(15,23,42,.86)" stroke="${ink}" stroke-width="5"/><g class="sk-swing"><rect x="34" y="48" width="172" height="34" rx="6" fill="${accent}" stroke="${ink}" stroke-width="4"/><line x1="72" y1="48" x2="54" y2="82" stroke="#111" stroke-width="10"/><line x1="120" y1="48" x2="102" y2="82" stroke="#111" stroke-width="10"/><line x1="168" y1="48" x2="150" y2="82" stroke="#111" stroke-width="10"/></g><text x="120" y="154" text-anchor="middle" fill="${ink}" font-size="24" font-family="monospace" font-weight="800">TAKE 01</text></svg>`;
    case 'stk-hud-focus': return `<svg viewBox="0 0 240 240"><circle class="sk-spin" cx="120" cy="120" r="78" stroke="${accent}" stroke-width="4" stroke-dasharray="22 14" fill="none"/><rect class="sk-pulse" x="78" y="78" width="84" height="84" rx="8" stroke="${ink}" stroke-width="4" fill="none"/><text x="120" y="128" text-anchor="middle" fill="${accent}" font-size="22" font-family="monospace" font-weight="900">AF-C</text></svg>`;
    case 'stk-hud-expo': return `<svg viewBox="0 0 240 240"><rect x="20" y="84" width="200" height="72" rx="12" fill="rgba(10,12,18,.82)" stroke="rgba(255,255,255,.3)" stroke-width="3"/><text x="120" y="114" text-anchor="middle" fill="${ink}" font-size="18" font-family="monospace">ISO 800 · f/1.8</text><line x1="42" y1="136" x2="198" y2="136" stroke="rgba(255,255,255,.4)" stroke-width="3"/><polygon class="sk-float" points="120,126 112,140 128,140" fill="${accent}"/></svg>`;
    case 'stk-hud-4k': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="34" y="64" width="172" height="112" rx="18" fill="rgba(10,12,18,.84)" stroke="${accent}" stroke-width="6"/><text x="120" y="128" text-anchor="middle" fill="${ink}" font-size="52" font-family="monospace" font-weight="900">4K</text><text x="120" y="158" text-anchor="middle" fill="${accent}" font-size="18" font-family="monospace" font-weight="700">60 FPS RAW</text></svg>`;

    // 4. COMIC & IMPACT (10)
    case 'stk-imp-speed': return `<svg viewBox="0 0 240 240">${Array.from({length:16},(_,i)=>{const a=i*Math.PI/8;return `<line class="sk-pulse" x1="${120+Math.cos(a)*56}" y1="${120+Math.sin(a)*56}" x2="${120+Math.cos(a)*108}" y2="${120+Math.sin(a)*108}" stroke="${i%2?accent:ink}" stroke-width="${i%2?6:3}" stroke-linecap="round"/>`;}).join('')}</svg>`;
    case 'stk-imp-burst': return `<svg viewBox="0 0 240 240"><polygon class="sk-pop" points="120,20 144,74 204,54 176,108 224,142 164,158 176,214 120,180 64,214 76,158 16,142 64,108 36,54 96,74" fill="${accent}" stroke="${ink}" stroke-width="5"/><text x="120" y="132" text-anchor="middle" fill="${ink}" font-size="30" font-weight="900">BOOM!</text></svg>`;
    case 'stk-imp-bolt': return `<svg viewBox="0 0 240 240"><polygon class="sk-pop" points="138,22 58,132 114,132 96,218 184,104 126,104" fill="${sec}" stroke="${accent}" stroke-width="6" stroke-linejoin="round"/></svg>`;
    case 'stk-imp-spark': return `<svg viewBox="0 0 240 240"><path class="sk-pulse" d="M120,28 Q126,114 212,120 Q126,126 120,212 Q114,126 28,120 Q114,114 120,28 Z" fill="${sec}"/><path class="sk-pop" d="M56,40 Q58,64 82,66 Q58,68 56,92 Q54,68 30,66 Q54,64 56,40 Z" fill="${accent}"/><path class="sk-pop" d="M188,154 Q190,174 210,176 Q190,178 188,198 Q186,178 166,176 Q186,174 188,154 Z" fill="${ink}"/></svg>`;
    case 'stk-imp-qmark': return `<svg viewBox="0 0 240 240"><g class="sk-swing"><path d="M84,84 C84,54 156,50 156,88 C156,118 120,118 120,148" stroke="${accent}" stroke-width="18" stroke-linecap="round" fill="none"/><circle cx="120" cy="184" r="12" fill="${ink}"/></g></svg>`;
    case 'stk-imp-exclam': return `<svg viewBox="0 0 240 240">${[-44,0,44].map((dx,i)=>`<g class="sk-pop"><line x1="${120+dx}" y1="42" x2="${120+dx}" y2="148" stroke="${i===1?accent:ink}" stroke-width="16" stroke-linecap="round"/><circle cx="${120+dx}" cy="184" r="11" fill="${i===1?sec:accent}"/></g>`).join('')}</svg>`;
    case 'stk-imp-ripple': return `<svg viewBox="0 0 240 240"><circle class="sk-pulse" cx="120" cy="120" r="32" ${s} stroke-width="7"/><circle class="sk-pulse2" cx="120" cy="120" r="64" ${w} stroke-width="5"/><circle class="sk-pulse3" cx="120" cy="120" r="96" ${s} stroke-width="3" opacity=".7"/></svg>`;
    case 'stk-imp-swoosh': return `<svg viewBox="0 0 240 240"><path class="sk-draw" d="M26,156 Q116,44 214,88" stroke="${accent}" stroke-width="12" stroke-linecap="round" fill="none"/><path class="sk-draw2" d="M44,184 Q126,86 206,120" stroke="${ink}" stroke-width="6" stroke-linecap="round" fill="none"/></svg>`;
    case 'stk-imp-crown': return `<svg viewBox="0 0 240 240"><polygon class="sk-float" points="34,174 52,72 96,122 120,56 144,122 188,72 206,174" fill="${sec}" stroke="${accent}" stroke-width="6" stroke-linejoin="round"/><rect x="34" y="174" width="172" height="18" rx="6" fill="${accent}"/></svg>`;
    case 'stk-imp-confetti': return `<svg viewBox="0 0 240 240"><g class="sk-float"><rect x="44" y="54" width="22" height="12" rx="3" fill="${accent}" transform="rotate(-24 55 60)"/><circle cx="120" cy="48" r="10" fill="${sec}"/><rect x="170" y="64" width="24" height="12" rx="3" fill="#38bdf8" transform="rotate(32 182 70)"/><polygon points="62,154 78,132 94,158" fill="#f472b6"/><rect x="148" y="156" width="22" height="12" rx="3" fill="${ink}" transform="rotate(-18 159 162)"/><circle cx="118" cy="122" r="12" fill="${accent}"/></g></svg>`;

    // 5. DATA & EXPLAINER (10)
    case 'stk-dat-growth': return `<svg viewBox="0 0 240 240"><polyline class="sk-draw" points="32,184 86,142 126,158 196,62" ${s} stroke-width="9"/><polygon class="sk-pop" points="168,58 204,54 200,90" fill="${accent}"/><line x1="28" y1="196" x2="212" y2="196" ${w} stroke-width="4"/></svg>`;
    case 'stk-dat-bar': return `<svg viewBox="0 0 240 240"><rect x="24" y="96" width="192" height="48" rx="24" fill="rgba(15,23,42,.82)" stroke="${ink}" stroke-width="4"/><rect class="sk-draw" x="32" y="104" width="146" height="32" rx="16" fill="${accent}"/><text x="120" y="82" text-anchor="middle" fill="${ink}" font-size="24" font-family="monospace" font-weight="900">85%</text></svg>`;
    case 'stk-dat-ring': return `<svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="76" stroke="rgba(255,255,255,.22)" stroke-width="16" fill="none"/><circle class="sk-draw" cx="120" cy="120" r="76" stroke="${accent}" stroke-width="16" stroke-dasharray="360 120" stroke-linecap="round" fill="none" transform="rotate(-90 120 120)"/><text x="120" y="132" text-anchor="middle" fill="${ink}" font-size="40" font-weight="900">92%</text></svg>`;
    case 'stk-dat-vs': return `<svg viewBox="0 0 240 240"><polygon class="sk-pop" points="120,24 206,120 120,216 34,120" fill="${accent}" stroke="${ink}" stroke-width="6"/><text x="120" y="136" text-anchor="middle" fill="${ink}" font-size="48" font-weight="900">VS</text></svg>`;
    case 'stk-dat-steps': return `<svg viewBox="0 0 240 240">${[56,120,184].map((x,i)=>`<circle class="sk-pop" cx="${x}" cy="120" r="26" fill="${i===0?accent:'rgba(15,23,42,.85)'}" stroke="${accent}" stroke-width="4"/><text x="${x}" y="129" text-anchor="middle" fill="${ink}" font-size="26" font-weight="900">${i+1}</text>`).join('')}</svg>`;
    case 'stk-dat-stars': return `<svg viewBox="0 0 240 240">${[40,80,120,160,200].map(x=>`<polygon class="sk-pop" points="${x},94 ${x+6},110 ${x+22},110 ${x+9},120 ${x+14},136 ${x},126 ${x-14},136 ${x-9},120 ${x-22},110 ${x-6},110" fill="${sec}"/>`).join('')}<text x="120" y="176" text-anchor="middle" fill="${ink}" font-size="24" font-weight="900">5.0 / 5.0</text></svg>`;
    case 'stk-dat-timer': return `<svg viewBox="0 0 240 240"><circle cx="120" cy="128" r="72" fill="rgba(15,23,42,.82)" stroke="${ink}" stroke-width="6"/><rect x="102" y="34" width="36" height="14" rx="5" fill="${accent}"/><line class="sk-spin" x1="120" y1="128" x2="120" y2="76" stroke="${accent}" stroke-width="7" stroke-linecap="round"/><circle cx="120" cy="128" r="8" fill="${ink}"/></svg>`;
    case 'stk-dat-list': return `<svg viewBox="0 0 240 240"><rect x="36" y="36" width="168" height="168" rx="18" fill="rgba(15,23,42,.82)" stroke="${accent}" stroke-width="4"/>${[78,120,162].map(y=>`<path class="sk-draw" d="M58,${y} L68,${y+10} L84,${y-8}" stroke="${accent}" stroke-width="6" stroke-linecap="round" fill="none"/><line x1="100" y1="${y}" x2="180" y2="${y}" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`).join('')}</svg>`;
    case 'stk-dat-pin': return `<svg viewBox="0 0 240 240"><path class="sk-float" d="M120,28 C78,28 48,60 48,100 C48,154 120,212 120,212 C120,212 192,154 192,100 C192,60 162,28 120,28 Z" fill="${accent}" stroke="${ink}" stroke-width="5"/><circle cx="120" cy="98" r="24" fill="${ink}"/></svg>`;
    case 'stk-dat-quote': return `<svg viewBox="0 0 240 240"><text class="sk-pop" x="68" y="168" text-anchor="middle" fill="${accent}" font-size="160" font-family="Georgia,serif" font-weight="900">“</text><text class="sk-pop" x="172" y="210" text-anchor="middle" fill="${ink}" font-size="160" font-family="Georgia,serif" font-weight="900">”</text></svg>`;

    // 6. EDITORIAL COLLAGE & TAPE (10)
    case 'stk-col-tape': return `<svg viewBox="0 0 240 240"><g class="sk-pop" transform="rotate(-10 120 120)"><rect x="24" y="88" width="192" height="64" fill="#fde68a" fill-opacity=".88" stroke="#d97706" stroke-width="3" stroke-dasharray="10 6"/><text x="120" y="128" text-anchor="middle" fill="#451a03" font-size="22" font-family="monospace" font-weight="900">NOTE · 01</text></g></svg>`;
    case 'stk-col-polaroid': return `<svg viewBox="0 0 240 240"><g class="sk-float" transform="rotate(-5 120 120)"><rect x="44" y="28" width="152" height="184" rx="6" fill="#fafaf9" stroke="rgba(0,0,0,.2)" stroke-width="3"/><rect x="58" y="42" width="124" height="120" fill="${accent}" fill-opacity=".28" stroke="${accent}" stroke-width="3"/><text x="120" y="194" text-anchor="middle" fill="#1c1917" font-size="18" font-family="monospace" font-weight="700">MEMORIES</text></g></svg>`;
    case 'stk-col-stamp': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="34" y="44" width="172" height="152" rx="10" fill="rgba(255,255,255,.1)" stroke="${ink}" stroke-width="7" stroke-dasharray="12 10"/><text x="120" y="114" text-anchor="middle" fill="${accent}" font-size="28" font-weight="900">EDITION</text><text x="120" y="148" text-anchor="middle" fill="${ink}" font-size="24" font-family="monospace">2026</text></svg>`;
    case 'stk-col-ticket': return `<svg viewBox="0 0 240 240"><g class="sk-float" transform="rotate(-6 120 120)"><rect x="22" y="72" width="196" height="96" rx="12" fill="${accent}" stroke="${ink}" stroke-width="4"/><line x1="164" y1="74" x2="164" y2="166" stroke="${ink}" stroke-width="3" stroke-dasharray="6 6"/><text x="94" y="114" text-anchor="middle" fill="${ink}" font-size="22" font-weight="900">ADMIT ONE</text><text x="94" y="142" text-anchor="middle" fill="${sec}" font-size="16" font-family="monospace">NO. 0882</text></g></svg>`;
    case 'stk-col-tag': return `<svg viewBox="0 0 240 240"><g class="sk-swing"><polygon points="50,74 166,74 206,120 166,166 50,166" fill="rgba(15,23,42,.86)" stroke="${accent}" stroke-width="6"/><circle cx="174" cy="120" r="10" fill="${accent}"/><text x="108" y="128" text-anchor="middle" fill="${ink}" font-size="26" font-weight="900">PICK</text></g></svg>`;
    case 'stk-col-barcode': return `<svg viewBox="0 0 240 240"><rect x="24" y="72" width="192" height="96" rx="8" fill="#ffffff"/>${[38,48,54,66,74,88,96,104,118,128,136,150,158,172,182,194].map((x,i)=>`<rect x="${x}" y="86" width="${i%3===0?6:3}" height="52" fill="#111827"/>`).join('')}<text x="120" y="158" text-anchor="middle" fill="#111827" font-size="14" font-family="monospace" font-weight="700">ALTER · 2026</text></svg>`;
    case 'stk-col-halftone': return `<svg viewBox="0 0 240 240">${[48,84,120,156,192].flatMap((x,i)=>[48,84,120,156,192].map((y,j)=>`<circle class="sk-pulse" cx="${x}" cy="${y}" r="${Math.max(4,14-Math.abs(i-2)*3-Math.abs(j-2)*3)}" fill="${(i+j)%2?accent:ink}" opacity=".88"/>`)).join('')}</svg>`;
    case 'stk-col-torn': return `<svg viewBox="0 0 240 240"><polygon class="sk-pop" points="22,82 54,74 88,84 124,72 162,84 198,74 218,82 218,162 184,154 148,166 112,156 72,166 22,158" fill="#fef3c7"/><text x="120" y="130" text-anchor="middle" fill="#1c1917" font-size="26" font-weight="900">STORY NOTE</text></svg>`;
    case 'stk-col-grid': return `<svg viewBox="0 0 240 240"><rect x="34" y="34" width="172" height="172" rx="10" fill="rgba(15,23,42,.6)" stroke="${accent}" stroke-width="4"/>${[68,102,136,170].map(v=>`<line x1="34" y1="${v}" x2="206" y2="${v}" stroke="rgba(255,255,255,.22)" stroke-width="2"/><line x1="${v}" y1="34" x2="${v}" y2="206" stroke="rgba(255,255,255,.22)" stroke-width="2"/>`).join('')}</svg>`;
    case 'stk-col-clip': return `<svg viewBox="0 0 240 240"><path class="sk-draw" d="M84,174 L84,74 C84,48 156,48 156,74 L156,162 C156,184 104,184 104,162 L104,88 C104,74 136,74 136,88 L136,148" stroke="${ink}" stroke-width="9" stroke-linecap="round" fill="none"/></svg>`;

    // 7. NEON & TECH GEOMETRY (10)
    case 'stk-neo-brackets': return `<svg viewBox="0 0 240 240"><path class="sk-pulse" d="M28,90 L28,36 L82,36 M158,36 L212,36 L212,90 M212,150 L212,204 L158,204 M82,204 L28,204 L28,150" stroke="#22d3ee" stroke-width="7" fill="none" filter="drop-shadow(0 0 10px #22d3ee)"/></svg>`;
    case 'stk-neo-ring': return `<svg viewBox="0 0 240 240"><circle class="sk-spin" cx="120" cy="120" r="80" stroke="#a855f7" stroke-width="7" stroke-dasharray="140 40 30 30" fill="none" filter="drop-shadow(0 0 12px #a855f7)"/><circle cx="120" cy="120" r="56" stroke="#22d3ee" stroke-width="3" fill="none"/></svg>`;
    case 'stk-neo-cube': return `<svg viewBox="0 0 240 240"><g class="sk-float" stroke="#22d3ee" stroke-width="5" fill="none"><polygon points="120,34 194,76 194,164 120,206 46,164 46,76"/><polyline points="46,76 120,118 194,76"/><line x1="120" y1="118" x2="120" y2="206"/></g></svg>`;
    case 'stk-neo-scan': return `<svg viewBox="0 0 240 240"><rect x="34" y="42" width="172" height="156" rx="12" stroke="rgba(34,211,238,.45)" stroke-width="3" fill="none"/><line class="sk-float" x1="34" y1="120" x2="206" y2="120" stroke="#22d3ee" stroke-width="6" filter="drop-shadow(0 0 12px #22d3ee)"/></svg>`;
    case 'stk-neo-eq': return `<svg viewBox="0 0 240 240">${[34,58,82,106,130,154,178,202].map((x,i)=>{const h=[40,86,120,64,140,94,116,52][i];return `<rect class="sk-bar" x="${x-6}" y="${188-h}" width="12" height="${h}" rx="6" fill="${i%2?'#22d3ee':'#f472b6'}"/>`;}).join('')}</svg>`;
    case 'stk-neo-underline': return `<svg viewBox="0 0 240 240"><line class="sk-draw" x1="24" y1="120" x2="216" y2="120" stroke="#f472b6" stroke-width="10" stroke-linecap="round" filter="drop-shadow(0 0 14px #f472b6)"/></svg>`;
    case 'stk-neo-orbit': return `<svg viewBox="0 0 240 240"><ellipse class="sk-spin" cx="120" cy="120" rx="92" ry="38" stroke="#38bdf8" stroke-width="5" fill="none" transform="rotate(-24 120 120)"/><ellipse cx="120" cy="120" rx="92" ry="38" stroke="#f472b6" stroke-width="4" fill="none" transform="rotate(24 120 120)"/><circle cx="120" cy="120" r="14" fill="#ffffff"/></svg>`;
    case 'stk-neo-radar': return `<svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="82" stroke="#10b981" stroke-width="4" fill="rgba(16,185,129,.12)"/><circle cx="120" cy="120" r="46" stroke="#10b981" stroke-width="3" fill="none"/><line class="sk-spin" x1="120" y1="120" x2="120" y2="38" stroke="#34d399" stroke-width="6" stroke-linecap="round"/></svg>`;
    case 'stk-neo-sun': return `<svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="76" fill="url(#sg)"/><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs>${[126,144,160,174].map((y,i)=>`<rect x="40" y="${y}" width="160" height="${4+i*2}" fill="#0b0d13"/>`).join('')}</svg>`;
    case 'stk-neo-ai': return `<svg viewBox="0 0 240 240"><rect class="sk-pulse" x="40" y="64" width="160" height="112" rx="22" fill="rgba(15,23,42,.86)" stroke="#818cf8" stroke-width="5"/><text x="120" y="136" text-anchor="middle" fill="#ffffff" font-size="48" font-family="monospace" font-weight="900">AI</text></svg>`;

    // 8. LIFESTYLE, FOOD & TRAVEL TAGS (10)
    case 'stk-life-top': return `<svg viewBox="0 0 240 240"><circle class="sk-pop" cx="120" cy="120" r="78" fill="${accent}" stroke="${ink}" stroke-width="5"/><text x="120" y="108" text-anchor="middle" fill="${sec}" font-size="22" font-weight="900">BEST</text><text x="120" y="146" text-anchor="middle" fill="${ink}" font-size="38" font-weight="900">TOP 1</text></svg>`;
    case 'stk-life-map': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="22" y="80" width="196" height="80" rx="40" fill="rgba(15,23,42,.84)" stroke="${accent}" stroke-width="4"/><circle cx="62" cy="120" r="14" fill="${accent}"/><text x="136" y="128" text-anchor="middle" fill="${ink}" font-size="24" font-weight="800">TOKYO</text></svg>`;
    case 'stk-life-open': return `<svg viewBox="0 0 240 240"><g class="sk-swing"><line x1="80" y1="40" x2="120" y2="74" ${w} stroke-width="4"/><line x1="160" y1="40" x2="120" y2="74" ${w} stroke-width="4"/><rect x="34" y="74" width="172" height="94" rx="14" fill="rgba(15,23,42,.86)" stroke="${accent}" stroke-width="5"/><text x="120" y="132" text-anchor="middle" fill="${ink}" font-size="36" font-weight="900">OPEN</text></g></svg>`;
    case 'stk-life-sale': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="24" y="76" width="192" height="88" rx="14" fill="#ef4444" stroke="${ink}" stroke-width="5"/><text x="120" y="132" text-anchor="middle" fill="${ink}" font-size="38" font-weight="900">-50% OFF</text></svg>`;
    case 'stk-life-board': return `<svg viewBox="0 0 240 240"><rect class="sk-float" x="20" y="64" width="200" height="112" rx="14" fill="#fafaf9" stroke="${accent}" stroke-width="4"/><text x="66" y="114" text-anchor="middle" fill="#111827" font-size="28" font-weight="900">HKG</text><text x="120" y="114" text-anchor="middle" fill="${accent}" font-size="24" font-weight="900">→</text><text x="174" y="114" text-anchor="middle" fill="#111827" font-size="28" font-weight="900">NRT</text><line x1="36" y1="136" x2="204" y2="136" stroke="#d1d5db" stroke-width="2"/><text x="120" y="158" text-anchor="middle" fill="#6b7280" font-size="14" font-family="monospace">BOARDING PASS</text></svg>`;
    case 'stk-life-coffee': return `<svg viewBox="0 0 240 240"><path class="sk-float" d="M88,52 Q98,70 88,88 M120,44 Q130,66 120,88 M152,52 Q162,70 152,88" stroke="${sec}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M56,104 L172,104 L162,174 Q158,194 114,194 Q70,194 66,174 Z" fill="rgba(15,23,42,.82)" stroke="${ink}" stroke-width="6"/><path d="M170,118 Q202,118 202,142 Q202,164 166,164" ${w} stroke-width="6"/></svg>`;
    case 'stk-life-sun': return `<svg viewBox="0 0 240 240"><circle class="sk-pulse" cx="120" cy="120" r="42" fill="${sec}"/>${Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return `<line class="sk-spin" x1="${120+Math.cos(a)*58}" y1="${120+Math.sin(a)*58}" x2="${120+Math.cos(a)*86}" y2="${120+Math.sin(a)*86}" stroke="${accent}" stroke-width="8" stroke-linecap="round"/>`;}).join('')}</svg>`;
    case 'stk-life-day': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="44" y="42" width="152" height="156" rx="18" fill="rgba(15,23,42,.86)" stroke="${ink}" stroke-width="5"/><rect x="44" y="42" width="152" height="44" rx="14" fill="${accent}"/><text x="120" y="72" text-anchor="middle" fill="${ink}" font-size="20" font-weight="900">DAY</text><text x="120" y="156" text-anchor="middle" fill="${ink}" font-size="64" font-weight="900">01</text></svg>`;
    case 'stk-life-chap': return `<svg viewBox="0 0 240 240"><line class="sk-draw" x1="24" y1="120" x2="78" y2="120" ${s} stroke-width="5"/><line class="sk-draw" x1="162" y1="120" x2="216" y2="120" ${s} stroke-width="5"/><polygon class="sk-pop" points="120,88 152,120 120,152 88,120" fill="${accent}" stroke="${ink}" stroke-width="4"/></svg>`;
    case 'stk-life-must': return `<svg viewBox="0 0 240 240"><circle class="sk-pulse" cx="120" cy="120" r="64" ${s} stroke-width="7"/><text x="120" y="130" text-anchor="middle" fill="${ink}" font-size="28" font-weight="900">MUST</text></svg>`;

    // 9. REACTIONS & EMPHASIS (10)
    case 'stk-rea-mindblown': return `<svg viewBox="0 0 240 240"><circle class="sk-pulse" cx="120" cy="126" r="68" fill="${accent}" fill-opacity=".22" stroke="${accent}" stroke-width="6"/><path class="sk-draw" d="M64,86 L40,48 M120,56 L120,24 M176,86 L200,48" stroke="${sec}" stroke-width="8" stroke-linecap="round"/><text x="120" y="140" text-anchor="middle" fill="${ink}" font-size="30" font-weight="900">MIND BLOWN</text></svg>`;
    case 'stk-rea-100': return `<svg viewBox="0 0 240 240"><g class="sk-pop"><text x="120" y="128" text-anchor="middle" fill="${accent}" font-size="74" font-weight="900" font-style="italic">100</text><path class="sk-draw" d="M44,148 Q120,136 196,146" stroke="${ink}" stroke-width="9" stroke-linecap="round" fill="none"/><path class="sk-draw2" d="M56,168 Q124,158 184,166" stroke="${sec}" stroke-width="7" stroke-linecap="round" fill="none"/></g></svg>`;
    case 'stk-rea-omg': return `<svg viewBox="0 0 240 240"><polygon class="sk-pop" points="120,28 152,58 198,48 188,92 222,120 188,148 198,192 152,182 120,212 88,182 42,192 52,148 18,120 52,92 42,48 88,58" fill="${accent}" stroke="${ink}" stroke-width="5"/><text x="120" y="136" text-anchor="middle" fill="${ink}" font-size="44" font-weight="900">OMG!</text></svg>`;
    case 'stk-rea-wow': return `<svg viewBox="0 0 240 240"><rect class="sk-swing" x="24" y="72" width="192" height="96" rx="48" fill="rgba(15,23,42,.86)" stroke="${sec}" stroke-width="6"/><text x="120" y="136" text-anchor="middle" fill="${sec}" font-size="48" font-weight="900" letter-spacing="4">WOW</text></svg>`;
    case 'stk-rea-yes': return `<svg viewBox="0 0 240 240"><circle class="sk-pop" cx="120" cy="120" r="80" fill="#16a34a" stroke="${ink}" stroke-width="6"/><text x="120" y="136" text-anchor="middle" fill="${ink}" font-size="46" font-weight="900">YES!</text></svg>`;
    case 'stk-rea-no': return `<svg viewBox="0 0 240 240"><circle class="sk-pop" cx="120" cy="120" r="78" fill="rgba(220,38,38,.25)" stroke="#ef4444" stroke-width="10"/><line class="sk-draw" x1="66" y1="66" x2="174" y2="174" stroke="#ef4444" stroke-width="12" stroke-linecap="round"/><text x="120" y="132" text-anchor="middle" fill="${ink}" font-size="38" font-weight="900">NOPE</text></svg>`;
    case 'stk-rea-wait': return `<svg viewBox="0 0 240 240"><rect class="sk-pulse" x="22" y="76" width="196" height="88" rx="16" fill="${accent}" stroke="${ink}" stroke-width="5"/><text x="120" y="132" text-anchor="middle" fill="${ink}" font-size="38" font-weight="900" letter-spacing="3">WAIT…</text></svg>`;
    case 'stk-rea-shh': return `<svg viewBox="0 0 240 240"><path class="sk-float" d="M36,64 L204,64 Q216,64 216,76 L216,156 Q216,168 204,168 L138,168 L120,198 L102,168 L36,168 Q24,168 24,156 L24,76 Q24,64 36,64 Z" fill="rgba(15,23,42,.88)" stroke="${accent}" stroke-width="5"/><text x="120" y="130" text-anchor="middle" fill="${sec}" font-size="36" font-weight="900">SECRET</text></svg>`;
    case 'stk-rea-idea': return `<svg viewBox="0 0 240 240"><circle class="sk-pulse" cx="120" cy="102" r="54" fill="${sec}" fill-opacity=".28" stroke="${sec}" stroke-width="6"/><rect x="96" y="160" width="48" height="28" rx="8" fill="${ink}"/><path class="sk-draw" d="M120,24 L120,38 M44,102 L58,102 M182,102 L196,102 M66,48 L76,58 M174,48 L164,58" stroke="${accent}" stroke-width="7" stroke-linecap="round"/></svg>`;
    case 'stk-rea-clap': return `<svg viewBox="0 0 240 240"><polygon class="sk-spin" points="120,28 138,88 200,88 150,126 168,186 120,148 72,186 90,126 40,88 102,88" fill="none" stroke="${sec}" stroke-width="5"/><text x="120" y="130" text-anchor="middle" fill="${ink}" font-size="30" font-weight="900">BRAVO</text></svg>`;

    // 10. CINEMA & FILM (10)
    case 'stk-flm-reel': return `<svg viewBox="0 0 240 240"><g class="sk-spin"><circle cx="120" cy="120" r="82" fill="rgba(15,23,42,.82)" stroke="${ink}" stroke-width="6"/><circle cx="120" cy="120" r="18" fill="${accent}"/>${[0,60,120,180,240,300].map(a=>{const r=a*Math.PI/180;return `<circle cx="${120+Math.cos(r)*48}" cy="${120+Math.sin(r)*48}" r="14" fill="none" stroke="${accent}" stroke-width="4"/>`;}).join('')}</g></svg>`;
    case 'stk-flm-sprocket': return `<svg viewBox="0 0 240 240"><rect x="18" y="44" width="204" height="152" rx="8" fill="rgba(12,14,20,.8)" stroke="${accent}" stroke-width="4"/>${[34,74,114,154,194].map(x=>`<rect x="${x}" y="54" width="16" height="12" rx="2" fill="${ink}"/><rect x="${x}" y="174" width="16" height="12" rx="2" fill="${ink}"/>`).join('')}<text x="120" y="130" text-anchor="middle" fill="${sec}" font-size="24" font-family="monospace" font-weight="900">35MM PRO</text></svg>`;
    case 'stk-flm-countdown': return `<svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="82" fill="rgba(15,23,42,.75)" stroke="${ink}" stroke-width="5"/><circle class="sk-spin" cx="120" cy="120" r="64" stroke="${accent}" stroke-width="4" stroke-dasharray="140 60" fill="none"/><line x1="120" y1="24" x2="120" y2="216" stroke="rgba(255,255,255,.35)" stroke-width="2"/><line x1="24" y1="120" x2="216" y2="120" stroke="rgba(255,255,255,.35)" stroke-width="2"/><text x="120" y="144" text-anchor="middle" fill="${ink}" font-size="72" font-family="monospace" font-weight="900">3</text></svg>`;
    case 'stk-flm-slate': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="26" y="48" width="188" height="144" rx="12" fill="rgba(15,23,42,.88)" stroke="${ink}" stroke-width="4"/><line x1="26" y1="92" x2="214" y2="92" stroke="${accent}" stroke-width="4"/><text x="120" y="78" text-anchor="middle" fill="${sec}" font-size="20" font-family="monospace" font-weight="900">SCENE 04 · ROLL A</text><text x="120" y="146" text-anchor="middle" fill="${ink}" font-size="34" font-weight="900">ACTION</text></svg>`;
    case 'stk-flm-lens': return `<svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="82" fill="rgba(10,12,20,.82)" stroke="${ink}" stroke-width="5"/><circle class="sk-spin" cx="120" cy="120" r="62" stroke="${accent}" stroke-width="6" stroke-dasharray="28 16" fill="none"/><circle class="sk-pulse" cx="120" cy="120" r="34" fill="${accent}" fill-opacity=".28" stroke="${sec}" stroke-width="4"/><text x="120" y="128" text-anchor="middle" fill="${ink}" font-size="20" font-family="monospace" font-weight="900">f/1.4</text></svg>`;
    case 'stk-flm-award': return `<svg viewBox="0 0 240 240"><path class="sk-draw" d="M68,184 C32,148 34,82 78,52 M172,184 C208,148 206,82 162,52" stroke="${sec}" stroke-width="9" stroke-linecap="round" fill="none"/><text x="120" y="114" text-anchor="middle" fill="${sec}" font-size="20" font-weight="900">OFFICIAL</text><text x="120" y="146" text-anchor="middle" fill="${ink}" font-size="24" font-weight="900">SELECTION</text></svg>`;
    case 'stk-flm-director': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="20" y="76" width="200" height="88" rx="10" fill="rgba(15,23,42,.86)" stroke="${accent}" stroke-width="5"/><text x="120" y="112" text-anchor="middle" fill="${accent}" font-size="16" font-family="monospace" font-weight="800" letter-spacing="3">DIRECTED BY</text><text x="120" y="146" text-anchor="middle" fill="${ink}" font-size="28" font-weight="900">CREATOR</text></svg>`;
    case 'stk-flm-scene': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="28" y="68" width="184" height="104" rx="14" fill="none" stroke="${ink}" stroke-width="5"/><rect x="28" y="68" width="184" height="34" rx="10" fill="${accent}"/><text x="120" y="92" text-anchor="middle" fill="${ink}" font-size="18" font-family="monospace" font-weight="900">CHAPTER</text><text x="120" y="150" text-anchor="middle" fill="${ink}" font-size="42" font-weight="900">ACT II</text></svg>`;
    case 'stk-flm-vignette': return `<svg viewBox="0 0 240 240"><rect class="sk-pulse" x="24" y="42" width="192" height="156" rx="16" fill="none" stroke="${ink}" stroke-width="4" stroke-dasharray="14 10"/><text x="120" y="128" text-anchor="middle" fill="${sec}" font-size="24" font-family="monospace" font-weight="900">2.39:1 SCOPE</text></svg>`;
    case 'stk-flm-hdr': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="34" y="68" width="172" height="104" rx="18" fill="rgba(10,12,20,.88)" stroke="${sec}" stroke-width="6"/><text x="120" y="132" text-anchor="middle" fill="${sec}" font-size="50" font-family="monospace" font-weight="900">HDR10</text></svg>`;

    // 11. E-COMMERCE & PROMO (10)
    case 'stk-eco-hot': return `<svg viewBox="0 0 240 240"><polygon class="sk-pop" points="120,24 148,66 198,64 176,108 214,144 166,158 164,208 120,180 76,208 74,158 26,144 64,108 42,64 92,66" fill="#ef4444" stroke="${sec}" stroke-width="5"/><text x="120" y="134" text-anchor="middle" fill="${ink}" font-size="42" font-weight="900">HOT</text></svg>`;
    case 'stk-eco-limited': return `<svg viewBox="0 0 240 240"><g class="sk-swing" transform="rotate(-8 120 120)"><rect x="18" y="80" width="204" height="80" rx="12" fill="rgba(15,23,42,.9)" stroke="${sec}" stroke-width="5"/><text x="120" y="114" text-anchor="middle" fill="${sec}" font-size="22" font-weight="900">LIMITED</text><text x="120" y="144" text-anchor="middle" fill="${ink}" font-size="22" font-family="monospace" font-weight="800">EDITION</text></g></svg>`;
    case 'stk-eco-verified': return `<svg viewBox="0 0 240 240"><circle class="sk-pop" cx="120" cy="120" r="76" fill="#0ea5e9" stroke="${ink}" stroke-width="6"/><path class="sk-draw" d="M80,124 L108,152 L166,88" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
    case 'stk-eco-cart': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="24" y="76" width="192" height="88" rx="44" fill="${accent}" stroke="${ink}" stroke-width="4"/><text x="120" y="130" text-anchor="middle" fill="${ink}" font-size="28" font-weight="900">SHOP NOW</text></svg>`;
    case 'stk-eco-price': return `<svg viewBox="0 0 240 240"><g class="sk-float" transform="rotate(-12 120 120)"><polygon points="36,76 168,76 208,120 168,164 36,164" fill="${sec}" stroke="#111827" stroke-width="5"/><circle cx="176" cy="120" r="10" fill="#111827"/><text x="104" y="132" text-anchor="middle" fill="#111827" font-size="34" font-weight="900">DEAL</text></g></svg>`;
    case 'stk-eco-free': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="22" y="74" width="196" height="92" rx="16" fill="#10b981" stroke="${ink}" stroke-width="5"/><text x="120" y="134" text-anchor="middle" fill="${ink}" font-size="44" font-weight="900">FREE</text></svg>`;
    case 'stk-eco-flash': return `<svg viewBox="0 0 240 240"><rect class="sk-pulse" x="20" y="78" width="200" height="84" rx="14" fill="rgba(15,23,42,.9)" stroke="#facc15" stroke-width="5"/><text x="120" y="130" text-anchor="middle" fill="#facc15" font-size="28" font-weight="900">FLASH SALE</text></svg>`;
    case 'stk-eco-gift': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="48" y="88" width="144" height="106" rx="12" fill="${accent}" stroke="${ink}" stroke-width="5"/><rect x="38" y="64" width="164" height="32" rx="8" fill="${sec}" stroke="${ink}" stroke-width="4"/><line x1="120" y1="64" x2="120" y2="194" stroke="${ink}" stroke-width="10"/></svg>`;
    case 'stk-eco-best': return `<svg viewBox="0 0 240 240"><circle class="sk-spin" cx="120" cy="120" r="80" fill="rgba(15,23,42,.86)" stroke="${sec}" stroke-width="6" stroke-dasharray="16 10"/><text x="120" y="114" text-anchor="middle" fill="${sec}" font-size="24" font-weight="900">BEST</text><text x="120" y="146" text-anchor="middle" fill="${ink}" font-size="26" font-weight="900">SELLER</text></svg>`;
    case 'stk-eco-unbox': return `<svg viewBox="0 0 240 240"><polygon class="sk-float" points="120,44 196,82 196,162 120,200 44,162 44,82" fill="rgba(15,23,42,.82)" stroke="${accent}" stroke-width="6"/><polyline points="44,82 120,120 196,82" stroke="${sec}" stroke-width="5" fill="none"/><line x1="120" y1="120" x2="120" y2="200" stroke="${accent}" stroke-width="5"/></svg>`;

    // 12. SOCIAL & LIVE UI (10)
    case 'stk-soc-dm': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="22" y="76" width="196" height="88" rx="44" fill="rgba(15,23,42,.88)" stroke="${accent}" stroke-width="5"/><text x="120" y="130" text-anchor="middle" fill="${ink}" font-size="30" font-weight="900">DM "INFO"</text></svg>`;
    case 'stk-soc-live': return `<svg viewBox="0 0 240 240"><rect class="sk-pulse" x="32" y="78" width="176" height="84" rx="16" fill="#dc2626" stroke="${ink}" stroke-width="5"/><circle class="sk-blink" cx="72" cy="120" r="12" fill="${ink}"/><text x="142" y="132" text-anchor="middle" fill="${ink}" font-size="36" font-weight="900">LIVE</text></svg>`;
    case 'stk-soc-poll': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="24" y="64" width="192" height="112" rx="18" fill="rgba(15,23,42,.88)" stroke="${ink}" stroke-width="4"/><rect x="38" y="84" width="76" height="72" rx="10" fill="${accent}"/><rect x="126" y="84" width="76" height="72" rx="10" fill="#0ea5e9"/><text x="76" y="128" text-anchor="middle" fill="${ink}" font-size="26" font-weight="900">A</text><text x="164" y="128" text-anchor="middle" fill="${ink}" font-size="26" font-weight="900">B</text></svg>`;
    case 'stk-soc-link': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="20" y="80" width="200" height="80" rx="40" fill="#ffffff" stroke="${accent}" stroke-width="5"/><text x="120" y="130" text-anchor="middle" fill="#111827" font-size="26" font-weight="900">TAP LINK ↗</text></svg>`;
    case 'stk-soc-audio': return `<svg viewBox="0 0 240 240"><rect x="20" y="82" width="200" height="76" rx="38" fill="rgba(15,23,42,.88)" stroke="${accent}" stroke-width="4"/><circle class="sk-spin" cx="58" cy="120" r="22" fill="${accent}" stroke="${ink}" stroke-width="4"/><circle cx="58" cy="120" r="6" fill="#111827"/><text x="144" y="127" text-anchor="middle" fill="${ink}" font-size="18" font-weight="800">ORIGINAL</text></svg>`;
    case 'stk-soc-repost': return `<svg viewBox="0 0 240 240"><path class="sk-draw" d="M52,98 L178,98 L154,74 M188,142 L62,142 L86,166" stroke="${accent}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
    case 'stk-soc-pin': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="28" y="82" width="184" height="76" rx="16" fill="rgba(15,23,42,.88)" stroke="${sec}" stroke-width="5"/><text x="120" y="130" text-anchor="middle" fill="${sec}" font-size="28" font-weight="900">PINNED</text></svg>`;
    case 'stk-soc-verified': return `<svg viewBox="0 0 240 240"><polygon class="sk-spin" points="120,24 146,48 182,46 194,80 220,104 204,138 210,174 176,188 156,216 120,202 84,216 64,188 30,174 36,138 20,104 46,80 58,46 94,48" fill="#3b82f6"/><path d="M84,122 L108,146 L160,92" stroke="#ffffff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
    case 'stk-soc-mention': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="20" y="82" width="200" height="76" rx="18" fill="${accent}" stroke="${ink}" stroke-width="4"/><text x="120" y="130" text-anchor="middle" fill="${ink}" font-size="28" font-weight="900">@MENTION</text></svg>`;
    case 'stk-soc-trend': return `<svg viewBox="0 0 240 240"><rect class="sk-pop" x="22" y="78" width="196" height="84" rx="18" fill="rgba(15,23,42,.88)" stroke="${accent}" stroke-width="5"/><polyline class="sk-draw" points="44,138 74,108 94,124 126,90" stroke="${sec}" stroke-width="7" stroke-linecap="round" fill="none"/><text x="166" y="130" text-anchor="middle" fill="${ink}" font-size="24" font-weight="900">TREND</text></svg>`;

    default: return `<svg viewBox="0 0 240 240"><circle class="sk-pulse" cx="120" cy="120" r="64" ${s} stroke-width="7"/><text x="120" y="130" text-anchor="middle" fill="${ink}" font-size="28" font-weight="900">MUST</text></svg>`;
  }
}

// Procedural generator for 60 genuinely distinct, kinetic looping Animated GIF overlays
function buildGifSvg(def) {
  const { id, shape, accent, sec = '#fde047', label = '', sub = '' } = def;
  const ink = '#ffffff';
  switch (shape) {
    case 'starburst':
      return `<svg viewBox="0 0 240 240"><polygon class="sk-spin" points="120,16 144,58 192,42 184,90 226,118 184,146 194,194 146,180 120,224 94,180 46,194 56,146 14,118 56,90 48,42 96,58" fill="${accent}" stroke="${ink}" stroke-width="5"/><text class="sk-pulse" x="120" y="${sub?114:132}" text-anchor="middle" fill="${ink}" font-size="${label.length>5?26:38}" font-weight="900">${label}</text>${sub?`<text x="120" y="148" text-anchor="middle" fill="${sec}" font-size="18" font-family="monospace" font-weight="800">${sub}</text>`:''}</svg>`;
    case 'radar-ring':
      return `<svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="88" fill="rgba(10,12,20,.72)" stroke="${accent}" stroke-width="5"/><circle class="sk-spin" cx="120" cy="120" r="70" stroke="${sec}" stroke-width="6" stroke-dasharray="90 36 22 22" fill="none"/><circle class="sk-pulse" cx="120" cy="120" r="42" stroke="${ink}" stroke-width="3" fill="${accent}" fill-opacity=".22"/><text x="120" y="130" text-anchor="middle" fill="${ink}" font-size="${label.length>5?22:30}" font-family="monospace" font-weight="900">${label}</text></svg>`;
    case 'neon-pill':
      return `<svg viewBox="0 0 240 240"><rect class="sk-pulse" x="14" y="72" width="212" height="96" rx="48" fill="rgba(10,12,20,.88)" stroke="${accent}" stroke-width="6" filter="drop-shadow(0 0 12px ${accent})"/><circle class="sk-blink" cx="48" cy="120" r="11" fill="${sec}"/><text x="132" y="131" text-anchor="middle" fill="${ink}" font-size="${label.length>7?22:28}" font-weight="900">${label}</text></svg>`;
    case 'eq-wave':
      return `<svg viewBox="0 0 240 240"><rect x="16" y="42" width="208" height="156" rx="22" fill="rgba(10,12,20,.78)" stroke="${accent}" stroke-width="4"/>${[36,56,76,96,116,136,156,176,196].map((x,i)=>{const h=[34,76,104,54,112,82,98,64,42][i];return `<rect class="sk-bar" x="${x-5}" y="${152-h}" width="10" height="${h}" rx="5" fill="${i%2?accent:sec}"/>`;}).join('')}<text x="120" y="182" text-anchor="middle" fill="${ink}" font-size="18" font-family="monospace" font-weight="900">${label}</text></svg>`;
    case 'kinetic-arrow':
      return `<svg viewBox="0 0 240 240"><path class="sk-draw" d="M28,176 Q74,46 196,74" stroke="${accent}" stroke-width="11" stroke-linecap="round" fill="none"/><path class="sk-pop" d="M166,46 L204,76 L170,110" stroke="${sec}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/><text class="sk-float" x="116" y="188" text-anchor="middle" fill="${ink}" font-size="24" font-weight="900">${label}</text></svg>`;
    case 'spark-cluster':
      return `<svg viewBox="0 0 240 240"><path class="sk-pulse" d="M120,20 Q128,112 220,120 Q128,128 120,220 Q112,128 20,120 Q112,112 120,20 Z" fill="${accent}" stroke="${ink}" stroke-width="4"/><path class="sk-spin" d="M52,32 Q56,58 82,62 Q56,66 52,92 Q48,66 22,62 Q48,58 52,32 Z" fill="${sec}"/><path class="sk-pop" d="M190,152 Q194,174 216,178 Q194,182 190,204 Q186,182 164,178 Q186,174 190,152 Z" fill="${ink}"/><text x="120" y="130" text-anchor="middle" fill="#111827" font-size="22" font-weight="900">${label}</text></svg>`;
    case 'vinyl-spin':
      return `<svg viewBox="0 0 240 240"><g class="sk-spin"><circle cx="120" cy="120" r="88" fill="#111827" stroke="${accent}" stroke-width="6"/><circle cx="120" cy="120" r="66" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="3"/><circle cx="120" cy="120" r="46" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="3"/><circle cx="120" cy="120" r="30" fill="${accent}"/><circle cx="120" cy="120" r="8" fill="#111827"/></g><text x="120" y="224" text-anchor="middle" fill="${ink}" font-size="18" font-family="monospace" font-weight="900">${label}</text></svg>`;
    case 'stamp-swing':
      return `<svg viewBox="0 0 240 240"><g class="sk-swing"><rect x="24" y="64" width="192" height="112" rx="16" fill="rgba(15,23,42,.88)" stroke="${accent}" stroke-width="7" stroke-dasharray="16 8"/><text x="120" y="118" text-anchor="middle" fill="${sec}" font-size="28" font-weight="900">${label}</text><text x="120" y="152" text-anchor="middle" fill="${ink}" font-size="18" font-family="monospace" font-weight="800">${sub||'LOOP GIF'}</text></g></svg>`;
    case 'confetti-pop':
      return `<svg viewBox="0 0 240 240"><g class="sk-float"><rect x="34" y="42" width="26" height="14" rx="4" fill="${accent}" transform="rotate(-25 47 49)"/><rect x="176" y="48" width="28" height="14" rx="4" fill="${sec}" transform="rotate(28 190 55)"/><circle cx="120" cy="36" r="12" fill="#38bdf8"/><polygon points="50,174 72,146 92,178" fill="#f472b6"/><rect x="152" y="166" width="26" height="14" rx="4" fill="#34d399" transform="rotate(-18 165 173)"/></g><rect class="sk-pop" x="34" y="84" width="172" height="72" rx="18" fill="${accent}" stroke="${ink}" stroke-width="5"/><text x="120" y="130" text-anchor="middle" fill="${ink}" font-size="28" font-weight="900">${label}</text></svg>`;
    case 'hud-frame':
      return `<svg viewBox="0 0 240 240"><path class="sk-pulse" d="M24,78 L24,24 L78,24 M162,24 L216,24 L216,78 M216,162 L216,216 L162,216 M78,216 L24,216 L24,162" stroke="${accent}" stroke-width="8" fill="none"/><line class="sk-float" x1="36" y1="120" x2="204" y2="120" stroke="${sec}" stroke-width="4" stroke-dasharray="10 8"/><text x="120" y="102" text-anchor="middle" fill="${ink}" font-size="24" font-family="monospace" font-weight="900">${label}</text><text x="120" y="156" text-anchor="middle" fill="${accent}" font-size="18" font-family="monospace" font-weight="800">${sub||'60FPS'}</text></svg>`;
    case 'ripple-pulse':
      return `<svg viewBox="0 0 240 240"><circle class="sk-pulse" cx="120" cy="120" r="92" stroke="${accent}" stroke-width="4" fill="none" opacity=".5"/><circle class="sk-pulse" cx="120" cy="120" r="68" stroke="${sec}" stroke-width="6" fill="none"/><circle class="sk-pop" cx="120" cy="120" r="46" fill="${accent}"/><text x="120" y="130" text-anchor="middle" fill="${ink}" font-size="22" font-weight="900">${label}</text></svg>`;
    default:
      return `<svg viewBox="0 0 240 240"><g class="sk-float"><rect x="20" y="68" width="200" height="104" rx="22" fill="${accent}" stroke="${ink}" stroke-width="5"/><text x="120" y="120" text-anchor="middle" fill="${ink}" font-size="28" font-weight="900">${label}</text><text x="120" y="152" text-anchor="middle" fill="${sec}" font-size="16" font-family="monospace" font-weight="800">${sub||'ALTER CUT'}</text></g></svg>`;
  }
}

const RAW_STICKERS = [
  // 1. Arrows & Callouts (10)
  ['stk-arr-curve', 'arrows', '#f97316', '手繪彎曲箭頭', 'Curved Hand Arrow'],
  ['stk-arr-loop', 'arrows', '#fb923c', '迴圈引導箭頭', 'Looping Pointer Arrow'],
  ['stk-arr-circle', 'arrows', '#ef4444', '手繪紅圈標註', 'Hand-Drawn Circle'],
  ['stk-arr-dbl-line', 'arrows', '#f59e0b', '雙重重點底線', 'Double Emphasis Underline'],
  ['stk-arr-star-ptr', 'arrows', '#eab308', '星標焦點標記', 'Starburst Focal Marker'],
  ['stk-arr-bracket', 'arrows', '#38bdf8', '重點方括號框', 'Editorial Bracket Frame'],
  ['stk-arr-dashed', 'arrows', '#10b981', '虛線路徑箭頭', 'Dashed Path Arrow'],
  ['stk-arr-zigzag', 'arrows', '#f43f5e', '鋸齒強調波紋', 'Zigzag Emphasis Line'],
  ['stk-arr-target', 'arrows', '#ec4899', '鎖定準星焦點', 'Target Spotlight Ring'],
  ['stk-arr-check', 'arrows', '#22c55e', '動態打勾認證', 'Animated Check Burst'],
  // 2. Creator CTA (10)
  ['stk-cta-subscribe', 'cta', '#ef4444', '訂閱按鈕彈出', 'Subscribe Pill Pop'],
  ['stk-cta-follow', 'cta', '#6366f1', '追蹤帳號徽章', 'Follow Creator Badge'],
  ['stk-cta-heart', 'cta', '#f43f5e', '向量愛心脈動', 'Vector Heart Pulse'],
  ['stk-cta-save', 'cta', '#f59e0b', '收藏書籤提醒', 'Save Bookmark Tag'],
  ['stk-cta-bell', 'cta', '#eab308', '開啟小鈴鐺搖擺', 'Notification Bell Swing'],
  ['stk-cta-share', 'cta', '#0ea5e9', '紙飛機分享標示', 'Share Plane Glide'],
  ['stk-cta-swipe', 'cta', '#14b8a6', '向上滑動導引', 'Swipe Up Chevrons'],
  ['stk-cta-bio', 'cta', '#8b5cf6', '主頁連結膠囊', 'Link In Bio Pill'],
  ['stk-cta-comment', 'cta', '#3b82f6', '留言互動氣泡', 'Comment Bubble Pop'],
  ['stk-cta-new', 'cta', '#f97316', '鋸齒新品徽章', 'Starburst New Badge'],
  // 3. Camera HUD & Film (10)
  ['stk-hud-rec', 'hud', '#ef4444', '錄影中閃爍標記', 'Blinking REC Indicator'],
  ['stk-hud-tc', 'hud', '#f97316', '電影時間碼浮標', 'Cinema Timecode Overlay'],
  ['stk-hud-film', 'hud', '#f59e0b', '16mm 膠片齒孔框', '16mm Sprocket Frame'],
  ['stk-hud-cross', 'hud', '#38bdf8', '安全框取景準星', 'Safe-Area Viewfinder'],
  ['stk-hud-batt', 'hud', '#22c55e', '相機電量狀態列', 'Camera Battery Bar'],
  ['stk-hud-wave', 'hud', '#a855f7', '聲波律動音軌條', 'Live Audio Waveform'],
  ['stk-hud-clap', 'hud', '#f97316', '開拍場記板打板', 'Cinema Clapboard Snap'],
  ['stk-hud-focus', 'hud', '#06b6d4', '自動對焦追蹤框', 'AF-C Focus Peaking'],
  ['stk-hud-expo', 'hud', '#eab308', '曝光參數測光尺', 'Exposure Meter Bar'],
  ['stk-hud-4k', 'hud', '#ec4899', '4K 60fps 畫質章', '4K 60FPS Spec Stamp'],
  // 4. Comic & Impact (10)
  ['stk-imp-speed', 'impact', '#f97316', '漫畫放射速度線', 'Radial Speed Lines'],
  ['stk-imp-burst', 'impact', '#ef4444', '爆炸衝擊對話框', 'Comic Burst Explosion'],
  ['stk-imp-bolt', 'impact', '#f59e0b', '高能閃電衝擊', 'Electric Lightning Bolt'],
  ['stk-imp-spark', 'impact', '#fbbf24', '四角星芒閃爍群', 'Editorial Sparkle Cluster'],
  ['stk-imp-qmark', 'impact', '#8b5cf6', '疑問號擺動提示', 'Swinging Question Mark'],
  ['stk-imp-exclam', 'impact', '#ef4444', '三重驚嘆號爆發', 'Triple Exclamation Pop'],
  ['stk-imp-ripple', 'impact', '#38bdf8', '聲波擴散同心圓', 'Concentric Sound Ripple'],
  ['stk-imp-swoosh', 'impact', '#fb923c', '動感揮筆速度弧', 'Kinetic Motion Swoosh'],
  ['stk-imp-crown', 'impact', '#eab308', '主角皇冠漂浮標', 'Floating Vector Crown'],
  ['stk-imp-confetti', 'impact', '#ec4899', '慶祝幾何彩帶群', 'Vector Confetti Burst'],
  // 5. Data & Explainer (10)
  ['stk-dat-growth', 'data', '#10b981', '業績飆升折線箭頭', 'Rising Growth Chart'],
  ['stk-dat-bar', 'data', '#3b82f6', '橫向百分比進度條', 'Progress Bar 85%'],
  ['stk-dat-ring', 'data', '#f97316', '圓環數據完成度', 'Circular Stat Ring 92%'],
  ['stk-dat-vs', 'data', '#ef4444', '對決比較 VS 徽章', 'VS Comparison Diamond'],
  ['stk-dat-steps', 'data', '#6366f1', '步驟 1-2-3 圓標列', 'Step 1-2-3 Sequence'],
  ['stk-dat-stars', 'data', '#eab308', '五星滿分評鑑標', '5-Star Rating Vector'],
  ['stk-dat-timer', 'data', '#06b6d4', '倒數計時碼錶', 'Countdown Stopwatch'],
  ['stk-dat-list', 'data', '#22c55e', '重點勾選清單卡', 'Animated Checklist Card'],
  ['stk-dat-pin', 'data', '#ef4444', '地圖定位跳動針', 'Location Map Pin'],
  ['stk-dat-quote', 'data', '#f59e0b', '雜誌大引號裝飾', 'Editorial Quote Marks'],
  // 6. Editorial Collage & Tape (10)
  ['stk-col-tape', 'collage', '#f59e0b', '和紙膠帶手寫標籤', 'Washi Masking Tape'],
  ['stk-col-polaroid', 'collage', '#fb7185', '拍立得相框貼紙', 'Polaroid Frame Sticker'],
  ['stk-col-stamp', 'collage', '#a855f7', '復古郵票齒邊章', 'Postage Stamp Border'],
  ['stk-col-ticket', 'collage', '#ea580c', '電影入場券票根', 'Cinema Ticket Stub'],
  ['stk-col-tag', 'collage', '#0ea5e9', '精選推薦吊牌', 'Curated Pick Hangtag'],
  ['stk-col-barcode', 'collage', '#64748b', '潮牌條碼設計標', 'Editorial Barcode Tag'],
  ['stk-col-halftone', 'collage', '#f43f5e', '普普網點波點塊', 'Pop Halftone Matrix'],
  ['stk-col-torn', 'collage', '#d97706', '手撕紙條筆記貼', 'Torn Paper Note Strip'],
  ['stk-col-grid', 'collage', '#38bdf8', '建築藍圖方格貼', 'Blueprint Grid Patch'],
  ['stk-col-clip', 'collage', '#94a3b8', '極簡迴紋針飾件', 'Minimal Paperclip Accent'],
  // 7. Neon & Tech (10)
  ['stk-neo-brackets', 'neon', '#22d3ee', '賽博發光四角框', 'Cyber Neon Brackets'],
  ['stk-neo-ring', 'neon', '#a855f7', '全息旋轉光環', 'Holographic Orbit Ring'],
  ['stk-neo-cube', 'neon', '#22d3ee', '浮空線框立體方塊', 'Wireframe Tech Cube'],
  ['stk-neo-scan', 'neon', '#06b6d4', '雷射掃描感應框', 'HUD Laser Scanner'],
  ['stk-neo-eq', 'neon', '#f472b6', '霓虹音樂頻譜條', 'Neon Audio Equalizer'],
  ['stk-neo-underline', 'neon', '#ec4899', '霓虹發光底線條', 'Glowing Neon Underline'],
  ['stk-neo-orbit', 'neon', '#38bdf8', '雙軌道粒子星環', 'Dual Orbital Rings'],
  ['stk-neo-radar', 'neon', '#10b981', '雷達掃描同心盤', 'Radar Sweep Disc'],
  ['stk-neo-sun', 'neon', '#f472b6', '復古合成波落日', 'Synthwave Sunset Disc'],
  ['stk-neo-ai', 'neon', '#818cf8', 'AI 科技晶片徽章', 'AI Chip Neon Badge'],
  // 8. Lifestyle & Travel (10)
  ['stk-life-top', 'lifestyle', '#f97316', '年度必買 TOP 1 章', 'Top Pick Gold Seal'],
  ['stk-life-map', 'lifestyle', '#ec4899', '城市打卡定位膠囊', 'City Check-in Capsule'],
  ['stk-life-open', 'lifestyle', '#f59e0b', '探店營業中吊牌', 'Cafe Open Hanging Sign'],
  ['stk-life-sale', 'lifestyle', '#ef4444', '限時五折促銷標', '50% Off Promo Badge'],
  ['stk-life-board', 'lifestyle', '#0ea5e9', '旅行登機證標籤', 'Travel Boarding Pass'],
  ['stk-life-coffee', 'lifestyle', '#d97706', '熱氣手沖咖啡杯', 'Steaming Coffee Vector'],
  ['stk-life-sun', 'lifestyle', '#f59e0b', '晴朗好天氣太陽', 'Radiant Weather Sun'],
  ['stk-life-day', 'lifestyle', '#6366f1', '旅拍日曆 DAY 01', 'Vlog Day 01 Calendar'],
  ['stk-life-chap', 'lifestyle', '#eab308', '電影章節菱形分隔', 'Chapter Divider Ornament'],
  ['stk-life-must', 'lifestyle', '#10b981', '編輯嚴選圓章', 'Editor Must-Have Seal'],
  // 9. Reactions & Emphasis (10)
  ['stk-rea-mindblown', 'react', '#f97316', '腦洞大開爆發標', 'Mind Blown Burst'],
  ['stk-rea-100', 'react', '#ef4444', '一百分滿分斜字', '100 Percent Underline'],
  ['stk-rea-omg', 'react', '#f43f5e', '驚呼 OMG 爆炸章', 'OMG Comic Starburst'],
  ['stk-rea-wow', 'react', '#eab308', '驚嘆 WOW 膠囊牌', 'WOW Reaction Pill'],
  ['stk-rea-yes', 'react', '#22c55e', '果斷 YES 認證圓章', 'YES Approval Seal'],
  ['stk-rea-no', 'react', '#dc2626', '禁止踩雷 NOPE 標', 'NOPE Red Cross'],
  ['stk-rea-wait', 'react', '#f59e0b', '先別滑走 WAIT 標', 'WAIT Hook Banner'],
  ['stk-rea-shh', 'react', '#8b5cf6', '獨家秘笈氣泡貼', 'Secret Tip Bubble'],
  ['stk-rea-idea', 'react', '#fbbf24', '靈感亮燈向量標', 'Bright Idea Bulb'],
  ['stk-rea-clap', 'react', '#ec4899', '滿場喝采 BRAVO 章', 'Bravo Star Seal'],
  // 10. Cinema & Film (10)
  ['stk-flm-reel', 'filmfx', '#f97316', '旋轉電影膠片捲盤', 'Spinning Film Reel'],
  ['stk-flm-sprocket', 'filmfx', '#f59e0b', '35mm 專業膠片齒框', '35mm Sprocket Strip'],
  ['stk-flm-countdown', 'filmfx', '#38bdf8', '經典片頭倒數圓盤', 'Film Leader Countdown'],
  ['stk-flm-slate', 'filmfx', '#fb923c', '場次卷號開拍卡', 'Scene Roll Action Slate'],
  ['stk-flm-lens', 'filmfx', '#06b6d4', '大光圈鏡頭對焦環', 'f/1.4 Aperture Ring'],
  ['stk-flm-award', 'filmfx', '#eab308', '影展入圍月桂葉章', 'Festival Laurel Wreath'],
  ['stk-flm-director', 'filmfx', '#a855f7', '導演署名片頭牌', 'Director Credit Plate'],
  ['stk-flm-scene', 'filmfx', '#ec4899', '第二幕章節片頭卡', 'Act II Chapter Slate'],
  ['stk-flm-vignette', 'filmfx', '#94a3b8', '2.39:1 電影寬幕框', '2.39:1 Scope Frame'],
  ['stk-flm-hdr', 'filmfx', '#fbbf24', 'HDR10 畫質認證章', 'HDR10 Spec Stamp'],
  // 11. E-Commerce & Promo (10)
  ['stk-eco-hot', 'ecom', '#ef4444', '熱銷爆款 HOT 星標', 'Hot Seller Burst'],
  ['stk-eco-limited', 'ecom', '#f59e0b', '限量發售搖擺牌', 'Limited Edition Tag'],
  ['stk-eco-verified', 'ecom', '#0ea5e9', '正品認證藍勾章', 'Verified Authentic Seal'],
  ['stk-eco-cart', 'ecom', '#f97316', '立即選購膠囊鈕', 'Shop Now Pill CTA'],
  ['stk-eco-price', 'ecom', '#eab308', '超值優惠價格吊牌', 'Deal Price Hangtag'],
  ['stk-eco-free', 'ecom', '#10b981', '免費領取醒目牌', 'Free Giveaway Badge'],
  ['stk-eco-flash', 'ecom', '#facc15', '限時閃購提醒框', 'Flash Sale Alert'],
  ['stk-eco-gift', 'ecom', '#ec4899', '抽獎好禮向量盒', 'Gift Box Reveal'],
  ['stk-eco-best', 'ecom', '#d97706', '熱賣冠軍旋轉章', 'Best Seller Seal'],
  ['stk-eco-unbox', 'ecom', '#38bdf8', '開箱立體紙盒標', 'Unboxing Cube Icon'],
  // 12. Social & Live UI (10)
  ['stk-soc-dm', 'social', '#8b5cf6', '私訊領取關鍵字標', 'DM Keyword Pill'],
  ['stk-soc-live', 'social', '#dc2626', '直播中閃爍紅燈', 'Live Now Indicator'],
  ['stk-soc-poll', 'social', '#3b82f6', 'A/B 投票互動卡', 'A/B Poll Sticker'],
  ['stk-soc-link', 'social', '#f97316', '點擊連結白底膠囊', 'Tap Link Capsule'],
  ['stk-soc-audio', 'social', '#a855f7', '原聲黑膠旋轉條', 'Original Audio Spin'],
  ['stk-soc-repost', 'social', '#10b981', '雙向轉發箭頭標', 'Repost Loop Arrows'],
  ['stk-soc-pin', 'social', '#f59e0b', '置頂重點膠囊標', 'Pinned Highlight Tag'],
  ['stk-soc-verified', 'social', '#3b82f6', '官方認證星形徽章', 'Official Verified Star'],
  ['stk-soc-mention', 'social', '#ec4899', '@標記好友互動牌', '@Mention Callout'],
  ['stk-soc-trend', 'social', '#14b8a6', '熱門飆升趨勢牌', 'Trending Up Badge'],
];

const RAW_GIFS = [
  // 1. Kinetic Burst GIFs (10)
  ['gif-01', 'gif-burst', 'starburst', '#f97316', '#fef08a', 'BOOM!', 'IMPACT', '爆炸衝擊動態 GIF', 'Comic Boom Burst GIF'],
  ['gif-02', 'gif-burst', 'spark-cluster', '#fbbf24', '#ffffff', 'SHINE', '', '星芒綻放閃爍 GIF', 'Radiant Sparkle Burst GIF'],
  ['gif-03', 'gif-burst', 'confetti-pop', '#ec4899', '#fde047', 'YAY!', '', '彩帶慶祝噴發 GIF', 'Celebration Confetti GIF'],
  ['gif-04', 'gif-burst', 'ripple-pulse', '#38bdf8', '#e0f2fe', 'PING', '', '聲波擴散脈衝 GIF', 'Sonic Ripple Pulse GIF'],
  ['gif-05', 'gif-burst', 'starburst', '#ef4444', '#ffffff', 'POW!', 'HIT', '高能重擊閃爆 GIF', 'Power Hit Starburst GIF'],
  ['gif-06', 'gif-burst', 'spark-cluster', '#22d3ee', '#f472b6', 'GLOW', '', '電光青星芒閃動 GIF', 'Cyber Glow Sparkle GIF'],
  ['gif-07', 'gif-burst', 'confetti-pop', '#f97316', '#fef08a', 'WIN!', '', '中獎歡呼彩紙 GIF', 'Winner Confetti Pop GIF'],
  ['gif-08', 'gif-burst', 'ripple-pulse', '#f43f5e', '#fda4af', 'BEAT', '', '節拍心跳同心圓 GIF', 'Beat Pulse Rings GIF'],
  ['gif-09', 'gif-burst', 'starburst', '#eab308', '#ffffff', 'TOP!', 'NO.1', '冠軍金星旋轉 GIF', 'No.1 Starburst Spin GIF'],
  ['gif-10', 'gif-burst', 'spark-cluster', '#a855f7', '#fde047', 'MAGIC', '', '魔法星光閃耀 GIF', 'Magic Starlight GIF'],
  // 2. Spinning Badge GIFs (10)
  ['gif-11', 'gif-badge', 'vinyl-spin', '#f97316', '#fde047', 'BGM · ON', '', '黑膠唱片旋轉 GIF', 'Spinning Vinyl Record GIF'],
  ['gif-12', 'gif-badge', 'radar-ring', '#22d3ee', '#a855f7', 'SCAN', '', '全息掃描旋轉環 GIF', 'Hologram Scan Ring GIF'],
  ['gif-13', 'gif-badge', 'stamp-swing', '#ef4444', '#fef08a', 'APPROVED', 'VERIFIED', '搖擺認證印章 GIF', 'Swinging Approved Stamp GIF'],
  ['gif-14', 'gif-badge', 'vinyl-spin', '#ec4899', '#ffffff', 'REMIX', '', '粉彩唱片轉動 GIF', 'Pink Remix Vinyl GIF'],
  ['gif-15', 'gif-badge', 'radar-ring', '#10b981', '#6ee7b7', '100%', '', '翡翠完成度光環 GIF', 'Emerald 100% Ring GIF'],
  ['gif-16', 'gif-badge', 'stamp-swing', '#f59e0b', '#fef08a', 'VIP PICK', '2026', '精選推薦吊牌 GIF', 'VIP Curated Swing Tag GIF'],
  ['gif-17', 'gif-badge', 'starburst', '#6366f1', '#c7d2fe', 'NEW!', 'DROP', '新品發售旋轉星 GIF', 'New Drop Spinning Star GIF'],
  ['gif-18', 'gif-badge', 'radar-ring', '#f97316', '#fde047', 'PRO', '', '專業級旋轉徽章 GIF', 'Pro Level Orbit Ring GIF'],
  ['gif-19', 'gif-badge', 'stamp-swing', '#0ea5e9', '#bae6fd', 'EXCLUSIVE', 'ONLY', '獨家限定搖擺章 GIF', 'Exclusive Swing Stamp GIF'],
  ['gif-20', 'gif-badge', 'vinyl-spin', '#8b5cf6', '#fde047', 'LO-FI', '', 'Lo-Fi 音樂唱盤 GIF', 'Lo-Fi Beats Vinyl GIF'],
  // 3. Cyber HUD & Wave GIFs (10)
  ['gif-21', 'gif-hud', 'eq-wave', '#22d3ee', '#f472b6', 'AUDIO LIVE', '', '賽博音樂頻譜動態 GIF', 'Cyber Audio Equalizer GIF'],
  ['gif-22', 'gif-hud', 'hud-frame', '#ef4444', '#ffffff', 'REC ●', '00:01:24', '攝影機錄影取景框 GIF', 'Camera REC Viewfinder GIF'],
  ['gif-23', 'gif-hud', 'eq-wave', '#f97316', '#fde047', 'VOICE ON', '', '暖橘口播聲波律動 GIF', 'Warm Voice Equalizer GIF'],
  ['gif-24', 'gif-hud', 'hud-frame', '#22d3ee', '#67e8f9', 'AF-C LOCK', '4K 60FPS', '自動對焦追蹤框 GIF', 'Auto-Focus HUD Frame GIF'],
  ['gif-25', 'gif-hud', 'radar-ring', '#818cf8', '#38bdf8', 'AI SYNC', '', 'AI 智慧同步雷達 GIF', 'AI Sync Radar Ring GIF'],
  ['gif-26', 'gif-hud', 'eq-wave', '#10b981', '#a7f3d0', 'PODCAST', '', '播客翡翠音軌波紋 GIF', 'Podcast Emerald EQ GIF'],
  ['gif-27', 'gif-hud', 'hud-frame', '#f59e0b', '#fef08a', '16MM', 'KODAK', '復古膠片安全框 GIF', '16mm Cinema HUD GIF'],
  ['gif-28', 'gif-hud', 'neon-pill', '#22d3ee', '#f472b6', 'SYSTEM ON', '', '霓虹系統啟動燈 GIF', 'Neon System Ready GIF'],
  ['gif-29', 'gif-hud', 'hud-frame', '#a855f7', '#e9d5ff', 'RENDER', 'HDR 10', 'HDR 渲染監看框 GIF', 'HDR Monitor Frame GIF'],
  ['gif-30', 'gif-hud', 'eq-wave', '#ec4899', '#fde047', 'DROP BEAT', '', '重低音跳動頻譜 GIF', 'Bass Drop Equalizer GIF'],
  // 4. Kinetic Pointer GIFs (10)
  ['gif-31', 'gif-arrow', 'kinetic-arrow', '#f97316', '#fef08a', 'LOOK HERE', '', '暖橘手繪焦點箭頭 GIF', 'Orange Focus Arrow GIF'],
  ['gif-32', 'gif-arrow', 'kinetic-arrow', '#ef4444', '#ffffff', 'KEY POINT', '', '緋紅重點指向箭頭 GIF', 'Crimson Key Arrow GIF'],
  ['gif-33', 'gif-arrow', 'ripple-pulse', '#f59e0b', '#fef08a', 'TAP!', '', '點擊波紋提示點 GIF', 'Tap Target Ripple GIF'],
  ['gif-34', 'gif-arrow', 'kinetic-arrow', '#22d3ee', '#ffffff', 'WATCH', '', '霓虹青引導箭頭 GIF', 'Cyan Guide Arrow GIF'],
  ['gif-35', 'gif-arrow', 'kinetic-arrow', '#10b981', '#fef08a', 'STEP 01', '', '步驟一動態箭頭 GIF', 'Step 01 Pointer GIF'],
  ['gif-36', 'gif-arrow', 'ripple-pulse', '#ec4899', '#fbcfe8', 'FOCUS', '', '焦點脈衝鎖定圈 GIF', 'Focus Target Ring GIF'],
  ['gif-37', 'gif-arrow', 'kinetic-arrow', '#a855f7', '#fde047', 'SECRET', '', '電紫揭秘箭頭 GIF', 'Purple Secret Arrow GIF'],
  ['gif-38', 'gif-arrow', 'kinetic-arrow', '#eab308', '#ffffff', 'CHECK', '', '金黃圈選箭頭 GIF', 'Gold Check Arrow GIF'],
  ['gif-39', 'gif-arrow', 'ripple-pulse', '#6366f1', '#c7d2fe', 'HERE', '', '藍紫定位脈衝圈 GIF', 'Indigo Here Pulse GIF'],
  ['gif-40', 'gif-arrow', 'kinetic-arrow', '#fb7185', '#fff1f2', 'SWIPE', '', '玫瑰粉滑動指示 GIF', 'Rose Swipe Arrow GIF'],
  // 5. Promo & Social GIFs (10)
  ['gif-41', 'gif-promo', 'neon-pill', '#ef4444', '#fef08a', 'SUBSCRIBE', '', '紅底訂閱閃爍膠囊 GIF', 'Subscribe Blink Pill GIF'],
  ['gif-42', 'gif-promo', 'neon-pill', '#6366f1', '#38bdf8', '+ FOLLOW', '', '追蹤創作者脈動牌 GIF', 'Follow Creator Pill GIF'],
  ['gif-43', 'gif-promo', 'neon-pill', '#dc2626', '#ffffff', 'LIVE NOW', '', '直播中紅點閃爍 GIF', 'Live Now Blinking GIF'],
  ['gif-44', 'gif-promo', 'card-float', '#ef4444', '#fef08a', '50% OFF', 'LIMITED TIME', '五折限時漂浮牌 GIF', '50% Off Promo Card GIF'],
  ['gif-45', 'gif-promo', 'card-float', '#f97316', '#ffffff', 'LINK IN BIO', 'TAP ABOVE', '主頁連結提示卡 GIF', 'Link In Bio Card GIF'],
  ['gif-46', 'gif-promo', 'neon-pill', '#10b981', '#fef08a', 'SAVE THIS', '', '收藏本篇膠囊貼 GIF', 'Save This Post Pill GIF'],
  ['gif-47', 'gif-promo', 'card-float', '#8b5cf6', '#fde047', 'DM "GUIDE"', 'FREE PDF', '私訊領取指南卡 GIF', 'DM Keyword Guide GIF'],
  ['gif-48', 'gif-promo', 'starburst', '#f43f5e', '#ffffff', 'SALE!', 'TODAY', '今日特惠旋轉星 GIF', 'Flash Sale Star GIF'],
  ['gif-49', 'gif-promo', 'neon-pill', '#0ea5e9', '#ffffff', 'COMMENT', '', '留言互動閃亮牌 GIF', 'Comment Below Pill GIF'],
  ['gif-50', 'gif-promo', 'confetti-pop', '#22c55e', '#fef08a', 'SOLD OUT', '', '搶購一空慶祝標 GIF', 'Sold Out Pop GIF'],
  // 6. Vlog & Editorial GIFs (10)
  ['gif-51', 'gif-vlog', 'card-float', '#0ea5e9', '#fef08a', 'DAY 01', 'TOKYO VLOG', '旅拍第一天浮動卡 GIF', 'Vlog Day 01 Card GIF'],
  ['gif-52', 'gif-vlog', 'stamp-swing', '#d97706', '#fef3c7', 'CAFE HOP', 'MUST TRY', '咖啡探店吊牌 GIF', 'Cafe Hop Swing Tag GIF'],
  ['gif-53', 'gif-vlog', 'card-float', '#ec4899', '#ffffff', 'OOTD', 'LOOKBOOK', '每日穿搭浮動標 GIF', 'OOTD Lookbook GIF'],
  ['gif-54', 'gif-vlog', 'stamp-swing', '#10b981', '#d1fae5', 'TRAVEL', 'AIRMAIL', '航空郵戳旅行貼 GIF', 'Travel Airmail Stamp GIF'],
  ['gif-55', 'gif-vlog', 'card-float', '#f59e0b', '#111827', 'TOP 5', 'RANKING', '排行榜精選浮卡 GIF', 'Top 5 Ranking Card GIF'],
  ['gif-56', 'gif-vlog', 'spark-cluster', '#fb7185', '#ffffff', 'AESTHETIC', '', '氛圍感星芒點綴 GIF', 'Aesthetic Sparkle GIF'],
  ['gif-57', 'gif-vlog', 'card-float', '#6366f1', '#e0e7ff', 'CHAPTER 1', 'STORY MODE', '故事第一章片頭卡 GIF', 'Chapter 1 Story Card GIF'],
  ['gif-58', 'gif-vlog', 'stamp-swing', '#f43f5e', '#fef08a', 'FOODIE', '5.0 / 5.0', '美食評分搖擺章 GIF', 'Foodie 5-Star Stamp GIF'],
  ['gif-59', 'gif-vlog', 'card-float', '#14b8a6', '#ffffff', 'MORNING', 'ROUTINE', '晨間日常漂浮卡 GIF', 'Morning Routine GIF'],
  ['gif-60', 'gif-vlog', 'neon-pill', '#f97316', '#fef08a', 'THE END', '', '影片結尾霓虹收尾 GIF', 'The End Neon Pill GIF'],
];

const catMap = new Map([...STICKER_CATEGORIES, ...GIF_CATEGORIES].map(([id, zh, en]) => [id, { zh, en }]));

// 24 Editable Multi-Platform Social CTA Overlays (IG, YouTube, TikTok, Threads, Facebook, X, RED/小紅書, LINE, WhatsApp, Web)
// Supports editable @handle & CTA variables via layer.props.items ([handle, ctaText]) + live typing & click animation!
function platformLogoSvg(plat) {
  switch (plat) {
    case 'ig': return `<svg viewBox="0 0 36 36" width="32" height="32"><defs><linearGradient id="igg" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#f59e0b"/><stop offset="50%" stop-color="#ec4899"/><stop offset="100%" stop-color="#6366f1"/></linearGradient></defs><rect x="2" y="2" width="32" height="32" rx="9" fill="url(#igg)"/><rect x="8.5" y="8.5" width="19" height="19" rx="5.5" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="18" cy="18" r="4.5" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="24" cy="12" r="1.4" fill="#fff"/></svg>`;
    case 'yt': return `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="2" y="6" width="32" height="24" rx="7" fill="#ef4444"/><polygon points="15,12.5 25,18 15,23.5" fill="#fff"/></svg>`;
    case 'tt': return `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="2" y="2" width="32" height="32" rx="9" fill="#0f172a"/><path d="M21.5 9v12.2a4.8 4.8 0 1 1-3.4-4.6v3.1a1.8 1.8 0 1 0 1.3 1.7V9h2.1c.6 2.5 2.5 4.2 5 4.5v2.9c-2-.1-3.8-.9-5-2.1z" fill="#22d3ee" transform="translate(-1,-1)"/><path d="M21.5 9v12.2a4.8 4.8 0 1 1-3.4-4.6v3.1a1.8 1.8 0 1 0 1.3 1.7V9h2.1c.6 2.5 2.5 4.2 5 4.5v2.9c-2-.1-3.8-.9-5-2.1z" fill="#f43f5e" transform="translate(1,1)"/><path d="M21.5 9v12.2a4.8 4.8 0 1 1-3.4-4.6v3.1a1.8 1.8 0 1 0 1.3 1.7V9h2.1c.6 2.5 2.5 4.2 5 4.5v2.9c-2-.1-3.8-.9-5-2.1z" fill="#fff"/></svg>`;
    case 'threads': return `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="2" y="2" width="32" height="32" rx="9" fill="#111827" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/><text x="18" y="25" text-anchor="middle" fill="#fff" font-size="22" font-weight="900">@</text></svg>`;
    case 'fb': return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="16" fill="#2563eb"/><text x="18" y="27" text-anchor="middle" fill="#fff" font-size="26" font-weight="900">f</text></svg>`;
    case 'x': return `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="2" y="2" width="32" height="32" rx="9" fill="#09090b" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/><path d="M10 9h4.2l4.3 6.1L23.7 9H26l-6.4 7.4L26.5 27h-4.2l-4.7-6.7L11.8 27H9.5l6.8-7.9L10 9z" fill="#fff"/></svg>`;
    case 'red': return `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="2" y="2" width="32" height="32" rx="9" fill="#e11d48"/><text x="18" y="23" text-anchor="middle" fill="#fff" font-size="13" font-weight="900">小紅書</text></svg>`;
    case 'line': return `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="2" y="2" width="32" height="32" rx="9" fill="#16a34a"/><text x="18" y="23" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">LINE</text></svg>`;
    case 'wa': return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="16" fill="#22c55e"/><path d="M12.5 11.5c.8-1 2.2-.8 2.8.4l1.1 2.3c.3.7.1 1.5-.5 2l-.9.8c.9 1.6 2.3 3 3.9 3.9l.8-.9c.5-.6 1.3-.8 2-.5l2.3 1.1c1.2.6 1.4 2 .4 2.8-1.4 1.1-3.4 1.4-5.4.4-3.7-1.8-6.7-4.8-8.5-8.5-1-2-.7-4 .4-5.4z" fill="#fff"/></svg>`;
    default: return `<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="15" fill="#4f46e5"/><circle cx="18" cy="18" r="9" fill="none" stroke="#fff" stroke-width="2"/><ellipse cx="18" cy="18" rx="4.5" ry="9" fill="none" stroke="#fff" stroke-width="1.8"/><line x1="9" y1="18" x2="27" y2="18" stroke="#fff" stroke-width="1.8"/></svg>`;
  }
}

const RAW_SOCIAL_CTAS = [
  ['stk-cta-ig-type', 'ig', 'type-follow', '#ec4899', '@alter.ai', '追蹤 IG', '已追蹤 ✓', 'IG 帳號打字＋點擊追蹤（可改帳號）', 'IG Type Handle + Follow Click'],
  ['stk-cta-yt-type', 'yt', 'type-follow', '#ef4444', '@alter.ai', '訂閱頻道', '已訂閱 ✓', 'YouTube 打字＋訂閱開啟小鈴鐺（可改帳號）', 'YouTube Type Handle + Subscribe'],
  ['stk-cta-tt-type', 'tt', 'type-follow', '#22d3ee', '@alter.ai', '追蹤 TikTok', '已追蹤 ✓', 'TikTok 帳號打字＋關注動畫（可改帳號）', 'TikTok Type Handle + Follow'],
  ['stk-cta-th-type', 'threads', 'type-follow', '#6366f1', '@alter.ai', '追蹤 Threads', '已追蹤 ✓', 'Threads 帳號打字＋點擊追蹤（可改帳號）', 'Threads Type Handle + Follow'],
  ['stk-cta-x-type', 'x', 'type-follow', '#38bdf8', '@alter.ai', 'Follow X', 'Following ✓', 'X (Twitter) 帳號打字追蹤卡（可改帳號）', 'X Type Handle + Follow'],
  ['stk-cta-red-type', 'red', 'type-follow', '#e11d48', '@alter.ai', '關注筆記', '已關注 ✓', '小紅書帳號打字＋點擊關注（可改帳號）', 'RED Type Handle + Follow'],
  ['stk-cta-ig-bar', 'ig', 'action-bar', '#ec4899', '@alter.ai', '按讚・收藏・分享這篇', 'IG REELS', 'IG 互動三連條（按讚＋收藏＋分享，可改帳號）', 'IG Like Save Share Bar'],
  ['stk-cta-yt-bar', 'yt', 'action-bar', '#ef4444', '@alter.ai', '按讚・訂閱・開啟通知', 'YOUTUBE', 'YouTube 互動三連條（可改頻道名）', 'YouTube Like Sub Bell Bar'],
  ['stk-cta-tt-bar', 'tt', 'action-bar', '#f43f5e', '@alter.ai', '點心・收藏・轉發給朋友', 'TIKTOK', 'TikTok 互動分享條（可改帳號）', 'TikTok Heart Bookmark Share'],
  ['stk-cta-th-bar', 'threads', 'action-bar', '#818cf8', '@alter.ai', '追蹤・轉發・留言討論', 'THREADS', 'Threads 轉發互動條（可改帳號）', 'Threads Repost Discuss Bar'],
  ['stk-cta-fb-bar', 'fb', 'action-bar', '#2563eb', '@alter.ai', '追蹤專頁・分享給朋友', 'FACEBOOK', 'Facebook 專頁追蹤分享條（可改專頁名）', 'Facebook Page Follow & Share'],
  ['stk-cta-red-bar', 'red', 'action-bar', '#e11d48', '@alter.ai', '點讚・收藏・關注不迷路', '小紅書', '小紅書點讚收藏關注條（可改帳號）', 'RED Like Save Follow Bar'],
  ['stk-cta-ig-dm', 'ig', 'dm-card', '#ec4899', '@alter.ai', '留言「模板」自動私訊發送', 'DM KEYWORD', 'IG 留言關鍵字自動私訊卡（可改帳號與詞）', 'IG Comment Keyword DM Card'],
  ['stk-cta-ig-bio', 'ig', 'dm-card', '#f97316', '@alter.ai', '點擊主頁連結領取資源', 'LINK IN BIO', 'IG 主頁連結引導膠囊（可改帳號）', 'IG Link In Bio Capsule'],
  ['stk-cta-yt-bell', 'yt', 'dm-card', '#ef4444', '@alter.ai', '每週更新・立即訂閱開啟鈴鐺', 'NEW VIDEO', 'YouTube 每週更新訂閱提醒牌（可改頻道）', 'YouTube Weekly Bell Reminder'],
  ['stk-cta-tt-share', 'tt', 'dm-card', '#22d3ee', '@alter.ai', '分享給正在學剪片的朋友', 'SHARE NOW', 'TikTok 分享轉發提醒卡（可改帳號）', 'TikTok Share Prompt Card'],
  ['stk-cta-line-dm', 'line', 'dm-card', '#16a34a', '@alter.ai', '加入官方 LINE 領取免費包', 'LINE OA', '官方 LINE 加入引導卡（可改 ID）', 'LINE Official Account CTA'],
  ['stk-cta-wa-dm', 'wa', 'dm-card', '#22c55e', '@alter.ai', 'WhatsApp 一鍵預約諮詢', 'WHATSAPP', 'WhatsApp 預約諮詢引導卡（可改名稱）', 'WhatsApp Inquiry CTA Card'],
  ['stk-cta-web-url', 'web', 'dm-card', '#4f46e5', 'alter.ai', '瀏覽完整作品集與課程', 'WEBSITE', '官方網站網址打字引導卡（可改網址）', 'Website URL Callout Card'],
  ['stk-cta-fb-page', 'fb', 'type-follow', '#2563eb', '@alter.ai', '追蹤專頁', '已追蹤 ✓', 'Facebook 專頁打字＋點擊追蹤（可改專頁）', 'Facebook Type + Follow Click'],
  ['stk-cta-x-repost', 'x', 'action-bar', '#38bdf8', '@alter.ai', '轉貼分享・收藏書籤', 'X / TWITTER', 'X 轉貼與書籤互動條（可改帳號）', 'X Repost & Bookmark Bar'],
  ['stk-cta-multi-3', 'ig', 'multi-row', '#f97316', '@alter.ai', 'IG・YouTube・TikTok 同步追蹤', 'ALL PLATFORMS', '三平台合一追蹤片尾條（可改統一帳號）', 'IG + YT + TikTok Unified CTA'],
  ['stk-cta-multi-4', 'threads', 'multi-row', '#6366f1', '@alter.ai', 'IG・Threads・YouTube・小紅書', 'FOLLOW ALL', '四平台創作者帳號總覽卡（可改統一帳號）', '4-Platform Creator Handle Bar'],
  ['stk-cta-search-follow', 'ig', 'type-follow', '#f59e0b', '@alter.ai', '搜尋並追蹤', '已追蹤 ✓', '搜尋框打出帳號名＋追蹤（可改帳號）', 'Search Handle + Follow Click'],
];

export const SOCIAL_CTA_PRESETS = RAW_SOCIAL_CTAS.map(([id, platform, style, accent, defaultHandle, ctaText, doneText, zh, en]) => ({
  id,
  alias: id.replace(/^stk-/, ''),
  category: 'stickers',
  mediaKind: 'svg',
  isSocialCta: true,
  platform,
  ctaStyle: style,
  group: 'social-cta',
  groupZh: '多平台追蹤 CTA（可改帳號）',
  groupEn: 'Editable Social Follow CTA',
  groupLabels: named('social-cta', '多平台追蹤 CTA（可改帳號）', 'Editable Social Follow CTA'),
  accent,
  defaultHandle,
  ctaText,
  doneText,
  defaultItems: [defaultHandle, ctaText],
  dur: 3.0,
  slots: 0,
  labels: named(id, zh, en),
  desc: [`支援自由修改 @帳號名稱與行動呼籲文字，自帶平台圖示與動態點擊效果`, `Editable @handle & CTA text with platform logo and animated click`],
  releaseWeek: '2026-W52',
  isNew: true,
  freeBuiltIn: true,
}));

export const STICKER_SVG_PRESETS = [
  ...SOCIAL_CTA_PRESETS,
  ...RAW_STICKERS.map(([id, group, accent, zh, en]) => {
    const cm = catMap.get(group) || { zh: '貼圖', en: 'Sticker' };
    return {
      id,
      alias: id.replace(/^stk-/, ''),
      category: 'stickers',
      mediaKind: 'svg',
      group,
      groupZh: cm.zh,
      groupEn: cm.en,
      groupLabels: named(group, cm.zh, cm.en),
      accent,
      dur: 2.4,
      slots: 0,
      labels: named(id, zh, en),
      desc: [`${cm.zh}・純向量透明動態貼圖`, `${cm.en} · Animated transparent vector sticker`],
      svg: buildSvg(id, accent),
      releaseWeek: '2026-W52',
      isNew: true,
      freeBuiltIn: true,
    };
  }),
];

export const GIF_MOTION_PRESETS = RAW_GIFS.map(([id, group, shape, accent, sec, label, sub, zh, en]) => {
  const cm = catMap.get(group) || { zh: '動態 GIF', en: 'Animated GIF' };
  const def = { id, shape, accent, sec, label, sub };
  return {
    id,
    alias: id,
    category: 'gifs',
    mediaKind: 'gif',
    group,
    groupZh: cm.zh,
    groupEn: cm.en,
    groupLabels: named(group, cm.zh, cm.en),
    shape,
    accent,
    sec,
    label,
    sub,
    dur: 2.2,
    slots: 0,
    labels: named(id, zh, en),
    desc: [`${cm.zh}・可商用真實循環動態 GIF 貼層`, `${cm.en} · Commercial-safe looping animated GIF overlay`],
    svg: buildGifSvg(def),
    releaseWeek: '2026-W52',
    isNew: true,
    freeBuiltIn: true,
  };
});

export const ALL_STICKER_GIF_PRESETS = [...STICKER_SVG_PRESETS, ...GIF_MOTION_PRESETS];
export const STICKER_MAP = new Map(ALL_STICKER_GIF_PRESETS.map((s) => [s.id, s]));
export const GIF_MAP = new Map(GIF_MOTION_PRESETS.map((s) => [s.id, s]));
export const isStickerPreset = (id) => STICKER_MAP.has(String(id || ''));
export const isGifPreset = (id) => GIF_MAP.has(String(id || ''));

export function renderStickerScene({ id, sc, accent, opacity = 1, duration = 2.4, lines = [], esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])) }) {
  const st = STICKER_MAP.get(String(id || ''));
  if (!st) return null;
  const effAccent = accent || st.accent || '#f97316';
  const root = `#${sc}-stk`;
  const q = (sel) => JSON.stringify(`${root}${sel}`);

  // Editable Multi-Platform Social CTA Overlays (live @handle typing + follow/subscribe click + share bar!)
  if (st.isSocialCta) {
    const handle = (lines[0] && String(lines[0]).trim()) || st.defaultHandle || '@alter.ai';
    const cta = (lines[1] && String(lines[1]).trim()) || st.ctaText || '追蹤';
    const doneTxt = st.doneText || '已追蹤 ✓';
    const logo = platformLogoSvg(st.platform);
    const multiLogos = st.ctaStyle === 'multi-row'
      ? (st.id === 'stk-cta-multi-4'
        ? `${platformLogoSvg('ig')}${platformLogoSvg('threads')}${platformLogoSvg('yt')}${platformLogoSvg('red')}`
        : `${platformLogoSvg('ig')}${platformLogoSvg('yt')}${platformLogoSvg('tt')}`)
      : logo;
    if (st.ctaStyle === 'type-follow') {
      const chars = Array.from(handle);
      const css = `${root}{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:${opacity};font-family:"Noto Sans CJK TC","PingFang TC",system-ui,sans-serif;}` +
        `${root} .sc-pill{position:relative;display:flex;align-items:center;gap:2.6cqmin;padding:2.2cqmin 3.2cqmin;border-radius:999px;background:rgba(12,15,24,.90);border:2px solid ${effAccent};box-shadow:0 12px 32px rgba(0,0,0,.48);max-width:92%;}` +
        `${root} .sc-ico{width:8.5cqmin;height:8.5cqmin;display:grid;place-items:center;flex:none;}${root} .sc-ico svg{width:100%;height:100%;}` +
        `${root} .sc-h{font-size:clamp(14px,5cqmin,38px);font-weight:900;color:#fff;white-space:nowrap;letter-spacing:.01em;}` +
        `${root} .sc-tw{display:inline-block;opacity:0;}` +
        `${root} .sc-cur{display:inline-block;width:2px;height:1em;margin-left:2px;background:${effAccent};vertical-align:middle;}` +
        `${root} .sc-btn{position:relative;padding:1.4cqmin 3cqmin;border-radius:999px;background:${effAccent};color:#fff;font-size:clamp(12px,3.8cqmin,28px);font-weight:900;white-space:nowrap;flex:none;}` +
        `${root} .sc-btn-done{position:absolute;inset:0;display:grid;place-items:center;border-radius:999px;background:#16a34a;color:#fff;opacity:0;}` +
        `${root} .sc-ptr{position:absolute;right:4cqmin;bottom:-4.5cqmin;width:7cqmin;height:7cqmin;filter:drop-shadow(0 3px 6px rgba(0,0,0,.5));}`;
      const html = `<div id="${sc}-stk"><div class="sc-pill"><span class="sc-ico">${logo}</span><span class="sc-h">${chars.map((c)=>`<span class="sc-tw">${esc(c)}</span>`).join('')}<i class="sc-cur"></i></span><span class="sc-btn">${esc(cta)}<b class="sc-btn-done">${esc(doneTxt)}</b></span><svg class="sc-ptr" viewBox="0 0 24 24"><path d="M5 3l14 9-6.2 1.8L10 20z" fill="#fff" stroke="#111827" stroke-width="1.6"/></svg></div></div>`;
      const gsapScript = `
        tl.fromTo(${q(' .sc-pill')},{scale:0.75,opacity:0,y:16},{scale:1,opacity:1,y:0,duration:0.4,ease:'back.out(1.7)'},0.04);
        tl.fromTo(${q(' .sc-tw')},{opacity:0},{opacity:1,duration:0.01,stagger:0.06},0.22);
        tl.fromTo(${q(' .sc-cur')},{opacity:1},{opacity:0,duration:0.28,repeat:5,yoyo:true,ease:'steps(1)'},0.1);
        tl.fromTo(${q(' .sc-ptr')},{x:22,y:22,opacity:0},{x:0,y:0,opacity:1,duration:0.35,ease:'power2.out'},0.85);
        tl.to(${q(' .sc-btn')},{scale:0.88,duration:0.1,yoyo:true,repeat:1},1.18);
        tl.to(${q(' .sc-btn-done')},{opacity:1,duration:0.18},1.28);
      `;
      return { css, html, gsapScript, meta: st };
    }
    const css = `${root}{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:${opacity};font-family:"Noto Sans CJK TC","PingFang TC",system-ui,sans-serif;}` +
      `${root} .sc-card{display:flex;flex-direction:column;align-items:center;gap:1.8cqmin;padding:3cqmin 4.2cqmin;border-radius:3.2cqmin;background:rgba(12,15,24,.90);border:2px solid ${effAccent};box-shadow:0 14px 36px rgba(0,0,0,.5);max-width:92%;}` +
      `${root} .sc-top{display:flex;align-items:center;gap:2.2cqmin;}${root} .sc-top svg{width:7.8cqmin;height:7.8cqmin;}` +
      `${root} .sc-handle{font-size:clamp(15px,5.6cqmin,44px);font-weight:900;color:#fff;white-space:nowrap;}` +
      `${root} .sc-cta{padding:1.2cqmin 3cqmin;border-radius:999px;background:${effAccent};color:#fff;font-size:clamp(12px,4cqmin,30px);font-weight:800;white-space:nowrap;}` +
      `${root} .sc-tag{font:800 2.7cqmin/1 ui-monospace,monospace;letter-spacing:.14em;color:rgba(255,255,255,.72);}`;
    const html = `<div id="${sc}-stk"><div class="sc-card"><div class="sc-top">${multiLogos}<span class="sc-handle">${esc(handle)}</span></div><div class="sc-cta">${esc(cta)}</div><span class="sc-tag">${esc(doneTxt)}</span></div></div>`;
    const gsapScript = `
      tl.fromTo(${q(' .sc-card')},{scale:0.7,opacity:0,y:18},{scale:1,opacity:1,y:0,duration:0.46,ease:'back.out(1.7)'},0.05);
      tl.to(${q(' .sc-cta')},{scale:1.08,duration:0.45,yoyo:true,repeat:2,ease:'sine.inOut'},0.55);
    `;
    return { css, html, gsapScript, meta: st };
  }

  const svg = st.mediaKind === 'gif'
    ? buildGifSvg({ ...st, accent: effAccent })
    : buildSvg(st.id, effAccent);
  const css = `${root}{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:${opacity};}` +
    `${root} .sk-wrap{width:56cqmin;height:56cqmin;display:grid;place-items:center;filter:drop-shadow(0 8px 22px rgba(0,0,0,.42));}` +
    `${root} svg{width:100%;height:100%;overflow:visible;}`;
  const html = `<div id="${sc}-stk"><div class="sk-wrap">${svg}</div></div>`;
  const gsapScript = `
    tl.fromTo(${q(' .sk-wrap')},{scale:0.3,opacity:0,rotation:-8},{scale:1,opacity:1,rotation:0,duration:0.46,ease:'back.out(1.8)'},0.04);
    if(document.querySelector(${q(' .sk-draw')})){tl.fromTo(${q(' .sk-draw')},{strokeDasharray:600,strokeDashoffset:600},{strokeDashoffset:0,duration:0.85,ease:'power2.out'},0.10);}
    if(document.querySelector(${q(' .sk-draw2')})){tl.fromTo(${q(' .sk-draw2')},{strokeDasharray:600,strokeDashoffset:600},{strokeDashoffset:0,duration:0.75,ease:'power2.out'},0.30);}
    if(document.querySelector(${q(' .sk-pulse')})){tl.to(${q(' .sk-pulse')},{scale:1.12,transformOrigin:'50% 50%',duration:0.50,yoyo:true,repeat:3,ease:'sine.inOut'},0.25);}
    if(document.querySelector(${q(' .sk-spin')})){tl.to(${q(' .sk-spin')},{rotation:360,transformOrigin:'50% 50%',duration:${duration.toFixed(2)},ease:'none'},0);}
    if(document.querySelector(${q(' .sk-swing')})){tl.fromTo(${q(' .sk-swing')},{rotation:-14,transformOrigin:'50% 10%'},{rotation:14,duration:0.52,yoyo:true,repeat:3,ease:'sine.inOut'},0.18);}
    if(document.querySelector(${q(' .sk-float')})){tl.to(${q(' .sk-float')},{y:-14,duration:0.55,yoyo:true,repeat:3,ease:'sine.inOut'},0.14);}
    if(document.querySelector(${q(' .sk-blink')})){tl.to(${q(' .sk-blink')},{opacity:0.15,duration:0.32,yoyo:true,repeat:5,ease:'steps(1)'},0.08);}
    if(document.querySelector(${q(' .sk-bar')})){tl.to(${q(' .sk-bar')},{scaleY:0.38,transformOrigin:'50% 50%',stagger:0.07,duration:0.28,yoyo:true,repeat:5,ease:'sine.inOut'},0.08);}
  `;
  return { css, html, gsapScript, meta: st };
}
