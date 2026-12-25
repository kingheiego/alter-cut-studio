import React, { useEffect, useMemo, useState } from 'react';
import { T, uiLang } from './tr.mjs';
import { Icons } from './icons.jsx';
import { Tool, FilterPillBar } from './CardTools.jsx';
import { WaterfallGrid, aspectPaddingStyle } from './WaterfallGrid.jsx';

export function BrollLibraryPanel({
  lang,
  p,
  onCollapse = null,
  onAddMediaToProject = null,
  onAppendMediaClip = null,
  onNotice = null,
}) {
  const isEn = Number(lang) > 0; // 目錄名稱只有中英，英韓日介面一律用英文名
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [aspect, setAspect] = useState('all');
  const [q, setQ] = useState('');
  const [hoverId, setHoverId] = useState('');
  const [importingId, setImportingId] = useState('');
  const [importedIds, setImportedIds] = useState({});

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const params = new URLSearchParams({
      category,
      aspect,
      q: q.trim(),
      lang: isEn ? 'en' : 'zh',
      limit: '120',
    });
    fetch(`/api/broll/catalog?${params.toString()}`)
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
  }, [category, aspect, q, isEn]);

  const items = data?.items || [];
  const categories = data?.categories || [];
  const total = data?.total || 0;
  const filteredTotal = data?.filteredTotal ?? items.length;

  const aspectPills = useMemo(() => ([
    ['all', T('全部比例'), data?.total || 0],
    ['vertical', T('9:16 直幅'), data?.verticalCount || 0],
    ['horizontal', T('16:9 橫幅'), data?.horizontalCount || 0],
  ]), [isEn, data?.total, data?.verticalCount, data?.horizontalCount]);

  async function handleImport(clip, addToTimeline = true) {
    if (importingId) return;
    setImportingId(clip.id);
    try {
      const res = await fetch('/api/broll/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clipId: clip.id,
          lang: isEn ? 'en' : 'zh',
          projectId: p?.id || '',
          addToTimeline,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        onNotice?.(json?.error || (T('下載 B-Roll 素材失敗')));
      } else {
        setImportedIds((prev) => ({ ...prev, [clip.id]: true }));
        const mediaId = json.mediaId || json.media?.id;
        if (mediaId) {
          onAddMediaToProject?.([mediaId]);
          if (addToTimeline) onAppendMediaClip?.(mediaId);
        }
        onNotice?.(isEn
          ? `Added ${json.filename || clip.filenameEn}`
          : `已匯入 ${json.filename || clip.filenameZh}`);
      }
    } catch {
      onNotice?.(T('匯入素材時發生網路錯誤'));
    } finally {
      setImportingId('');
    }
  }

  return (
    <section className="ac-drawer-pane ac-broll-pane">
      <div className="ac-drawer-head">
        <h2>
          {T('B-Roll 素材庫')}{' '}
          <span className="ac-cnt-num">{total}</span>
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
            aria-label={T('搜尋 B-Roll 影片')}
            placeholder={T('搜尋標題、檔案名或關鍵字…')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <div className="ac-fx-summary-strip">
        <span>{T('可商用授權')} <b>{total}</b></span>
        <span>9:16 <b>{data?.verticalCount || 0}</b></span>
        <span>16:9 <b>{data?.horizontalCount || 0}</b></span>
        <span>{T('目前顯示')} <b>{filteredTotal}</b></span>
      </div>

      <FilterPillBar lang={lang} ariaLabel={T('畫面比例')}>
        {aspectPills.map(([id, lbl, cnt]) => (
          <button
            key={id}
            type="button"
            aria-pressed={aspect === id}
            className={`ac-filter-pill ${aspect === id ? 'active' : ''}`}
            onClick={() => setAspect(id)}
          >
            {lbl} <span className="ac-cnt-num">{cnt}</span>
          </button>
        ))}
      </FilterPillBar>

      <FilterPillBar lang={lang} ariaLabel={T('B-Roll 分類')}>
        <button
          type="button"
          aria-pressed={category === 'all'}
          className={`ac-filter-pill ${category === 'all' ? 'active' : ''}`}
          onClick={() => setCategory('all')}
        >
          {T('全部')} <span className="ac-cnt-num">{total}</span>
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            aria-pressed={category === cat.id}
            className={`ac-filter-pill ${category === cat.id ? 'active' : ''}`}
            onClick={() => setCategory(cat.id)}
          >
            {T(cat.nameZh)} <span className="ac-cnt-num">{cat.count}</span>
          </button>
        ))}
      </FilterPillBar>

      {loading && !items.length && (
        <p role="status" className="ac-broll-status">
          {T('正在載入商用 B-Roll 素材庫…')}
        </p>
      )}
      {!loading && !items.length && (
        <p role="status" className="ac-broll-status">
          {T('找不到符合條件的 B-Roll 影片。')}
        </p>
      )}

      <WaterfallGrid className="ac-fx-grid is-waterfall ac-broll-grid">
        {items.map((clip) => {
          const isVert = clip.orientation === 'vertical' || clip.aspect === '9:16';
          const ar = isVert ? '9 / 16' : '16 / 9';
          const displayName = isEn ? clip.nameEn : clip.nameZh;
          const displayFile = isEn ? clip.filenameEn : clip.filenameZh;
          const catLabel = isEn ? clip.categoryEn : clip.categoryZh;
          const busy = importingId === clip.id;
          const done = Boolean(importedIds[clip.id]);
          return (
            <article
              key={clip.id}
              className="ac-card-wrap ac-broll-card"
              onMouseEnter={() => setHoverId(clip.id)}
              onMouseLeave={() => setHoverId((v) => (v === clip.id ? '' : v))}
            >
              <div className="ac-fx-card ac-broll-media-btn">
                <div className="ac-card-film" style={aspectPaddingStyle(ar)}>
                  <img loading="lazy" src={clip.thumbUrl} alt={displayName} />
                  {hoverId === clip.id && (
                    <video
                      src={clip.previewUrl}
                      poster={clip.thumbUrl}
                      autoPlay
                      muted
                      loop
                      playsInline
                    />
                  )}
                  <span className="ac-card-code">{clip.aspect}</span>
                </div>
                <div className="ac-fx-meta ac-broll-meta">
                  <strong title={displayName}>{displayName}</strong>
                  <span className="ac-broll-filename" title={displayFile}>{displayFile}</span>
                  <span className="ac-broll-cat">{catLabel}</span>
                </div>
              </div>
              <div className="ac-broll-actions">
                <button
                  type="button"
                  className="ac-mini-btn ac-broll-add"
                  disabled={busy}
                  onClick={() => handleImport(clip, true)}
                >
                  {busy
                    ? (T('下載中…'))
                    : done
                      ? (T('已加入'))
                      : (T('+ 加入時間軸'))}
                </button>
              </div>
            </article>
          );
        })}
      </WaterfallGrid>
    </section>
  );
}
