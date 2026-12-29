import React, { useMemo, useState } from 'react';
import { T } from './tr.mjs';
import {atlasMask,maskGroups} from '../atlas-masks.mjs';
import { igFilters, igTransitions } from '../presets-taxonomy.mjs';
import { say, usePanelQuery, Tool, FxDensityButton, FilterPillBar, canHoverFine, isTouchPrimary } from './CardTools.jsx';
import { PreviewCard } from './PreviewCard.jsx';
import { Icons } from './icons.jsx';
import { WaterfallGrid } from './WaterfallGrid.jsx';
import { searchList } from '../search.mjs';
import { startAlterDrag, clearAlterDrag } from '../drag-bus.mjs';
import { pickBalancedFeatured } from './featured-pool.mjs';
import { displayOrder } from '../display-order.mjs';

const FEATURED_FILTER_IDS = new Set([
  'kodak-gold', 'tokyo-night', 'cine-teal', 'matcha-latte', 'peach-soda', 'seoul-clean',
  'sakura', 'emerald-cine', 'ink-noir', 'film-stock', 'halation', 'warm-leak', 'vhs-tape',
  'mono-warm-selenium', 'mono-cyanotype', 'nordic-grey', 'deep-glow', 'ocean-mint',
  'alpine', 'amber', 'paper-grain', 'arctic-blue', 'matte-doc', 'vivid',
]);

const FEATURED_TRANSITION_IDS = new Set([
  'whip-push', 'zoom-through', 'film-burn', 'light-leak', 'paper-tear', 'tape-pull',
  'brush-stroke', 'page-peel', 'glitch-cut', 'shutter-blink', 'spin-zoom', 'iris-wipe',
  'flash-cut', 'cross-fade', 'whip-left', 'whip-right', 'blinds', 'clock-wipe',
]);

export function Looks({ kind, lang, apply, personalLooks = [], onPersonal = null, liveFactory = null, onCollapse = null }) {
  const [group, setGroup] = useState('all');
  const [q, setQ] = usePanelQuery(kind === 'filter' ? 'filters' : 'transitions');
  const canDrag = canHoverFine() && !isTouchPrimary();

  const title = kind === 'filter'
    ? say(lang, '濾鏡', 'Filters', '필터', 'フィルター')
    : say(lang, '轉場', 'Transitions', '전환', 'トランジション');
  const resetId=kind==='filter'?'none':'cut';
  const presets = useMemo(() => displayOrder((kind === 'filter' ? igFilters : igTransitions).filter(v=>v.id!==resetId)), [kind,resetId]);

  const personalGroupId = kind === 'filter' ? 'personal-lut' : 'personal-seam';
  const transitionGroupOf = (id) => atlasMask(id)?.category || (
    ['whip-push', 'zoom-through', 'cut', 'glitch-cut', 'whip-left', 'whip-right', 'spin-zoom'].includes(id) ? 'motion' : 'fade'
  );
  const filterGroupOf = (v) => (
    v.category === 'stylize' ? 'film' : (v.category || 'grade')
  );

  // 高美感濾鏡／轉場精選池：每次打開編輯器依本頁種子按分類均衡輪替，保持新鮮感
  const featuredPresets = useMemo(() => {
    const curatedSet = kind === 'filter' ? FEATURED_FILTER_IDS : FEATURED_TRANSITION_IDS;
    const pool = presets.filter((v) => v.id !== 'none' && v.id !== 'cut');
    return displayOrder(pickBalancedFeatured(pool, {
      limit: kind === 'filter' ? 16 : 14,
      keyOf: (v) => v.id,
      groupOf: (v) => (kind === 'filter' ? filterGroupOf(v) : transitionGroupOf(v.id)),
      tierOf: (v) => (curatedSet.has(v.id) ? 0 : 1),
      salt: `looks-${kind}-featured`,
    }));
  }, [kind, presets]);

  const tags = kind === 'filter'
    ? [
        ['all', say(lang, '全部', 'All', '전체', 'すべて')],
        ['featured', say(lang, '精選', 'Featured', '추천', 'おすすめ')],
        ['grade', say(lang, '調色濾鏡', 'Grades', '색감', 'カラー')],
        ['glow', say(lang, '光影高光', 'Glow', '빛망울', 'グロー')],
        ['film', say(lang, '底片復古', 'Film', '필름', 'フィルム')],
        ['glitch', say(lang, '故障分離', 'Glitch', '글리치', 'グリッチ')],
        ['energy', say(lang, '動感節奏', 'Energy', '에너지', '躍動')],
        ...(personalLooks.length ? [[personalGroupId, say(lang, '個人調色', 'Personal', '개인', '個人')]] : []),
      ]
    : [
        ['all', say(lang, '全部', 'All', '전체', 'すべて')],
        ['featured', say(lang, '精選', 'Featured', '추천', 'おすすめ')],
        ['motion', say(lang, '動態推鏡', 'Motion', '모션', 'モーション')],
        ...maskGroups.map((labels,i)=>[`veil-${i}`,labels[lang]||labels[0]]),
        ['fade', say(lang, '光影疊化', 'Light & Fade', '페이드', 'フェード')],
        ...(personalLooks.length ? [[personalGroupId, say(lang, '個人接縫', 'Personal', '개인', '個人')]] : []),
      ];

  const term = q.trim().toLowerCase();
  const visiblePresets = term
    ? searchList(presets, term, (v) => ({ title: v.labels[lang] || v.labels[0], text: `${v.labels.join(' ')} ${v.id} ${v.category || ''}`, concepts: v.category === 'mono' ? ['bw'] : null }))
    : group === personalGroupId
      ? []
      : group === 'featured'
        ? featuredPresets
        : presets.filter((v) => {
            if (group === 'all') return true;
            return kind === 'filter' ? filterGroupOf(v) === group : transitionGroupOf(v.id) === group;
          });

  const visiblePersonal = (term || group === personalGroupId)
    ? personalLooks.filter((a) => !term || String(a.name || '').toLowerCase().includes(term))
    : [];

  return (
    <section className="ac-drawer-pane">
      <div className="ac-drawer-head">
        <h2 title={kind === 'transition' ? T('拖曳轉場至時間軸兩段影片交界處，或雙擊套用至相鄰接縫') : undefined}>{title} ({presets.length})</h2>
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
          aria-label={kind === 'filter' ? T('搜尋濾鏡') : T('搜尋轉場')}
          placeholder={kind === 'filter' ? T('搜尋濾鏡名稱…') : T('搜尋轉場名稱…')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <button type="button" className="ac-filter-pill ac-look-reset" onClick={()=>apply({[kind]:resetId})}>{say(lang,'還原','Reset','초기화','リセット')}</button>
      <FxDensityButton lang={lang} />
      </div>

      <FilterPillBar lang={lang} ariaLabel={title}>
        {tags.map(([id, lbl]) => {
          const cnt = id === 'all'
            ? presets.length
            : id === 'featured'
              ? featuredPresets.length
              : id === personalGroupId
                ? personalLooks.length
                : presets.filter((v) => (kind === 'filter' ? filterGroupOf(v) === id : transitionGroupOf(v.id) === id)).length;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={!term && group === id}
              className={`ac-filter-pill ${!term && group === id ? 'active' : ''}`}
              onClick={() => { setQ(''); setGroup(id); }}
            >
              {lbl}{cnt > 0 ? <>{' '}<span className="ac-cnt-num">{cnt}</span></> : null}
            </button>
          );
        })}
      </FilterPillBar>

      <WaterfallGrid className="ac-fx-grid is-waterfall">
        {visiblePresets.map((v, idx) => {
          const lbl = v.labels[lang] || v.labels[0];
          const dragBtn = kind === 'transition' && canDrag
            ? {
                draggable: true,
                onDragStart: (e) => startAlterDrag(e, { kind: 'transition', presetId: v.id, label: lbl }),
                onDragEnd: clearAlterDrag,
              }
            : undefined;
          return (
            <PreviewCard
              key={v.id}
              eager={idx < 8}
              attrs={{ 'data-look': v.id }}
              button={dragBtn}
              source={`${kind}-${v.id}`}
              lang={lang}
              item={{ kind, presetId: v.id, label: lbl }}
              liveFactory={liveFactory}
              apply={() => apply({ [kind]: v.id })}
            />
          );
        })}
        {visiblePersonal.map((a) => {
          const dragBtn = kind === 'transition' && canDrag
            ? {
                draggable: true,
                onDragStart: (e) => startAlterDrag(e, { kind: 'transition-personal', presetId: a.id, label: a.name, duration: a.duration, asset: a }),
                onDragEnd: clearAlterDrag,
              }
            : undefined;
          return (
            <PreviewCard
              key={a.id}
              attrs={{ 'data-personal': a.id }}
              button={dragBtn}
              source={'personal-' + a.id}
              lang={lang}
              item={{ kind: 'personal', treatment: a.kind, presetId: a.id, label: a.name, duration: a.duration }}
              liveFactory={liveFactory}
              apply={() => onPersonal?.(a)}
            />
          );
        })}
      </WaterfallGrid>
    </section>
  );
}
