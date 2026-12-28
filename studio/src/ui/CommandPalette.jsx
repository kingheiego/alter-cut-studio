// 統一搜尋：功能、效果、貼圖、轉場、濾鏡、音樂音效、素材包一次過搵。桌面 ⌘K，手機喺快捷列同面板頂都有入口。
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icons } from './icons.jsx';
import { say } from './CardTools.jsx';
import { buildEntries, searchAll, usesIn, GROUPS, GROUP_PAGE } from '../search-index.mjs';

const Q = ['', '?lang=en', '?lang=ko', '?lang=ja'];
let stickerCache = null, packCache = null;

export function CommandPalette({ open, onClose, lang = 0, catalog = [], audioCatalog = [], onFeature, onAdd, onLook, onExtra, onShowAll, state = {} }) {
  const L = (...a) => say(lang, ...a);
  const [q, setQ] = useState(''), [only, setOnly] = useState(''), [idx, setIdx] = useState(0), [playing, setPlaying] = useState('');
  const [stickers, setStickers] = useState(stickerCache || []), [packs, setPacks] = useState(packCache || []);
  const box = useRef(null), input = useRef(null), list = useRef(null), audio = useRef(null);
  const stop = () => { audio.current?.pause(); audio.current = null; setPlaying(''); };

  useEffect(() => {
    const d = box.current; if (!d) return;
    if (open && !d.open) {
      d.showModal(); setQ(''); setOnly(''); setIdx(0); requestAnimationFrame(() => input.current?.focus());
      if (!stickerCache) fetch('/api/stickers/catalog').then((r) => (r.ok ? r.json() : null)).then((x) => { if (x) setStickers(stickerCache = [...(x.stickers || []), ...(x.gifs || [])]); }).catch(() => {});
      fetch('/api/extra-packs').then((r) => (r.ok ? r.json() : null)).then((x) => { if (x?.packs) setPacks(packCache = x.packs); }).catch(() => {});
    } else if (!open && d.open) { stop(); d.close(); }
  }, [open]);
  useEffect(() => stop, []);

  const entries = useMemo(() => (open ? buildEntries({ lang, catalog, audio: audioCatalog, stickers, packs }) : []), [open, lang, catalog, audioCatalog, stickers, packs]);
  const groups = useMemo(() => searchAll(entries, q), [entries, q]);
  const shown = groups.filter((g) => !only || g.id === only).map((g) => ({ ...g, items: g.shelf ? g.items : g.items.slice(0, only ? 40 : 3) }));
  // 未打字：最近用過嘅排最前，之後全部功能分類攤開
  const used = useMemo(() => { try { return JSON.parse(localStorage.getItem('alter.findRecent') || '[]'); } catch { return []; } }, [open]);
  if (!q.trim() && used.length) { const map = new Map(entries.map((e) => [e.id, e])), items = used.map((id) => map.get(id)).filter(Boolean); if (items.length) shown.unshift({ id: 'recent', shelf: true, names: ['最近用過', 'Recent', '최근 사용', '最近使った機能'], items, total: items.length }); }
  const flat = shown.flatMap((g) => g.items), guessed = groups.length > 0 && groups[0].guess;
  useEffect(() => { setIdx(0); setOnly(''); if (list.current) list.current.scrollTop = 0; }, [q]);
  useEffect(() => { list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [idx]);

  // 搵唔到嘅字只留喺呢部機，方便之後補詞；最多 60 個，唔會上傳
  useEffect(() => {
    const w = q.trim(); if (w.length < 2 || (flat.length && !guessed)) return undefined;
    const t = setTimeout(() => { try { const k = 'alter.searchMisses', old = JSON.parse(localStorage.getItem(k) || '[]').filter((x) => x !== w); localStorage.setItem(k, JSON.stringify([w, ...old].slice(0, 60))); } catch {} }, 1200);
    return () => clearTimeout(t);
  }, [q, flat.length, guessed]);

  const run = (e) => {
    if (!e) return;
    onClose();
    if (e.feature) { try { localStorage.setItem('alter.findRecent', JSON.stringify([e.id, ...used.filter((x) => x !== e.id)].slice(0, 6))); } catch {} onFeature(e.feature); }
    else if (e.look) onLook(e.look, e.title);
    else if (e.extra) onExtra(e.extra);
    else onAdd({ ...e.add, label: e.title });
  };
  const hear = (e) => {
    if (playing === e.id) { stop(); return; }
    stop(); const a = new Audio(e.play); audio.current = a; setPlaying(e.id);
    a.onended = a.onerror = () => { if (audio.current === a) setPlaying(''); };
    a.play().catch(() => { if (audio.current === a) setPlaying(''); });
  };
  const verb = (e) => (e.feature ? (e.feature.run ? (e.feature.run === 'mute' && state.muted ? L('開聲', 'Unmute', '소리 켜기', '音を戻す') : L('執行', 'Run', '실행', '実行')) : L('打開', 'Open', '열기', '開く')) : e.look ? L('套用', 'Apply', '적용', '適用') : L('加入', 'Add', '추가', '追加'));

  let n = -1;
  return (
    <dialog ref={box} className="ac-cmdk-dialog ac-find" aria-label={L('搜尋', 'Search', '검색', '検索')} data-browsing={q.trim() ? undefined : ''} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === box.current) onClose(); }}>
      {open && (
        <>
          <div className="ac-cmdk-head">
            <Icons.Search size={16} />
            <input ref={input} type="search" className="ac-cmdk-input" value={q} enterKeyHint="search" aria-label={L('搜尋', 'Search', '검색', '検索')}
              placeholder={L('想做甚麼？例如：剪走停頓、價錢牌', 'What do you need? e.g. cut pauses, price tag', '무엇을 할까요? 예: 무음 제거, 가격표', '何をしますか？例：無音カット、値札')}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(flat.length - 1, i + 1)); }
                else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
                else if (e.key === 'Enter') { e.preventDefault(); run(flat[idx]); }
                else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
              }} />
            <button type="button" className="ac-icon-btn sm" aria-label={L('關閉', 'Close', '닫기', '閉じる')} onClick={onClose}><Icons.Close size={15} /></button>
          </div>
          {q.trim() && groups.length > 1 && (
            <div className="ac-find-kinds" role="tablist">
              {[{ id: '', total: 0 }, ...groups].map((g) => (
                <button key={g.id} type="button" role="tab" aria-selected={only === g.id} className={`ac-filter-pill ${only === g.id ? 'active' : ''}`} onClick={() => { setOnly(g.id); setIdx(0); }}>
                  {g.id ? L(...GROUPS[g.id]) : L('全部', 'All', '전체', 'すべて')}{g.total > 0 && <span className="ac-cnt-num">{g.total}</span>}
                </button>
              ))}
            </div>
          )}
          <div ref={list} className="ac-cmdk-list" role="listbox">
            {guessed && <p className="ac-find-guess">{L(`沒有完全符合「${q}」的結果。以下可能是你想找的。`, `No exact match for “${q}”. These may be what you want.`, `‘${q}’와 정확히 일치하는 결과가 없어요. 비슷한 결과를 보여 드려요.`, `「${q}」に完全に一致するものはありません。近いものを表示しています。`)}</p>}
            {shown.map((g) => (
              <section key={g.id} className={`ac-find-group ${g.shelf ? 'is-shelf' : ''}`} data-shelf={g.shelf ? g.id : undefined}>
                <header>
                  <b>{L(...(g.names || GROUPS[g.id]))}</b>
                  {!only && g.total > g.items.length && q.trim() && <button type="button" onClick={() => { setOnly(g.id); setIdx(0); }}>{L(`全部 ${g.total} 個`, `See all ${g.total}`, `${g.total}개 모두 보기`, `${g.total} 件すべて`)}</button>}
                  {only && GROUP_PAGE[g.id] && <button type="button" onClick={() => { onClose(); onShowAll(GROUP_PAGE[g.id], q); }}>{L('在面板中打開', 'Open in panel', '패널에서 열기', 'パネルで開く')}</button>}
                </header>
                {g.items.map((e) => {
                  const i = ++n, Icon = Icons[e.icon] || (e.play ? Icons.Music : Icons.Sparkles), img = e.image || (e.thumb ? `/card-preview/${e.thumb}.jpg${Q[lang] || ''}` : '');
                  if (g.shelf) return <button key={e.id} type="button" className="ac-find-row ac-find-tile" role="option" aria-selected={i === idx} data-find={e.id} title={e.sub} onMouseMove={() => { if (i !== idx) setIdx(i); }} onClick={() => run(e)}><Icon size={16} /><span>{e.title}</span></button>;
                  return (
                    <div key={e.id} className="ac-find-row" aria-selected={i === idx} role="option" data-find={e.id} onMouseMove={() => { if (i !== idx) setIdx(i); }}>
                      {e.play
                        ? <button type="button" className="ac-find-thumb is-play" aria-label={`${playing === e.id ? L('停止', 'Stop', '정지', '停止') : L('試聽', 'Preview', '미리 듣기', '試聴')} ${e.title}`} onClick={() => hear(e)}>{playing === e.id ? <Icons.Pause size={14} /> : <Icons.Play size={14} />}</button>
                        : <span className="ac-find-thumb" aria-hidden="true">{img ? <img src={img} alt="" loading="lazy" onError={(ev) => { ev.currentTarget.style.display = 'none'; }} /> : <Icon size={17} />}</span>}
                      <button type="button" className="ac-find-main" onClick={() => run(e)}>
                        <span><b>{e.title}</b>{e.sub && <small>{e.sub}</small>}</span>
                        {e.kbd && <kbd className="ac-kbd">{e.kbd}</kbd>}
                        <em>{verb(e)}</em>
                      </button>
                    </div>
                  );
                })}
              </section>
            ))}
            {!flat.length && (
              <>
                <p className="ac-cmdk-empty">{L(`找不到「${q}」。可以按用途選，或試試下面的字。`, `Nothing found for “${q}”. Pick by purpose, or try a word below.`, `‘${q}’에 대한 결과가 없어요. 용도로 고르거나 아래 단어로 검색해 보세요.`, `「${q}」は見つかりません。用途から選ぶか、下の言葉でお試しください。`)}</p>
                <div className="ac-find-uses">
                  {usesIn(entries).map((u) => (
                    <button key={u.use} type="button" onClick={() => { setQ(u.names[lang] || u.names[1]); input.current?.focus(); }}>
                      <img src={`/card-preview/${u.thumb}.jpg${Q[lang] || ''}`} alt="" loading="lazy" onError={(ev) => { ev.currentTarget.style.visibility = 'hidden'; }} />
                      <span>{u.names[lang] || u.names[1]}</span>
                    </button>
                  ))}
                </div>
                <div className="ac-find-try">{[['字幕', 'captions', '자막', '字幕'], ['旁白', 'voice-over', '내레이션', 'ナレーション'], ['靜音', 'mute', '음소거', 'ミュート'], ['匯出', 'export', '내보내기', '書き出し']].map((w) => <button key={w[1]} type="button" className="ac-filter-pill" onClick={() => { setQ(w[lang]); input.current?.focus(); }}>{w[lang]}</button>)}</div>
              </>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
