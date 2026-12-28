import { FILTER_NAMES, TRANSITION_NAMES } from './look-names.mjs';
import { acAll } from './ac-components.mjs';
import { ALL_IG_MOTION_PRESETS, IG_STYLE_VARIANTS } from './ig-motion-pack.mjs';
import { CUTOUT_BACKDROP_TEMPLATES } from './cutout-backdrop-templates.mjs';
import { V7_PRESETS } from './v7/index.mjs';
import { STICKER_SVG_PRESETS, GIF_MOTION_PRESETS, ALL_STICKER_GIF_PRESETS } from './stickers-svg-catalog.mjs';
export { STICKER_SVG_PRESETS, GIF_MOTION_PRESETS, ALL_STICKER_GIF_PRESETS };
// Zero SaaS/CLI filler, zero 3D device mockups, 100% focused on IG Reels & short-form video editing.

const gl = (id, alias, category, accent, zh, en, descZh, descEn, { dur = 3.4, slots = 0, defaultBehind = false, defaultItems = null } = {}) => ({
  id,
  alias,
  category, // 'reels-title' | 'multi-media' | 'kinetic-text' | 'social-card'
  accent,
  dur,
  slots,
  defaultBehind,
  defaultItems,
  labels: [zh, en, en, en],
  desc: [descZh, descEn, descEn, descEn],
});

export const glPresets = [
  ...V7_PRESETS,
  // --- 14 REELS TITLES ---
  
  
  
  
  
  
  
  
  
  
  
  
  
  

  // --- MULTI-SLOT MEDIA ORBITS, CORRIDORS & GALLERIES ---
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  

  // --- KINETIC TYPOGRAPHY & CAPTIONS ---
  
  
  
  
  
  

  // --- IG SOCIAL, COMMENTS & CHECKLIST OVERLAYS ---
  
  
  
  
  
  
  
  
  
  // --- AlterCut 原創內建組件（數據圖表／知識圖解／介面對話／開場節奏），見 ac-components.mjs ---
  ...ALL_IG_MOTION_PRESETS.map((p) => ({ ...p, native: true })),
  ...IG_STYLE_VARIANTS.map((p) => ({ ...p, native: true })),
  ...CUTOUT_BACKDROP_TEMPLATES.map((p) => ({ ...p, native: true })),
  ...acAll.map((c) => ({ id: c.id, alias: c.id.replace(/^ac-/, ''), category: 'ac-' + c.cat, accent: '#8b5cf6', dur: c.dur, slots: 0, defaultBehind: false, defaultItems: null, labels: c.labels, desc: [c.desc[0], c.desc[1], c.desc[1], c.desc[1]], native: true })),
];

// 16 Overlay & Shader Filters reconstructed from GL17 effects.overlay / effects.layer
import {grades} from './workspace-options.mjs';
const igFiltersRaw = [
  { id: 'none', category: 'all', accent: '#64748b', labels: ['原色無濾鏡', 'Original / None', '원본', 'オリジナル'], params: {} },
  ...grades.map(([id,zh,en,css])=>({id,category:'grade',group:'grade',css:css||'',labels:[zh,en,en,en],params:{},releaseWeek:'2026-W52'})),
  { id: 'deep-glow', category: 'glow', accent: '#f59e0b', labels: ['高光柔暈', 'Deep Glow', '딥 글로우', 'ディープグロー'], params: { exposure: 1.15, radius: 18 } },
  
  
  
  
  { id: 'vhs-tape', category: 'film', accent: '#8b5cf6', labels: ['復古錄影帶掃描線', 'VHS Analog Tape', 'VHS 테이프', 'VHSレトロ'], params: { scanlines: 0.35 } },
  { id: 'film-stock', category: 'film', accent: '#d97706', labels: ['16毫米底片顆粒色', '16mm Film Stock', '16mm 필름', '16mmフィルム調'], params: { grain: 22, contrast: 1.12 } },
  { id: 'halation', category: 'film', accent: '#ef4444', labels: ['暖紅底片光暈', 'Film Halation', '할레이션', 'ハレーション'], params: { intensity: 0.55 } },
  
  
  
  
  
  
  { id: 'vignette', category: 'film', accent: '#334155', labels: ['電影暗角聚光', 'Cinema Vignette', '비네트', 'ビネット暗角'], params: { amount: 0.58 } },
  { id: 'paper-grain', category: 'film', accent: '#c98a3d', labels: ['紙紋質感', 'Paper Grain', '종이 질감', '紙の質感'], params: {} },
  { id: 'warm-leak', category: 'film', accent: '#ff8a3d', labels: ['暖色漏光呼吸', 'Breathing Light Leak', '따뜻한 빛샘', '暖色ライトリーク'], params: {} },
  
  
  
  // v6.10.0 新增 46 款電影底片／城市情緒／人像柔光／質感雙色調濾鏡（總計 113 款）
  ...[
    
    
    
    
    
    
    
    
    
    
    
    
    
    ['seoul-clean', 'city', '首爾冷白通透奶油肌', 'Seoul Clean Cream', 'contrast(1.02) saturate(0.90) brightness(1.10) hue-rotate(-4deg)'],
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    ['mono-warm-selenium', 'mono', '暗房硒調暖黑白', 'Darkroom Selenium Mono', 'grayscale(1) sepia(0.22) contrast(1.22)'],
    ['mono-cyanotype', 'mono', '藍曬古典青藍顯影', 'Cyanotype Blueprint', 'grayscale(1) sepia(0.65) hue-rotate(175deg) saturate(1.8) contrast(1.15)'],
    
    // v6.11.0 新增 47 款專業級電影／人像／旅拍／膠片／美食／雙色調濾鏡（總計 160 款！）
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
  ].map(([id, group, zh, en, css]) => ({ id, category: group, group, css, accent: '#f97316', labels: [zh, en, en, en], params: {}, releaseWeek: '2026-W52', isNew: true })),
];

// 8 IG Seam Transitions
const igTransitionsRaw = [
  { id: 'cut', labels: ['硬切', 'Hard Cut', '하드 컷', 'ハードカット'] },
  { id: 'cross-fade', labels: ['順滑疊化', 'Cross Fade', '크로스 페이드', 'クロスフェード'] },
  { id: 'whip-push', labels: ['高速推甩', 'Whip Push', '휩 푸시', 'ウィップ押し出し'] },
  { id: 'zoom-through', labels: ['穿透變焦', 'Zoom Through', '줌 스루', 'ズームスルー'] },
  { id: 'flash-cut', labels: ['高光白閃切入', 'Flash Cut', '플래시 컷', 'フラッシュカット'] },
  { id: 'iris-wipe', labels: ['圓形擴散', 'Iris Wipe', '아이리스 와이프', 'アイリスワイプ'] },
  { id: 'dip-black', labels: ['黑場轉暗', 'Dip to Black', '딥 투 블랙', '黒フェード'] },
  { id: 'glitch-cut', labels: ['故障切換', 'Glitch Cut', '글리치 컷', 'グリッチ切替'] },
  // 2026-12-13 原創轉場
  { id: 'paper-tear', labels: ['撕紙揭開', 'Paper Tear Reveal', '종이 찢기', '紙破りリビール'] },
  { id: 'tape-pull', labels: ['膠紙拉開', 'Tape Pull', '테이프 당기기', 'テープ引き'] },
  
  { id: 'blinds', labels: ['百葉窗', 'Venetian Blinds', '블라인드', 'ブラインド'] },
  
  
  
  { id: 'spin-zoom', labels: ['旋轉衝入', 'Spin Zoom', '스핀 줌', 'スピンズーム'] },
  
  { id: 'whip-left', kind: 'motion', duration: 0.35, labels: ['向左極速甩鏡', 'Whip Left', 'Whip Left', 'Whip Left'] },
  { id: 'whip-right', kind: 'motion', duration: 0.35, labels: ['向右極速甩鏡', 'Whip Right', 'Whip Right', 'Whip Right'] },
  
  
  
  
  
  { id: 'film-burn', kind: 'fade', duration: 0.55, labels: ['暖橙底片燒灼', 'Film Burn Wipe', 'Film Burn Wipe', 'Film Burn Wipe'] },
  { id: 'shutter-blink', kind: 'motion', duration: 0.28, labels: ['相機快門閃切', 'Camera Shutter', 'Camera Shutter', 'Camera Shutter'] },
  
  
  
  
  
  { id: 'page-peel', kind: 'fade', duration: 0.55, labels: ['翻頁揭幕轉場', 'Page Peel', 'Page Peel', 'Page Peel'] },
  
  { id: 'light-leak', labels: ['暖光漏光', 'Light Leak', '라이트 릭', 'ライトリーク'] },
  
  { id: 'slide-up', labels: ['向上推入', 'Slide Up', '위로 밀기', '上スライド'] },
  // v6.10.0 新增 28 款專業剪輯場景轉換（總計 64 款）
  ...[
    ['slide-down', 'motion', 0.35, '向下滑入換場', 'Slide Down'],
    ['slide-left', 'motion', 0.35, '向左橫移推入', 'Slide Left'],
    ['slide-right', 'motion', 0.35, '向右橫移推入', 'Slide Right'],
    ['clock-wipe', 'wipe', 0.5, '時鐘順時針掃描', 'Clock Radial Wipe'],
    
    
    
    
    
    
    
    
    
    
    ['dip-white', 'fade', 0.48, '純白柔和過渡', 'Dip to White'],
    
    
    
    
    ['brush-stroke', 'wipe', 0.45, '毛筆橫掃揭幕', 'Brush Stroke Wipe'],
    
    
    
    
    
    
    
    
    // v6.11.0 新增 32 款高階場景轉換（總計 96 款！）
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
  ].map(([id, kind, duration, zh, en]) => ({ id, kind, duration, labels: [zh, en, en, en], releaseWeek: '2026-W52', isNew: true })),
];

// 16 Brand-New IG Creator Recipes (A050..A065) extending the original A001..A049 library
export const customIgRecipesMeta = [
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
];

// 名稱統一由 look-names.mjs 出；同一代號只留第一個（一直以嚟都係第一個生效）
const named = (list, names) => list.filter((x, i) => list.findIndex((y) => y.id === x.id) === i).map((x) => (names[x.id] ? { ...x, labels: names[x.id] } : x));
export const igFilters = named(igFiltersRaw, FILTER_NAMES);
import {atlasMasks} from './atlas-masks.mjs';
export const igTransitions = [...named(igTransitionsRaw, TRANSITION_NAMES),...atlasMasks];
