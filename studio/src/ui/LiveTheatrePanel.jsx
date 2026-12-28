import React, { useState } from 'react';
import { Icons } from './icons.jsx';
import { useLT, setUi, openQuestion, restore, toggleBefore, seekSec } from './LiveTheatreStore.mjs';
import { pick, tx, fmt } from './LiveTheatreText.mjs';

const STEP_LABEL = { active: 'stepActive', waiting: 'stepWaiting', done: 'stepDone', pending: 'stepPending', error: 'stepError', skipped: 'stepDone' };

export function liveIsVisible(live) {
  return !!live && live.status && live.status !== 'none' && (live.steps?.length || live.cuts?.length || live.questions?.length);
}

function isLiveEffectivelyRunning(live) {
  if (!live || live.status !== 'running') return false;
  const steps = live.steps || [];
  const allStepsDone = steps.length > 0 && steps.every((s) => s.status === 'done' || s.status === 'skipped');
  const anyAgentWorking = Object.values(live.agents || {}).some((a) => a && a.status === 'working');
  const anyOpenQ = (live.questions || []).some((q) => q.status !== 'answered');
  if (allStepsDone && !anyAgentWorking && !anyOpenQ) return false;
  return true;
}

function StatusBadge({ live, lang }) {
  const open = (live.questions || []).filter((q) => q.status !== 'answered').length;
  const runningNow = isLiveEffectivelyRunning(live);
  const st = runningNow ? (open ? 'waiting' : 'running') : live.status === 'waiting' || open ? 'waiting' : 'done';
  return (
    <span className={`lt-badge is-${st}`} data-lt-status={st}>
      <i aria-hidden="true" />
      {tx(lang, st)}
    </span>
  );
}

function Metrics({ summary, lang }) {
  const rows = [
    ['mCuts', summary.cuts, 'var(--lt-c1)'],
    ['mCaptions', summary.captionsAdded, 'var(--lt-c2)'],
    ['mBroll', summary.brollAdded, 'var(--lt-c3)'],
    ['mEffects', summary.effectsAdded, 'var(--lt-c1)'],
  ];
  const max = Math.max(4, ...rows.map((r) => r[1] || 0));
  return (
    <div className="lt-metrics" aria-label="metrics">
      {rows.map(([k, v, c]) => (
        <div className="lt-metric" key={k}>
          <span className="lt-metric-k">{tx(lang, k)}</span>
          <span className="lt-metric-bar"><i style={{ width: `${Math.round(((v || 0) / max) * 100)}%`, background: c }} /></span>
          <b className="lt-metric-v">{v || 0}</b>
        </div>
      ))}
    </div>
  );
}

function StepLog({ live, lang }) {
  const steps = live.steps || [];
  const [openSteps, setOpenSteps] = useState({});
  const toggleStep = (id) => setOpenSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  return (
    <ol className="lt-steps">
      {steps.map((st, i) => {
        const ag = live.agents?.[st.agent];
        const detail = pick(st.detail, lang);
        const notes = st.status !== 'pending' && st.notes?.length > 0 ? st.notes : null;
        const hasMore = Boolean(detail || ag || notes);
        const pinnedOpen = st.status === 'active' || st.status === 'waiting' || st.status === 'error';
        const isOpen = pinnedOpen || !!openSteps[st.id];
        return (
          <li key={st.id} className={`lt-step is-${st.status} ${isOpen ? 'is-open' : 'is-compact'}`} data-step-id={st.id} data-lt-step={st.id} style={ag ? { '--lt-agent': ag.color } : undefined}>
            <span className="lt-step-node" aria-hidden="true">
              {st.status === 'done' ? <Icons.Check size={11} /> : st.status === 'waiting' ? '?' : i + 1}
            </span>
            <div className="lt-step-body">
              {hasMore && !pinnedOpen ? (
                <button type="button" className="lt-step-top lt-step-toggle" aria-expanded={isOpen} onClick={() => toggleStep(st.id)}>
                  <span className="lt-step-label">{pick(st.label, lang)}</span>
                  <span className="lt-step-right">
                    <span className="lt-step-state">{tx(lang, STEP_LABEL[st.status] || 'stepPending')}</span>
                    {isOpen ? <Icons.ChevronUp size={11} /> : <Icons.ChevronDown size={11} />}
                  </span>
                </button>
              ) : (
                <div className="lt-step-top">
                  <span className="lt-step-label">{pick(st.label, lang)}</span>
                  <span className="lt-step-state">{tx(lang, STEP_LABEL[st.status] || 'stepPending')}</span>
                </div>
              )}
              {isOpen && (detail || ag) && (
                <div className="lt-step-meta">
                  {ag && <span className="lt-agent-chip"><i style={{ background: ag.color }} />{pick(ag.label, lang) || ag.name}</span>}
                  {detail && <span className="lt-step-detail">{detail}</span>}
                </div>
              )}
              {isOpen && notes && (
                <ul className="lt-step-notes">{notes.map((n, k) => <li key={k}>{pick(n, lang)}</li>)}</ul>
              )}
              {st.status === 'active' && <span className="lt-step-progress" aria-hidden="true"><i /></span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Questions({ live, lang, spectate }) {
  const qs = live.questions || [];
  if (!qs.length) return <p className="lt-empty">{tx(lang, 'noQuestions')}</p>;
  return (
    <ul className="lt-qlist">
      {qs.map((q, i) => (
        <li key={q.id}>
          <button type="button" className={`lt-qrow ${q.status === 'answered' ? 'is-answered' : ''}`} data-lt-qrow={q.id} onClick={() => openQuestion(q.id)}>
            <span className="lt-qmark" aria-hidden="true">{q.status === 'answered' ? <Icons.Check size={11} /> : '?'}</span>
            <span className="lt-qrow-main">
              <span className="lt-qrow-title">{pick(q.title, lang)}</span>
              <span className="lt-qrow-sub">{fmt(q.timeSec)} · {q.status === 'answered' ? tx(lang, 'answered', { k: q.answer?.key }) : tx(lang, 'openQ')}</span>
            </span>
            <Icons.ChevronRight size={13} />
          </button>
        </li>
      ))}
    </ul>
  );
}

function CutList({ live, lang, spectate }) {
  const cuts = live.cuts || [];
  const active = cuts.filter((c) => !c.restored);
  const [busy, setBusy] = useState('');
  const run = async (id) => { setBusy(id); try { await restore(id); } finally { setBusy(''); } };
  if (!cuts.length) return <p className="lt-empty">{tx(lang, 'noCuts')}</p>;
  return (
    <div className="lt-cuts">
      <ul className="lt-cutlist">
        {cuts.map((c) => (
          <li key={c.id} className={`lt-cut ${c.restored ? 'is-restored' : ''}`} data-lt-cut={c.id}>
            <button type="button" className="lt-cut-time" onClick={() => seekSec(c.atSec)} title={tx(lang, 'jump')}>{c.timeText}</button>
            <span className={`lt-reason is-${c.reason}`}>{tx(lang, c.reason)}</span>
            <span className="lt-cut-label">{pick(c.label, lang) || `${Number(c.dur).toFixed(1)}s`}</span>
            <span className="lt-cut-dur">-{Number(c.dur).toFixed(1)}s</span>
            {c.restored ? (
              <span className="lt-cut-restored">{tx(lang, 'restored')}</span>
            ) : !spectate && (
              <button type="button" className="lt-btn-ghost" disabled={!!busy} onClick={() => run(c.id)} data-lt-restore={c.id}>
                <Icons.Undo size={12} />{tx(lang, 'restore')}
              </button>
            )}
          </li>
        ))}
      </ul>
      {!spectate && active.length > 1 && (
        <button type="button" className="lt-btn-secondary lt-restore-all" disabled={!!busy} onClick={() => run('all')} data-lt-restore-all>
          <Icons.RotateCcw size={12} />{tx(lang, 'restoreAll')}
        </button>
      )}
    </div>
  );
}

export function BeforeAfterToggle({ lang, compact = false }) {
  const { ui, live } = useLT();
  if (!live?.hasBefore) return null;
  return (
    <div className={`lt-ab ${compact ? 'is-compact' : ''}`} role="group" aria-label={`${tx(lang, 'original')} / ${tx(lang, 'edited')}`}>
      <button type="button" aria-pressed={ui.before} className={ui.before ? 'is-on' : ''} data-lt-ab="before" onClick={() => void toggleBefore(true)}>{tx(lang, 'original')}</button>
      <button type="button" aria-pressed={!ui.before} className={!ui.before ? 'is-on' : ''} data-lt-ab="after" onClick={() => void toggleBefore(false)}>{tx(lang, 'edited')}</button>
    </div>
  );
}

export function SummaryBanner({ live, lang, onView }) {
  const s = live.summary;
  if (!live.summaryShown || !s) return null;
  const open = s.openQuestions || 0;
  return (
    <section className="lt-summary" data-lt-summary aria-live="polite">
      <div className="lt-summary-head">
        <span className="lt-summary-icon" aria-hidden="true"><Icons.Sparkles size={14} /></span>
        <strong>{tx(lang, 'summaryTitle')}</strong>
      </div>
      <div className="lt-summary-stats">
        <span className="lt-stat"><b>{s.cuts}</b>{tx(lang, 'mCuts')}</span>
        <span className="lt-stat is-dur"><b>{fmt(s.durationBefore)}</b><Icons.ChevronRight size={11} /><b>{fmt(s.durationAfter)}</b></span>
        <span className="lt-stat"><b>{s.captionsAdded}</b>{tx(lang, 'mCaptions')}</span>
        <span className={`lt-stat ${open ? 'is-q' : ''}`}><b>{open}</b>{tx(lang, 'questions')}</span>
      </div>
      <details className="lt-summary-details">
        <summary className="lt-summary-more">
          <span>{pick({ zh: '詳細評估與數據對比', en: 'Details & metrics', ko: '상세 지표', ja: '詳細と数値' }, lang)}</span>
          <Icons.ChevronDown size={12} />
        </summary>
        {pick(s.note, lang) && <p className="lt-summary-note">{pick(s.note, lang)}</p>}
        <Metrics summary={s} lang={lang} />
      </details>
      <div className="lt-summary-actions">
        <button type="button" className="lt-btn-primary" onClick={onView} data-lt-view>
          <Icons.Eye size={13} />{tx(lang, 'view')}
        </button>
        <BeforeAfterToggle lang={lang} />
      </div>
    </section>
  );
}


/**
 * Desktop right dock: while an AI session is visible, the AI panel and the parameter
 * inspector share one column instead of sitting side by side. This switch picks which.
 */
export function RightDockSwitch({ lang }) {
  const { live, ui } = useLT();
  if (!liveIsVisible(live) || ui.panelOpen === false && !ui.rightParams) return null;
  const params = !!ui.rightParams;
  const L = (zh, en, ko, ja) => [zh, en, ko, ja][lang] || zh;
  return (
    <div className="lt-dock-switch" role="tablist" aria-label={L('右側面板', 'Right panel', '오른쪽 패널', '右パネル')}>
      <button type="button" role="tab" aria-selected={!params} className={!params ? 'is-on' : ''} onClick={() => setUi({ rightParams: false, panelOpen: true })} data-lt-dock="ai">{L('AI 剪輯', 'AI edit', 'AI 편집', 'AI編集')}</button>
      <button type="button" role="tab" aria-selected={params} className={params ? 'is-on' : ''} onClick={() => setUi({ rightParams: true })} data-lt-dock="params">{L('參數', 'Settings', '설정', '設定')}</button>
    </div>
  );
}

export function LiveTheatrePanel({ lang, isMobile = false }) {
  const { live, ui } = useLT();
  if (!liveIsVisible(live)) return null;
  if (!isMobile && ui.rightParams) return null;
  const openCount = (live.questions || []).filter((q) => q.status !== 'answered').length;
  const activeCuts = (live.cuts || []).filter((c) => !c.restored).length;
  const firstOpen = (live.questions || []).find((q) => q.status !== 'answered') || live.questions?.[0];
  const onView = () => { if (firstOpen) openQuestion(firstOpen.id); else seekSec(live.cuts?.[0]?.atSec || 0); };
  const tabs = [['log', tx(lang, 'log'), 0], ['questions', tx(lang, 'questions'), openCount], ['cuts', tx(lang, 'cuts'), activeCuts]];
  const agents = Object.values(live.agents || {});
  const runningNow = isLiveEffectivelyRunning(live);

  if (!ui.panelOpen && !isMobile) {
    return (
      <button type="button" className="lt-fab" onClick={() => setUi({ panelOpen: true })} data-lt-fab aria-label={tx(lang, 'expand')}>
        <StatusBadge live={live} lang={lang} />
        {openCount > 0 && <span className="lt-fab-q">{openCount}</span>}
      </button>
    );
  }
  const body = (
    <>
      <header className="lt-head">
        <div className="lt-head-title">
          <span className="lt-head-k">{tx(lang, 'liveTitle')}</span>
          <strong className="lt-head-name">{pick(live.title, lang) || tx(lang, 'liveTitle')}</strong>
        </div>
        <StatusBadge live={live} lang={lang} />
        {!isMobile && (
          <button type="button" className="lt-icon-btn" aria-label={tx(lang, 'collapse')} onClick={() => setUi({ panelOpen: false })}>
            <Icons.Minus size={13} />
          </button>
        )}
      </header>
      {ui.spectate && (
        <div className="lt-spectate-bar" data-lt-spectate>
          <Icons.Eye size={12} /><span>{tx(lang, 'spectateOn')}</span>
        </div>
      )}
      <SummaryBanner live={live} lang={lang} onView={onView} />
      {agents.length > 0 && runningNow && (
        <div className="lt-agents" aria-label={tx(lang, 'agents')}>
          {agents.map((a) => (
            <span key={a.name} className={`lt-agent is-${a.status}`} style={{ '--lt-agent': a.color }}>
              <i aria-hidden="true" />
              <b>{pick(a.label, lang) || a.name}</b>
              <small>{a.status === 'working' ? pick(a.task, lang) : a.status === 'done' ? tx(lang, 'stepDone') : tx(lang, 'idle')}</small>
            </span>
          ))}
        </div>
      )}
      <div className="lt-tabs" role="tablist">
        {tabs.map(([id, label, n]) => (
          <button key={id} type="button" role="tab" aria-selected={ui.tab === id} className={ui.tab === id ? 'is-on' : ''} onClick={() => setUi({ tab: id })} data-lt-tab={id}>
            {label}{n > 0 && <span className={`lt-tab-n ${id === 'questions' ? 'is-q' : ''}`}>{n}</span>}
          </button>
        ))}
      </div>
      <div className="lt-scroll">
        {ui.tab === 'log' && <StepLog live={live} lang={lang} />}
        {ui.tab === 'questions' && <Questions live={live} lang={lang} spectate={ui.spectate} />}
        {ui.tab === 'cuts' && <CutList live={live} lang={lang} spectate={ui.spectate} />}
      </div>
      {live.summary && !live.summaryShown && <Metrics summary={live.summary} lang={lang} />}
      {!live.summaryShown && (
        <footer className="lt-statusline">
          <span className={`lt-status-dot ${runningNow ? 'is-live' : ''}`} aria-hidden="true" />
          <span className="lt-statusline-text">{!runningNow || live.summaryShown ? tx(lang, openCount ? 'liveFinished' : 'liveFinishedNoQ', { n: openCount }) : pick(live.statusLine, lang) || tx(lang, 'running')}</span>
          <span className="lt-statusline-dur">{tx(lang, 'duration')} {fmt(live.summary?.durationAfter)}</span>
        </footer>
      )}
      {!isMobile && (
        <div className="lt-toggles">
          <label className="lt-switch"><input type="checkbox" checked={Boolean(ui.cursors && ui.swarmFx)} onChange={(e) => setUi({ cursors: e.target.checked, swarmFx: e.target.checked })} data-lt-toggle="cursors" /><span>{tx(lang, 'cursors')}</span></label>
          <label className="lt-switch"><input type="checkbox" checked={ui.spectate} onChange={(e) => setUi({ spectate: e.target.checked })} data-lt-toggle="spectate" /><span>{tx(lang, 'spectate')}</span></label>
        </div>
      )}
    </>
  );
  if (isMobile) {
    return (
      <>
        <button type="button" className="lt-mob-pill" onClick={() => setUi({ sheetOpen: !ui.sheetOpen })} data-lt-mobpill aria-expanded={ui.sheetOpen}>
          <StatusBadge live={live} lang={lang} />
          <span className="lt-mob-pill-step">{pick((live.steps || []).find((s) => s.status === 'active' || s.status === 'waiting')?.label, lang) || pick(live.title, lang) || tx(lang, 'liveTitle')}</span>
          {openCount > 0 && <span className="lt-fab-q">{openCount}</span>}
          <Icons.ChevronUp size={14} />
        </button>
        {ui.sheetOpen && (
          <div className="lt-mob-sheet" data-lt-panel role="dialog" aria-label={tx(lang, 'liveTitle')}>
            <button type="button" className="lt-mob-close" onClick={() => setUi({ sheetOpen: false })} aria-label={tx(lang, 'close')}><Icons.ChevronDown size={16} /></button>
            {body}
          </div>
        )}
      </>
    );
  }
  return <aside className="lt-panel" data-lt-panel aria-label={tx(lang, 'liveTitle')}>{body}</aside>;
}
