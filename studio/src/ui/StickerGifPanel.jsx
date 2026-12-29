import React, { useEffect, useMemo, useState } from 'react';
import { displayOrder } from '../display-order.mjs';
import { T, uiLang } from './tr.mjs';
import { Icons } from './icons.jsx';
import { Tool, FilterPillBar, usePanelQuery } from './CardTools.jsx';
import { searchList } from '../search.mjs';
import { WaterfallGrid, aspectPaddingStyle } from './WaterfallGrid.jsx';

export function StickerGifPanel({
  lang,
  onCollapse = null,
  onAdd = null,
  onNotice = null,
}) {
  const li = Number(lang) || 0, nameOf = (it) => it.labels?.[li] || (li ? it.titleEn : it.title) || it.title || it.id;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState('all'); // all | svg | gif
  const [group, setGroup] = useState('all');
  const [q, setQ] = usePanelQuery('stickers');
  const [hoverId, setHoverId] = useState('');
  const [addedId, setAddedId] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetch('/api/stickers/catalog')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive) return;
        setData(d);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const allItems = useMemo(() => {
    const svgs = (data?.stickers || []).map((x) => ({ ...x, mediaKind: 'svg' }));
    const gifs = (data?.gifs || []).map((x) => ({ ...x, mediaKind: 'gif' }));
    return displayOrder([...gifs, ...svgs]);
  }, [data]);

  const categories = useMemo(() => {
    const raw = data?.categories || [];
    if (kind === 'svg') return raw.filter((c) => c.mediaKind === 'svg');
    if (kind === 'gif') return raw.filter((c) => c.mediaKind === 'gif');
    return raw;
  }, [data, kind]);

  const filtered = useMemo(() => {
    return searchList(allItems, q, (it) => ({ title: nameOf(it), text: `${it.id} ${it.code || ''} ${(it.labels || [it.title, it.titleEn]).join(' ')} ${(it.groupLabels || [it.groupZh, it.groupEn]).join(' ')}` })).filter((it) => {
      if (kind !== 'all' && it.mediaKind !== kind) return false;
      if (group !== 'all' && it.group !== group) return false;
      return true;
    });
  }, [allItems, kind, group, q]);

  const svgCount = data?.counts?.stickers || 0;
  const gifCount = data?.counts?.gifs || 0;
  const totalCount = svgCount + gifCount;

  function handleAdd(it) {
    const label = nameOf(it);
    onAdd?.({
      kind: 'mofast',
      preset: it.id,
      presetId: it.id,
      label,
      duration: it.duration || 2.4,
    });
    setAddedId(it.id);
    onNotice?.(T(`已加入時間軸：${label}`));
    setTimeout(() => setAddedId((cur) => (cur === it.id ? '' : cur)), 1100);
  }

  return (
    <section className="ac-drawer-pane ac-sticker-pane">
      <div className="ac-drawer-head">
        <h2>
          {T('貼圖／GIF 庫')}{' '}
          <span className="ac-cnt-num">{totalCount}</span>
        </h2>
        {onCollapse && (
          <Tool label={T('收起側欄')} onClick={onCollapse}>
            <Icons.ChevronLeft size={14} />
          </Tool>
        )}
      </div>

      <div className="ac-fx-search-tools">
        <div className="ac-search-row">
          <Icons.Search size={13} />
          <input
            className="ac-search-input"
            type="search"
            aria-label={T('搜尋動態貼圖與 GIF')}
            placeholder={T('搜尋動態貼圖、GIF、箭頭或標籤…')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <div className="ac-fx-summary-strip">
        <span>{T('全部可用')} <b>{totalCount}</b></span>
        <span>{T('動態 GIF')} <b>{gifCount}</b></span>
        <span>{T('向量貼圖')} <b>{svgCount}</b></span>
        <span>{T('目前顯示')} <b>{filtered.length}</b></span>
      </div>

      <FilterPillBar lang={lang} ariaLabel={T('類型篩選')}>
        {[
          ['all', T('全部'), totalCount],
          ['gif', T('動態 GIF'), gifCount],
          ['svg', T('向量貼圖'), svgCount],
        ].map(([id, lbl, cnt]) => (
          <button
            key={id}
            type="button"
            aria-pressed={kind === id}
            className={`ac-filter-pill ${kind === id ? 'active' : ''}`}
            onClick={() => { setKind(id); setGroup('all'); }}
          >
            {lbl} <span className="ac-cnt-num">{cnt}</span>
          </button>
        ))}
      </FilterPillBar>

      <FilterPillBar lang={lang} ariaLabel={T('貼圖分類')}>
        <button
          type="button"
          aria-pressed={group === 'all'}
          className={`ac-filter-pill ${group === 'all' ? 'active' : ''}`}
          onClick={() => setGroup('all')}
        >
          {T('全部分類')} <span className="ac-cnt-num">{kind === 'gif' ? gifCount : kind === 'svg' ? svgCount : totalCount}</span>
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            aria-pressed={group === cat.id}
            className={`ac-filter-pill ${group === cat.id ? 'active' : ''}`}
            onClick={() => setGroup(cat.id)}
          >
            {cat.names?.[li] || T(cat.nameZh)} <span className="ac-cnt-num">{cat.count}</span>
          </button>
        ))}
      </FilterPillBar>

      {loading && !allItems.length && (
        <p role="status" className="ac-broll-status">
          {T('正在載入動態貼圖與 GIF 庫…')}
        </p>
      )}
      {!loading && !filtered.length && (
        <p role="status" className="ac-broll-status">
          {T('找不到符合條件的貼圖或 GIF。')}
        </p>
      )}

      <WaterfallGrid className="ac-fx-grid is-waterfall ac-sticker-grid">
        {filtered.map((it) => {
          const name = nameOf(it);
          const grpLbl = it.groupLabels?.[li] || T(it.groupZh);
          const isGif = it.mediaKind === 'gif';
          const isAdded = addedId === it.id;
          const imgSrc = isGif && it.gifUrl ? it.gifUrl : (it.posterUrl || '');
          return (
            <article
              key={it.id}
              className="ac-card-wrap ac-broll-card"
              onMouseEnter={() => setHoverId(it.id)}
              onMouseLeave={() => setHoverId((v) => (v === it.id ? '' : v))}
            >
              <button
                type="button"
                className="ac-fx-card ac-broll-media-btn"
                onClick={() => handleAdd(it)}
                aria-label={`${T('加入')} ${name}`}
                style={{ width: '100%', padding: 0, textAlign: 'left', cursor: 'pointer' }}
              >
                <div className="ac-card-film" style={{ ...aspectPaddingStyle('1 / 1'), background: '#111622' }}>
                  {imgSrc && (
                    <img
                      loading="lazy"
                      src={imgSrc}
                      alt={name}
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  )}
                  {!isGif && hoverId === it.id && it.previewUrl && (
                    <video
                      src={it.previewUrl}
                      poster={it.posterUrl}
                      autoPlay
                      muted
                      loop
                      playsInline
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  )}
                  <span
                    style={{
                      position: 'absolute',
                      left: 6,
                      top: 6,
                      font: '700 10px/1 ui-monospace,SFMono-Regular,monospace',
                      padding: '3px 6px',
                      borderRadius: 5,
                      background: isGif ? '#4f46e5' : 'rgba(15,23,42,.82)',
                      color: '#fff',
                    }}
                  >
                    {isGif ? 'GIF' : 'SVG'}
                  </span>
                </div>
                <div style={{ padding: '7px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <strong style={{ fontSize: 12, lineHeight: 1.25, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {isAdded ? (T('已加入時間軸')) : name}
                  </strong>
                  <span style={{ fontSize: 10, opacity: 0.72, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {grpLbl}
                  </span>
                </div>
              </button>
            </article>
          );
        })}
      </WaterfallGrid>
    </section>
  );
}
