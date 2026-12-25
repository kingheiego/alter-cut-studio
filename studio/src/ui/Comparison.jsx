import React, { useEffect, useState, useRef } from 'react';
import { Tool, say } from './CardTools.jsx';
import { Icons } from './icons.jsx';
import { T } from './tr.mjs';
import { useNudge } from './useNudge.mjs';
import { ModalDialog } from './Modals.jsx';
import { diffTeachSteps } from '../project-diff-ops.mjs';

const guide = '請幫我做幾個剪輯版本比較。先用容易選擇的例子問我：想比較整段影片還是某幾秒？目的是讓人停下來看、看清產品，還是想觀眾留言？這次只選一項比較，例如配樂、調色或轉場。提出 2 至 4 個具體方案，告訴我各自應該看哪一秒或聽哪個聲音，再按我的選擇建立版本；不要改原片。';

export function useComparison(pid, lang, { baseP = null, onApply = null } = {}) {
  const [data, set] = useState(null);
  const [key, choose] = useState('');
  const [info, show] = useState(false);
  const [msg, noteMsg] = useState('');
  const [note, setNote] = useState('');
  const [openInfo, setOpenInfo] = useState(false);
  const first = useRef('');

  useEffect(() => {
    let alive = true;
    set(null);
    choose('');
    if (!pid) return;
    const load = () =>
      fetch('/api/comparison/' + encodeURIComponent(pid))
        .then((r) => r.json())
        .then((d) => {
          if (!alive) return;
          set(d);
          if (d?.variants && first.current !== pid + d.stamp) {
            first.current = pid + d.stamp;
            choose('');
          }
        })
        .catch(() => {});
    load();
    const s = new EventSource('/api/events');
    s.addEventListener('comparison', (e) => {
      if (JSON.parse(e.data).projectId === pid) load();
    });
    return () => { alive = false; s.close(); };
  }, [pid]);

  const option = data?.variants?.find((v) => v.key === key);
  const verNudge = useNudge(data?.stamp || 0);
  useEffect(() => {
    if (!option || !Number.isFinite(data?.start)) return;
    const sec = Math.max(0, Number(data.start) + 0.05);
    window.dispatchEvent(new CustomEvent('alter-seek-sec', { detail: { sec } }));
  }, [key, data?.stamp]);
  useEffect(() => {
    setNote(data?.notes?.[key] || '');
    noteMsg('');
  }, [key, data?.stamp]);
  useEffect(() => {
    if (!msg || info) return undefined;
    const t = setTimeout(() => noteMsg(''), 3200);
    return () => clearTimeout(t);
  }, [msg, info]);
  useEffect(() => {
    if (!openInfo) return undefined;
    const close = (e) => { if (!e.target.closest?.('.ac-version-pop, .ac-version-peek')) setOpenInfo(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpenInfo(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [openInfo]);

  const save = async (chosen) => {
    const r = await fetch('/api/comparison/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: pid, stamp: data.stamp, key, note, chosen }),
    });
    if (!r.ok) {
      noteMsg('未能儲存，請重開比較');
      return;
    }
    const j = await r.json();
    set((d) => ({ ...d, chosen: j.chosen, notes: j.notes }));
    noteMsg(chosen ? `${T('已標記')} ${key}${T('。按「套用」才會修改工程。')}` : T('已儲存評語'));
  };

  // Apply a version as a normal, undoable edit. The original stays in history (⌘Z).
  const apply = async () => {
    if (!option || !onApply) return;
    onApply(option.p, option);
    await fetch('/api/comparison/review', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: pid, stamp: data.stamp, key, note, chosen: true, applied: true }),
    }).catch(() => {});
    noteMsg(`${T('已套用')} ${key}${T('，可按 ⌘Z 撤銷。')}`);
    set((d) => d && ({ ...d, chosen: key, appliedKey: key }));
    choose('');
  };
  const dismiss = () => { set(null); choose(''); show(false); };
  // What each version changes vs the current edit, in plain words (same engine as the AI replay).
  const changes = (v) => (baseP && v?.p ? diffTeachSteps(baseP, v.p, 6) : []).map((s) => {
    const f = s.field;
    const what = f && (f.from || f.to) ? `${f.from ? `${f.from} → ` : ''}${f.to || T('（移除）')}` : '';
    return `${T(s.label)} · ${s.name}${what ? `${T('：')}${what}` : ''}`;
  });

  const launch = (
    <Tool
      label={say(lang, '版本比較指引', 'A/B Comparison', '버전 비교', 'バージョン比較')}
      onClick={() => show(true)}
    >
      <Icons.Compare size={14} />
    </Tool>
  );

  const list = option ? changes(option) : [];
  const bar = data?.variants && !data.appliedKey && (
    <section className={`ac-review-bar ac-version-bar ${option ? 'has-option' : ''}`} aria-label={T('版本比較')}>
      <span className="ac-version-title" title={data.goal}>
        <Icons.Compare size={13} className={verNudge} />
        <b>{data.variants.length} {T('個版本')}</b>
      </span>
      <div className="ac-version-tabs" role="tablist">
        <button type="button" role="tab" aria-pressed={!key} onClick={() => { choose(''); setOpenInfo(false); }}>{T('目前版本')}</button>
        {data.variants.map((v) => (
          <button type="button" role="tab" aria-pressed={key === v.key} key={v.key} title={`${v.name}：${v.why}`} onClick={() => choose(v.key)}>
            <b>{v.key}</b><span className="ac-version-name">{v.name}</span>{data.chosen === v.key && <Icons.Check size={11} />}
          </button>
        ))}
      </div>
      {option ? (
        <button
          type="button"
          className={`ac-version-peek ${openInfo ? 'is-open' : ''}`}
          aria-expanded={openInfo}
          onClick={() => setOpenInfo((v) => !v)}
        >
          <span className="ac-version-peek-text">{option.why}</span>
          <span className="ac-version-peek-more">{T('詳情')}{list.length ? ` · ${list.length}` : ''}</span>
          <Icons.ChevronDown size={12} />
        </button>
      ) : (
        <small className="ac-version-goal">{data.goal}</small>
      )}
      <div className="ac-version-actions">
        {option && (
          <button type="button" className="ac-secondary-btn sm ac-version-vote" aria-pressed={data.chosen === key} onClick={() => save(true)} title={T('投選此版本')}>
            <Icons.Check size={12} /><span>{data.chosen === key ? T('已投選') : T('投選')}</span>
          </button>
        )}
        {option && onApply && (
          <button type="button" className="ac-primary-btn sm" onClick={apply}>{T('套用')} {key}</button>
        )}
        <Tool label={T('評語及更多')} onClick={() => show(true)}>
          <Icons.HelpCircle size={13} />
        </Tool>
        <Tool label={T('收起版本比較')} onClick={dismiss}>
          <Icons.Close size={13} />
        </Tool>
      </div>
      {option && openInfo && (
        <div className="ac-version-pop" role="dialog" aria-label={`${option.key} ${option.name}`}>
          <div className="ac-version-pop-head">
            <b>{option.key} · {option.name}</b>
            <button type="button" className="ac-icon-btn xs" aria-label={T('關閉')} onClick={() => setOpenInfo(false)}><Icons.Close size={12} /></button>
          </div>
          <p>{option.why}</p>
          <p className="ac-version-pop-watch"><Icons.Eye size={12} /> {option.watch}</p>
          {list.length > 0 && (
            <>
              <h5>{T('這個版本改了')}</h5>
              <ul className="ac-version-changes">{list.map((c, i) => <li key={i}>{c}</li>)}</ul>
            </>
          )}
        </div>
      )}
      {msg && <span role="status" className="ac-version-msg">{msg}</span>}
    </section>
  );

  const dialog = info && (
    <ModalDialog title="比較剪輯版本" close={() => show(false)}>
      <div className="ac-modal-body">
        <div aria-hidden="true" className="ac-compare-anim"><b>A</b><b>B</b><b>C</b></div>
        {data && (
          <>
            <p style={{ margin: 0 }}>{data.goal} · {data.start.toFixed(1)}–{data.end.toFixed(1)} 秒</p>
            <div className="ac-pill-wrap">
              {data.variants.map((v) => (
                <button key={v.key} type="button" className="ac-secondary-btn sm" onClick={() => choose(v.key)} aria-pressed={key === v.key}>
                  {v.key} · {v.name}
                </button>
              ))}
            </div>
            {option && (
              <>
                <p style={{ margin: 0 }}>
                  <strong>為什麼這樣剪：</strong>{option.why}<br />
                  <strong>{T('留意：')}</strong>{option.watch}
                </p>
                <textarea placeholder={T('這個版本有什麼優點？哪裡想修改？')} value={note} onChange={(e) => setNote(e.target.value)} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="ac-secondary-btn sm" onClick={() => save(false)}>儲存評語</button>
                  <button type="button" className="ac-secondary-btn sm" onClick={() => save(true)}>{T('標記為較佳')}</button>
                  {onApply && <button type="button" className="ac-primary-btn sm" onClick={() => { show(false); apply(); }}>{T('套用')} {key}</button>}
                </div>
              </>
            )}
          </>
        )}
        <p style={{ margin: 0, color: 'var(--muted)' }}>先將指引貼到 AI 聊天。AI 會按你想測試的一項建立版本；看完、聽完，回到聊天告訴 AI 你選了哪個。</p>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            className="ac-secondary-btn sm"
            onClick={async () => {
              try { await navigator.clipboard.writeText(guide); noteMsg('已複製，請貼到 AI 聊天。'); }
              catch { noteMsg(guide); }
            }}
          >
            <Icons.Copy size={13} />
            <span>複製比較指引</span>
          </button>
          <span role="status" className="ac-meta-chip">{msg}</span>
        </div>
      </div>
    </ModalDialog>
  );

  return { launch, bar, dialog, option };
}
