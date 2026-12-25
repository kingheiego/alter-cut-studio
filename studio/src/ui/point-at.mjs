// 搜尋揀咗一個設定：打開佢所在嘅面板，捲到嗰格，再閃一閃框住佢。
export function pointAt(name) {
  let tries = 0;
  const seen = (el) => el.getClientRects().length > 0;
  const find = () => {
    const el = [...document.querySelectorAll(`[data-find-at="${name}"]`)].find(seen);
    if (!el) {
      // 手機：喺第二個類別入面，先轉過去再搵
      const sec = document.querySelector(`[data-phone-sec][hidden] [data-find-at="${name}"]`)?.closest('[data-phone-sec]');
      if (sec) window.dispatchEvent(new CustomEvent('ac-phone-sec', { detail: sec.dataset.phoneSec }));
      if (++tries < 20) setTimeout(find, 80); return;
    }
    if (el.matches('.ac-ptile')) el.click();
    const fold = el.closest('.ac-insp-section');
    if (fold && !fold.classList.contains('is-open')) { fold.querySelector('.ac-insp-section-head')?.click(); setTimeout(() => show(el), 260); } else show(el);
  };
  const show = (el) => {
    el.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    el.classList.remove('ac-found'); void el.offsetWidth; el.classList.add('ac-found');
    setTimeout(() => el.classList.remove('ac-found'), 2400);
  };
  setTimeout(find, 60);
}
