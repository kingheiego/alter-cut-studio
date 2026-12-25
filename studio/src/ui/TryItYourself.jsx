// Optional "查看 AI 修改" walkthrough, built on driver.js (MIT, nilbuild/driver.js).
// It never opens by itself. A small icon button shows a dot and one short shake when new AI
// changes arrive; the walkthrough starts only when the owner clicks it.
// driver.js points at the REAL timeline block and the REAL field that changed; every step has
// 上一步／下一步／關閉, Esc closes, and the rest of the editor stays usable while it is open.
import React, { useEffect, useState } from 'react';
import { driver } from 'driver.js';
import { flushSync } from 'react-dom';
import { findFieldEl, getLastTeachSteps, onLastTeachSteps } from './AgentTeachReplay.jsx';
import { reducedMotion } from './LiveTheatreStore.mjs';
import { T } from './tr.mjs';
import { Icons } from './icons.jsx';
import { useNudge } from './useNudge.mjs';

const tlSel = (step) => `[data-tl-key="${CSS.escape(step.tlKey)}"]`;

function buildSteps(steps) {
  const out = [];
  steps.forEach((st, i) => {
    const n = `${i + 1}/${steps.length}`;
    out.push({
      element: () => {
        flushSync(() => window.dispatchEvent(new Event('alter-show-timeline')));
        flushSync(() => window.dispatchEvent(new CustomEvent('alter-reveal-component',{detail:st.tlKey})));
        const el = document.querySelector(tlSel(st));
        try { el?.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch {}
        return el;
      },
      popover: {
        title: `${n} ${T(st.label)}`,
        description: `${st.name}<br><small>${T('AI 已修改時間軸上的這個項目。點擊即可選取，或按「下一步」。')}</small>`,
        side: 'top',
        align: 'start',
        showButtons: ['previous', 'next', 'close'],
      },
      // Optional: clicking the real block also moves on (blocks select on pointerdown).
      advanceOn: { event: ['pointerdown', 'click'] },
    });
    if (st.field?.hints?.length) {
      out.push({
        element: () => {
          // Make sure the right item is selected even if the owner pressed 下一步 instead of clicking it.
          // Driver measures synchronously, so commit the new selection and drawer first.
          flushSync(() => {
            window.dispatchEvent(new CustomEvent('alter-select-item', { detail: { tlKey: st.tlKey } }));
            window.dispatchEvent(new Event('alter-open-inspector'));
          });
          const f = findFieldEl(st);
          // open a folded section first, the same way the replay did
          const sec = f?.closest('.ac-insp-section');
          if (sec && !sec.classList.contains('is-open')) flushSync(() => sec.querySelector('.ac-insp-section-head')?.click());
          return findFieldEl(st) || document.querySelector('.ac-inspector');
        },
        popover: {
          title: `${n} ${T('已修改的欄位')}`,
          description: `${T(st.field.hints[0])}${st.field.from ? `${T('：')}<s>${String(st.field.from).replace(/</g, '&lt;')}</s> →` : T('：')} <b>${String(st.field.to || '').replace(/</g, '&lt;')}</b><br><small>${T('可在此欄位自行調整。')}</small>`,
          side: 'left',
          align: 'center',
          showButtons: ['previous', 'next', 'close'],
        },
      });
    }
  });
  return out;
}

export function startWalkthrough(steps = getLastTeachSteps()) {
  if (!steps.length) return;
  const outside = (event) => {
    if (!event.target.closest?.('.driver-popover, .driver-active-element, .ac-walk-btn')) d.destroy();
  };
  const d = driver({
    onDestroyed: () => document.removeEventListener('pointerdown', outside, true),
    steps: buildSteps(steps),
    waitForElement: 1500,
    animate: !reducedMotion(),
    smoothScroll: true,
    allowClose: true,
    allowPageInteraction: true,
    overlayClickBehavior: 'close',
    allowKeyboardControl: true,
    overlayOpacity: 0.18,
    stagePadding: 4,
    stageRadius: 6,
    popoverClass: 'ac-tour-popover',
    showProgress: false,
    nextBtnText: T('下一步'),
    prevBtnText: T('上一步'),
    doneBtnText: T('完成'),
    closeBtnLabel: T('關閉'),
  });
  d.drive();
  document.addEventListener('pointerdown', outside, true);
}

// Icon button for the AI status bar / toolbar. Disabled until there is something to explain.
// When new changes arrive it shows a dot and shakes once (no motion with reduced-motion).
export function WalkthroughButton({ className = '' }) {
  const [steps, setSteps] = useState(() => getLastTeachSteps());
  const [fresh, setFresh] = useState(false);
  const [seq, setSeq] = useState(0);
  const nudge = useNudge(seq);
  useEffect(() => onLastTeachSteps((s) => {
    setSteps(s);
    if (s.length) { setFresh(true); setSeq((n) => n + 1); }
  }), []);
  const n = steps.length;
  const label = n ? `${T('查看 AI 修改')}${T('（')}${n}${T('）')}` : T('查看 AI 修改');
  return (
    <button
      type="button"
      className={`ac-icon-btn xs ac-walk-btn ${fresh ? 'has-new' : ''} ${nudge} ${className}`}
      aria-label={label}
      title={n ? label : T('AI 修改後，可在此逐步查看修改位置')}
      disabled={!n}
      onClick={() => { setFresh(false); startWalkthrough(steps); }}
    >
      <Icons.HelpCircle size={13} />
      {fresh && <i className="ac-walk-dot" aria-hidden="true" />}
    </button>
  );
}
