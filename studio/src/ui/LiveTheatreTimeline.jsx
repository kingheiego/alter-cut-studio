import React, { useEffect, useRef, useState } from 'react';
import { useLT, openQuestion, seekSec, setUi } from './LiveTheatreStore.mjs';
import { pick, tx, fmt } from './LiveTheatreText.mjs';

// Rendered inside ProTimeline's scrolling canvas so everything shares the timeline's scroll and zoom.
export function LiveTimelineOverlay({ pxPerSec, lanes, ruler, height }) {
  const { live, ui, ctx } = useLT();
  const prevActive = useRef(new Map());
  const [collapsing, setCollapsing] = useState([]);
  const lang = ctx.lang;
  const steps = live?.steps || [];

  // When a highlighted step finishes, play a short collapse of its band into a marker.
  useEffect(() => {
    const now = new Map(steps.filter((s) => s.range && (s.status === 'active' || s.status === 'waiting')).map((s) => [s.id, s]));
    const ended = [...prevActive.current.values()].filter((s) => !now.has(s.id));
    prevActive.current = now;
    if (!ended.length) return undefined;
    setCollapsing((c) => [...c, ...ended.map((s) => ({ ...s, key: `${s.id}-${Date.now()}` }))]);
    const t = setTimeout(() => setCollapsing((c) => c.filter((x) => !ended.some((e) => e.id === x.id))), 900);
    return () => clearTimeout(t);
  }, [steps]);

  if (!live || live.status === 'none') return null;
  const laneTop = {};
  let y = ruler;
  for (const l of lanes) { laneTop[l.key] = { top: y, height: l.height }; y += l.height; }
  const lanePos = (key) => laneTop[key] || laneTop.V1 || { top: ruler, height: height - ruler };
  const active = steps.filter((s) => s.range && (s.status === 'active' || s.status === 'waiting'));
  const band = (s, extra = '') => {
    const ag = live.agents?.[s.agent];
    const pos = s.range.track ? lanePos(s.range.track) : { top: ruler, height: height - ruler };
    return {
      className: `lt-band ${extra}`,
      style: { left: s.range.start * pxPerSec, width: Math.max(6, (s.range.end - s.range.start) * pxPerSec), top: pos.top + 1, height: pos.height - 2, '--lt-agent': ag?.color || 'var(--lt-c1)' },
    };
  };

  return (
    <div className="lt-tl-overlay" data-lt-pps={pxPerSec} style={{ height }} aria-hidden={false}>
      {active.map((s) => (
        <div key={s.id} {...band(s)} data-lt-band={s.id}>
          <span className="lt-band-tag">{pick(s.label, lang)}</span>
        </div>
      ))}
      {collapsing.map((s) => <div key={s.key} {...band(s, 'is-collapsing')} />)}

      {(live.marks || []).map((m) => (
        <i key={m.id} className="lt-mark" style={{ left: m.timeSec * pxPerSec, top: ruler - 7, '--lt-agent': live.agents?.[m.agent]?.color || 'var(--lt-c1)' }} title={`${fmt(m.timeSec)} · ${pick(m.label, lang)}`} />
      ))}

      {(live.cuts || []).filter((c) => !c.restored).map((c) => (
        <button
          key={c.id}
          type="button"
          className={`lt-cutpin is-${c.reason}`}
          data-lt-cutpin={c.id}
          style={{ left: c.atSec * pxPerSec, top: 2 }}
          title={`${c.timeText} · ${tx(lang, c.reason)} · -${Number(c.dur).toFixed(1)}s`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); seekSec(c.atSec); setUi({ tab: 'cuts', panelOpen: true, sheetOpen: ctx.isMobile }); }}
        />
      ))}

      {(live.questions || []).map((q) => (
        <React.Fragment key={q.id}>
          {q.status !== 'answered' && <span className="lt-qline" style={{ left: q.timeSec * pxPerSec, top: ruler, height: height - ruler }} />}
          <button
            type="button"
            className={`lt-qpin ${q.status === 'answered' ? 'is-answered' : ''} ${ui.cardQ === q.id ? 'is-open' : ''}`}
            data-lt-qpin={q.id}
            style={{ left: q.timeSec * pxPerSec, top: Math.max(0, ruler / 2 - 10) }}
            aria-label={`${pick(q.title, lang)} (${fmt(q.timeSec)})`}
            title={`${fmt(q.timeSec)} · ${pick(q.title, lang)}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); openQuestion(q.id); }}
          >
            {q.status === 'answered' ? q.answer?.key || '' : '?'}
          </button>
        </React.Fragment>
      ))}
    </div>
  );
}
