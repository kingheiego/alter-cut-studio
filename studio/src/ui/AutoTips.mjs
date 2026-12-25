// 全域懸停提示：圖示掣（冇可見文字）只有 aria-label 時，滑鼠停留就顯示同一款 .ac-tip 名稱提示。
// 已經用 <Tool>（data-tip）或有 title 嘅掣唔會重複顯示。觸控裝置唔啟用。
export function installAutoTips() {
  if (typeof window === 'undefined' || window.__acAutoTips) return;
  window.__acAutoTips = true;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let tip = null;
  let timer = 0;
  let current = null;
  const hide = () => {
    clearTimeout(timer);
    current = null;
    if (tip) { tip.remove(); tip = null; }
  };
  const labelOf = (el) => {
    if (!el || el.hasAttribute('data-tip') || el.hasAttribute('title') || el.disabled) return '';
    const label = (el.getAttribute('aria-label') || '').trim();
    if (!label) return '';
    const text = (el.textContent || '').replace(/\s+/g, '');
    return text.length > 1 ? '' : label;
  };
  const show = (el, label) => {
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    tip = document.createElement('span');
    tip.className = 'ac-tip';
    tip.setAttribute('role', 'tooltip');
    tip.textContent = label;
    tip.style.left = `${Math.min(innerWidth - 96, Math.max(96, r.left + r.width / 2))}px`;
    tip.style.top = `${r.bottom + 34 < innerHeight ? r.bottom + 5 : r.top - 28}px`;
    document.body.appendChild(tip);
  };
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest?.('button, [role="button"], a');
    if (el === current) return;
    hide();
    const label = labelOf(el);
    if (!label) return;
    current = el;
    timer = setTimeout(() => { if (current === el && el.isConnected) show(el, label); }, 350);
  }, true);
  document.addEventListener('pointerout', (e) => {
    if (current && !current.contains(e.relatedTarget)) hide();
  }, true);
  for (const ev of ['pointerdown', 'scroll', 'keydown', 'blur']) window.addEventListener(ev, hide, true);
}
