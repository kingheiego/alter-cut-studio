import React, { useMemo, useState } from 'react';
import { T } from './tr.mjs';
import { mofastPresets, cleanFxLabels, recipeGroupMap, fieldsFor, igFilters, igTransitions } from '../presets-taxonomy.mjs';
import { startAlterDrag, clearAlterDrag } from '../drag-bus.mjs';
import { PreviewCard } from './PreviewCard.jsx';
import { WaterfallGrid } from './WaterfallGrid.jsx';
import { Tool, FxDensityButton, FilterPillBar, usePanelQuery } from './CardTools.jsx';
import { searchList, narrow } from '../search.mjs';
import { Icons } from './icons.jsx';
import { effectBehind,depthMode } from '../depth-scenes.mjs';
import {studies} from '../showcase-studies.mjs';
import { AC_CATEGORIES, acMeta, creatorGroupOf, CREATOR_GROUP_ORDER } from '../ac-components.mjs';
import {effectFamily,cluster,zhLabel,aliases,visualGroup,familyName,familyFirst,HIDDEN} from '../collections.mjs';
import { assignCatalogCodes, sortNewestFirst } from '../catalog-registry.mjs';
import { showRank, isV7, isFromPack, V7_USES } from '../v7/index.mjs';
import { effectHints } from '../search-index.mjs';
import { isFresh } from '../releases.mjs';
import { FREE } from '../releases.mjs';
import { pickBalancedFeatured, seededShuffle } from './featured-pool.mjs';

const ALL = ['全部', 'All', '전체', 'すべて'];
const FEATURED_KEY = '__featured__';
const RECENT_KEY = '__recent__';
const FAV_KEY = '__fav__';
const LS_RECENT = 'alter.fx.recent';
const LS_FAV = 'alter.fx.favs';

// 高美感經典效果候選池：與所有 v7 新場景及後續 .acpack 效果一齊組成動態「精選」輪播池
const CURATED_FEATURED_IDS = new Set([
  'tm-text-slam', 'tm-highlighter', 'tm-split-flap', 'tm-rolling-counter', 'tm-karaoke-highlight',
  'tm-blur-reveal', 'tm-stagger-in', 'tm-tracking-in', 'tm-line-reveal', 'tm-recipe-timer-bar', 'tm-search-type-bar',
  'cutout-05', 'cutout-55', 'cutout-87', 'cutout-89', 'cutout-97', 'cutout-119',
  'ac-story-chapter-card', 'ac-story-hook-reveal', 'ac-doc-versus', 'ac-doc-evidence',
  'ac-chart-kpi-counter', 'ac-chart-donut-share', 'ac-ui-chat-thread', 'ac-ui-price-tag', 'ac-person-lower-third',
  'cam-dolly-in', 'cam-orbit', 'cam-whip-pan', 'cam-rack-focus',
]);

const readLsIds = (key) => {
  try {
    const arr = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
  } catch { return []; }
};

const writeLsIds = (key, arr) => {
  try { localStorage.setItem(key, JSON.stringify(arr)); } catch {}
};

const USE_KEYS = Object.values(V7_USES).map((n) => n[0]);
const GROUP_LABEL = {
  ...Object.fromEntries(Object.values(V7_USES).map((n) => [n[0], n])),
  [FEATURED_KEY]: ['精選', 'Featured', '추천', 'おすすめ'],
  [RECENT_KEY]: ['最近使用', 'Recent', '최근 사용', '最近使用'],
  [FAV_KEY]: ['已收藏', 'Saved', '즐겨찾기', 'お気に入り'],
  '': ALL,
  '實拍情境': ['實拍情境', 'Footage Studies', '촬영 스터디', '撮影スタディ'],
  '光影疊加': ['光影疊加', 'Film Overlays', '필름 오버레이', 'フィルム重ね'],
  '光影與質感': ['光影與質感', 'Light & Texture', '빛과 질감', '光と質感'],
  '數據圖表': ['數據圖表', 'Charts & Data', '차트·데이터', 'チャート'],
  '圖解與教學': ['圖解與教學', 'Explainers', '도해·가이드', '図解・手順'],
  '介面與互動': ['介面與互動', 'UI & Social', 'UI·소셜', 'UI・SNS'],
  '標題與字幕': ['標題與字幕', 'Titles & Type', '타이틀·자막', 'タイトル'],
  '人物與景深': ['人物與景深', 'People & Depth', '인물·심도', '人物・奥行き'],
  '拼貼與分屏': ['拼貼與分屏', 'Collage & Split', '콜라주·분할', 'コラージュ'],
  '調色與濾鏡': ['調色與濾鏡', 'Colour & Looks', '색보정·룩', 'カラー'],
  '文字動效': ['文字動效', 'Text Motion', '텍스트 모션', 'テキスト'],
  '電影運鏡': ['電影運鏡', 'Camera Moves', '카메라 무빙', 'カメラワーク'],
  '去背人像': ['去背人像', 'Cutout Studio', '누끼 배경', '切り抜き背景'],
  '剪接轉場': ['剪接轉場', 'Transitions', '전환', 'トランジション'],
};

export const EffectLibrary = React.memo(function EffectLibrary({ catalog, lang, onAdd, personalOverlays = [], onPersonal, liveFactory = null, onCollapse = null }) {
  const [group, setGroup] = useState('');
  const [q, setQ] = usePanelQuery('reels');
  const [recentIds, setRecentIds] = useState(() => readLsIds(LS_RECENT));
  const [favIds, setFavIds] = useState(() => readLsIds(LS_FAV));

  const recordRecent = (item) => {
    const id = item?.studyId || item?.presetId;
    if (!id) return;
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 16);
      writeLsIds(LS_RECENT, next);
      return next;
    });
  };

  const toggleFav = (item) => {
    const id = item?.studyId || item?.presetId;
    if (!id) return;
    setFavIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      writeLsIds(LS_FAV, next);
      return next;
    });
  };

  const say = (arr) => arr[lang] || arr[0];
  const studyGroup='實拍情境';

  const fx = useMemo(
    () =>
      [
        ...mofastPresets.filter((m) => !HIDDEN.has(m.id)).map((m) => ({
          kind: 'mofast',
          presetId: m.id,
          label: lang === 0 ? m.labels[0] : (m.labels[lang] || m.labels[1] || m.labels[0]),
          searchText: m.labels.join(' '),
          duration: m.dur || 3,
          behindPerson: effectBehind(m.id, m),
          isNew: isFresh(m.id) || isFromPack(m.id),
          releaseWeek: '',
          group: CREATOR_GROUP_ORDER.indexOf(creatorGroupOf(m.id, m)) + 1,
        })),
        ...catalog.map((c) => {
          const packLabels = cleanFxLabels[c.id] || c.label;
          return {
            kind: 'fx',
            presetId: c.id,
            label: lang === 0 ? packLabels[0] : (packLabels[lang] || packLabels[1] || packLabels[0]),
            searchText: [...c.label, ...(cleanFxLabels[c.id] || [])].join(' '),
            direction: packLabels[lang] || packLabels[1] || packLabels[0],
            duration: 3.2,
            group: CREATOR_GROUP_ORDER.indexOf(creatorGroupOf(c.id, null, recipeGroupMap[c.id])) + 1,
            behindPerson: effectBehind(c.id),
          };
        }),
      ].map((e) => {
        const displayLabel = lang === 0 ? (aliases[e.presetId] || zhLabel(e.label)) : e.label;
        return { ...e, label: displayLabel, group: visualGroup(e.presetId, e.kind, AC_CATEGORIES[CREATOR_GROUP_ORDER[e.group - 1]]?.[0]), props: { items: fieldsFor(e.presetId, displayLabel, [], lang), theme: 'dark', ...(isV7(e.presetId) ? { lang } : {}) } };
      })
        .sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || (acMeta(b.presetId) ? 1 : 0) - (acMeta(a.presetId) ? 1 : 0)),
    [catalog, lang]
  );

  const term = q.trim().toLowerCase();
  const variants=searchList(studies,term,s=>({title:s.name,text:[s.presetId,...s.tags].join(' ')})).map(s=>({...s.layer,studyPrompt:s.prompt,studyId:s.id,duration:s.seconds}));
  const groups=[USE_KEYS[0], FEATURED_KEY, RECENT_KEY, FAV_KEY, '', ...USE_KEYS.slice(1).filter((g) => fx.some((x) => x.group === g)), studyGroup, ...new Set(fx.map(x=>x.group).filter((g) => !USE_KEYS.includes(g))), ...(personalOverlays.length?['光影疊加']:[])];
  const recentSet = new Set(recentIds);
  const favSet = new Set(favIds);
  // 精選：由底層高美感效果池（最新效果＋所有 v7 場景＋精選經典款）按分類均衡洗牌，
  // 每次重新打開編輯器都會出現新鮮組合，同一頁內切換則維持穩定。
  const featuredList = useMemo(() => {
    const pool = [...fx, ...variants];
    const picked = pickBalancedFeatured(pool, {
      limit: 24,
      keyOf: (e) => e.studyId || effectFamily(e.presetId),
      groupOf: (e) => e.group || '其他',
      tierOf: (e) => (showRank(e.presetId) === 0 ? -1 : e.isNew ? 0 : showRank(e.presetId) === 1 ? 1 : (CURATED_FEATURED_IDS.has(e.presetId) || CURATED_FEATURED_IDS.has(e.studyId)) ? 2 : 3),
      salt: 'fx-featured',
    });
    return picked;
  }, [fx, variants]);

  const filteredFx = term
    ? narrow([
        ...searchList(fx, term, (e) => ({ title: e.label, text: [e.searchText || '', e.presetId, (GROUP_LABEL[e.group] || []).join(' '), ({ orbit: '街拍 腰間環繞 人物 orbit', title: '街拍 背後大字 人物 behind' })[depthMode(e.presetId)] || ''].join(' '), ...effectHints(e.presetId) })),
        ...variants,
      ], term, (e) => [e.label, e.searchText || '', e.presetId, ...(e.studyId ? studies.find((q) => q.id === e.studyId)?.tags || [] : [])].join(' '))
    : group === FEATURED_KEY
      ? featuredList
      : group === RECENT_KEY
        ? [...fx, ...variants].filter((e) => recentSet.has(e.studyId || e.presetId)).sort((a, b) => recentIds.indexOf(a.studyId || a.presetId) - recentIds.indexOf(b.studyId || b.presetId))
        : group === FAV_KEY
          ? [...fx, ...variants].filter((e) => favSet.has(e.studyId || e.presetId))
          : group === studyGroup
            ? variants
            : group === '光影疊加'
              ? []
              : fx.filter((e) => (!group || group === e.group));

  const filteredOverlays = (term || !group || group === '光影疊加')
    ? personalOverlays.filter((a) => !term || String(a.name || '').toLowerCase().includes(term))
    : [];
  // 精選已依本頁種子按分類均衡排好；「全部」入面最新與 v7 場景亦於每次開啟時輕度輪替，令首頁常有新鮮感
  const rank = (e) => { const r = showRank(e.presetId); return r === 1 && e.isNew ? 0.5 : r; };
  const orderedFilteredFx = useMemo(() => {
    if (term || group === FEATURED_KEY || group === RECENT_KEY) return filteredFx;
    const base = sortNewestFirst(filteredFx);
    if (!group) {
      const at = (r) => base.filter((e) => rank(e) === r), talk = FREE.map((id) => base.find((e) => e.presetId === id && rank(e) === 0)).filter(Boolean);
      return [...talk, ...at(0).filter((e) => !talk.includes(e)), ...at(0.5), ...seededShuffle(at(1), 'fx-all-v7'), ...at(2), ...at(3)];
    }
    return base.sort((a, b) => rank(a) - rank(b));
  }, [filteredFx, term, group]);
  const codedFx = assignCatalogCodes(orderedFilteredFx, 'FX');
  // 一張卡＝一種版面；封面用最清楚嗰款。搜尋時封面就係最貼近嘅款式
  const families=cluster(codedFx,e=>e.studyId||effectFamily(e.presetId)).map((list)=>{const k=effectFamily(list[0].presetId),i=term?-1:list.findIndex((x)=>x.presetId===familyFirst(k));return i>0?[list[i],...list.slice(0,i),...list.slice(i+1)]:list;});

  return (
    <section className="ac-drawer-pane">
      <div className="ac-drawer-head">
        <h2>{say(['動態效果', 'Motion Effects', '모션 효과', 'モーション効果'])} <span className="ac-cnt-num">{new Set(fx.map((e) => effectFamily(e.presetId))).size}</span></h2>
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
          aria-label={T('搜尋效果')}
          placeholder={T('搜尋效果名稱…')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <FxDensityButton lang={lang} />
      </div>
      <FilterPillBar lang={lang} ariaLabel={say(['效果分類', 'Effect categories', '효과 분류', '効果カテゴリ'])}>
        {[...groups].sort((a, b) => (b === '') - (a === '')).map((g) => {
          const lbl = GROUP_LABEL[g]?.[lang] || g || ALL[lang];
          const cnt = g === '' ? new Set(fx.map((e) => effectFamily(e.presetId))).size + personalOverlays.length
            : g === FEATURED_KEY ? featuredList.length
            : g === RECENT_KEY ? recentIds.length
            : g === FAV_KEY ? favIds.length
            : g === studyGroup ? variants.length
            : g === '光影疊加' ? personalOverlays.length
            : new Set(fx.filter((e) => !g || e.group === g).map((e) => effectFamily(e.presetId))).size;
          return (
            <button
              type="button"
              aria-pressed={!term && group === g}
              className={'ac-filter-pill ' + (!term && group === g ? 'active' : '')}
              key={g || 'all'}
              onClick={() => { setQ(''); setGroup(g); }}
            >
              {lbl} <span className="ac-cnt-num">{cnt}</span>
            </button>
          );
        })}
      </FilterPillBar>
      {!filteredFx.length && !filteredOverlays.length && (
        <p role="status">
          {group === RECENT_KEY
            ? say(['尚未套用過效果，雙擊卡片套用後會自動記低在這裡。', 'No recent effects yet — double-click a card to apply.', '최근 사용한 효과가 없습니다.', '最近使った効果はまだありません。'])
            : group === FAV_KEY
              ? say(['尚未收藏效果，點擊卡片右上角星號即可一鍵收藏。', 'No saved effects yet — tap the star on any card to save.', '저장한 효과가 없습니다.', 'お気に入りはまだありません。カードの星をタップして保存できます。'])
              : say(['找不到效果，請試其他名稱或分類。', 'No effects found.', '검색 결과가 없습니다.', '該当する効果はありません。'])}
        </p>
      )}
      <WaterfallGrid className="ac-fx-grid is-waterfall">
        {families.map(([e,...rest], idx) => {
          const itemKey = e.studyId || e.presetId;
          return (
          <PreviewCard
            key={itemKey}
            variants={rest}
            family={effectFamily(e.presetId)}
            familyTitle={rest.length?familyName(effectFamily(e.presetId),lang):''}
            eager={idx < 8}
            auto={showRank(e.presetId) === 0}
            attrs={{ 'data-effect': e.presetId }}
            button={{
              'data-preset-id': e.presetId,
              draggable: true,
              onDragStart: (ev) => startAlterDrag(ev, e),
              onDragEnd: clearAlterDrag,
            }}
            source={e.studyId?'study-'+e.studyId:`${e.kind}-${e.presetId}`}
            item={e}
            lang={lang}
            liveFactory={liveFactory}
            isFav={favSet.has(itemKey)}
            onToggleFav={() => toggleFav(e)}
            apply={v => { const chosen = v || e; recordRecent(chosen); onAdd(chosen); }}
          />
        );})}
        {filteredOverlays.map((a) => (
          <PreviewCard
            key={a.id}
            attrs={{ 'data-personal': a.id }}
            source={'personal-' + a.id}
            lang={lang}
            item={{ kind: 'personal', treatment: a.kind, presetId: a.id, label: a.name, duration: a.duration }}
            liveFactory={liveFactory}
            apply={() => onPersonal?.(a)}
          />
        ))}
      </WaterfallGrid>
    </section>
  );
}, (a, b) => a.catalog === b.catalog && a.lang === b.lang && a.personalOverlays === b.personalOverlays && a.liveFactory?.activeKey === b.liveFactory?.activeKey && a.liveFactory?.versionKey === b.liveFactory?.versionKey && Boolean(a.onCollapse) === Boolean(b.onCollapse));
