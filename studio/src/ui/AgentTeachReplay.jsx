// "Watch the AI edit like a person" replay.
// When an AI/MCP patch arrives, the change is already saved. This overlay then replays, one real
// change at a time, the path a human would take in this same UI:
//   1. move to the real timeline block   2. real click on it (selects it through the normal UI)
//   3. move to the real inspector field that changed   4. show "old -> new" next to that field
// Nothing is faked: every target is a live DOM element measured with getBoundingClientRect, the
// click is the same pointer event a user would send, and a step whose element cannot be found is
// skipped with a "待定位" note instead of pointing somewhere else. Idle = no motion.
import React, { useEffect, useRef, useState } from 'react';
import { useLT, reducedMotion, clearRealCursorAction } from './LiveTheatreStore.mjs';
import { T } from './tr.mjs';

const COLOR = '#6366f1';
const wait = (ms) => new Promise((r) => { const t0 = Date.now(); const tick = () => (skipFlag || Date.now() - t0 >= ms ? r() : setTimeout(tick, 40)); tick(); });
const frames = (n = 2) => new Promise((r) => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });

let queue = [];
let running = false;
let listener = null;
// Last replayed steps, kept so the owner can press "換你試" and redo them with a guided tour.
let lastSteps = [];
let lastAt = 0;
const lastListeners = new Set();
export const getLastTeachSteps = () => lastSteps;
export const onLastTeachSteps = (fn) => { lastListeners.add(fn); return () => lastListeners.delete(fn); };
export const teachIsRunning = () => running || queue.length > 0;
let skipFlag = false;
// The replay is only an explanation; the change is already saved. Skipping never undoes anything.
let hideNow = null;
export function skipTeach() { queue = []; skipFlag = true; hideNow?.(); }

export function enqueueTeachSteps(steps, meta = {}) {
  if (!Array.isArray(steps) || !steps.length) return;
  queue.push(...steps.map((s, i) => ({ ...s, n: i + 1, total: steps.length, actor: meta.actor || 'AI' })));
  // Practice list = the recent hands-on edits (deletes cannot be practised on a block that is gone).
  // Edits within 90 s of each other form one session; keep the latest 4, newest last.
  const now = Date.now();
  if (now - lastAt > 90000) lastSteps = [];
  lastAt = now;
  const practice = steps.filter((s) => s.op !== 'remove' && s.tlKey);
  lastSteps = [...lastSteps.filter((o) => !steps.some((p) => (p.removedKey || p.tlKey) === o.tlKey)), ...practice].slice(-4);
  lastListeners.forEach((fn) => fn(lastSteps));
  if (queue.length > 12) queue = queue.slice(-12); // never build an endless backlog
  listener?.();
}

function visible(r) {
  return r && r.width > 2 && r.height > 2 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
}

function findTimelineEl(step) {
  try { return document.querySelector(`[data-tl-key="${CSS.escape(step.tlKey)}"]`); } catch { return null; }
}

// Inspector: find the input whose label text matches one of the hints.
export function findFieldEl(step) {
  const panel = document.querySelector('.ac-inspector');
  if (!panel || !step.field?.hints?.length) return null;
  const labels = [...panel.querySelectorAll('.ac-field, .ac-value-field, label')];
  for (const hint of step.field.hints.flatMap((key) => [T(key), key])) {
    for (const lb of labels) {
      const head = lb.querySelector(':scope > span, .ac-field-head-row > span');
      const txt = (head?.textContent || '').trim();
      if (!txt || !(txt === hint || txt.startsWith(hint))) continue;
      const ctl = lb.querySelector('textarea, input:not([type=range]):not([type=checkbox]), .ac-seg-group, .ac-select-trigger, select');
      if (ctl) return ctl;
    }
  }
  return null;
}

function revealIn(el, container) {
  if (!el) return;
  try { el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' }); } catch {}
  if (container && document.scrollingElement) document.scrollingElement.scrollTop = 0;
}

// Where a block lives (or lived) on its lane: used to show a ghost for deleted items.
function laneBox(step) {
  if (step.oldBox?.absolute) return step.oldBox.absolute;
  let lane = null;
  try { lane = document.querySelector(`.ac-timeline [data-lane="${CSS.escape(step.lane || step.track)}"]`); } catch {}
  if (!lane) return null;
  const lr = lane.getBoundingClientRect();
  if (step.oldBox?.width) {
    const { x, y, width, height } = step.oldBox;
    const left = lr.left + x, top = lr.top + y;
    return { left, top, width, height, right: left + width, bottom: top + height };
  }
  const pps = Number(lane.dataset.pps) || 104;
  const left = lr.left + Number(step.timeSec || 0) * pps;
  const width = Math.max(28, Number(step.dur || 1) * pps);
  return { left, top: lr.top + 3, width, height: Math.min(lr.height - 6, 34), right: left + width, bottom: lr.top + 3 + Math.min(lr.height - 6, 34) };
}

function realClick(el) {
  const r = el.getBoundingClientRect();
  const x = r.left + Math.min(r.width / 2, 40);
  const y = r.top + r.height / 2;
  const opt = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerId: 91, pointerType: 'mouse', isPrimary: true };
  el.dispatchEvent(new PointerEvent('pointerdown', opt));
  window.dispatchEvent(new PointerEvent('pointerup', opt));
  el.dispatchEvent(new PointerEvent('pointerup', opt));
  el.dispatchEvent(new MouseEvent('click', opt));
}

export function AgentTeachReplay() {
  const { ui } = useLT();
  const enabled = Boolean(ui.swarmFx && ui.cursors) && !reducedMotion();
  const [state, setState] = useState(null); // { x, y, ring, label, sub, phase, tip }
  const alive = useRef(true);
  const userTouched = useRef(0);

  useEffect(() => {
    alive.current = true;
    const onUser = (e) => {
      if (!e.isTrusted) return;
      if (e.type === 'keydown' && e.key === 'Escape' && (running || queue.length)) { skipTeach(); return; }
      if (e.target?.closest?.('.ac-teach-skip')) return;
      userTouched.current = Date.now();
      if (running || queue.length) skipTeach();
    };
    window.addEventListener('pointerdown', onUser, true);
    window.addEventListener('keydown', onUser, true);
    const run = async () => {
      if (running) return;
      running = true;
      let autoComponent;
      const touchedBefore = userTouched.current;
      try {
        clearRealCursorAction();
        skipFlag = false;
        while (alive.current && queue.length && !skipFlag) {
          const step = queue.shift();
          autoComponent = step.autoComponent;
          if (!enabled) { queue = []; break; }
          // People win: if the owner is working right now, do not steal their selection.
          if (Date.now() - userTouched.current < 1500) { queue = []; setState(null); break; }
          const head = `${T(step.label)} · ${T(step.name)}`;
          const count = step.total > 1 ? `${step.n}/${step.total}` : '';
          if (step.op === 'remove') {
            // The block is already gone: draw where it was, then strike it out. No click, nothing to select.
            window.dispatchEvent(new CustomEvent('alter-scroll-timeline', { detail: { timeSec: Number(step.timeSec || 0) } }));
            await frames(4);
            if (skipFlag) break;
            const g = laneBox(step);
            if (!g || !visible(g)) { setState({ pending: true, label: `${T('待定位')} · ${head}` }); await wait(900); continue; }
            setState({ x: g.left + Math.min(g.width / 2, 40), y: g.top + g.height / 2, ring: null, ghost: { ...g, name: step.name, gone: false }, label: head, count, phase: 'move' });
            await wait(560);
            setState((st) => st && { ...st, phase: 'click', tip: step.field ? { from: step.field.from, to: '' } : null });
            await wait(260);
            setState((st) => st && { ...st, ghost: { ...st.ghost, gone: true } });
            await wait(1100);
            continue;
          }
          // 1. find + reveal the real timeline block
          window.dispatchEvent(new Event('alter-show-timeline'));
          window.dispatchEvent(new CustomEvent('alter-reveal-component',{detail:step.tlKey}));
          await frames(3);
          if (skipFlag) break;
          let el = findTimelineEl(step);
          if (el) { revealIn(el); await frames(3); el = findTimelineEl(step); }
          const r = el?.getBoundingClientRect();
          if (skipFlag) break;
          if (!visible(r)) {
            setState({ pending: true, label: `${T('待定位')} · ${head}` });
            await wait(900);
            continue;
          }
          const tx = r.left + Math.min(r.width / 2, 40);
          const ty = r.top + r.height / 2;
          if (skipFlag) break;
          setState({ x: tx, y: ty, ring: r, ringNew: step.op === 'add', label: head, count, phase: 'move' });
          await wait(step.op === 'add' ? 700 : 520);
          if (!alive.current) break;
          // 2. real click → normal selection path, inspector opens on this item
          if (skipFlag) break;
          setState((s) => s && { ...s, phase: 'click' });
          realClick(el);
          await wait(320);
          await frames(3);
          // 3. move to the real inspector field that changed
          if (skipFlag) break;
          if (step.field) {
            window.dispatchEvent(new Event('alter-open-inspector'));
            await wait(350);
            await frames(3);
            if (skipFlag) break;
            let f = findFieldEl(step);
            // The field sits in a folded section: open it the way a person would (move → click header).
            const sec = f?.closest('.ac-insp-section');
            if (f && sec && !sec.classList.contains('is-open')) {
              const headBtn = sec.querySelector('.ac-insp-section-head');
              revealIn(headBtn);
              await frames(2);
              const hr = headBtn?.getBoundingClientRect();
              if (skipFlag) break;
              if (visible(hr)) {
                setState({ x: hr.left + 40, y: hr.top + hr.height / 2, ring: hr, label: head, count, phase: 'move', tip: null });
                await wait(480);
                if (skipFlag) break;
                setState((s) => s && { ...s, phase: 'click' });
                headBtn.click();
                await wait(380);
                await frames(3);
                f = findFieldEl(step);
                if (skipFlag) break;
              }
            }
            if (f) {
              revealIn(f);
              await frames(2);
              const fr = f.getBoundingClientRect();
              if (skipFlag) break;
              if (visible(fr)) {
                setState({ x: fr.left + Math.min(fr.width * 0.35, 60), y: fr.top + fr.height / 2, ring: fr, label: head, count, phase: 'move', tip: null });
                await wait(520);
                setState((s) => s && { ...s, phase: 'click', tip: step.field.from || step.field.to ? { from: step.field.from, to: '' } : null });
                const full = String(step.field.to || '');
                const n = Math.min(full.length, 26);
                for (let k = 1; k <= n && alive.current; k += Math.max(1, Math.round(n / 12))) {
                  setState((s) => s && { ...s, tip: { from: step.field.from, to: full.slice(0, k) } });
                  await wait(45);
                }
                setState((s) => s && { ...s, tip: { from: step.field.from, to: full } });
                await wait(1300);
                continue;
              }
            }
            // field not on screen: show the change next to the block instead of pointing elsewhere
            setState((s) => s && { ...s, tip: { from: step.field.from, to: step.field.to } });
            await wait(1300);
          } else {
            await wait(800);
          }
        }
      } finally {
        running = false;
        if (alive.current && autoComponent && touchedBefore === userTouched.current) {
          setState(null);
          window.dispatchEvent(new CustomEvent('alter-fold-ai-component',{detail:autoComponent}));
        }
        if (skipFlag) setState(null);
        if (alive.current) setTimeout(() => { if (!running && !queue.length) setState(null); }, 700);
      }
    };
    listener = run;
    hideNow = () => setState(null);
    if (queue.length) run();
    return () => {
      alive.current = false;
      listener = null;
      hideNow = null;
      window.removeEventListener('pointerdown', onUser, true);
      window.removeEventListener('keydown', onUser, true);
    };
  }, [enabled]);

  if (!enabled || !state) return null;
  if (state.pending) {
    return <div className="ac-real-cursor-layer" aria-hidden="true"><div className="ac-real-cursor-pending">{state.label}</div></div>;
  }
  const flipL = state.x > window.innerWidth - 280;
  const flipT = state.y > window.innerHeight - 70;
  return (
    <div className="ac-real-cursor-layer ac-teach-layer" aria-live="polite">
      <button type="button" className="ac-teach-skip" onClick={skipTeach} title={T('修改已儲存，只是不再示範（Esc）')}>{T('略過示範')}</button>
      {state.ghost && (
        <div
          className={`ac-teach-ghost ${state.ghost.gone ? 'is-gone' : ''}`}
          style={{ left: Math.round(state.ghost.left), top: Math.round(state.ghost.top), width: Math.round(state.ghost.width), height: Math.round(state.ghost.height) }}
        >
          <span>{state.ghost.name}</span>
        </div>
      )}
      {state.ring && (
        <div
          className={`ac-real-target-ring is-${state.phase === 'click' ? 'done' : 'working'} ${state.ringNew ? 'is-new' : ''}`}
          style={{ left: Math.round(state.ring.left), top: Math.round(state.ring.top), width: Math.round(state.ring.width), height: Math.round(state.ring.height) }}
        />
      )}
      <div className={`ac-real-cursor ac-teach-cursor is-${state.phase === 'click' ? 'done' : 'working'}`} style={{ transform: `translate3d(${Math.round(state.x)}px, ${Math.round(state.y)}px, 0)` }}>
        <svg key={state.phase === 'click' ? `c-${state.x}-${state.y}` : 'm'} className="ac-real-cursor-arrow" width="21" height="21" viewBox="0 0 20 20">
          <path d="M2.5 2L17 8.8L10.5 10.6L8 17.5Z" fill={COLOR} stroke="#ffffff" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
        {state.phase === 'click' && <span key={`r-${state.x}-${state.y}`} className="ac-teach-ripple" />}
        <div className={`ac-real-cursor-badge ac-teach-badge ${flipL ? 'is-left' : ''} ${flipT ? 'is-top' : ''}`}>
          {state.count && <em>{state.count}</em>}
          <span>{state.label}</span>
          {state.tip && (
            <span className="ac-teach-diff">
              {state.tip.from ? <s>{state.tip.from}</s> : null}
              {state.tip.from ? <i>→</i> : null}
              <b>{state.tip.to}</b>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
