import React, { useState, useEffect, useRef } from 'react';
import { T, uiLang } from './tr.mjs';
import { ModalDialog } from './Modals.jsx';
import { Icons, Select } from './icons.jsx';
import { packName, itemName, catName, installGuide, localeKey } from '../pack-language.mjs';
import { startAlterDrag, clearAlterDrag } from '../drag-bus.mjs';
import { Tool, canHoverFine, isTouchPrimary, FxDensityButton, FilterPillBar, say } from './CardTools.jsx';
import { LiveCardEyeButton, LiveCardStage, useCardLivePreview } from './CardLivePreview.jsx';
import { WaterfallGrid, aspectPaddingStyle, detectMediaNaturalAspect } from './WaterfallGrid.jsx';
import {visualPacks,cluster,zhLabel} from '../collections.mjs';
import { PackAdd, EffectPacks } from './PackAdd.jsx';
import { usePack, setPack, installFolder } from './pack-install.mjs';

const txt = [
  ['額外素材包','加入素材包','已加入的素材包','就緒','分類','全部分類','搜尋名稱、分類、用途…','未加入素材包。原件會留在你選擇的資料夾。','沒有符合的素材。','正在讀取…','重新讀取','未能讀取素材包，請檢查儲存位置。','加入素材包資料夾','將 ZIP 解壓到永久儲存位置，再貼上含 altercut-pack.json 的資料夾路徑。可用本機或已掛載的 NAS，不會複製媒體。','素材包路徑','校驗中…','加入','交給 AI 加入','複製安裝指引','已複製','已選取，請按 ⌘C 或 Ctrl+C','剪輯提示詞','複製提示詞','套用至時間軸','已套用','已加入','預覽未能載入','下一頁','上一頁','試聽完整音效'],
  ['Extra packs','Add pack','Installed pack','ready','Categories','All categories','Search names, categories or uses…','No extra packs. Media stays in the folder you choose.','No matching assets.','Loading…','Reload','Cannot read packs. Check the storage location.','Add a pack folder','Extract the ZIP into permanent storage. Paste the folder containing altercut-pack.json. Local and mounted NAS folders work; media is not copied.','Pack folder','Verifying…','Add','Let AI add this pack','Copy install instructions','Copied','Selected. Press ⌘C or Ctrl+C','Editing prompt','Copy prompt','Apply to timeline','Applied','Added','Preview unavailable','Next','Previous','Audition full sound'],
  ['추가 팩','팩 추가','설치된 팩','준비됨','분류','모든 분류','이름·분류·용도 검색…','추가한 팩이 없습니다. 원본은 선택한 폴더에 남습니다.','일치하는 소재가 없습니다.','읽는 중…','새로 고침','저장 위치를 확인하세요.','팩 폴더 추가','ZIP을 영구 저장할 위치에 풀고 altercut-pack.json이 있는 폴더 경로를 붙여 넣으세요. 로컬이나 연결된 NAS에서 원본을 복사하지 않습니다.','팩 폴더 경로','검증 중…','추가','AI로 팩 추가','설치 지침 복사','복사됨','선택됨. ⌘C 또는 Ctrl+C를 누르세요.','편집 프롬프트','프롬프트 복사','타임라인에 적용','적용됨','추가됨','미리보기를 읽을 수 없음','다음','이전','전체 효과음 듣기'],
  ['追加素材パック','パックを追加','追加済みパック','使用可能','分類','すべての分類','名前・分類・用途を検索…','パックは未登録です。素材は選択したフォルダに残ります。','該当する素材はありません。','読み込み中…','再読み込み','保存先を確認してください。','パックフォルダを追加','ZIPを通常使用する保存先に展開し、altercut-pack.json を含むフォルダのパスを入力します。ローカルまたは接続済み NAS からメディアをコピーしません。','パックのパス','検証中…','追加','AI に追加を依頼','インストール手順をコピー','コピーしました','選択しました。⌘C または Ctrl+C を押してください。','編集プロンプト','プロンプトをコピー','타임라인に適用','適用済み','追加済み','プレビューを読み込めません','次へ','前へ','効果音全体を試聴'],
];

const readLs = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
const writeLs = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

function SoundFilm({ x, active, t, liveState, liveFactory }) {
  const root = '/extra/' + x.id + '/';
  const [failed, fail] = useState(false);
  const activeAspect = liveState?.active
    ? (liveState.preview?.aspect || liveFactory?.targetAspect || '9 / 16')
    : '21 / 9';
  return (
    <div
      className="ac-card-film ac-sound-film"
      data-aspect="21:9"
      data-active-aspect={activeAspect}
      style={aspectPaddingStyle(activeAspect, 21 / 9)}
    >
      {x.hasPoster && (
        <img
          className="ac-sound-wave"
          loading="lazy"
          src={root + 'poster'}
          alt=""
          style={{ opacity: liveState?.active ? 0 : 1 }}
          onLoad={(ev) => {
            const im = ev.currentTarget;
            im.dataset.portrait = String(im.naturalHeight > im.naturalWidth);
          }}
          onError={() => fail(true)}
        />
      )}
      {!liveState?.active && active && x.hasPreview && (
        <video className="ac-sound-inset" src={root + 'preview'} playsInline muted autoPlay loop onError={() => fail(true)} />
      )}
      {liveState?.active && (
        <LiveCardStage preview={liveState.preview} loading={liveState.loading} error={liveState.error} />
      )}
      {failed && !liveState?.active && <span role="status">{t[26]}</span>}
    </div>
  );
}

import {BrandStar} from './BrandLibrary.jsx';
function Tile({ x, open, quickApply, isFav, onToggleFav, name, cat, t, lang = 0, liveFactory = null, isMobile = false }) {
  const wrapRef = useRef(null);
  const [hover, show] = useState(false);
  const [bad, fail] = useState(false);
  const [loaded, setLoaded] = useState(!x.hasPoster);
  const [appliedFlash, setAppliedFlash] = useState(false);
  const flashTimer = useRef(null);
  const clickTimer = useRef(null);
  const [naturalAspect, setNaturalAspect] = useState(x.aspect || (x.kind==='atlas'||x.kind==='title'?'16 / 9':'9 / 16'));
  const root = '/extra/' + x.id + '/';

  useEffect(() => () => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
    if (clickTimer.current) clearTimeout(clickTimer.current);
  }, []);
  const touchMode = isMobile || isTouchPrimary();
  const hoverFine = canHoverFine();
  const triggerFlash = () => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
    setAppliedFlash(true);
    flashTimer.current = setTimeout(() => setAppliedFlash(false), 1400);
  };

  const liveCtx = liveFactory
    ? {
        liveKey: `pack:${x.id}`,
        activeKey: liveFactory.activeKey,
        versionKey: `${liveFactory.versionKey}:pack:${x.id}`,
        buildPreview: () => liveFactory.buildForPack(x),
      }
    : null;
  const liveState = useCardLivePreview(liveCtx);

  useEffect(() => {
    if (!liveState.active) return;
    const raf = requestAnimationFrame(() => {
      wrapRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(raf);
  }, [liveState.active]);

  const activeAspect = liveState.active
    ? (liveState.preview?.aspect || liveFactory?.targetAspect || naturalAspect)
    : naturalAspect;

  async function applyNow(){
    if(await quickApply(x))triggerFlash();
  }
  return (
    <article ref={wrapRef} className={`ac-card-wrap ${appliedFlash ? 'is-applied' : ''} ${liveState.active ? 'is-live' : ''}`} data-pack-item={x.id}>
      <button
        type="button"
        className="ac-fx-card"
        draggable={!touchMode && hoverFine}
        title={`${name} · ${T('點擊預覽 · 雙擊套用')}`}
        onDragStart={(ev) => startAlterDrag(ev, { kind: 'extra', presetId: x.id, label: name, duration: x.duration || 3.2 })}
        onDragEnd={clearAlterDrag}
        onClick={() => {
          show(false);
          if (clickTimer.current) clearTimeout(clickTimer.current);
          clickTimer.current = setTimeout(() => { clickTimer.current = null; open(x); }, 180);
        }}
        onDoubleClick={(ev) => {
          ev.stopPropagation();
          if (clickTimer.current) { clearTimeout(clickTimer.current); clickTimer.current = null; }
          show(false);
          void applyNow();
        }}
        onMouseEnter={() => { if (hoverFine) show(!matchMedia('(prefers-reduced-motion:reduce)').matches); }}
        onMouseLeave={() => show(false)}
        onFocus={(e) => {
          if (hoverFine && e.target.matches(':focus-visible')) show(!matchMedia('(prefers-reduced-motion:reduce)').matches);
        }}
        onBlur={() => show(false)}
      >
        {x.kind === 'sound' ? (
          <SoundFilm x={x} active={hover} t={t} liveState={liveState} liveFactory={liveFactory} />
        ) : (
          (x.hasPoster || liveState.active) && (
            <div
              className="ac-card-film"
              data-active-aspect={activeAspect}
              style={aspectPaddingStyle(activeAspect)}
            >
              {!loaded && !bad && !liveState.active && <div className="ac-card-skeleton" role="status">{T('載入縮圖…')}</div>}
              {x.hasPoster && (
                <img
                  src={root + 'poster'}
                  loading="lazy"
                  alt=""
                  style={{ opacity: liveState.active ? 0 : 1 }}
                  onLoad={(ev) => {
                    setLoaded(true);
                    const detected = detectMediaNaturalAspect(ev.currentTarget);
                    if (detected) setNaturalAspect(detected);
                  }}
                  onError={() => { setLoaded(true); fail(true); }}
                />
              )}
              {!liveState.active && hover && x.hasPreview && (
                <video
                  muted
                  playsInline
                  loop
                  autoPlay
                  src={root + 'preview'}
                  onLoadedMetadata={(ev) => {
                    const detected = detectMediaNaturalAspect(ev.currentTarget);
                    if (detected) setNaturalAspect(detected);
                  }}
                  onError={() => fail(true)}
                />
              )}
              {appliedFlash && <span className="ac-card-applied-badge" role="status">{T('已套用')}</span>}
              {bad && !liveState.active && <span role="status" className="ac-card-skeleton">{t[26]}</span>}
            </div>
          )
        )}
        <div className="ac-fx-meta">
          <small>{cat}</small>
          <strong title={name}>{name}</strong>
        </div>
      </button>

      <div className="ac-card-foot" role="group" aria-label={name}>
        <button
          type="button"
          className={`ac-card-foot-btn ${isFav ? 'is-fav' : ''}`}
          aria-label={isFav ? T('取消收藏') : T('收藏效果')}
          title={isFav ? T('取消收藏') : T('收藏效果')}
          aria-pressed={isFav}
          onClick={(e) => { e.stopPropagation(); onToggleFav(x.id); }}
        >
          {isFav ? <Icons.StarFilled size={14} /> : <Icons.Star size={14} />}
        </button>
        <BrandStar item={{kind:'extra',presetId:x.id,label:name}} foot />
        <Tool label={`${t[21]} · ${name}`} className="ac-card-foot-btn ac-prompt-action" onClick={(e) => { e.stopPropagation(); open(x); }}>
          <Icons.FileCode size={14} />
        </Tool>
        <Tool label={`${T('套用')} · ${name}`} className="ac-card-foot-btn" onClick={(e) => { e.stopPropagation(); void applyNow(); }}>
          <Icons.Plus size={14} />
        </Tool>
      </div>
    </article>
  );
}

export function PackShelf({ apply, lang = 0, liveFactory = null, onCollapse = null, isMobile = false }) {
  const [data, set] = useState(null);
  const [key, select] = useState('');
  const [cat, category] = useState('');
  const [q, query] = useState('');
  const [page, go] = useState(0);
  const [modeFilter, setModeFilter] = useState('all'); // all | fav | recent
  const [favs, setFavs] = useState(() => readLs('alter.v5.packFavs'));
  const [recents, setRecents] = useState(() => readLs('alter.v5.packRecent'));
  const [imp, add] = useState(false);
  const [guide, help] = useState(false);
  const [folder, path] = useState('');
  const [busy, work] = useState(false);
  const [e, detail] = useState(null);
  const [msg, note] = useState('');
  const box = useRef(null);
  const t = txt[lang] || txt[0];
  const { stamp, focus } = usePack();
  const [effectCount, countEffects] = useState(0);

  async function load() {
    try {
      const r = await fetch('/api/extra-packs');
      if (!r.ok) throw Error();
      const json=await r.json();
      set({...json,packs:visualPacks(json.packs)});
    } catch {
      note(t[11]);
    }
  }
  useEffect(() => {
    load();
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, [lang]);
  useEffect(() => { if (stamp) load(); }, [stamp]);
  // 剛裝好嘅素材包：直接揀返佢
  useEffect(() => {
    if (!focus || !data?.packs.some((x) => x.id + '@' + x.version === focus)) return;
    select(focus); category(''); query(''); go(0); setModeFilter('all'); setPack({ focus: '' });
  }, [focus, data]);

  const toggleFav = (id) => {
    setFavs((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev.slice(0, 79)];
      writeLs('alter.v5.packFavs', next);
      return next;
    });
  };
  const recordRecent = (id) => {
    setRecents((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 36);
      writeLs('alter.v5.packRecent', next);
      return next;
    });
  };
  const applyItem = async (item) => {
    if(await apply(item)===false)return false;
    recordRecent(item.id);
    return true;
  };

  const p = data?.packs.find((p) => p.id + '@' + p.version === key) || data?.packs.filter((p) => !p.version.includes('pilot'))[0] || data?.packs[0];
  const groupInfo = (n) => p?.categories.find((c) => c.name === n) || n;
  const term = q.trim().toLowerCase();

  let hits = p?.items.filter((x) =>
    (!cat || (x.group||'其他效果') === cat) &&
    (!term || term.split(/\s+/).every(s=>[x.id,x.key,x.name,x.family,x.group,p.name,x.category,x.prompt].join(' ').toLowerCase().includes(s)))
  ) || [];
  if (modeFilter === 'fav') hits = hits.filter((x) => favs.includes(x.id));
  if (modeFilter === 'recent') hits = hits.filter((x) => recents.includes(x.id)).sort((a, b) => recents.indexOf(a.id) - recents.indexOf(b.id));

  const groups=cluster(hits,x=>x.family||x.id);
  const options=groups.find(xs=>xs.some(x=>x.id===e?.id))||[];
  hits=groups.map(xs=>xs.find(x=>x.hasPreview)||xs[0]);
  const pages = Math.ceil(hits.length / 24);
  const current = Math.min(page, Math.max(0, pages - 1));
  const items = hits.slice(current * 24, (current + 1) * 24);

  // Windowed prefetching: current page -> +/- 2 adjacent pages posters only (never original full videos)
  useEffect(() => {
    if (!hits.length) return;
    const neighborStart = Math.max(0, current - 2) * 24;
    const neighborEnd = Math.min(hits.length, (current + 3) * 24);
    const slice = hits.slice(neighborStart, neighborEnd);
    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      slice.slice(0, 48).forEach((x) => {
        if (x.hasPoster) {
          const im = new Image();
          im.decoding = 'async';
          im.src = '/extra/' + x.id + '/poster';
        }
      });
    }, 180);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [current, hits.length, p?.id]);

  const pager = pages > 1 && (
    <div className="ac-pager-row">
      <button type="button" className="ac-secondary-btn xs" disabled={!current} onClick={() => go(current - 1)}>
        <Icons.ChevronLeft size={12} />
        <span>{t[28]}</span>
      </button>
      <span className="ac-pager-label">{current + 1} / {pages}</span>
      <button type="button" className="ac-secondary-btn xs" disabled={current + 1 >= pages} onClick={() => go(current + 1)}>
        <span>{t[27]}</span>
        <Icons.ChevronRight size={12} />
      </button>
    </div>
  );
  const how = installGuide(folder, lang);
  async function copy(s) {
    try { await navigator.clipboard.writeText(s); note(t[19]); }
    catch { box.current?.focus(); box.current?.select(); note(t[20]); }
  }
  const prompt = e && (e.prompts?.['zh-Hant'] || e.prompt).replace(/^(?:原廠另有|來源備註)[^\n]*\n?/gim,'').replace(/^.*? · .*? · .*?\n/,'');

  return (
    <section className="ac-drawer-pane">
      <div className="ac-drawer-head">
        <h2>{t[0]}</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {onCollapse && (
            <Tool label={T('收起側欄')} onClick={onCollapse}>
              <Icons.ChevronLeft size={14} />
            </Tool>
          )}
        </div>
      </div>

      <PackAdd lang={lang} isMobile={isMobile} onFolder={() => { note(''); help(false); add(true); }} />
      <EffectPacks lang={lang} onList={countEffects} />

      {data === null ? (
        <p className="ac-meta-chip">{msg || t[9]} <button type="button" className="ac-secondary-btn xs" onClick={load}>{t[10]}</button></p>
      ) : !p ? (
        !effectCount && <p className="ac-pack-note">{say(lang, '尚未加入素材包。', 'No packs yet.', '아직 추가한 팩이 없습니다.', 'パックはまだありません。')}</p>
      ) : (
        <>
          <label className="ac-field">
            <span>{t[2]}</span>
            <Select
              ariaLabel={t[2]}
              value={p.id + '@' + p.version}
              onChange={(v) => { select(v.target.value); category(''); query(''); go(0); setModeFilter('all');note(''); }}
            >
              {[...data.packs].sort((a,b)=>Number(b.items[0]?.kind==='atlas')-Number(a.items[0]?.kind==='atlas')).map((x) => (
                <option key={x.id + '@' + x.version} value={x.id + '@' + x.version}>
                  {x.name}
                </option>
              ))}
            </Select>
          </label>
          {p.items[0]?.kind==='atlas'&&<span className="ac-pack-cut-tip">{T('把播放頭放在同軌兩鏡的交界，再套用轉場。')}</span>}

          <div className="ac-fx-search-tools">
          <div className="ac-search-row">
            <Icons.Search size={13} />
            <input
              type="search"
              className="ac-search-input"
              aria-label={t[6]}
              placeholder={t[6]}
              value={q}
              onChange={(ev) => { query(ev.target.value); go(0); }}
            />
          </div>
          <FxDensityButton lang={lang} />
          </div>

          <FilterPillBar lang={lang}>
            {[
              ['all', T('全部')],
              ['fav', `${T('收藏')} (${favs.length})`],
              ['recent', `${T('最近')} (${recents.length})`],
            ].map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                aria-pressed={modeFilter === id}
                className={`ac-filter-pill ${modeFilter === id ? 'active' : ''}`}
                onClick={() => { setModeFilter(id); go(0); }}
              >
                {lbl}
              </button>
            ))}
          </FilterPillBar>

          {p.categories.length>1&&<FilterPillBar lang={lang} ariaLabel={t[4]}>
            <button
              type="button"
              aria-pressed={!cat}
              className={`ac-filter-pill ${!cat ? 'active' : ''}`}
              onClick={() => { category(''); go(0); }}
            >
              {t[5]}
            </button>
            {p.categories.map((c) => (
              <button
                key={c.name}
                type="button"
                aria-pressed={cat === c.name}
                className={`ac-filter-pill ${cat === c.name ? 'active' : ''}`}
                onClick={() => { category(c.name); go(0); }}
              >
                {catName(c.name, lang) || c.name}
              </button>
            ))}
          </FilterPillBar>}

          {pager}
          <WaterfallGrid className="ac-fx-grid is-waterfall ac-pack-waterfall">
            {items.map((x) => (
              <Tile
                key={x.id}
                x={x}
                t={t}
                isFav={favs.includes(x.id)}
                onToggleFav={toggleFav}
                name={lang === 0 ? zhLabel(x.family || itemName(x, 0)) : itemName(x, lang)}
                cat={catName(x.group, lang) || x.group || p.name}
                lang={lang}
                isMobile={isMobile}
                liveFactory={liveFactory}
                quickApply={applyItem}
                open={(it) => { note(''); detail(it); }}
              />
            ))}
          </WaterfallGrid>
          {pager}
          {!hits.length && <p className="ac-meta-chip">{t[8]}</p>}
        </>
      )}

      {(msg || data?.warnings?.length > 0) && !imp && !e && <p role="status" className="ac-meta-chip">{msg || data.warnings[0]}</p>}

      {imp && (
        <ModalDialog title={t[12]} close={() => add(false)}>
          <div className="ac-modal-body">
            <p style={{ margin: 0, color: 'var(--muted)' }}>{t[13]}</p>
            <input className="ac-text-input" aria-label={t[14]} value={folder} onChange={(v) => path(v.target.value)} />
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="ac-primary-btn sm"
                disabled={!folder.trim() || busy}
                onClick={() => { add(false); note(''); void installFolder(folder.trim()); }}
              >
                {busy ? t[15] : t[16]}
              </button>
              <button type="button" className="ac-secondary-btn sm" onClick={() => { help(true); note(''); }}>{t[17]}</button>
            </div>
            {guide && (
              <>
                <textarea ref={box} readOnly className="ac-prompt-text" aria-label={t[18]} value={how} />
                <button type="button" className="ac-primary-btn sm" onClick={() => copy(how)}>{t[18]}</button>
              </>
            )}
            {msg && <p role="status" className="ac-meta-chip">{msg}</p>}
          </div>
        </ModalDialog>
      )}

      {e && (
        <ModalDialog title={zhLabel(e.family||itemName(e,0))} close={() => detail(null)} wide>
          <div className="ac-modal-body" style={{display:'grid',gridTemplateColumns:e.hasPreview&&!isMobile?'minmax(0,1.75fr) minmax(250px,1fr)':'minmax(0,1fr)',gap:12}}>
            {e.kind === 'sound' ? (
              <SoundFilm x={e} active={!matchMedia('(prefers-reduced-motion:reduce)').matches} t={t} />
            ) : (
              e.hasPreview && <video style={{ width: '100%', maxHeight: '52vh', background: '#10131a', borderRadius: 8 }} poster={e.hasPoster?'/extra/'+e.id+'/poster':undefined} src={'/extra/' + e.id + '/preview'} controls muted playsInline autoPlay={!matchMedia('(prefers-reduced-motion:reduce)').matches} loop />
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span className="ac-meta-chip">{p.name} · {e.group||'剪輯效果'}</span>
              {options.length>1&&<Select ariaLabel="選擇款式" value={e.id} onChange={ev=>detail(options.find(x=>x.id===ev.target.value))}>
                {options.map((x,i)=><option key={x.id} value={x.id}>{x.choice||'款式'} {i+1} · {Number(x.duration).toFixed(2)} 秒</option>)}
              </Select>}
              {['atlas','seam','matte'].includes(e.kind)&&<span className="ac-meta-chip">{/^glitch-transition-/.test(e.key)?'1080p · 不支援原生 4K':e.kind==='atlas'||/^(light-swipe-|film-transition-|torn-film-transition-luma-matte-)/.test(e.key)?'4K UHD · 匯出時須連接原件':'請核對原件解像度'}</span>}
              {e.kind === 'sound' && (
                <label className="ac-field">
                  <span>{t[29]}</span>
                  <audio style={{ width: '100%' }} controls preload="none" src={'/extra/' + e.id + '/asset'} />
                </label>
              )}
              <label className="ac-field">
                <span>{t[21]}</span>
                <textarea ref={box} className="ac-prompt-text" style={{ minHeight: 140 }} readOnly value={prompt} />
              </label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="ac-secondary-btn sm" onClick={() => copy(prompt)}>{t[22]}</button>
                <button
                  type="button"
                  className="ac-primary-btn sm"
                  disabled={busy}
                  onClick={async () => {
                    work(true);
                    try {
                      if(!await applyItem(e)){note('未套用，請核對播放頭與片段位置。');return}
                      note(t[24] + ' · ' + itemName(e, lang));
                      detail(null);
                    } catch (err) {
                      note(err.message);
                    } finally {
                      work(false);
                    }
                  }}
                >
                  {t[23]}
                </button>
              </div>
              {msg && <p role="status" className="ac-meta-chip">{msg}</p>}
            </div>
          </div>
        </ModalDialog>
      )}
    </section>
  );
}
