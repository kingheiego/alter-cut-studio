// 展示館畫面：擁有人版同公開版共用。呢度唔准 import 任何效果資料，公開版先唔會連源碼一齊帶出去。
export const LANGS = ['zh', 'en', 'ko', 'ja'], HTML_LANG = ['zh-Hant', 'en', 'ko', 'ja'];
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch {} return null; };
const studioLang = (() => { const raw = store('alter.v5.lang'); if (raw === null) return ''; try { const v = JSON.parse(raw); if (typeof v === 'number' && LANGS[v]) return LANGS[v]; if (typeof v === 'string') { const s = v.toLowerCase(); if (s.startsWith('zh')) return 'zh'; if (LANGS.includes(s)) return s; } } catch {} return ''; })();
const qRaw = (new URLSearchParams(location.search).get('lang') || '').toLowerCase();
const q = qRaw.startsWith('zh') ? 'zh' : LANGS.includes(qRaw) ? qRaw : '';
const nav = (navigator.language || '').toLowerCase();
const fallbackLang = nav.startsWith('ko') ? 'ko' : nav.startsWith('ja') ? 'ja' : 'zh';
export const state = { lang: Math.max(0, LANGS.indexOf(q || store('ac-showcase-lang') || studioLang || fallbackLang)) };
export const L = (...n) => n[state.lang] || n[1] || n[0];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const $ = (s, el = document) => el.querySelector(s);
const ICON = { play: 'M8 5.5v13l10.5-6.5z', x: 'M6 6l12 12M18 6L6 18', left: 'M14.5 5.5L8 12l6.5 6.5', right: 'M9.5 5.5L16 12l-6.5 6.5', search: 'M11 4a7 7 0 105 12l4 4M11 4a7 7 0 015 12', moon: 'M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z', lock: 'M7 11V8a5 5 0 0110 0v3M5.5 11h13v9h-13z', copy: 'M9 9h11v11H9zM5 15H4V4h11v1' };
export const icon = (k, z = 18) => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="${k === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function setTheme(t) { document.documentElement.dataset.theme = t; store('ac-showcase-theme', t); }
setTheme(store('ac-showcase-theme') || 'light');
export function setLang(i) { state.lang = i; store('ac-showcase-lang', LANGS[i]); document.documentElement.lang = HTML_LANG[i]; }
setLang(state.lang);

export function header({ search = false, action = '' } = {}) {
  return `<header class="top"><a class="logo" href="#top"><img src="mark.svg" alt="" width="26" height="26"><b>Alter Cut</b><span>${L('展示館', 'Showcase', '쇼케이스', 'ショーケース')}</span></a>
    ${search ? `<label class="find">${icon('search', 17)}<input id="q" type="search" autocomplete="off" placeholder="${L('搜尋效果、貼圖、聲音', 'Search effects, stickers, sounds', '효과·스티커·소리 검색', '効果・ステッカー・音を検索')}" aria-label="${L('搜尋', 'Search', '검색', '検索')}"></label>` : '<span class="gap"></span>'}
    <div class="tools"><select id="lang" aria-label="${L('語言', 'Language', '언어', '言語')}">${['繁體中文', 'English', '한국어', '日本語'].map((n, i) => `<option value="${i}"${i === state.lang ? ' selected' : ''}>${n}</option>`).join('')}</select><button type="button" id="theme" class="icon" aria-label="${L('深色或淺色', 'Dark or light', '다크/라이트', 'ダーク／ライト')}">${icon('moon')}</button>${action}</div></header>`;
}
export function bindHeader(redraw) {
  $('#lang').onchange = (e) => { setLang(Number(e.target.value)); redraw(); };
  $('#theme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
}

// 一格媒體：封面先出，入畫面先載片；同時最多六條
const live = new Set();
const seen = new IntersectionObserver((list) => {
  for (const e of list) { const v = e.target; if (e.intersectionRatio >= 0.6 && !calm()) { if (live.size < 6) { live.add(v); if (!v.src) v.src = v.dataset.src; v.play().then(() => v.classList.add('on')).catch(() => {}); } } else if (live.delete(v)) { v.pause(); } }
}, { threshold: [0, 0.6] });
export const media = (x, { auto = false, eager = false } = {}) => `<span class="pic"${x.ratio ? ` style="aspect-ratio:${x.ratio}"` : ''}>${x.poster ? `<img src="${esc(x.poster)}" alt="" loading="${eager ? 'eager' : 'lazy'}" decoding="async">` : `<i class="blank">${esc(x.blank || x.title)}</i>`}${x.video ? `<video muted loop playsinline preload="none" data-src="${esc(x.video)}"${auto ? ' data-auto' : ''} aria-hidden="true"></video>` : ''}</span>`;
export function wake(root) {
  for (const v of root.querySelectorAll('video[data-auto]:not([data-w])')) { v.dataset.w = 1; seen.observe(v); }
  for (const v of root.querySelectorAll('video:not([data-auto]):not([data-w])')) { v.dataset.w = 1; const c = v.closest('.card, .hero-card'); if (matchMedia('(hover: none)').matches) { seen.observe(v); continue; } c.addEventListener('pointerenter', () => { if (calm()) return; if (!v.src) v.src = v.dataset.src; v.play().then(() => v.classList.add('on')).catch(() => {}); }); c.addEventListener('pointerleave', () => { v.pause(); v.classList.remove('on'); }); }
}

export function weekSection({ title, range, note, items, footer = '' }) {
  return `<section class="week" id="top"><div class="week-text"><p class="range">${esc(range)}</p><h1>${title}</h1><ol>${items.map((x, i) => `<li><button type="button" data-open="${i}"><b>${esc(x.title)}</b><span>${esc(x.use || '')}</span></button></li>`).join('')}</ol>${note ? `<p class="note">${esc(note)}</p>` : ''}${footer}</div>
    <div class="week-cards">${items.map((x, i) => `<button type="button" class="hero-card" data-open="${i}" aria-label="${esc(x.title)}">${media(x, { auto: true, eager: true })}</button>`).join('')}</div></section>`;
}

// 放大睇：方向鍵、左右滑、Esc；背後唔會跟住捲
export function lightbox(list, at, { side = () => '', bind = () => {} } = {}) {
  let i = at, x0 = null; const back = document.activeElement, d = document.createElement('dialog'); d.className = 'lb'; document.body.append(d);
  const draw = () => { const x = list[i], many = list.length > 1; d.setAttribute('aria-label', x.title);
    d.innerHTML = `<div class="lb-stage">${x.html || (x.video ? `<video src="${esc(x.video)}" poster="${esc(x.poster || '')}" autoplay muted loop playsinline controls></video>` : x.poster ? `<img src="${esc(x.poster)}" alt="${esc(x.title)}">` : `<i class="blank">${esc(x.title)}</i>`)}</div><aside><button type="button" class="icon lb-x" aria-label="${L('關閉', 'Close', '닫기', '閉じる')}">${icon('x')}</button><h2>${esc(x.title)}</h2>${x.use ? `<p class="use">${esc(x.use)}</p>` : ''}${side(x)}${many ? `<div class="lb-nav"><button type="button" class="icon" data-go="-1" aria-label="${L('上一個', 'Previous', '이전', '前へ')}">${icon('left')}</button><span>${i + 1} / ${list.length}</span><button type="button" class="icon" data-go="1" aria-label="${L('下一個', 'Next', '다음', '次へ')}">${icon('right')}</button></div>` : ''}</aside>`;
    $('.lb-x', d).onclick = close; for (const b of d.querySelectorAll('[data-go]')) b.onclick = () => go(Number(b.dataset.go)); bind(x, d, (n) => { list[i] = n; draw(); }); };
  const go = (n) => { if (list.length > 1) { i = (i + n + list.length) % list.length; draw(); } }, close = () => d.close();
  d.addEventListener('keydown', (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
  d.addEventListener('pointerdown', (e) => { x0 = e.pointerType === 'touch' && !e.target.closest('input,.styles') ? e.clientX : null; }); d.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 60) go(e.clientX < x0 ? 1 : -1); x0 = null; });
  d.addEventListener('click', (e) => { if (e.target === d) close(); }); d.addEventListener('close', () => { document.documentElement.classList.remove('locked'); d.remove(); back?.focus?.({ preventScroll: true }); });
  document.documentElement.classList.add('locked'); draw(); d.showModal(); $('.lb-x', d).focus();
}
export const dates = ([a, b]) => { const f = (x) => (state.lang === 1 ? `${x.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][x.getUTCMonth()]}` : L(`${x.getUTCMonth() + 1} 月 ${x.getUTCDate()} 日`, '', `${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일`, `${x.getUTCMonth() + 1}月${x.getUTCDate()}日`)); return `${f(a)} – ${f(b)}`; };
