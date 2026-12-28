import { glPresets, igFilters, igTransitions, customIgRecipesMeta } from './ig-effects-catalog.mjs';
import {editorialCopy} from './art-direction.mjs';
import {isV7,v7Defaults,v7Scene} from './v7/index.mjs';
import {isIndustryScenePreset} from './industry-scenes-pack.mjs';

export { glPresets, igFilters, igTransitions, customIgRecipesMeta };
export const mofastPresets = glPresets;

export const cleanFxLabels = {
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  ...Object.fromEntries(customIgRecipesMeta.map((m) => [m.id, [m.label[0], m.label[1], m.label[2], m.label[3]]])),
};

export const recipeGroupMap = {
      
      
      
      
      
      
      
      
      
     
  ...Object.fromEntries(customIgRecipesMeta.map((m) => [m.id, m.group])),
};

export const mediaSlotSpec = Object.fromEntries([
  ...glPresets.filter((g) => g.slots > 0).map((g) => [g.id, { min: 1, max: 24, defaultCount: g.slots }]),
  
  ...['A022','A046','A047'].map(id=>[id,{min:1,max:1,defaultCount:1}]),
  ...[].map(([k,n])=>[k,{min:1,max:12,defaultCount:n}]),
  
  
  
  
  
  
  
]);

export const defaultItemsSpec = Object.fromEntries(
  glPresets.filter((g) => Array.isArray(g.defaultItems)).map((g) => [g.id, g.defaultItems])
);
export function fieldsFor(id, label, values = [], lang = 0) {
  if(isV7(id))return v7Defaults(id,lang).map((d,i)=>values?.[i]??d);
  if(id==='A027')return Array.from({length:7},(_,i)=>values?.[i]??'');
  if(id==='A046')return ['重點','', '65','55','18'].map((v,i)=>values?.[i]??v);
  const specialized={
    
    
    
    
    
    
  }[id];
  if(specialized)return specialized.map((v,i)=>values?.[i]??v);
  if(editorialCopy[id])return editorialCopy[id].map((v,i)=>values?.[i]??v);
  const depthCopy={};
  if(depthCopy[id])return depthCopy[id].map((v,i)=>values?.[i]??v);
  const uiCopy={};
  if(uiCopy[id])return uiCopy[id].map((v,i)=>values?.[i]??v);
  if (mediaSlotSpec[id] || ['A002','A013','A024','A029','A031','A037','A044','A050','A053','A059'].includes(id)) return [];
  const lines = defaultItemsSpec[id] || [];
  const clean = String(label || '').replace(/^A\d{3}\s*[·-]?\s*/, '');
  const steps = id==='mf-reels-steps' || id==='A060';
  const defaults = id==='A014'?['暮色手記','捕捉最後一道光']:id==='A016'?['錄影中','片場日常']:id==='A017'?['能量','蓄勢待發']:steps ? [lines[0]||'選擇片段',lines[1]||'加入效果',lines[2]||'完成剪輯']
    : id==='A065' ? ['ALTER CUT','收藏這段短片']
    : id==='mf-ask-anything-prompt' ? ['問我任何事','你想了解甚麼？']
    : lines.length>1 ? lines : [clean || '重點',lines[0] || '在這裡輸入文字'];
  const oldSingle = values?.length===1 && defaults.length===2;
  return defaults.map((d,i)=>oldSingle ? (i===1?values[0]:d) : (values?.[i]??d));
}
export function layerName(layer, lang=0) {
  if(!layer)return '';
  if(!layer.label||layer.label===layer.presetId){const n=v7Scene(layer.presetId)?.names||mofastPresets.find(m=>m.id===layer.presetId)?.labels;if(n)return n[lang]||n[1]||n[0];}
  return (layer.kind==='fx' && cleanFxLabels[layer.presetId]?.[lang]) ||
    String(layer.label||'動態效果').replace(/^A\d{3}\s*[·:–-]?\s*/,'').trim() || '動態效果';
}

export const showcaseMediaMeta = [
  {id:'ugc-coffee',labels:['手沖紀錄・杯中拉花','Latte art close-up','라테 아트','ラテアート'],role:'ugc'},
  {id:'ugc-brew',labels:['生活實拍・手磨咖啡','Hands-on coffee ritual','핸드밀 커피','手挽きコーヒー'],role:'ugc'},
  {id:'ugc-unbox',labels:['桌面開箱・模型配件','Tabletop kit unboxing','모델 언박싱','模型の開封'],role:'ugc'},
  { id: 'asian-presenter', region: 'Asian', labels: ["陶藝師傅","Potter in the studio","도예가","陶芸家"], role: 'presenter' },
  { id: 'west-presenter', region: 'Western', labels: ["片場休息","Between takes","촬영 쉬는 시간","撮影の合間"], role: 'presenter' },
  { id: 'asian-creator-tall', region: 'Asian', labels: ["影樓人像","Studio portrait","스튜디오 인물","スタジオの人物"], role: 'tall' },
  { id: 'west-creator-tall', region: 'Western', labels: ["街頭造型","Street portrait","거리 인물","街角の人物"], role: 'presenter' },
  { id: 'asian-workspace', region: 'Asian', labels: ["深夜小食檔","Night food stall","심야 노점","夜の屋台"], role: 'scenic' },
  { id: 'west-workspace', region: 'Western', labels: ["胡桃木書桌","Walnut desk","월넛 책상","ウォールナットの机"], role: 'workspace' },
  { id: 'asian-office', region: 'Asian', labels: ["茶室","Tea room","찻집","茶室"], role: 'scenic' },
  { id: 'west-call', region: 'Western', labels: ["海旁跑步","Harbour runner","항구 러너","港を走る人"], role: 'workspace' },
];

// 2026-12-11 女仔示範母片（Google Flow 生成；亞洲為主、少量白人；按效果用途分六類構圖）。
// role：center 人物置中（環繞／背後大字）｜side 側身三分留空（圖表／圖解）｜device 手機／筆電（介面）｜street 高反差街拍（調色／粒子）｜pairA/pairB 換場雙鏡｜portrait 多角度特寫（拼貼）
export const girlFootageMeta = [
  { id: 'girl-center-lavender', region: 'Asian', role: 'center', aspect: '9:16', labels: ['置中口播・薰衣草紫背景', 'Centred talk · lavender', '중앙 토크 · 라벤더', '中央トーク・ラベンダー'] },
  { id: 'girl-center-cream', region: 'Asian', role: 'center', aspect: '9:16', labels: ['置中口播・頭頂留白奶油牆', 'Centred talk · cream headroom', '중앙 토크 · 크림 벽', '中央トーク・クリーム壁'] },
  { id: 'girl-center-rooftop', region: 'Asian', role: 'center', aspect: '9:16', labels: ['置中口播・天台藍天', 'Centred talk · rooftop sky', '중앙 토크 · 옥상 하늘', '中央トーク・屋上の空'] },
  { id: 'girl-center-sage-w', region: 'Western', role: 'center', aspect: '9:16', labels: ['置中口播・鼠尾草綠（白人）', 'Centred talk · sage', '중앙 토크 · 세이지', '中央トーク・セージ'] },
  { id: 'girl-talk-sofa', region: 'Asian', role: 'talk', aspect: '9:16', labels: ['客廳沙發口播', 'Living-room talk', '거실 토크', 'リビングでトーク'] },
  { id: 'girl-talk-room-w', region: 'Western', role: 'talk', aspect: '9:16', labels: ['明亮房間口播（白人）', 'Bright-room talk', '밝은 방 토크', '明るい部屋でトーク'] },
  { id: 'girl-side-grey', region: 'Asian', role: 'side', aspect: '9:16', labels: ['左下指向右邊留白', 'Points to empty right', '오른쪽 여백 가리키기', '右の余白を指す'] },
  { id: 'girl-side-wide', region: 'Asian', role: 'side', aspect: '16:9', labels: ['橫幅左三分講解', 'Wide left-third presenter', '가로 왼쪽 3분할 발표', '横長・左三分割で解説'] },
  { id: 'girl-side-wide-w', region: 'Western', role: 'side', aspect: '16:9', labels: ['橫幅左三分講解（白人）', 'Wide left-third presenter', '가로 왼쪽 3분할 발표', '横長・左三分割で解説'] },
  { id: 'girl-device-phone', region: 'Asian', role: 'device', aspect: '9:16', labels: ['咖啡店滑手機特寫', 'Cafe phone scroll', '카페 휴대폰 스크롤', 'カフェでスマホ操作'] },
  { id: 'girl-device-laptop', region: 'Asian', role: 'device', aspect: '16:9', labels: ['工作室用筆電', 'Studio laptop typing', '스튜디오 노트북 작업', 'スタジオでノートPC'] },
  { id: 'girl-device-phone-w', region: 'Western', role: 'device', aspect: '9:16', labels: ['窗邊滑手機（白人）', 'Window phone scroll', '창가 휴대폰 스크롤', '窓辺でスマホ操作'] },
  { id: 'girl-street-golden', region: 'Asian', role: 'street', aspect: '9:16', labels: ['黃昏逆光散步', 'Golden-hour backlit walk', '골든아워 역광 걷기', '夕方の逆光ウォーク'] },
  { id: 'girl-street-neon', region: 'Asian', role: 'street', aspect: '9:16', labels: ['夜晚霓虹回眸', 'Neon night look-back', '네온 밤 뒤돌아보기', 'ネオン夜の振り向き'] },
  { id: 'girl-street-cobble-w', region: 'Western', role: 'street', aspect: '9:16', labels: ['石板街黃昏（白人）', 'Cobblestone golden hour', '자갈길 골든아워', '石畳の夕暮れ'] },
  { id: 'girl-pair-a', region: 'Asian', role: 'pairA', aspect: '9:16', labels: ['換裝前（A 鏡）', 'Before outfit (A)', '변신 전 (A)', '着替え前（A）'] },
  { id: 'girl-pair-b', region: 'Asian', role: 'pairB', aspect: '9:16', labels: ['換裝後街頭回眸（B 鏡）', 'After outfit (B)', '변신 후 (B)', '着替え後（B）'] },
  { id: 'girl-portrait-rose', region: 'Asian', role: 'portrait', aspect: '9:16', labels: ['乾燥玫瑰色特寫', 'Dusty-rose close-up', '더스티 로즈 클로즈업', 'ダスティローズの寄り'] },
];
// 女仔母片放最前，舊示範片保留作後備。
// 2026-12-11 非人物 B-roll（Google Flow）：space = 畫面留白位置，用嚟配效果擺放。
export const brollFootageMeta = [
  { id: 'broll-earbuds', region: '', role: 'product', aspect: '16:9', space: 'right', labels: ['產品・耳機盒（右邊留白）', 'Product · earbuds case', '제품 · 이어버드', '製品・イヤホン'] },
  { id: 'broll-serum', region: '', role: 'product', aspect: '9:16', space: 'top', labels: ['產品・精華瓶（上方留白）', 'Product · serum bottle', '제품 · 세럼', '製品・美容液'] },
  { id: 'broll-cliffhouse', region: '', role: 'scenic', aspect: '16:9', space: 'top', labels: ['海邊玻璃屋（上方天空）', 'Cliff house at golden hour', '바닷가 유리집', '海辺のガラスハウス'] },
  { id: 'broll-cliffhouse-v', region: '', role: 'scenic', aspect: '9:16', space: 'top', labels: ['海邊玻璃屋直幅（上方天空）', 'Cliff house vertical', '바닷가 유리집 세로', '海辺のガラスハウス縦'] },
  { id: 'broll-bridge', region: '', role: 'scenic', aspect: '16:9', space: 'top', labels: ['晨霧大橋（上方天空）', 'Misty bridge at dawn', '새벽 안개 다리', '朝霧の橋'] },
  { id: 'broll-flatlay', region: '', role: 'desk', aspect: '9:16', space: 'bottom', labels: ['桌面平鋪（中下留白）', 'Desk flat lay', '책상 플랫레이', 'デスク俯瞰'] },
  { id: 'broll-phone-ui', region: '', role: 'device', aspect: '9:16', space: 'screen', labels: ['手機發光介面', 'Glowing phone UI', '빛나는 휴대폰 UI', '光るスマホ画面'] },
  { id: 'broll-silk', region: '', role: 'abstract', aspect: '16:9', space: 'center', labels: ['墨黑絲綢抽象底', 'Charcoal silk abstract', '차콜 실크', 'チャコールシルク'] },
  { id: 'broll-nightstreet', region: '', role: 'street', aspect: '9:16', space: 'center', labels: ['夜街散景', 'Night street bokeh', '밤거리 보케', '夜の街ボケ'] },
  { id: 'broll-kitchen', region: '', role: 'desk', aspect: '16:9', space: 'left', labels: ['廚房檯面（左邊留白）', 'Kitchen counter', '주방 조리대', 'キッチン台'] },
  { id: 'broll-sneakers', region: '', role: 'product', aspect: '9:16', space: 'top', labels: ['產品・白球鞋（上方留白）', 'Product · sneakers', '제품 · 스니커즈', '製品・スニーカー'] },
];
for (const m of girlFootageMeta) m.space = m.space || ({ center: 'behind', talk: 'bottom', side: 'side', device: 'screen', street: 'center', pairA: 'center', pairB: 'center', portrait: 'center' })[m.role];
showcaseMediaMeta.unshift(...girlFootageMeta);
showcaseMediaMeta.unshift(...brollFootageMeta);
const GIRL_ROLE_POOL = {
  center: ['girl-center-lavender', 'girl-center-cream', 'girl-center-rooftop', 'girl-center-sage-w'],
  side: ['girl-center-lavender', 'girl-center-sage-w', 'girl-side-wide', 'girl-side-wide-w', 'broll-earbuds', 'broll-kitchen'],
  doc: ['broll-flatlay', 'girl-center-lavender', 'girl-center-sage-w', 'broll-kitchen', 'girl-side-wide'],
  device: ['girl-device-phone', 'broll-phone-ui', 'girl-device-phone-w', 'girl-device-laptop'],
  top: ['broll-serum', 'girl-center-cream', 'broll-sneakers', 'broll-cliffhouse', 'broll-bridge'],
  hook: ['broll-serum', 'broll-cliffhouse-v', 'girl-center-cream', 'broll-silk', 'broll-cliffhouse'],
  title: ['broll-sneakers', 'broll-cliffhouse-v', 'girl-talk-sofa', 'broll-bridge', 'broll-cliffhouse', 'girl-talk-room-w'],
  street: ['girl-street-golden', 'girl-street-neon', 'broll-nightstreet', 'girl-street-cobble-w', 'broll-bridge', 'broll-cliffhouse', 'broll-cliffhouse-v'],
  talk: ['girl-talk-sofa', 'girl-talk-room-w', 'girl-center-cream'],
  portrait: ['girl-portrait-rose', 'broll-serum', 'broll-earbuds', 'broll-kitchen'],
};
// 按效果用途揀最貼切的女仔母片；只回傳已存在的片（available 為已登記 id 集合）。
export function girlFootageFor(id = '', { kind = '', cat = '', behind = false, wide = false, available = null } = {}) {
  const s = String(id);
  if(behind&&!wide){
    const street=['girl-street-cobble-w','girl-pair-b','girl-street-golden'];
    const orbit=['mf-media-tunnel','mf-media-orbit-burst','mf-orbit','mf-circular-gallery','mf-reels-orbit','A008','A027'].indexOf(s);
    const pick=orbit>=0?street[orbit%3]:street[Array.from(s).reduce((n,c)=>n+c.charCodeAt(0),0)%2];
    if(!available||available.has(pick))return pick;
  }
  let role = 'talk';
  if (kind === 'transition') role = 'pair';
  else if (kind === 'filter' || cat === 'grade') role = 'street';
  else if (behind || cat === 'person' || /orbit|behind|editors|target|gradword|tunnel|A001|A018|A020|A025|A051|A055|A064/.test(s)) role = 'center';
  else if (cat === 'chart') role = 'side';
  else if (cat === 'doc') role = 'doc';
  else if (/hook-reveal|notify-stack|year-pill/.test(s)) role = 'top';
  else if (cat === 'hook') role = 'hook';
  else if (cat === 'title') role = 'title';
  else if (cat === 'ui' || /chat|comment|prompt|browser|ui-|social|A009|A010|A022|A046|A047|A048/.test(s)) role = 'device';
  else if (cat === 'collage' || /grid|tiled|fan|stack|carousel|A008|A027/.test(s)) role = 'portrait';
  if (role === 'pair') return ['girl-pair-a', 'girl-pair-b'];
  let pool = GIRL_ROLE_POOL[role];
  const meta = (x) => girlFootageMeta.find((m) => m.id === x) || brollFootageMeta.find((m) => m.id === x);
  const want = wide ? '16:9' : '9:16', same = pool.filter((x) => meta(x)?.aspect === want);
  if (same.length) pool = same;
  if (available) pool = pool.filter((x) => available.has(x));
  if (!pool.length) return null;
  let sum = 0; for (let i = 0; i < s.length; i++) sum += s.charCodeAt(i);
  // 約七至八成亞洲：白人片只喺 hash 落入 1/4 時先揀。
  const west = pool.filter((x) => /^girl-.*-w$/.test(x)), asia = pool.filter((x) => !/^girl-.*-w$/.test(x));
  const list = west.length && asia.length ? (sum % 4 === 3 ? west : asia) : pool;
  return list[Math.floor(sum / 4) % list.length];
}

const personDepthPresetIds = new Set([
  'A001', 'A015', 'A018', 'A020', 'A025', 'A029', 'A032', 'A033', 'A041',
  'A051', 'A055', 'A064',
]);

export function showcaseVideoFor(id = '') {
  const s = String(id || '');
  let sum = 0;
  for (let i = 0; i < s.length; i++) sum += s.charCodeAt(i);
  const useAsian = sum % 2 === 0;
  const needPerson = personDepthPresetIds.has(s) || /orbit|poster|steps|editors|target|gradword|behind|cutout|A051|A055|A064/i.test(s);
  const asian = needPerson
    ? ['asian-presenter', 'asian-creator-tall']
    : ['asian-presenter', 'asian-creator-tall', 'asian-workspace', 'asian-office'];
  const west = needPerson
    ? ['west-presenter', 'west-creator-tall']
    : ['west-presenter', 'west-creator-tall', 'west-workspace', 'west-call'];
  const arr = useAsian ? asian : west;
  return arr[Math.floor(sum / 2) % arr.length];
}

export const sfxPresets = [
  { id: 'sfx-whoosh', file: 'whoosh.wav', dur: 0.45, accent: '#4f46e5', labels: ['轉場氣流掃過 Whoosh', 'Transition Whoosh', '트랜지션 우쉬', 'トランジション風切り'] },
  { id: 'sfx-pop', file: 'pop.wav', dur: 0.25, accent: '#6366f1', labels: ['氣泡清脆彈出 Pop', 'Crisp UI Pop', '경쾌한 팝 효과음', '軽快UIポップ音'] },
  { id: 'sfx-riser', file: 'riser.wav', dur: 1.4, accent: '#f59e0b', labels: ['緊張感推進 Riser', 'Tension Riser', '텐션 라이저', '高揚ライザー音'] },
  { id: 'sfx-chime', file: 'chime.wav', dur: 0.9, accent: '#10b981', labels: ['清亮提示和弦 Chime', 'Success Chime', '완료 차임벨', '完了チャイム音'] },
  { id: 'sfx-press', file: 'press.mp3', dur: 0.35, accent: '#4f46e5', labels: ['機械鍵帽點擊 Press', 'Keycap Press Click', '키캡 클릭음', '打鍵クリック音'] },
  { id: 'sfx-soft', file: 'soft.wav', dur: 0.65, accent: '#64748b', labels: ['柔和切換微音 Soft', 'Soft Swoosh Tick', '소프트 스위치음', 'ソフト切替音'] },
];

export const sfxFileMap = Object.fromEntries(sfxPresets.map((s) => [s.id, s.file]));

export const stylePackMeta = {
  clean: { labels: ['原色乾淨', 'Clean Original', '깔끔한 원본', 'クリーン標準'], desc: ['乾淨原片，無額外特效', 'Clean natural footage', '깔끔한 원본', 'クリーン映像'] },
  'reels-hook': { labels: ['IG 爆款開場', 'IG Viral Hook', '인스타 릴스 훅', 'IGバズ冒頭'], desc: ['3秒推鏡白閃＋彈出字幕＋轉場音效', 'Hook zoom + pop caption + transition SFX', '훅 줌 + 팝 자막 + 효과음', 'フック拡大＋ポップ字幕'] },
  'behind-person': { labels: ['人物背後大字景深', 'Behind-Person Depth', '인물 뒤 입체 타이틀', '人物裏タイトル'], desc: ['自動去背將金邊襯線大字或環繞卡放於人物後', 'Vision cutout places titles/cards behind you', '인물 누끼로 제목/카드를 인물 뒤에 배치', '切り抜きで文字やカードを背後に'] },
  'noir-film': { labels: ['16mm 底片質感', '16mm Film Texture', '16mm 필름 감성', '16mmフィルム質感'], desc: ['暖紅底片光暈＋暗角聚光＋輕微顆粒', 'Halation + cinema vignette + fine grain', '할레이션 + 비네트 + 필름 그레인', 'ハレーション＋暗角'] },
};

// 舊效果拖入時嘅預設位置（同預覽卡一致）：前景字卡／清單放下三分一，避開口播人面；
// 人物背後、全畫面轉場、多格素材及原生組件（自己管停靠）保持置中。
const FULLFRAME_FX = new Set(['A002','A013','A024','A029','A031','A037','A044','A050','A053','A054','A059','A063','mf-flicker']);
export function defaultLayerOffset(id = '', { behind = false, wide = false } = {}) {
  const s = String(id);
  // v7 效果自己按畫布排好位，唔可以再推低
  if(isV7(s))return {x:0,y:0};
  // 行業效果本身已經排喺畫面上方，再推低就會壓住塊面
  if(isIndustryScenePreset(s))return {x:0,y:0};
  if(s==='mf-reels-trust')return {x:0,y:0};
  if(s==='mf-connected-steps')return {x:0,y:wide?19:25};
  if(['A003','A019','A021','A023','A036','A009','A010','A022','A026','A046','A047','A048','A035','A045','mf-connected-steps','mf-tag-wall'].includes(s))return {x:0,y:0};
  if (behind || s.startsWith('ac-') || FULLFRAME_FX.has(s) || mediaSlotSpec[s]) return { x: 0, y: 0 };
  if (/^(mf-reels-(editors|target|gradword|orbit)|A001|A018|A020|A025|A051|A055|A064)$/.test(s)) return { x: 0, y: 0 };
  return { x: 0, y: wide ? 22 : 26 };
}
