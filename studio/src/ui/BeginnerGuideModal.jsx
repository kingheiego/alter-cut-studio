import React, { useState } from 'react';
import { ModalDialog } from './Modals.jsx';
import { Icons } from './icons.jsx';
import { say } from './CardTools.jsx';
import { T } from './tr.mjs';

function StepIllustration({ num }) {
  if (num === 1) {
    return (
      <svg viewBox="0 0 220 92" className="ac-guide-svg" aria-hidden="true">
        <rect x="10" y="10" width="200" height="72" rx="10" fill="var(--surface-2)" stroke="var(--line-strong)" strokeDasharray="5 4" />
        <rect x="26" y="24" width="66" height="44" rx="7" fill="var(--surface)" stroke="var(--line-strong)" />
        <path d="M52 38l16 8-16 8V38z" fill="var(--accent)" />
        <text x="59" y="63" textAnchor="middle" fontSize="8" fontWeight="700" fill="var(--muted)">MP4 / MOV</text>
        <path d="M100 46h28m0 0l-6-6m6 6l-6 6" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="138" y="20" width="56" height="52" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.5" />
        <rect x="148" y="31" width="36" height="22" rx="4" fill="var(--surface)" stroke="var(--accent)" opacity="0.9" />
        <path d="M166 59v-8m0 0l-3.5 3.5M166 51l3.5 3.5" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (num === 2) {
    return (
      <svg viewBox="0 0 220 92" className="ac-guide-svg" aria-hidden="true">
        <rect x="10" y="10" width="200" height="72" rx="10" fill="var(--surface-2)" stroke="var(--line-strong)" />
        <text x="20" y="28" fontSize="8" fontWeight="700" fill="var(--muted)">FX</text>
        <rect x="38" y="19" width="76" height="12" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="20" y="47" fontSize="8" fontWeight="700" fill="var(--muted)">T</text>
        <rect x="38" y="38" width="56" height="12" rx="4" fill="var(--surface)" stroke="var(--line-strong)" />
        <rect x="100" y="38" width="78" height="12" rx="4" fill="var(--surface)" stroke="var(--line-strong)" />
        <text x="20" y="66" fontSize="8" fontWeight="700" fill="var(--muted)">V1</text>
        <rect x="38" y="57" width="46" height="15" rx="4" fill="var(--accent)" opacity="0.88" />
        <rect x="88" y="57" width="56" height="15" rx="4" fill="var(--accent)" opacity="0.62" />
        <rect x="148" y="57" width="48" height="15" rx="4" fill="var(--accent)" opacity="0.4" />
        <text x="61" y="67.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">1</text>
        <text x="116" y="67.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">2</text>
        <text x="172" y="67.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">3</text>
        <line x1="86" y1="14" x2="86" y2="78" stroke="var(--ink)" strokeWidth="1.8" />
        <polygon points="81,14 91,14 86,21" fill="var(--ink)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 92" className="ac-guide-svg" aria-hidden="true">
      <rect x="10" y="10" width="200" height="72" rx="10" fill="var(--surface-2)" stroke="var(--line-strong)" />
      <rect x="50" y="18" width="38" height="56" rx="4" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.6" />
      <path d="M55 23h6M55 23v6M83 23h-6M83 23v6M55 69h6M55 69v-6M83 69h-6M83 69v-6" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M64 41l12 6-12 6V41z" fill="var(--accent)" />
      <path d="M98 46h22m0 0l-5-5m5 5l-5 5" stroke="var(--muted)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="130" y="24" width="66" height="44" rx="8" fill="var(--surface)" stroke="var(--line-strong)" />
      <circle cx="163" cy="40" r="9" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.6" />
      <path d="M159 40l2.8 2.8 5.2-5.4" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <text x="163" y="60" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="var(--ink)">1080p MP4</text>
    </svg>
  );
}

function PathIllustration({ kind }) {
  if (kind === 'deconstruct') {
    return (
      <svg viewBox="0 0 220 92" className="ac-guide-svg" aria-hidden="true">
        <rect x="10" y="10" width="200" height="72" rx="10" fill="var(--surface-2)" stroke="var(--line-strong)" />
        <rect x="24" y="24" width="54" height="44" rx="6" fill="var(--surface)" stroke="var(--line-strong)" />
        <path d="M46 39l14 7-14 7V39z" fill="var(--accent)" />
        <path d="M84 46h16m0 0l-5-5m5 5l-5 5" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="108" y="22" width="28" height="20" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
        <rect x="140" y="22" width="28" height="20" rx="4" fill="var(--surface)" stroke="var(--line-strong)" />
        <rect x="172" y="22" width="26" height="20" rx="4" fill="var(--surface)" stroke="var(--line-strong)" />
        <rect x="108" y="48" width="90" height="5" rx="2.5" fill="var(--line-strong)" />
        <rect x="108" y="57" width="72" height="5" rx="2.5" fill="var(--accent)" opacity="0.55" />
        <rect x="108" y="66" width="56" height="5" rx="2.5" fill="var(--line-strong)" opacity="0.7" />
      </svg>
    );
  }
  if (kind === 'roughcut') {
    return (
      <svg viewBox="0 0 220 92" className="ac-guide-svg" aria-hidden="true">
        <rect x="10" y="10" width="200" height="72" rx="10" fill="var(--surface-2)" stroke="var(--line-strong)" />
        <rect x="22" y="26" width="56" height="22" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
        <path d="M30 37h5m5-6v12m5-8v4m5-10v16m5-6v2m5-8v12m5-6v2" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="84" y="26" width="38" height="22" rx="6" fill="var(--surface)" stroke="var(--line-strong)" strokeDasharray="4 3" />
        <path d="M97 31l12 12m0-12L97 43" stroke="var(--muted)" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="128" y="26" width="70" height="22" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
        <path d="M136 37h5m5-6v12m5-9v6m5-8v10m5-5v2m5-9v12m5-6v2m5-8v10" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="34" y="56" width="60" height="14" rx="7" fill="var(--surface)" stroke="var(--line-strong)" />
        <text x="64" y="66" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="var(--ink)">Aa 字幕</text>
        <rect x="128" y="56" width="62" height="14" rx="7" fill="var(--accent)" />
        <text x="159" y="66" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff">自動對位</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 92" className="ac-guide-svg" aria-hidden="true">
      <rect x="10" y="10" width="200" height="72" rx="10" fill="var(--surface-2)" stroke="var(--line-strong)" />
      <rect x="24" y="20" width="96" height="52" rx="6" fill="var(--surface)" stroke="var(--line-strong)" />
      <rect x="38" y="30" width="48" height="32" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="4 3" />
      <circle cx="62" cy="46" r="7" fill="none" stroke="var(--accent)" strokeWidth="1.6" />
      <path d="M62 35v5m0 12v5m-11-11h5m12 0h5" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M86 42c16 0 24 4 38 4" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="3 2" />
      <rect x="128" y="26" width="68" height="40" rx="8" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.4" />
      <circle cx="140" cy="39" r="3.5" fill="var(--accent)" />
      <rect x="148" y="36.5" width="38" height="5" rx="2.5" fill="var(--ink)" opacity="0.7" />
      <rect x="137" y="49" width="48" height="4.5" rx="2.2" fill="var(--line-strong)" />
      <rect x="137" y="57" width="34" height="4.5" rx="2.2" fill="var(--line-strong)" opacity="0.7" />
    </svg>
  );
}

function WorkspaceMiniMap({ activeZone, onSelectZone }) {
  const fillOf = (id) => (activeZone === id ? 'var(--accent-soft)' : 'var(--surface)');
  const strokeOf = (id) => (activeZone === id ? 'var(--accent)' : 'var(--line-strong)');
  const badgeOf = (id) => (activeZone === id ? 'var(--accent)' : 'var(--ink)');
  return (
    <svg viewBox="0 0 360 156" className="ac-guide-minimap" role="img" aria-label="Alter Cut workspace map">
      <rect x="2" y="2" width="356" height="152" rx="12" fill="var(--surface-2)" stroke="var(--line-strong)" />
      <g className="ac-guide-map-zone" onClick={() => onSelectZone('left')}>
        <rect x="10" y="10" width="84" height="90" rx="8" fill={fillOf('left')} stroke={strokeOf('left')} strokeWidth={activeZone === 'left' ? 2 : 1.2} />
        <rect x="20" y="22" width="64" height="8" rx="3" fill="var(--line-strong)" opacity="0.55" />
        <rect x="20" y="36" width="29" height="24" rx="4" fill="var(--line-strong)" opacity="0.35" />
        <rect x="55" y="36" width="29" height="24" rx="4" fill="var(--line-strong)" opacity="0.35" />
        <rect x="20" y="66" width="29" height="24" rx="4" fill="var(--line-strong)" opacity="0.35" />
        <rect x="55" y="66" width="29" height="24" rx="4" fill="var(--line-strong)" opacity="0.35" />
        <circle cx="24" cy="24" r="9" fill={badgeOf('left')} />
        <text x="24" y="27.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">1</text>
      </g>
      <g className="ac-guide-map-zone" onClick={() => onSelectZone('stage')}>
        <rect x="102" y="10" width="156" height="90" rx="8" fill={fillOf('stage')} stroke={strokeOf('stage')} strokeWidth={activeZone === 'stage' ? 2 : 1.2} />
        <rect x="148" y="20" width="64" height="62" rx="2" fill="var(--surface-2)" stroke="var(--line-strong)" />
        <path d="M174 44l14 7-14 7V44z" fill="var(--accent)" />
        <rect x="130" y="88" width="100" height="5" rx="2.5" fill="var(--line-strong)" opacity="0.6" />
        <circle cx="116" cy="24" r="9" fill={badgeOf('stage')} />
        <text x="116" y="27.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">2</text>
      </g>
      <g className="ac-guide-map-zone" onClick={() => onSelectZone('ai')}>
        <rect x="266" y="10" width="84" height="90" rx="8" fill={fillOf('ai')} stroke={strokeOf('ai')} strokeWidth={activeZone === 'ai' ? 2 : 1.2} />
        <rect x="278" y="24" width="60" height="10" rx="4" fill="var(--line-strong)" opacity="0.45" />
        <rect x="278" y="42" width="27" height="18" rx="4" fill="var(--line-strong)" opacity="0.32" />
        <rect x="311" y="42" width="27" height="18" rx="4" fill="var(--line-strong)" opacity="0.32" />
        <rect x="278" y="68" width="60" height="18" rx="4" fill="var(--line-strong)" opacity="0.32" />
        <circle cx="280" cy="24" r="9" fill={badgeOf('ai')} />
        <text x="280" y="27.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">4</text>
      </g>
      <g className="ac-guide-map-zone" onClick={() => onSelectZone('timeline')}>
        <rect x="10" y="108" width="340" height="38" rx="8" fill={fillOf('timeline')} stroke={strokeOf('timeline')} strokeWidth={activeZone === 'timeline' ? 2 : 1.2} />
        <rect x="44" y="116" width="90" height="9" rx="3" fill="var(--accent)" opacity="0.35" />
        <rect x="140" y="116" width="120" height="9" rx="3" fill="var(--accent)" opacity="0.22" />
        <rect x="44" y="130" width="68" height="9" rx="3" fill="var(--accent)" opacity="0.82" />
        <rect x="116" y="130" width="84" height="9" rx="3" fill="var(--accent)" opacity="0.58" />
        <rect x="204" y="130" width="132" height="9" rx="3" fill="var(--accent)" opacity="0.36" />
        <circle cx="24" cy="127" r="9" fill={badgeOf('timeline')} />
        <text x="24" y="130.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">3</text>
      </g>
    </svg>
  );
}

export function BeginnerGuideModal({
  open,
  close,
  lang = 0,
  p = null,
  onRequestImportMedia,
  onOpenExport,
  onStartTour,
  onStartDeconstruct,
  onStartRoughCut,
  onStartPointTell,
  onFocusZone,
}) {
  const [tab, setTab] = useState('quickstart');
  const [hoverZone, setHoverZone] = useState('left');
  if (!open) return null;

  const hasClips = (p?.clips?.length || 0) > 0;
  const hasEdits = (p?.clips?.length || 0) > 1 || (p?.layers?.length || 0) > 0 || (p?.captionCues?.length || 0) > 0;

  const quickSteps = [
    {
      num: 1,
      done: hasClips,
      title: say(lang, '匯入或拖入影片', 'Import or drop clips', '영상 가져오기', '動画を取り込む'),
      desc: say(lang, '拖入舞台中央，或直接從電腦選片。', 'Drop footage on stage or pick local files.', '스테이지에 끌어다 놓으세요.', 'ステージへドロップするだけ。'),
      btn: T('立即匯入影片'),
      icon: Icons.Upload,
      action: () => { close(); onRequestImportMedia?.(); },
    },
    {
      num: 2,
      done: hasEdits,
      title: say(lang, '套版、分割或改字剪片', 'Template, split, or text-cut', '템플릿·분할·텍스트 컷', 'テンプレ・分割・文字カット'),
      desc: say(lang, '一鍵套模板、跟拍剪，或刪字幕即合攏。', 'Use templates, beat-cut, or cut by captions.', '템플릿·비트 컷·자막 편집 지원.', 'テンプレ・ビート・字幕削除。'),
      btn: T('前往時間軸'),
      icon: Icons.Timeline,
      action: () => { close(); onFocusZone?.('timeline'); },
    },
    {
      num: 3,
      done: false,
      title: say(lang, '全螢幕檢查並匯出 MP4', 'Preview & export MP4', '전체 화면 확인 및 내보내기', '全画面確認して書き出し'),
      desc: say(lang, '按 Shift+F 檢查後，右上角輸出成片。', 'Press Shift+F to review, then Export.', 'Shift+F 확인 후 내보내기를 누르세요.', 'Shift+F 確認後に書き出し。'),
      btn: T('打開匯出設定'),
      icon: Icons.Download,
      action: () => { close(); onOpenExport?.(); },
    },
  ];

  const paths = [
    {
      kind: 'deconstruct',
      badge: say(lang, '最常用', 'Popular', '인기', '定番'),
      title: say(lang, '解構參考影片', 'Deconstruct a reference', '참고 영상 분해', '参考動画を分解'),
      desc: say(lang, '自動拆鏡頭、轉寫對白與找出缺鏡。', 'Extract shots, transcript, and gaps.', '컷·대본·누락 장면을 자동 분석.', 'カット・文字起こし・不足を分析。'),
      btn: say(lang, '進入「解構影片」', 'Open Deconstruct', '영상 분해 열기', '動画分解を開く'),
      icon: Icons.Compare,
      primary: true,
      action: () => { close(); onStartDeconstruct?.(); },
    },
    {
      kind: 'roughcut',
      badge: say(lang, '口播必備', 'Talking Head', '토킹 추천', 'トーク向け'),
      title: say(lang, '自動剪停頓＋生字幕', 'Trim silence + captions', '무음 컷 + 자막', '無音カット＋字幕'),
      desc: say(lang, '掃描氣口靜音，自動排好字幕條。', 'Trim pauses and lay out timed cues.', '무음을 잘라내고 자막을 배치.', '無音を詰めて字幕を自動配置。'),
      btn: say(lang, '剪走停頓＋生字幕', 'Auto Rough Cut', '자동 컷 실행', '無音カット開始'),
      icon: Icons.Scissors,
      primary: false,
      action: () => { close(); onStartRoughCut?.(); },
    },
    {
      kind: 'point',
      badge: say(lang, '指著即改', 'Point & Tell', '직접 지정', '直接指示'),
      title: say(lang, '畫面框選留標註', 'Pin visual edit notes', '화면 수정 메모', '画面上で修正メモ'),
      desc: say(lang, '點物件即附帶影格截圖交俾 AI。', 'Capture annotated frames for AI.', '스크린샷과 함께 AI에게 전달.', 'スクショ付きでAIへ指示。'),
      btn: say(lang, '打開「修改標註」', 'Open Edit Notes', '수정 메모 열기', '修正メモを開く'),
      icon: Icons.Crosshair,
      primary: false,
      action: () => { close(); onStartPointTell?.(); },
    },
  ];

  const zones = [
    {
      id: 'left',
      num: '1',
      title: say(lang, '左側素材、模板與解構', 'Library, Templates & Deconstruct', '소재 · 템플릿 · 분해', '素材・テンプレ・分解'),
      desc: say(lang, '管理影片、套用多槽模板或拆解參考片。', 'Footage, slot templates, and reference breakdown.', '소재·슬롯 템플릿·영상 분해.', '素材管理やテンプレ適用、動画分解。'),
      btn: say(lang, '解構影片', 'Deconstruct', '영상 분해', '動画分解'),
      action: () => { close(); onStartDeconstruct?.(); },
    },
    {
      id: 'stage',
      num: '2',
      title: say(lang, '中央即時預覽舞台', 'Live preview stage', '실시간 미리보기 무대', 'プレビュー中央画面'),
      desc: say(lang, '直接拖拉文字或 3D 框，準星可留標註。', 'Drag layers directly or pin notes.', '텍스트·3D枠 드래그 및 메모.', '要素を直接移動やメモ追加。'),
      btn: say(lang, '看舞台', 'Stage', '무대 보기', 'ステージ'),
      action: () => { close(); onFocusZone?.('stage'); },
    },
    {
      id: 'timeline',
      num: '3',
      title: say(lang, '下方多軌時間軸', 'Multi-track timeline', '멀티트랙 타임라인', 'マルチトラック'),
      desc: say(lang, 'FX／字幕／影像／音軌，支援跟拍快剪。', 'FX, captions, video, audio & beat-cut.', 'FX·자막·영상·오디오·비트 컷.', 'FX・字幕・映像・音声・ビート。'),
      btn: say(lang, '時間軸', 'Timeline', '타임라인', 'タイムライン'),
      action: () => { close(); onFocusZone?.('timeline'); },
    },
    {
      id: 'ai',
      num: '4',
      title: say(lang, '右側參數與修改標註', 'Inspector & Edit Notes', '속성 · 수정 메모', 'パラメーターとメモ'),
      desc: say(lang, '調色、轉直片追蹤或管理截圖修改清單。', 'Color, Auto-Reframe, and edit notes.', '색보정·9:16 추적·수정 메모.', '色調整・自動追跡・修正メモ。'),
      btn: say(lang, '修改標註', 'Notes', '수정 메모', '修正メモ'),
      action: () => { close(); onStartPointTell?.(); },
    },
  ];

  return (
    <ModalDialog title={say(lang, '新手 30 秒上手指南 · 不會剪片也能立即上手', '30-Second Quick Start Guide', '30초 빠른 시작 가이드', '30秒クイックスタートガイド')} close={close} wide>
      <div className="ac-modal-body">
        <div className="ac-guide-head-bar">
          <div className="ac-guide-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'quickstart'}
              className={`ac-filter-pill ${tab === 'quickstart' ? 'active' : ''}`}
              onClick={() => setTab('quickstart')}
            >
              {T('3 步開剪')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'paths'}
              className={`ac-filter-pill ${tab === 'paths' ? 'active' : ''}`}
              onClick={() => setTab('paths')}
            >
              {say(lang, '我想做什麼？（3 條捷徑）', 'Workflows (3 Shortcuts)', '작업별 빠른 경로 (3가지)', 'やりたいこと（3つの近道）')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'zones'}
              className={`ac-filter-pill ${tab === 'zones' ? 'active' : ''}`}
              onClick={() => setTab('zones')}
            >
              {say(lang, '30 秒看懂 4 個區域', '4 Workspace Zones', '4개 작업 영역 보기', '4つのエリア解説')}
            </button>
          </div>
          {onStartTour && (
            <button type="button" className="ac-secondary-btn sm" onClick={() => { close(); onStartTour(); }}>
              <Icons.Sparkles size={13} />
              <span>{T('開啟畫面逐步指引條')}</span>
            </button>
          )}
        </div>

        {tab === 'quickstart' ? (
          <div className="ac-guide-cards">
            {quickSteps.map((st) => {
              const IconComp = st.icon;
              return (
                <article key={st.num} className={`ac-guide-card is-illustrated ${st.done ? 'is-done' : ''}`}>
                  <StepIllustration num={st.num} />
                  <div className="ac-guide-card-head">
                    <span className="ac-guide-badge">
                      {st.done ? <Icons.Check size={11} /> : null}
                      <span>{say(lang, `第 ${st.num} 步`, `Step ${st.num}`, `${st.num}단계`, `ステップ ${st.num}`)}</span>
                    </span>
                  </div>
                  <h3>{st.title}</h3>
                  <p>{st.desc}</p>
                  <button type="button" className={`${st.num === 1 && !hasClips ? 'ac-primary-btn' : 'ac-secondary-btn'} sm full`} onClick={st.action}>
                    <IconComp size={14} />
                    <span>{st.btn}</span>
                  </button>
                </article>
              );
            })}
          </div>
        ) : tab === 'paths' ? (
          <div className="ac-guide-cards">
            {paths.map((item) => {
              const IconComp = item.icon;
              return (
                <article key={item.kind} className="ac-guide-card is-illustrated">
                  <PathIllustration kind={item.kind} />
                  <div className="ac-guide-card-head">
                    <span className="ac-guide-badge">{item.badge}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                  <button type="button" className={`${item.primary ? 'ac-primary-btn' : 'ac-secondary-btn'} sm full`} onClick={item.action}>
                    <IconComp size={14} />
                    <span>{item.btn}</span>
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="ac-guide-zones-wrap">
            <WorkspaceMiniMap activeZone={hoverZone} onSelectZone={setHoverZone} />
            <div className="ac-guide-zones">
              {zones.map((z) => (
                <div
                  key={z.id}
                  className={`ac-guide-zone-row ${hoverZone === z.id ? 'is-active' : ''}`}
                  onMouseEnter={() => setHoverZone(z.id)}
                >
                  <span className="ac-guide-num">{z.num}</span>
                  <div className="ac-guide-zone-copy">
                    <strong>{z.title}</strong>
                    <p>{z.desc}</p>
                  </div>
                  <button type="button" className="ac-secondary-btn sm" onClick={z.action}>
                    {z.btn}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
