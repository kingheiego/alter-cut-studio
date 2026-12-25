import React, { useEffect, useRef, useState } from 'react';
import { T } from './tr.mjs';
import { Icons, Select } from './icons.jsx';
import {categoryName,audioMatches} from '../audio-names.mjs';
import {Prompt,Tool,say,canHoverFine,isTouchPrimary,FilterPillBar} from './CardTools.jsx';
import { startAlterDrag, clearAlterDrag } from '../drag-bus.mjs';
import {soundGroups,soundView,soundGroupLabel} from '../collections.mjs';
import { AceMusicStudio } from './AceMusicStudio.jsx';

// view：music＝音樂；sfx＝音效。兩頁共用試聽、拖放同清單
const isSong = (x) => String(x.category).toLowerCase() === 'music' || soundView(x, 0).group === '背景配樂';
const isVaultAudio = (x) => Boolean(x?.vault || ['openai-sound', 'custom', 'earshot', 'personal', 'ace-music-flash'].includes(x?.source));
const fmtAudioDur = (d, music) => { const n = Number(d); if (!Number.isFinite(n) || n <= 0) return '0s'; if (n < 1) return `${n.toFixed(2)}s`; return `${n.toFixed(music ? 0 : 2)}s`; };
export function AudioHubPanel({
  lang=0,
  view = 'sfx',
  isMobile = false,
  audioCatalog = [],
  earshotRecipes = [],
  curTime = 0,
  projectDuration = 0,
  onRefreshAudio,
  onAddAudioToTimeline,
  onAiMatchAudio,
  onOpenverseDownload,
  onEarshotSynth,
  onNotice,
}) {
  const L = (...a) => say(lang, ...a), isMusic = view === 'music';
  const [subTab, setSubTab] = useState('sfx-kit');
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [playingUrl, setPlayingUrl] = useState('');
  const [synthPrompt, setSynthPrompt] = useState('');
  const [synthRecipe, setSynthRecipe] = useState('whoosh');
  const [synthDur, setSynthDur] = useState(0.45);
  const [synthBusy, setSynthBusy] = useState(false);
  const [lastSynthItem, setLastSynthItem] = useState(null);

  const [ovQuery, setOvQuery] = useState(isMusic ? 'background music' : 'whoosh');
  const [ovLoading, setOvLoading] = useState(false);
  const [ovResults, setOvResults] = useState([]);
  const [ovDownloadingId, setOvDownloadingId] = useState('');
  const [aiMatching, setAiMatching] = useState(false);

  const audioElRef = useRef(null);
  const [aceAvailable, setAceAvailable] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch('/api/identity')
      .then((r) => r.json())
      .then((j) => { if (alive && j?.aceMusicAvailable) setAceAvailable(true); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    return () => {
      if (audioElRef.current) { audioElRef.current.pause(); audioElRef.current = null; }
    };
  }, []);

  const togglePlay = (url) => {
    if (playingUrl === url && audioElRef.current) {
      audioElRef.current.pause();
      setPlayingUrl('');
      return;
    }
    if (audioElRef.current) audioElRef.current.pause();
    const el = new Audio(url);
    audioElRef.current = el;
    setPlayingUrl(url);
    el.onended = () => {if(audioElRef.current===el)setPlayingUrl('')};
    el.onerror = () => { if(audioElRef.current===el){setPlayingUrl(''); onNotice?.(L('未能播放，請再試一次。', 'Could not play this sound. Try again.', '재생할 수 없습니다. 다시 시도하세요.', '再生できません。もう一度お試しください。'))} };
    el.play().catch(() => {if(audioElRef.current===el)setPlayingUrl('')});
  };

  const [pack,setPack]=useState(''),[choices,setChoices]=useState({}),[limit,more]=useState(32);
  const pool=audioCatalog.filter(x=>isSong(x)===isMusic);
  const vaultPool=pool.filter(isVaultAudio);
  const categories=['all',...new Set(pool.filter(x=>!pack||soundView(x,lang).packName===pack).map(x=>soundView(x,lang).group))];
  const visibleLocal=catFilter==='__vault__'
    ? soundGroups(vaultPool,query,'all',pack,lang)
    : soundGroups(pool,query,catFilter,pack,lang);
  useEffect(()=>{audioElRef.current?.pause();setPlayingUrl('');more(32)},[catFilter,pack,query,subTab]);

  const handleOpenverseSearch = async () => {
    setOvLoading(true);
    try {
      const r = await fetch(`/api/audio/openverse?q=${encodeURIComponent(ovQuery || 'whoosh')}&license=cc0`);
      const j = await r.json();
      setOvResults(j.results || []);
      if (!j.results?.length) onNotice?.(L('找不到免費聲音，請試試英文關鍵詞。', 'No free sounds found. Try another word.', '무료 소리를 찾지 못했습니다. 영어 단어로 검색해 보세요.', '無料の音が見つかりません。英語の単語でお試しください。'));
    } catch {
      onNotice?.(L('暫時無法搜尋網上聲音，可先用內建聲音。', 'Online search is unavailable. Use the built-in sounds for now.', '온라인 검색을 사용할 수 없습니다. 기본 소리를 먼저 사용하세요.', 'オンライン検索に接続できません。内蔵の音をご利用ください。'));
    } finally {
      setOvLoading(false);
    }
  };

  const handleSynthesize = async () => {
    setSynthBusy(true);
    try {
      const item = await onEarshotSynth({ prompt: synthPrompt.trim() || synthRecipe, recipe: synthRecipe, duration: Number(synthDur) });
      if (item) {
        setLastSynthItem(item);
        if (item.url) togglePlay(item.url);
      }
      await onRefreshAudio?.();
    } finally {
      setSynthBusy(false);
    }
  };

  const handleAiMatch = async () => {
    setAiMatching(true);
    try {
      await onAiMatchAudio(query || '按畫面動作與檔名自動配音');
    } finally {
      setAiMatching(false);
    }
  };

  const tabs = [
    ['sfx-kit', '內建', 'Library', '기본', 'ライブラリ'],
    ...(isMusic ? (aceAvailable ? [['ace-music', 'AI 作曲', 'AI music', 'AI 작곡', 'AI 作曲']] : []) : [['earshot', '自己製作', 'Make one', '직접 만들기', '自分で作る']]),
    ['openverse', '網上搜尋', 'Find online', '온라인 검색', 'ネット検索'],
  ];
  const packs = [...new Set(pool.map((x) => soundView(x, lang).packName))];
  return (
    <div className="ac-audio-hub">
      {tabs.length > 1 && (
        <div className="ac-subtabs" role="tablist" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
          {tabs.map(([k, ...n]) => (
            <button key={k} type="button" role="tab" data-sound-tab={k} aria-selected={subTab === k} className={`ac-subtab-btn ${subTab === k ? 'active' : ''}`}
              onClick={() => { setSubTab(k); if (k === 'openverse' && !ovResults.length) void handleOpenverseSearch(); }}>{L(...n)}</button>
          ))}
        </div>
      )}

      {aceAvailable && subTab === 'ace-music' && (
        <div className="ac-audio-pane">
          <AceMusicStudio
            curTime={curTime}
            projectDuration={projectDuration}
            onAddAudioToTimeline={onAddAudioToTimeline}
            onRefreshAudio={onRefreshAudio}
            onNotice={onNotice}
          />
        </div>
      )}


      {subTab === 'sfx-kit' && (
        <div className="ac-audio-pane">
          <div className="ac-audio-toolbar">
            <div className="ac-search-row">
              <Icons.Search size={14} />
              <input
                type="search"
                className="ac-search-input"
                placeholder={isMusic ? L('搜尋音樂', 'Search music', '음악 검색', '音楽を検索') : L('搜尋音效，例如：咔嚓、咻', 'Search sounds, e.g. click, whoosh', '효과음 검색', '効果音を検索')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            {packs.length > 1 && <Select ariaLabel={T('聲音素材包')} value={pack} onChange={e=>{setPack(e.target.value);setCatFilter('all')}}>
              <option value="">{T('所有聲音包')}</option>
              {packs.map(k=><option key={k} value={k}>{k}</option>)}
            </Select>}
          </div>
          {(categories.length > 2 || vaultPool.length > 0) && <FilterPillBar lang={lang} ariaLabel={T('聲音分類')}>
            <button key="all" type="button" className={`ac-filter-pill ${catFilter === 'all' ? 'active' : ''}`} onClick={() => setCatFilter('all')}>
              {T('全部')}
            </button>
            {vaultPool.length > 0 && (
              <button
                key="__vault__"
                type="button"
                data-vault-pill="1"
                className={`ac-filter-pill is-vault ${catFilter === '__vault__' ? 'active' : ''}`}
                onClick={() => setCatFilter('__vault__')}
              >
                {L(`專屬庫 ${vaultPool.length}`, `Vault ${vaultPool.length}`, `전용 ${vaultPool.length}`, `専用 ${vaultPool.length}`)}
              </button>
            )}
            {categories.filter((c) => c !== 'all').map((cat) => (
              <button key={cat} type="button" className={`ac-filter-pill ${catFilter === cat ? 'active' : ''}`} onClick={() => setCatFilter(cat)}>
                {soundGroupLabel(cat, lang)}
              </button>
            ))}
          </FilterPillBar>}
          {!isMusic && (
            <button type="button" className="ac-more-row" disabled={aiMatching} onClick={handleAiMatch}>
              <Icons.Sparkles size={18} />
              <span><b>{aiMatching ? L('正在配對…', 'Matching…', '맞추는 중…', '合わせています…') : L('AI 自動加音效', 'Add SFX with AI', 'AI로 효과음 넣기', 'AI で効果音を追加')}</b><small>{L('按畫面動作選音效並放到時間軸', 'Picks sounds for the action and places them', '화면 동작에 맞는 소리를 골라 배치', '動きに合う音を選んで配置')}</small></span><Icons.ChevronRight size={14} />
            </button>
          )}

          <div className="ac-audio-list">
            {visibleLocal.slice(0,limit).map((list) => {
              const primary=list[0].id;
              const raw=list.find(x=>x.id===choices[primary])||list[0];
              const item={...raw,names:[raw.name]};
              const isPlaying = playingUrl === item.url;
              const payload = {
                kind: 'sfx',
                presetId: item.id,
                label: item.names?.[lang] || item.name,
                audioUrl: item.url,
                filename: item.filename,
                duration: item.duration || 0.6,
                syncLeadMs: Math.round((item.sync?.at || 0.04) * 1000),
              };
              return (
                <div
                  key={primary}
                  className="ac-audio-row is-draggable"
                  draggable={!isMobile}
                  title={say(lang, '雙擊加入或拖曳至時間軸聲軌 · 長按音樂塊上下拉動調音量', 'Double-click or drag onto timeline track', '더블클릭하거나 타임라인 트랙으로 드래그 · 음악 블록을 길게 눌러 위아래로 볼륨 조절', 'ダブルクリックまたはタイムラインのトラックへドラッグ · 音楽ブロックを長押しして上下にドラッグで音量調整')}
                  onDragStart={(e) => startAlterDrag(e, payload)}
                  onDragEnd={clearAlterDrag}
                  onDoubleClick={(e) => {
                    if (e.target.closest('button, select')) return;
                    onAddAudioToTimeline(payload, curTime);
                  }}
                >
                  <div className="ac-audio-main">
                    <button type="button" className="ac-icon-btn sm ac-audio-play" onClick={() => togglePlay(item.url)} title={isPlaying ? T('暫停') : T('試聽')} aria-label={isPlaying ? 'Pause' : 'Play'}>
                      {isPlaying ? <Icons.Pause size={12} /> : <Icons.Play size={12} />}
                    </button>
                    <div className="ac-audio-meta">
                      <button type="button" className="ac-sound-name" aria-pressed={isPlaying} onClick={()=>togglePlay(item.url)}>{item.name}</button>
                      {list.length>1?<Select ariaLabel={item.name} value={item.id} onChange={ev=>{const v=list.find(x=>x.id===ev.target.value);if(v){setChoices(c=>({...c,[primary]:v.id}));togglePlay(v.url);}}}>
                        {list.map((v,i)=><option key={v.id} value={v.id}>{L(`第 ${i+1} 款`,`Take ${i+1}`,`${i+1}번`,`${i+1} 番`)} · {Number(v.duration).toFixed(2)}s</option>)}
                      </Select>:<span className="ac-audio-use">{isMusic ? '' : `${soundGroupLabel(item.group, lang)} · `}{fmtAudioDur(item.duration, isMusic)}</span>}
                    </div>
                  </div>
                  <div className="ac-audio-actions ac-reveal">
                    <Prompt lang={lang} iconOnly item={{kind:'sfx',label:item.names?.[lang]||item.name,duration:item.duration,music:item.category==='music',brief:item.bpm?`${item.bpm} BPM`:categoryName(item.category,lang)}}/>
                    <button
                      type="button"
                      className="ac-icon-btn sm"
                      aria-label={T('加入時間軸')}
                      title={T('加入時間軸')}
                      onClick={() => onAddAudioToTimeline(payload, curTime)}
                    >
                      <Icons.Plus size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
            {limit<visibleLocal.length&&<button className="ac-secondary-btn" onClick={()=>more(limit+32)}>{T('顯示更多聲音')}</button>}
            {!visibleLocal.length&&<p role="status">{T('未找到相符聲音。')}</p>}
          </div>
        </div>
      )}

      {subTab === 'earshot' && (
        <div className="ac-audio-pane">
          <div className="ac-earshot-card">
            <span className="ac-block-label">{say(lang,'描述想要的聲音，合成一段新音效','Describe a sound to synthesize','원하는 소리를 설명하세요','作りたい音を入力')}</span>
            <textarea
              className="ac-textarea"
              rows={2}
              value={synthPrompt}
              onChange={(e) => setSynthPrompt(e.target.value)}
              placeholder={L('例如：低沉的轉場氣流聲', 'e.g. a deep whoosh for a transition', '예: 낮고 묵직한 전환음', '例：低めの切り替え音')}
            />
            <FilterPillBar lang={lang} ariaLabel={T('合成音效配方')}>
              {earshotRecipes.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  className={`ac-filter-pill ${synthRecipe === rec.id ? 'active' : ''}`}
                  onClick={() => { setSynthRecipe(rec.id); setSynthDur(rec.defaultDur); }}
                >
                  {({...Object.fromEntries([['whoosh','whooshes'],['reverse-whoosh','reverse-whooshes'],['pop','pops'],['click','interface'],['typing','keyboard'],['impact','impacts'],['riser','risers-and-fallers'],['shimmer','shimmers'],['glitch','digital'],['shutter','mechanical'],['chime','notifications'],['coin','money']].map(([id,c])=>[id,categoryName(c,lang)]))})[rec.id]||rec.name}
                </button>
              ))}
            </FilterPillBar>
            <label className="ac-field">
              <span>{say(lang,'時長','Duration','길이','長さ')}：{Number(synthDur).toFixed(2)}s</span>
              <input type="range" min="0.1" max="3.0" step="0.05" value={synthDur} onChange={(e) => setSynthDur(e.target.value)} />
            </label>
            <button type="button" className="ac-primary-btn full" disabled={synthBusy} onClick={handleSynthesize}>
              <Icons.Wand size={14} />
              <span>{synthBusy?'…':say(lang,'合成 WAV 並加入素材庫','Create WAV and add to library','WAV 생성 및 추가','WAV を作成して追加')}</span>
            </button>
          </div>
          {(() => {
            const synthList = [
              ...(lastSynthItem ? [lastSynthItem] : []),
              ...audioCatalog.filter((x) => (x.source === 'earshot' || x.source === 'custom') && x.id !== lastSynthItem?.id),
            ].slice(0, 8);
            if (!synthList.length) return null;
            return (
              <div className="ac-audio-list">
                {synthList.map((item) => {
                  const isPlaying = playingUrl === item.url;
                  const payload = {
                    kind: 'sfx',
                    presetId: item.id,
                    label: item.name || item.filename,
                    audioUrl: item.url,
                    filename: item.filename,
                    duration: item.duration || 0.6,
                    syncLeadMs: Math.round((item.sync?.at || 0.04) * 1000),
                  };
                  return (
                    <div
                      key={item.id || item.filename}
                      className="ac-audio-row is-draggable"
                      draggable={!isMobile}
                      title={say(lang, '雙擊加入或拖曳至時間軸聲軌', 'Double-click or drag onto timeline tracks', '더블클릭하거나 타임라인 트랙으로 드래그', 'ダブルクリックまたはタイムラインのトラックへドラッグ')}
                      onDragStart={(e) => startAlterDrag(e, payload)}
                      onDragEnd={clearAlterDrag}
                      onDoubleClick={(e) => {
                        if (e.target.closest('button')) return;
                        onAddAudioToTimeline(payload, curTime);
                      }}
                    >
                      <div className="ac-audio-main">
                        <button type="button" className="ac-icon-btn sm ac-audio-play" onClick={() => togglePlay(item.url)} title={isPlaying ? T('暫停') : T('試聽')} aria-label={isPlaying ? 'Pause' : 'Play'}>
                          {isPlaying ? <Icons.Pause size={12} /> : <Icons.Play size={12} />}
                        </button>
                        <div className="ac-audio-meta">
                          <span className="ac-sound-name">{item.name || item.filename}</span>
                          <span className="ac-audio-use">{Number(item.duration || 0.6).toFixed(2)}s</span>
                        </div>
                      </div>
                      <div className="ac-audio-actions ac-reveal">
                        <button
                          type="button"
                          className="ac-icon-btn sm"
                          aria-label={T('加入時間軸')}
                          title={T('加入時間軸')}
                          onClick={() => onAddAudioToTimeline(payload, curTime)}
                        >
                          <Icons.Plus size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {subTab === 'openverse' && (
        <div className="ac-audio-pane">
          <div className="ac-ov-search">
            <input
              type="text"
              className="ac-text-input"
              value={ovQuery}
              onChange={(e) => setOvQuery(e.target.value)}
              placeholder={L('用英文搜尋較易找到', 'Search free CC0 sounds', '영어로 검색하면 더 잘 나옵니다', '英語で検索すると見つかりやすい')}
              onKeyDown={(e) => e.key === 'Enter' && void handleOpenverseSearch()}
            />
            <button type="button" className="ac-primary-btn sm" disabled={ovLoading} onClick={() => void handleOpenverseSearch()}>
              {ovLoading ? L('搜尋中…', 'Searching…', '검색 중…', '検索中…') : L('搜尋', 'Search', '검색', '検索')}
            </button>
          </div>

          <div className="ac-audio-list">
            {ovResults.map((item) => {
              const isPlaying = playingUrl === item.url;
              const isBusy = ovDownloadingId === item.id;
              return (
                <div
                  key={item.id}
                  className="ac-audio-row is-draggable"
                  draggable={!isMobile}
                  title={say(lang, '可直接拖曳到時間軸聲軌（放開自動下載並放入）', 'Drag onto timeline to download & place', '타임라인으로 드래그하면 다운로드 후 배치됩니다', 'タイムラインへドラッグすると、ダウンロードして配置します')}
                  onDragStart={(e) => startAlterDrag(e, {
                    kind: 'sfx',
                    ovItem: item,
                    presetId: item.id,
                    label: item.title || item.name,
                    duration: Math.max(0.4, Number(item.duration) || 1.5),
                  })}
                  onDragEnd={clearAlterDrag}
                >
                  <div className="ac-audio-main">
                    <button type="button" className="ac-icon-btn sm ac-audio-play" onClick={() => togglePlay(item.url)} title={isPlaying ? T('暫停') : T('試聽')} aria-label="Preview">
                      {isPlaying ? <Icons.Pause size={12} /> : <Icons.Play size={12} />}
                    </button>
                    <div className="ac-audio-meta">
                      <div className="ac-audio-title-line">
                        <strong>{item.title}</strong>
                        <span className="ac-src-tag">{item.license}</span>
                        <span className="ac-dur-tag">{item.duration}s</span>
                      </div>
                      <span className="ac-audio-use">{item.creator}</span>
                    </div>
                  </div>
                  <div className="ac-audio-actions ac-reveal">
                    <Prompt lang={lang} iconOnly item={{kind:'sfx',label:item.name||item.filename,duration:item.duration,brief:(item.tags||[]).slice(0,6).join('、')}}/>
                    <button
                      type="button"
                      className="ac-icon-btn sm"
                      aria-label={isBusy ? T('下載中') : T('下載並加入 A1')}
                      title={isBusy ? T('下載中…') : T('下載並加入時間軸 A1')}
                      disabled={isBusy}
                      onClick={async () => {
                        setOvDownloadingId(item.id);
                        try {
                          const saved = await onOpenverseDownload(item);
                          await onRefreshAudio?.();
                          if (saved) {
                            onAddAudioToTimeline({
                              kind: 'sfx',
                              presetId: saved.id,
                              label: `${saved.name} (${saved.filename})`,
                              audioUrl: saved.url,
                              filename: saved.filename,
                              duration: saved.duration || 1.2,
                            }, curTime);
                          }
                        } finally {
                          setOvDownloadingId('');
                        }
                      }}
                    >
                      <Icons.Download size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
