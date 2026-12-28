// 效果庫一張卡＝一種版面。只差顏色、字體、示範字嘅，收做同一張卡入面嘅「款式」，唔再排成一整版。
// 只影響效果庫點排；所有舊代號繼續用得，舊工程開返一模一樣。
import { IG_STYLE_VARIANTS } from './ig-motion-pack.mjs';
import { INDUSTRY_SCENE_PRESETS } from './industry-scenes-pack.mjs';
import { CUTOUT_BACKDROP_TEMPLATES } from './cutout-backdrop-templates.mjs';

// 淘汰：遮人、讀唔到、或者只係內部零件。效果庫同搜尋唔再出，但工程入面照樣畫到
export const HIDDEN = new Set('tm-text-rain tm-parallax-text tm-text-on-path ac-prim-cursor ac-prim-playhead ac-prim-waveform ac-prim-selection ac-prim-frame ac-prim-media ac-prim-text ac-prim-backdrop ac-prim-window ac-custom-mg'.split(' '));
for (const v of IG_STYLE_VARIANTS) if (HIDDEN.has(v.baseId)) HIDDEN.add(v.id);
// 舊行業造型之中，已經有新版效果可以取代嘅：唔再列出，舊工程照樣畫到
const REPLACED = new Set(['hangtag', 'hero-step', 'bezier-pin', 'blueprint-rule', 'diag-slash', 'brush-swash']);
for (const s of INDUSTRY_SCENE_PRESETS) if (REPLACED.has(s.shape)) HIDDEN.add(s.id);

// 卡片名稱（繁中、英、韓、日）；first＝封面用邊款，要揀最清楚嗰款
export const FAMILIES = {
  'word-in': { name: ['大字進場', 'Headline entrances', '큰 글자 등장', '大きな文字の登場'], first: 'tm-text-slam', ids: 'tm-pop-in tm-text-slam tm-blur-reveal tm-tracking-in tm-stagger-in tm-scale-punch tm-text-shake tm-squash-stretch tm-spin-in tm-fold-reveal tm-write-on tm-variable-weight tm-wave-text' },
  'word-skin': { name: ['質感大字', 'Textured headlines', '질감 있는 큰 글자', '質感のある文字'], first: 'tm-3d-extrude', ids: 'tm-shine-sweep tm-pixelate tm-glitch tm-neon-flicker tm-stacked-layers tm-3d-extrude tm-text-scramble' },
  spoken: { name: ['跟讀高亮', 'Read-along highlight', '따라 읽기 강조', '読み上げハイライト'], first: 'tm-karaoke-highlight', ids: 'tm-karaoke-highlight tm-word-by-word' },
  'word-swap': { name: ['換字動作', 'Word swaps', '단어 바꾸기', 'ことばの入れ替え'], first: 'tm-split-flap', ids: 'tm-split-flap tm-flash-cut tm-wipe-switch tm-card-flip tm-vertical-roll tm-slot-machine' },
  ticker: { name: ['滾動字帶', 'Rolling text', '흐르는 글자', '流れる文字'], first: 'tm-credits-roll', ids: 'tm-marquee tm-perspective-crawl tm-credits-roll' },
  'push-pull': { name: ['推近與拉遠', 'Push in and pull out', '다가가기·물러나기', '寄りと引き'], first: 'cam-dolly-in', ids: 'cam-dolly-in cam-dolly-out cam-zoom-in cam-tracking cam-vertigo cam-crash-zoom cam-snap-zoom cam-macro-creep cam-gimbal-walk cam-speed-ramp cam-reveal-pull cam-whip-zoom-in cam-whip-zoom-out cam-step-pull cam-freeze-punch cam-vignette-creep cam-breathe-slow cam-fpv-swoop' },
  sideways: { name: ['左右搖移', 'Sideways moves', '좌우 이동', '左右の動き'], first: 'cam-pan', ids: 'cam-pan cam-whip-pan cam-whip-left cam-parallax-l cam-parallax-r cam-anamorphic cam-diag-track cam-pan-reveal-l cam-rack-focus cam-rack-bg-fg' },
  updown: { name: ['升降與俯仰', 'Up and down', '위아래 이동', '上下の動き'], first: 'cam-crane-up', ids: 'cam-tilt cam-crane-up cam-aerial cam-whip-up cam-whip-down cam-low-hero cam-high-reveal cam-push-tilt-up cam-pull-tilt-down cam-tilt-reveal-b' },
  orbit: { name: ['環繞與傾斜', 'Orbit and tilt', '회전·기울기', '回り込みと傾き'], first: 'cam-orbit', ids: 'cam-orbit cam-dutch-tilt cam-drone-orbit cam-pendulum cam-orbit-fast cam-jib-sweep-l cam-jib-sweep-r cam-spiral-in cam-spiral-out cam-horizon-roll' },
  handheld: { name: ['手持與震動', 'Handheld and shake', '핸드헬드·흔들림', '手持ちと揺れ'], first: 'cam-handheld', ids: 'cam-handheld cam-gate-weave cam-impact-shake cam-tremor-micro' },
  'two-line': { name: ['人物後兩行大字', 'Two lines behind you', '인물 뒤 두 줄 제목', '人物の後ろに二行'], first: 'cutout-05', layouts: 'two-line-hero editorial-magazine kicker-hook hook-banner bold-duotone-halftone outline-echo' },
  letterbox: { name: ['電影黑邊封面', 'Letterbox cover', '영화 비율 커버', '映画の黒帯カバー'], first: 'cutout-12', layouts: 'cinema-frame cinema-letterbox' },
  ribbon: { name: ['斜字帶封面', 'Ribbon cover', '사선 띠 커버', '斜め帯カバー'], first: 'cutout-09', layouts: 'kinetic-ribbon' },
  quote: { name: ['人物金句', 'Portrait quote', '인물 명언', '人物の名言'], first: 'cutout-55', layouts: 'quote-stage' },
  pillar: { name: ['直排雙柱', 'Vertical title pair', '세로 두 줄', '縦書き二本'], first: 'cutout-87', layouts: 'pillar-duo' },
  masthead: { name: ['雜誌封面', 'Magazine cover', '잡지 표지', '雑誌の表紙'], first: 'cutout-89', layouts: 'magazine-masthead' },
  'big-stat': { name: ['人物大數字', 'Portrait big number', '인물과 큰 숫자', '人物と大きな数字'], first: 'cutout-97', layouts: 'stat-hero' },
  newspaper: { name: ['報紙頭版', 'Front page', '신문 1면', '新聞の一面'], first: 'cutout-106', layouts: 'newspaper-front' },
  scrapbook: { name: ['手帳相片', 'Scrapbook photo', '다이어리 사진', '手帳の写真'], first: 'cutout-119', layouts: 'polaroid-scrapbook' },
  hud: { name: ['取景框大字', 'Viewfinder title', '뷰파인더 제목', 'ファインダーの文字'], first: 'cutout-127', layouts: 'neon-hud' },
  duel: { name: ['左右對決', 'Side-by-side duel', '좌우 대결', '左右の対決'], first: 'cutout-135', layouts: 'diagonal-duel' },
  hangtag: { name: ['價錢吊牌', 'Price hangtag', '가격 태그', '値札'], first: 'tm-price-drop-tag', shape: 'hangtag' },
};
const FAM = new Map(), shapes = {};
for (const [k, f] of Object.entries(FAMILIES)) { for (const id of (f.ids || '').split(' ').filter(Boolean)) FAM.set(id, k); if (f.shape) shapes[f.shape] = k; }
for (const v of IG_STYLE_VARIANTS) if (!FAM.has(v.id)) FAM.set(v.id, FAM.get(v.baseId) || v.baseId);
for (const s of INDUSTRY_SCENE_PRESETS) FAM.set(s.id, shapes[s.shape] || `shape-${s.shape}`);
const LAYOUT = Object.fromEntries(Object.entries(FAMILIES).flatMap(([k, f]) => (f.layouts || '').split(' ').filter(Boolean).map((l) => [l, k])));
for (const t of CUTOUT_BACKDROP_TEMPLATES) FAM.set(t.id, LAYOUT[t.layout] || `cutout-${t.layout}`);
export const styleFamily = (id) => { const k = String(id || ''); return FAM.get(k) || (/^ac-.+--/.test(k) ? k.split('--')[0] : ''); };
export const familyName = (key, lang = 0) => FAMILIES[key]?.name[lang] || FAMILIES[key]?.name[1] || '';
export const familyFirst = (key) => FAMILIES[key]?.first || (FAMILIES[key] ? '' : key);
