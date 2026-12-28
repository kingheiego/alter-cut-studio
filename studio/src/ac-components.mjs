import { classicAcFor } from './classic-4lang-samples.mjs';
import { PRIM_PRESETS, isPrimPreset, renderPrimitive } from './ac-primitives.mjs';
// Alter Cut Studio 內建原生組件（2026-12-11）。
// 只參考公開預覽的版面比例、入場先後及緩動節奏，程式、命名與數據結構全部原創。
// 舞台預覽、卡片烘焙及 HyperFrames MP4 匯出共用同一個 renderAcComponent，確保畫面一致。
import {typeLabels,creativeStack} from './creative-fonts.mjs';

export const AC_CATEGORIES = {
  hook: ['開場吸睛與節奏', 'Hooks & Pacing', '오프닝 훅과 리듬', '冒頭フックとテンポ'],
  person: ['人像口播與背後景深', 'Talking Head & Depth', '인물 토크와 뒤 배경', '人物トークと奥行き'],
  chart: ['數據圖表與排行榜', 'Data Charts & Rankings', '데이터 차트와 순위', 'データチャートとランキング'],
  doc: ['知識圖解與清單流程', 'Explainers & Checklists', '지식 도해와 체크리스트', '図解とチェックリスト'],
  ui: ['介面對話與螢幕標註', 'UI, Chat & Screen Callouts', 'UI·대화·화면 주석', 'UI・会話・画面注釈'],
  title: ['標題與字幕', 'Titles & Captions', '타이틀과 자막', 'タイトルと字幕'],
  collage: ['拼貼與分屏', 'Collage & Split Screen', '콜라주와 분할 화면', 'コラージュと分割画面'],
  grade: ['調色濾鏡與轉場', 'Looks & Transitions', '색보정과 전환', 'カラーと切替'],
};

export const AC_PALETTES = {
  midnight: { name: '深夜紫', bg: '#12142a', fg: '#f5f3ff', acc: '#8b5cf6' },
  paper: { name: '米白紙', bg: '#fffaf0', fg: '#1d1a16', acc: '#e11d48' },
  mint: { name: '薄荷綠', bg: '#0f2a25', fg: '#ecfdf5', acc: '#34d399' },
  sunset: { name: '晚霞橙', bg: '#2a1220', fg: '#fff1f2', acc: '#fb923c' },
  mono: { name: '黑白極簡', bg: '#ffffff', fg: '#111111', acc: '#111111' },
  neon: { name: '霓虹青', bg: '#07070d', fg: '#e0f2fe', acc: '#22d3ee' },
  glass: { name: '透明磨砂', bg: '#ffffff', fg: '#ffffff', acc: '#f472b6', glass: true },
  ink: { name: '墨黑金', bg: '#111111', fg: '#f5f1e8', acc: '#e8b04b' },
  ocean: { name: '海洋藍', bg: '#0b2236', fg: '#eaf4ff', acc: '#38bdf8' },
  cream: { name: '奶油白', bg: '#f7f2e8', fg: '#2b2620', acc: '#c2410c' },
  forest: { name: '森林綠', bg: '#13261c', fg: '#eef7ee', acc: '#84cc16' },
  rose: { name: '玫瑰粉', bg: '#fff1f3', fg: '#3b1220', acc: '#e11d48' },
};

// 配色組合：一撳套用成套顏色（主色、第二強調、卡面、紙底、墨色），唔使逐個揀。
export const AC_COMBOS = {
  auto: { name: '沿用組件預設' },
  tomato: { name: '番茄紙', acc: '#ff5a36', acc2: '#ffd23f', card: '#ffffff', paper: '#faf8f3', ink: '#16161a' },
  matcha: { name: '抹茶手帳', acc: '#3f8f5b', acc2: '#e6c35c', card: '#fbfaf2', paper: '#eef1e4', ink: '#1f2a22' },
  denim: { name: '牛仔藍報', acc: '#2f5bd3', acc2: '#ff8a3d', card: '#ffffff', paper: '#eef2fa', ink: '#121a33' },
  peach: { name: '蜜桃汽水', acc: '#ff6f91', acc2: '#7bdcb5', card: '#fffaf6', paper: '#ffeee6', ink: '#3a1b25' },
  lilac: { name: '薰衣草霜', acc: '#7c5cff', acc2: '#ffb84d', card: '#ffffff', paper: '#f3f0ff', ink: '#1d1640' },
  lemon: { name: '檸檬螢光', acc: '#1a1a1a', acc2: '#e9ff3b', card: '#ffffff', paper: '#fbfbef', ink: '#111111' },
  kraft: { name: '牛皮紙咖啡', acc: '#b5562b', acc2: '#2e6e6a', card: '#f6ecda', paper: '#e8dcc5', ink: '#2c1d12' },
  ocean: { name: '海鹽藍綠', acc: '#0f8b8d', acc2: '#f2a541', card: '#ffffff', paper: '#e9f5f4', ink: '#0d2a2b' },
  berry: { name: '莓果夜', acc: '#ff4d8d', acc2: '#ffd166', card: '#1e1530', paper: '#120c1f', ink: '#fbeaf3' },
  neon: { name: '霓虹黑', acc: '#2ef2c2', acc2: '#ff3dbb', card: '#111418', paper: '#07090c', ink: '#eafff9' },
  mono: { name: '黑白報紙', acc: '#111111', acc2: '#d4d0c8', card: '#ffffff', paper: '#f2f0ea', ink: '#111111' },
  sunset: { name: '日落橘紫', acc: '#ff7a3d', acc2: '#8e5cff', card: '#fff8f2', paper: '#fdebe0', ink: '#2a1530' },
};

export const AC_FONTS = {
  ...Object.fromEntries(Object.entries(typeLabels).map(([key,label])=>[key,[label,creativeStack(key)]])),
  sans: ['黑體（預設）', "'PingFang TC','PingFang HK','Noto Sans TC','Noto Sans CJK TC','Microsoft JhengHei',-apple-system,sans-serif"],
  serif: ['明體／襯線', "'Songti TC','Noto Serif TC','Noto Serif CJK TC','PMingLiU',Georgia,serif"],
  mono: ['等寬數字', "'SF Mono',Menlo,'PingFang TC','Noto Sans TC',monospace"],
  rounded: ['圓體', "'Yuanti TC','SF Pro Rounded','PingFang TC','Noto Sans TC',sans-serif"],
  condensed: ['窄身粗體', "'PingFang TC','Noto Sans TC','Avenir Next Condensed',sans-serif"],
  hand: ['芫荽手寫（溫柔筆記）', "'AC Iansui','AC Caveat','PingFang TC',cursive"],
  brush: ['文楷（書卷楷書）', "'AC WenKai','Kaiti TC',serif"],
  marker: ['漫黑麥克筆（塗鴉標語）', "'AC Marker Gothic','AC Permanent Marker','PingFang TC',sans-serif"],
  pop: ['粉圓（可愛圓潤）', "'AC Huninn','SF Pro Rounded','PingFang TC',sans-serif"],
  pixel: ['俐方像素（遊戲 8-bit）', "'AC Cubic11','SF Mono',monospace"],
  classic: ['巧克力古典黑（舊報紙）', "'AC Chocolate','AC Special Elite','PingFang TC',sans-serif"],
};

export const AC_DOCKS = {
  center: ['置中', 'center', 'center'],
  top: ['頂部', 'center', 'flex-start'],
  bottom: ['底部', 'center', 'flex-end'],
  left: ['靠左', 'flex-start', 'center'],
  right: ['靠右', 'flex-end', 'center'],
  'top-left': ['左上', 'flex-start', 'flex-start'],
  'top-right': ['右上', 'flex-end', 'flex-start'],
  'bottom-left': ['左下', 'flex-start', 'flex-end'],
  'bottom-right': ['右下', 'flex-end', 'flex-end'],
};

export const AC_SKINS = { editorial: '編輯紙卡', glass: '玻璃深色', scrap: '拼貼手帳', doodle: '塗鴉筆記' };
export const AC_SKIN_NOTES = { editorial: '白卡＋主色偏移影', glass: '半透明磨砂深色卡', scrap: '牛皮紙、撕紙邊、膠紙', doodle: '手繪粗框、星星、箭頭' };
export const AC_TEXT_FX = { none: '無', outline: '描邊', 'outline-thick': '粗描邊（貼紙字）', 'shadow-hard': '硬身偏移影', 'shadow-soft': '柔和陰影', glow: '霓虹發光', 'band': '底色條（字幕條）', 'cutout': '剪報字（逐字貼紙）' };
export const AC_TILTS = { none: '平放', slight: '微斜（手放感）', playful: '活潑錯落' };
export const AC_PIPS = { none: '無', left: '左邊人物畫中畫', circle: '右上圓形頭像' };
export const AC_MARKS = { none: '不標記', highlight: '螢光筆', underline: '紅色底線', strike: '刪除線', circle: '圈出' };

const EASE = { 'apple-out': 'power3.out', smooth: 'sine.inOut', punch: 'back.out(1.7)', spring: 'elastic.out(1, 0.65)', 'expo-out': 'expo.out', linear: 'none' };

// valueKind 決定每列第二欄的意思：number 數值、pair 前後兩個數值、text 文字、mark 標記類型、role 說話者、region 框選位置。
const C = (id, cat, labels, desc, o) => ({ id, cat, labels, desc, ...o });
export const acComponents = [
  
  C('ac-chart-kpi-counter', 'chart', ['KPI 跳字計數組', 'KPI Count-Up Tiles', 'KPI 카운트업 타일', 'KPIカウントアップ'],
    ['多格關鍵數字由零跳到目標值，底線同步伸展；支援前綴、小數及單位', 'Key numbers count up from zero with growing underlines; prefix, decimals and units kept'],
    { combo: 'tomato', skin: 'editorial', font: 'condensed', textFx: 'none', dur: 5, valueKind: 'number', stagger: 0.35, start: 0.45, maxRows: 6, width: 88, dock: 'bottom', palette: 'mono', fields: { title: '上線 30 日成績', subtitle: '同一系列 12 條短片合計' },
      rows: [['觀看次數', '128,400'], ['完播率', '68%'], ['收藏', '9,320'], ['新追蹤', '+2,140']] }),
  C('ac-chart-donut-share', 'chart', ['圓環佔比拆解', 'Donut Share Breakdown', '도넛 점유율 분해', 'ドーナツ比率分解'],
    ['圓環按次序畫出每段佔比，中心數字跳到最大一項，圖例逐行亮起', 'Donut segments draw in order, center counts to the largest share, legend lights up row by row'],
    { combo: 'peach', skin: 'editorial', font: 'pop', textFx: 'none', dur: 5.5, valueKind: 'number', stagger: 0.5, start: 0.5, maxRows: 6, width: 84, dock: 'bottom', palette: 'cream', fields: { title: '觀眾從哪裡來', subtitle: '過去 7 日', centerLabel: '主力來源' },
      rows: [['Reels 推薦', '46'], ['探索頁', '24'], ['個人主頁', '18'], ['分享', '12']] }),
  
  C('ac-chart-compare-bars', 'chart', ['前後對比柱＋ROI', 'Before/After Bars + ROI', '전후 비교 막대+ROI', '前後比較バー＋ROI'],
    ['每項先出改善前灰柱，再出改善後主色柱並跳字，最後蓋上整體提升百分比印章', 'Grey "before" bars, then accent "after" bars count up; an overall uplift stamp lands last'],
    { combo: 'lilac', skin: 'editorial', font: 'sans', textFx: 'none', dur: 6, valueKind: 'pair', stagger: 0.7, start: 0.5, maxRows: 5, width: 88, dock: 'bottom', palette: 'forest', pip: 'circle', fields: { title: '改剪輯前後', subtitle: '同一位創作者 · 各 10 條片平均', beforeLabel: '之前', afterLabel: '之後', roiLabel: '整體提升' },
      rows: [['完播率 %', '32', '58'], ['平均觀看秒數', '7.4', '12.9'], ['分享次數', '140', '410']] }),
  
  C('ac-doc-versus', 'doc', ['左右觀點對決', 'Side-by-Side Versus', '좌우 관점 대결', '左右の比較対決'],
    ['左右兩欄逐點對打，中間 VS 徽章彈出，結尾勝方加框打勾', 'Two columns trade points, a VS badge pops in the middle and the winning side gets a check'],
    { combo: 'sunset', skin: 'editorial', font: 'marker', textFx: 'none', dur: 6, valueKind: 'text', stagger: 0.7, start: 0.8, maxRows: 5, width: 90, dock: 'bottom', palette: 'mono', fields: { title: '自己剪 vs 用樣板', leftTitle: '自己剪', rightTitle: '用樣板', winner: 'right' },
      rows: [['每條 3 小時', '每條 40 分鐘'], ['風格難統一', '系列感一致'], ['數字要逐格對', '改數值即時更新']] }),
  
  C('ac-doc-evidence', 'doc', ['多卡證據總結', 'Evidence Cards Summary', '다중 근거 카드 요약', '根拠カードまとめ'],
    ['證據卡逐張飛入並標明來源，最後一條結論橫條收束全段', 'Evidence cards fly in with sources, then a conclusion bar closes the argument'],
    { combo: 'kraft', skin: 'scrap', font: 'brush', textFx: 'none', dur: 7, valueKind: 'text', stagger: 0.9, start: 0.7, maxRows: 5, width: 88, dock: 'bottom', palette: 'ocean', pip: 'left', fields: { title: '為什麼要加字幕？', summary: '結論：字幕是最便宜的留人工具' },
      rows: [['大部分人靜音看片', '平台公開調查'], ['完播率提升約三成', '內部 A/B 測試'], ['關鍵字可被搜尋', '搜尋指南']] }),
  C('ac-ui-notify-stack', 'ui', ['通知連彈堆疊', 'Notification Stack Burst', '알림 연속 스택', '通知の連続スタック'],
    ['手機通知由頂部逐條彈入，新一條把舊通知往下推，營造爆紅節奏', 'Phone notifications drop in from the top, each new one pushing older ones down'],
    { dur: 6, valueKind: 'text', stagger: 0.85, start: 0.5, maxRows: 6, width: 84, dock: 'top', palette: 'glass', pip: 'circle', fields: { timeLabel: '剛剛' },
      rows: [['Instagram', '你的 Reels 已突破 10 萬觀看'], ['Alter Cut', '匯出完成：系列第 3 集'], ['訊息', '可以教我怎麼剪嗎？'], ['Instagram', '有 128 人收藏了你的貼文']] }),
  C('ac-ui-chat-thread', 'ui', ['AI 對話推鏡', 'AI Chat Push-In', 'AI 대화 푸시인', 'AIチャット寄り'],
    ['一問一答氣泡逐個出現，AI 回覆前先顯示輸入中圓點，鏡頭持續慢推', 'Bubbles appear turn by turn, AI replies show a typing indicator first, the camera slowly pushes in'],
    { dur: 7.5, valueKind: 'role', stagger: 1.5, start: 0.5, maxRows: 6, width: 86, dock: 'bottom', palette: 'mono', fields: { title: 'Alter Cut 助手' },
      rows: [['你', '怎樣讓開頭三秒更吸引？'], ['AI', '先說結果，再說過程；第一格要有人臉和大字。'], ['你', '可以給個例子嗎？'], ['AI', '「我用 40 分鐘剪完一整週的片」']] }),
  
  C('ac-story-chapter-card', 'hook', ['多幕章節進度卡', 'Chapter Progress Card', '챕터 진행 카드', 'チャプター進行カード'],
    ['頂部分段進度條逐格填滿，章節清單逐項打勾，停在目前一幕並放大', 'Segmented progress fills, chapters tick off and the current chapter is enlarged'],
    { combo: 'lemon', skin: 'doodle', font: 'marker', textFx: 'none', dur: 5, valueKind: 'text', stagger: 0.55, start: 0.5, maxRows: 6, width: 82, dock: 'bottom', palette: 'ink', fields: { title: '本集內容', current: '3', highlight: '實測' },
      rows: [['開場問題', '為什麼你的片沒人看完？'], ['三個方法', '一個月內見效'], ['實測對比到底差多少？', '同一段片，兩種剪法'], ['總結', '']] }),
  C('ac-story-hook-reveal', 'hook', ['痛點→反轉→結果三幕', 'Pain → Twist → Result', '고충→반전→결과', '悩み→反転→結果'],
    ['三幕大字接力：痛點被劃走、反轉重擊入場、結果配主色收尾', 'Three acts of big type: the pain gets struck out, the twist slams in, the result lands in accent'],
    { dur: 6, valueKind: 'text', stagger: 1.8, start: 0.3, maxRows: 3, width: 82, dock: 'top', palette: 'rose', fields: {},
      rows: [['痛點', '1,000 條隨機剪法'], ['反轉', '其實九成步驟可以重用'], ['結果', '10 個樣板就夠']] }),
  // --- 第二輪：常用剪接手法（2026-12-11） ---
  
  
  
  
  
  C('ac-chart-stat-pop', 'chart', ['文件卡大數字彈出', 'Excerpt + Big Stat Pop', '문서 카드 큰 숫자', '抜粋カード＋大数字'],
    ['左邊文件卡逐字標記重點句，右邊立體大數字跳出並附上升標籤', 'A document card highlights a key line while a 3D big number pops beside it with a delta tag'],
    { combo: 'matcha', skin: 'editorial', font: 'sans', textFx: 'none', dur: 5, valueKind: 'text', stagger: 0.6, start: 0.5, maxRows: 3, width: 92, palette: 'mono', dock: 'center', fields: { kicker: '市場報告', value: '40%', delta: '較去年 +12%', grid: 'on' },
      rows: [['四成創作者已經用 AI 剪片。', 'highlight']] }),
  
  
  // --- 第三輪：逐幀核對已吸收 311 項後補上嘅通用圖解（2026-12-11） ---
  
  
  
  
  // --- 第四輪：實用可編輯包裝與彈出組件（可直接喺時間軸點擊、拖拉、改字） ---
  
  
  C('ac-ui-price-tag', 'ui', ['價錢牌／預算跳字卡', 'Price Tag / Budget Counter', '가격표·예산 카운터', '価格タグ・予算カウンター'],
    ['展示產品現價、劃線原價、折扣徽章及行動按鈕，或做跳字預算與檔位比較', 'Product price/discount badge with strikethrough original price and CTA, or budget count-up tiers'],
    { combo: 'tomato', skin: 'editorial', font: 'sans', textFx: 'none', dur: 4.0, valueKind: 'text', stagger: 0.35, start: 0.15, maxRows: 4, width: 52, dock: 'bottom-right', palette: 'mono', pip: 'none',
      fields: { title: '限時套裝優惠', price: '$1,280', originalPrice: '$1,680', badge: '76 折', cta: '立即了解', mode: 'tag' },
      rows: [['入門版', '$'], ['標準版', '$$'], ['旗艦版', '$$$']] }),
  C('ac-person-lower-third', 'person', ['主持人名牌／品牌角標', 'Nameplate / Brand Bug', '진행자 명패·브랜드 마크', '出演者名札・ブランド標記'],
    ['支援「名牌條 Lower-Third」（人物姓名＋職銜＋強調色條）及「純角標 Brand Bug」（乾淨品牌字標），不自動插入假頭像', 'Clean lower-third speaker nameplate or minimal editorial brand wordmark with zero auto-inserted avatar'],
    { combo: 'auto', skin: 'editorial', font: 'sans', textFx: 'none', dur: 4.0, valueKind: 'text', stagger: 0.25, start: 0.1, maxRows: 2, width: 46, dock: 'bottom-left', palette: 'ink', pip: 'none',
      fields: { title: '講者姓名', subtitle: '主持 · 創意總監', tag: '', variant: 'lower-third', accentColor: '#ffb56f' },
      rows: [['副資訊', '']] }),
  C('ac-custom-mg', 'doc', ['自訂動態圖層', 'Custom Motion Graphic', '사용자 정의 모션 그래픽', 'カスタムモーショングラフィック'],
    ['供 AI 或進階用家在時間軸建立完全可編輯的自訂動態圖層，文字、位置、大小、時長全部可點擊調整', 'Parametric custom motion graphic layer on the FX track with editable fields, transform and duration'],
    { combo: 'auto', skin: 'glass', font: 'sans', textFx: 'none', dur: 3.5, valueKind: 'text', stagger: 0.3, start: 0.1, maxRows: 8, width: 54, dock: 'center', palette: 'midnight', pip: 'none',
      fields: { title: '自訂標題', subtitle: '可編輯說明文字', badge: '', accentColor: '#6366f1' },
      rows: [['重點', '']] }),
  ...PRIM_PRESETS,
];

// 延伸變化款（2026-12-13）：同一組件換配色、卡片風格、字體同文字加工，預覽庫獨立一張卡；底層共用同一個渲染器。
const V_SUFFIX = {
  scrap: ['手寫拼貼版', 'Scrapbook', '스크랩북', 'スクラップ'],
  doodle: ['塗鴉筆記版', 'Doodle Notes', '낙서 노트', '落書きノート'],
  pixel: ['像素遊戲版', 'Pixel Arcade', '픽셀 아케이드', 'ピクセル'],
  brush: ['書卷楷書版', 'Ink Brush', '붓글씨', '書道'],
  press: ['舊報剪貼版', 'Press Cutout', '신문 오려붙이기', '新聞切り抜き'],
  night: ['霓虹夜版', 'Neon Night', '네온 나이트', 'ネオンナイト'],
};
const V = (base, kind, look) => ({ base, kind, look });
const VARIANT_LIST = [
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
];
export const acVariants = VARIANT_LIST.map(({ base, kind, look }) => {
  const b = acComponents.find((c) => c.id === base);
  return { ...b, ...look, id: `${base}--${kind}`, base, variant: kind, labels: b.labels.map((l, k) => `${l}・${V_SUFFIX[kind][k]}`), desc: [`${b.desc[0]}（${V_SUFFIX[kind][0]}）`, `${b.desc[1]} (${V_SUFFIX[kind][1]})`] };
});
export const acAll = [...acComponents, ...acVariants];


export const acComponentIds = acComponents.map((c) => c.id);
export const acMeta = (id) => acAll.find((c) => c.id === id) || null;
export const isAcComponent = (id) => !!acMeta(id);

export const AC_FIELD_LABELS = {
  demo: '示範介面（on / off，off 即只框選你自己影片中的畫面）', demoTitle: '示範介面標題', demoInput: '示範輸入框文字',
  highlight: '標題高亮詞',
  mode: '模式（角色標籤：card / video；漏斗：data 數據 / merge 素材匯聚）',
  image: '示範圖片網址（可留空）',
  grid: '方格紙背景（on / off）',
  cornerL: '左上角標籤', cornerR: '右上角標籤（LIVE 開頭會亮紅點）',
  hero: '主格大字', heroLabel: '主格說明',
  rec: '左上錄影字', lockLabel: '鎖定標籤', from: '起始數值', to: '結束數值', prefix: '數字前綴', kicker: '文件小標', value: '大數字', delta: '變化標籤', result: '結果說明',
  title: '主標題', subtitle: '副標題', unit: '數值單位', centerLabel: '圓心說明', peakLabel: '峰值標籤', beforeLabel: '之前標籤', afterLabel: '之後標籤',
  roiLabel: '提升印章文字', leftTitle: '左欄標題', rightTitle: '右欄標題', winner: '勝方（left / right / none）', summary: '結論橫條', timeLabel: '通知時間',
  dim: '壓暗程度 %', current: '目前章節（第幾幕）',
  sender: '發訊者／客戶名稱', message: '氣泡訊息內容', badgeText: '徽章字元', accentColor: '強調色', theme: '外觀（light / dark）',
  price: '現價／金額', originalPrice: '原價（劃線）', badge: '折扣／標籤徽章', cta: '行動標籤', tag: '角落小標', variant: '樣式（lower-third / brand-bug）',
  fillColor: '底色', strokeColor: '外框顏色', strokeWidth: '外框粗細', bgColor: '徽章底色', textColor: '文字顏色', playedColor: '已播放顏色', unplayedColor: '未播放顏色', barColor: '指針顏色', cursorColor: '游標顏色', ringColor: '點擊波紋色',
};
export const AC_COLUMN_LABELS = {
  number: ['名稱', '數值'], pair: ['項目', '之前', '之後'], text: ['內容', '補充'], mark: ['句子', '標記'], role: ['說話者', '訊息'], region: ['說明', '框選 x,y,寬,高 %'],
};

const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v).toLowerCase() : d);
const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const str = (v, d = '', max = 90) => (v === undefined || v === null ? d : String(v).slice(0, max));

export function acDefaults(id) {
  const m = acMeta(id);
  if (!m) return null;
  return {
    palette: m.palette || 'midnight', accent: '', cardBg: '', textColor: '', cardOpacity: m.palette === 'glass' ? 22 : 90,
    border: 1.5, shadow: 45, frost: m.palette === 'glass' ? 16 : 6,
    font: m.font || 'sans', titleScale: 1, subScale: 1, valueScale: 1, weight: 800, radius: 18,
    dock: m.dock || 'center', margin: 6, width: m.pip === 'left' ? Math.min(m.width || 86, 100) : (m.width || 86), stagger: m.stagger, start: m.start, skin: m.skin || 'editorial', pip: m.pip || 'none', pipSrc: '', pipName: '', combo: m.combo || 'auto', textFx: m.textFx || 'none', textFxColor: '', tracking: 0, lineHeight: 1.22, tilt: m.tilt || 'none', deco: m.deco ?? true,
    fields: { ...m.fields },
    rows: m.rows.map(([label, value, value2]) => ({ label, value, ...(value2 !== undefined ? { value2 } : {}), t: null })),
  };
}

export function normalizeAc(id, raw) {
  const d = acDefaults(id);
  if (!d) return undefined;
  const r = raw && typeof raw === 'object' ? raw : {};
  const m = acMeta(id);
  const rows = Array.isArray(r.rows) && r.rows.length ? r.rows : d.rows;
  const fields = { ...d.fields };
  if ((id === 'ac-custom-mg' || isPrimPreset(id)) && r.fields && typeof r.fields === 'object') {
    for (const [k, v] of Object.entries(r.fields)) {
      if (/^[a-zA-Z0-9_-]{1,32}$/.test(k) && (typeof v === 'string' || typeof v === 'number')) {
        fields[k] = str(v, '', k === 'weightCurve' || k === 'strokes' ? 4000 : 240);
      }
    }
  } else {
    for (const k of Object.keys(d.fields)) if (r.fields && typeof r.fields[k] === 'string') fields[k] = str(r.fields[k], '', 180);
  }
  return {
    palette: AC_PALETTES[r.palette] ? r.palette : d.palette,
    accent: r.accent ? hex(r.accent, '') : '', cardBg: r.cardBg ? hex(r.cardBg, '') : '', textColor: r.textColor ? hex(r.textColor, '') : '',
    cardOpacity: num(r.cardOpacity, 0, 100, d.cardOpacity), border: num(r.border, 0, 6, d.border), shadow: num(r.shadow, 0, 100, d.shadow), frost: num(r.frost, 0, 30, d.frost),
    font: AC_FONTS[r.font] ? r.font : d.font, titleScale: num(r.titleScale, 0.5, 2, 1), subScale: num(r.subScale, 0.5, 2, 1), valueScale: num(r.valueScale, 0.5, 2, 1),
    weight: num(r.weight, 400, 900, d.weight), radius: num(r.radius, 0, 80, d.radius),
    dock: AC_DOCKS[r.dock] ? r.dock : d.dock, margin: num(r.margin, 0, 20, d.margin), width: num(r.width, 30, 100, d.width),
    stagger: num(r.stagger, 0.05, 3, d.stagger), start: num(r.start, 0, 10, d.start), skin: AC_SKINS[r.skin] ? r.skin : d.skin, pip: ['none', 'left', 'circle'].includes(r.pip) ? r.pip : d.pip, pipSrc: str(r.pipSrc, '', 200), pipName: str(r.pipName, '', 40), combo: AC_COMBOS[r.combo] ? r.combo : d.combo, textFx: AC_TEXT_FX[r.textFx] ? r.textFx : d.textFx, textFxColor: r.textFxColor ? hex(r.textFxColor, '') : '', tracking: num(r.tracking, -0.08, 0.4, d.tracking), lineHeight: num(r.lineHeight, 0.9, 2, d.lineHeight), tilt: AC_TILTS[r.tilt] ? r.tilt : d.tilt, deco: r.deco === undefined || r.deco === null ? d.deco : !!r.deco,
    fields,
    rows: rows.slice(0, m.maxRows).map((x) => ({
      label: str(x?.label, '', 80), value: str(x?.value, '', 80),
      ...(m.valueKind === 'pair' ? { value2: str(x?.value2, '', 40) } : {}),
      t: x?.t === null || x?.t === undefined || x?.t === '' || !Number.isFinite(Number(x.t)) ? null : num(x.t, 0, 60, null),
    })),
  };
}

export const rowTime = (ac, i) => (ac.rows[i]?.t ?? Math.round((ac.start + i * ac.stagger) * 100) / 100);

// 把「+2,140」「68%」「7.4」拆成前綴、數字、小數位及後綴，跳字時保持原格式。
export function parseNumber(s) {
  const m = /^(.*?)(-?\d[\d,]*(?:\.\d+)?)(.*)$/.exec(String(s ?? '').trim());
  if (!m) return { prefix: String(s ?? ''), n: 0, dec: 0, suffix: '', comma: false, ok: false };
  const raw = m[2];
  return { prefix: m[1], n: Number(raw.replace(/,/g, '')), dec: (raw.split('.')[1] || '').length, suffix: m[3], comma: raw.includes(','), ok: true };
}
const fmt = (p, v) => {
  let s = Number(v).toFixed(p.dec);
  if (p.comma) { const [a, b] = s.split('.'); s = a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : ''); }
  return p.prefix + s + p.suffix;
};
const isLight = (h) => { const n = parseInt(String(h).slice(1, 7), 16); return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 150; };
const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${(+a).toFixed(2)})`; };

export function acTokens(ac) {
  const pal = AC_PALETTES[ac.palette] || AC_PALETTES.midnight;
  const cb = ac.combo && ac.combo !== 'auto' ? AC_COMBOS[ac.combo] : null;
  const acc = ac.accent || cb?.acc || pal.acc, bg = ac.cardBg || cb?.card || pal.bg, fg = ac.textColor || cb?.ink || pal.fg;
  return { acc, acc2: cb?.acc2 || '', paper: cb?.paper || '', card: ac.cardBg || cb?.card || '', inkC: ac.textColor || cb?.ink || '', bg, fg, bgA: rgba(bg, ac.cardOpacity / 100), font: AC_FONTS[ac.font][1] };
}

// 計數器：用 fromTo 物件補間，向前或向後拖動播放頭都會重算，不殘留舊值。
const counter = (sel, p, from, at, duration, ease = 'power2.out') =>
  p.ok ? `(function(){var o={v:${from}},el=document.querySelector(${JSON.stringify(sel)});var f=function(){if(el)el.textContent=${JSON.stringify(p.prefix)}+(function(v){var s=v.toFixed(${p.dec});${p.comma ? "var q=s.split('.');s=q[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g,',')+(q[1]?'.'+q[1]:'');" : ''}return s})(o.v)+${JSON.stringify(p.suffix)}};tl.fromTo(o,{v:${from}},{v:${p.n},duration:${duration},ease:'${ease}',onUpdate:f,onStart:f},${at});})();` : '';


// 角落狀態膠囊（攝影機／直播／座標／存檔），仿專業 HUD 細節。
const cornerPills = (q, f, esc, scale) => {
  const tl = f.cornerL, tr = f.cornerR;
  const pill = (t, cls) => t ? `<span class="cp ${cls}"><i></i>${esc(t)}</span>` : '';
  return { html: pill(tl, 'cl') + pill(tr, 'cr' + (/^(live|rec|直播|錄影)/i.test(String(tr)) ? ' live' : '')),
    css: `${q('.cp')}{position:absolute;top:4.2cqmin;display:inline-flex;align-items:center;gap:1cqmin;padding:.9cqmin 2cqmin;border-radius:99px;background:rgba(10,12,18,.62);color:#fff;font:600 ${(2.4 * scale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]};letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;backdrop-filter:blur(6px)}${q('.cl')}{left:4.2cqmin}${q('.cr')}{right:4.2cqmin}${q('.cp i')}{width:1.2cqmin;height:1.2cqmin;border-radius:50%;background:rgba(255,255,255,.85)}${q('.cp.live i')}{background:#ef4444}` };
};


// 編輯風格套件（方格紙底、白卡黑幼邊硬影、黑塊高亮、膠囊標籤），仿專業解說片。
const paperKit = (q, ac, tk) => {
  const ink = tk.inkC || (['#ffffff', '#f5f3ff', '#fff1f2', '#eaf4ff', '#eef7ee', '#f5f1e8', '#ecfdf5', '#e0f2fe'].includes(tk.fg) ? '#16161a' : tk.fg);
  const acc = !tk.inkC && (tk.acc === '#111111' || tk.acc === '#16161a') ? '#ff5a36' : tk.acc;
  const card = tk.card || '#ffffff', paper = tk.paper || '#faf8f3';
  // Alter Cut 自家風格：暖米白點陣紙、主色偏移影、圓角螢光標記、雙圈膠囊。
  return { ink, acc, card, paper, onInk: isLight(ink) ? (card && !isLight(card) ? card : '#111111') : '#ffffff', css: `${q('.gridbg')}{position:absolute;inset:-60cqmax;z-index:-1;background:${paper};background-image:radial-gradient(circle,rgba(22,22,26,.13) .16cqmin,transparent .2cqmin);background-size:4.2cqmin 4.2cqmin}${q('.pcard')}{background:${card};color:${ink};border:.28cqmin solid ${ink};border-radius:var(--rad);box-shadow:1cqmin 1cqmin 0 ${acc}}${q('.blk')}{background:linear-gradient(transparent 12%,${acc}40 12%,${acc}40 92%,transparent 92%);color:${ink};padding:0 .18em;border-radius:.35em;box-decoration-break:clone;-webkit-box-decoration-break:clone;font-weight:800}${q('.pill')}{display:inline-flex;align-items:center;gap:1cqmin;padding:.8cqmin 2.2cqmin;border-radius:99px;background:${card};color:${ink};border:.25cqmin solid ${ink};box-shadow:0 0 0 .55cqmin ${card},0 0 0 .8cqmin ${ink}22;font:700 ${(2.4 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]};white-space:nowrap}${q('.pill.dark')}{background:${acc};border-color:${acc};color:#fff}${q('.htitle')}{color:${ink};font-size:${(7 * ac.titleScale).toFixed(2)}cqmin;font-weight:800;letter-spacing:-.02em;line-height:1.1}${q('.htitle::after')}{content:'';display:block;width:7cqmin;height:.8cqmin;margin-top:1.6cqmin;border-radius:99px;background:${acc}}${q('.htitle.top::after')}{margin-left:auto;margin-right:auto}` };
};

// 拼貼／塗鴉卡片風格＋文字加工。最後先疊上去，所以會蓋過各組件自己嘅卡片外觀，但唔郁版面。
const TEXT_SEL = '.tt,.st,.lb,.vv,.htitle,.hd,.lb2,.txt,.ds,.ch,.pt,.sub,b,strong,figcaption,small,span:not(.ic):not(.dot),em,p';
const BARE_ACC = new Set(['ac-doc-radial-branches', 'ac-doc-tier-pyramid', 'ac-chart-bento-grid', 'ac-person-role-tags', 'ac-hook-countdown', 'ac-hook-year-pill', 'ac-ui-viewfinder-hud', 'ac-ui-search-type', 'ac-grade-quad-compare', 'ac-story-hook-reveal', 'ac-chart-funnel-merge']);
function acStyleLayer(q, R, ac, tk, id) {
  const bare = BARE_ACC.has(id) || (id === 'ac-chart-funnel' && ac.fields.mode === 'merge');
  const pk = paperKit(q, ac, tk), ink = pk.ink, acc = pk.acc, fxc = ac.textFxColor || '', acc2 = tk.acc2 || '#f5d37a', combo = ac.combo && ac.combo !== 'auto';
  let css = `${q(TEXT_SEL)}{font-family:inherit}${R}{letter-spacing:${ac.tracking}em}${q('.acc')}{line-height:${ac.lineHeight}}`;
  let before = '';
  const seed = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const rot = (k, amp) => (((seed * (k + 3) * 37) % 100) / 100 - 0.5) * 2 * amp;
  if (ac.skin === 'scrap') {
    // 拼貼手帳：牛皮紙／奶油紙卡、撕紙邊、兩條半透明膠紙、紙紋陰影
    const kraft = combo ? pk.card : '#e9dcc3';
    css += `${q('.gridbg')}{background:${combo ? pk.paper : '#efe6d6'};background-image:radial-gradient(rgba(90,60,20,.10) .14cqmin,transparent .2cqmin),repeating-linear-gradient(0deg,transparent 0 3.8cqmin,rgba(60,90,160,.10) 3.8cqmin 4cqmin);background-size:1.1cqmin 1.1cqmin,100% 4cqmin}`
      + `${q(bare ? '.pcard,.cardish' : '.acc.skin-scrap,.pcard,.cardish')}{background:${kraft} linear-gradient(160deg,rgba(255,255,255,.55),rgba(255,255,255,0) 60%)!important;border:0!important;border-radius:var(--rad)!important;box-shadow:0 .5cqmin 0 rgba(0,0,0,.06),0 1.6cqmin 3cqmin -1cqmin rgba(60,40,10,.35)!important;color:${ink}!important}`
      + (bare ? '' : `${q('.acc.skin-scrap')}{clip-path:polygon(0 1.2%,4% 0,9% 1%,15% .2%,22% 1.1%,30% 0,38% .9%,46% .1%,55% 1%,63% 0,71% 1.2%,80% .3%,88% 1%,95% 0,100% 1%,99.4% 20%,100% 45%,99.3% 70%,100% 98.6%,95% 100%,88% 99%,79% 100%,70% 99.2%,61% 100%,52% 99%,43% 100%,34% 99.1%,25% 100%,16% 99.2%,8% 100%,0 99%,.6% 74%,0 50%,.7% 26%);overflow:visible}`)
      + `${q('.pcard:nth-child(odd)')}{transform:rotate(${rot(1, 1.6).toFixed(2)}deg)}${q('.pcard:nth-child(even)')}{transform:rotate(${rot(2, 1.6).toFixed(2)}deg)}`
      + `${q('.tape')}{position:absolute;width:16cqmin;height:4.6cqmin;background:${acc}66;mix-blend-mode:multiply;z-index:5;pointer-events:none;background-image:repeating-linear-gradient(90deg,rgba(255,255,255,.35) 0 .5cqmin,transparent .5cqmin 1.4cqmin);clip-path:polygon(2% 0,98% 6%,100% 92%,0 100%,3% 50%)}${q('.tape.t1')}{left:-3cqmin;top:-1.6cqmin;transform:rotate(-14deg)}${q('.tape.t2')}{right:-3cqmin;top:-1.4cqmin;transform:rotate(11deg);background-color:${acc2}99}`
      + `${q('.tt::after,.htitle::after')}{height:1cqmin;border-radius:0;background:${acc};clip-path:polygon(0 30%,100% 0,98% 70%,2% 100%)}`
      + `${q('.blk')}{background:${acc}55;border-radius:.2em;transform:rotate(-1deg)}${q('.pill')}{border-radius:.5cqmin;box-shadow:none;border-style:dashed}`;
    if (ac.deco) before += '<i class="tape t1"></i><i class="tape t2"></i>';
  } else if (ac.skin === 'doodle') {
    // 塗鴉筆記：白紙＋手繪粗框（輕微抖動）、主色螢光、角落星星同箭咀
    css += `${q('.gridbg')}{background:${combo ? pk.paper : '#fffdf7'};background-image:linear-gradient(rgba(30,30,40,.07) .12cqmin,transparent .12cqmin);background-size:100% 4.4cqmin}`
      + `${q(bare ? '.pcard,.cardish' : '.acc.skin-doodle,.pcard,.cardish')}{background:${combo ? pk.card : '#fffdf7'}!important;color:${ink}!important;border:.45cqmin solid ${ink}!important;border-radius:var(--rad)!important;box-shadow:.7cqmin .9cqmin 0 ${ink}!important}`
      + (bare ? '' : `${q('.acc.skin-doodle')}{overflow:visible}`)
      + `${q('.pcard:nth-child(3n+1)')}{transform:rotate(-.8deg)}${q('.pcard:nth-child(3n+2)')}{transform:rotate(.9deg)}`
      + `${q('.tt::after,.htitle::after')}{height:1.4cqmin;width:14cqmin;border-radius:0;background:none;border-bottom:.5cqmin solid ${acc};border-radius:0 0 50% 50%/0 0 100% 100%}`
      + `${q('.blk')}{background:linear-gradient(100deg,transparent 2%,${acc}70 4%,${acc}55 94%,transparent 97%);border-radius:.15em}`
      + `${q('.dd')}{position:absolute;z-index:6;pointer-events:none;color:${acc};font:400 8cqmin/1 'AC Marker Gothic',sans-serif}${q('.dd.s1')}{right:-4cqmin;top:-5cqmin;transform:rotate(14deg)}${q('.dd.s2')}{left:-5cqmin;bottom:-4cqmin;transform:rotate(-12deg);color:${tk.acc2 || ink};font-size:6cqmin}`
      + `${q('.dd svg')}{width:1em;height:1em;display:block;overflow:visible}${q('.dd path')}{fill:none;stroke:currentColor;stroke-width:9;stroke-linecap:round;stroke-linejoin:round}`;
    if (ac.deco) before += '<i class="dd s1"><svg viewBox="0 0 100 100"><path d="M50 8 L58 40 L92 42 L64 60 L74 92 L50 72 L26 92 L36 60 L8 42 L42 40 Z"/></svg></i><i class="dd s2"><svg viewBox="0 0 100 100"><path d="M10 70 C30 40 55 30 85 28 M70 14 L86 28 L72 44"/></svg></i>';
  }
  // 文字加工
  const sel = q('.tt,.htitle,.hd,.lb2,.vv,.yr,.win b,b,strong');
  const T = {
    outline: `${sel}{-webkit-text-stroke:.18cqmin ${fxc || ink};paint-order:stroke fill}`,
    'outline-thick': `${sel}{-webkit-text-stroke:.9cqmin ${fxc || '#ffffff'};paint-order:stroke fill;text-shadow:.5cqmin .6cqmin 0 ${ink}}`,
    'shadow-hard': `${sel}{text-shadow:.45cqmin .45cqmin 0 ${fxc || acc}}`,
    'shadow-soft': `${sel}{text-shadow:0 .5cqmin 2.4cqmin ${fxc ? fxc + '99' : 'rgba(0,0,0,.45)'}}`,
    glow: `${sel}{text-shadow:0 0 .8cqmin ${fxc || acc},0 0 2.6cqmin ${fxc || acc},0 0 5cqmin ${(fxc || acc)}88}`,
    band: `${q('.tt::after,.htitle::after')}{display:none}${q('.tt,.htitle,.hd,.lb2')}{display:inline;background:${fxc || ink};color:#fff!important;padding:.1em .35em;box-decoration-break:clone;-webkit-box-decoration-break:clone;border-radius:.12em;line-height:1.5}`,
    cutout: `${q('.tt::after,.htitle::after')}{display:none}${q('.tt,.htitle,.hd,.lb2')}{display:inline;background:repeating-linear-gradient(90deg,#fff 0 1.05em,${acc}33 1.05em 2.1em,#fff8e1 2.1em 3.15em);color:${ink}!important;padding:.08em .25em;box-decoration-break:clone;-webkit-box-decoration-break:clone;box-shadow:.3cqmin .4cqmin 0 rgba(0,0,0,.25);transform:rotate(-1.2deg);display:inline-block}`,
  };
  css += T[ac.textFx] || '';
  // 擺放斜度：只轉外框，唔郁內部排版
  if (ac.tilt !== 'none') css += `${q('.acc')}{transform:rotate(${(ac.tilt === 'slight' ? rot(5, 1.8) : rot(7, 3.6)).toFixed(2)}deg)}` + (ac.tilt === 'playful' ? `${q('.pcard:nth-child(odd),.row:nth-child(odd),.ly:nth-child(odd)')}{transform:rotate(-1.6deg)}${q('.pcard:nth-child(even),.row:nth-child(even),.ly:nth-child(even)')}{transform:rotate(1.4deg)}` : '');
  const motion = (fx) => ac.deco && ac.skin === 'scrap' ? fx(q('.tape'), { opacity: 0, scaleX: 0.3 }, { opacity: 1, scaleX: 1 }, 0.35, 0.3, 'power2.out')
    : ac.deco && ac.skin === 'doodle' ? fx(q('.dd'), { opacity: 0, scale: 0.2, rotation: -40 }, { opacity: 1, scale: 1, rotation: 0 }, 0.5, 0.45, 'back.out(2.2)') : '';
  return { css, before, motion };
}

export function renderAcComponent(sc, layer, esc, dur, opacity, resolveMediaSrc, ratio) {
  const id0 = layer.presetId, m = acMeta(id0), id = m?.base || id0, props = layer.props || {};
  const clsAc = (!props.ac?.fields && !props.ac?.rows && Number(props.lang) > 0) ? classicAcFor(id, Number(props.lang)) : null;
  const acIn = clsAc ? { ...(props.ac || {}), fields: { ...clsAc.fields }, rows: clsAc.rows } : props.ac;
  const ac = normalizeAc(id0, props.borderRadius !== undefined ? { ...(acIn || {}), radius: Number(props.borderRadius) } : acIn), tk = acTokens(ac), f = ac.fields;
  const ease = EASE[props.ease] || 'power3.out', inDur = Math.max(0.05, Number(props.inDur ?? 0.45));
  if (isPrimPreset(id)) return renderPrimitive(sc, layer, ac, tk, esc, dur, opacity, resolveMediaSrc, ratio);
  const R = `#${sc}-ac`, q = (s) => s.split(',').map((x) => `${R} ${x.trim()}`).join(',');
  const [, J, A] = AC_DOCKS[ac.dock];
  const T = (i) => Math.min(Math.max(0, dur - 0.3), rowTime(ac, i));
  // ir=false：閃光、脈衝等「之前不可見」的補間不預先套用起始值。
  const fx = (sel, from, to, at, d = inDur, e = ease, ir = true) => `tl.fromTo(${JSON.stringify(sel)},${JSON.stringify(from)},${JSON.stringify({ ...to, duration: +d.toFixed(3), ease: e, ...(ir ? {} : { immediateRender: false }) })},${(+at).toFixed(3)});`;
  const glass = AC_PALETTES[ac.palette].glass;
  const acLangFam = Number(props.lang) === 2 ? "font-family:'Noto Sans CJK KR','Apple SD Gothic Neo',sans-serif;" : Number(props.lang) === 3 ? "font-family:'Noto Sans CJK JP','Hiragino Sans',sans-serif;" : '';
  let css = `${R}{${acLangFam}--acc:${tk.acc};--bg:${tk.bgA};--fg:${tk.fg};--rad:${(ac.radius / 5.4).toFixed(2)}cqmin;position:absolute;inset:0;container-type:size;pointer-events:none;display:flex;justify-content:${J};align-items:${A};padding:${ac.margin}cqh ${ac.margin}cqw;box-sizing:border-box;font-family:${tk.font};color:var(--fg);opacity:${opacity};overflow:hidden}
${q('*')}{box-sizing:border-box}
${R}{font-feature-settings:'palt' 1,'kern' 1;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;line-break:strict;word-break:normal;overflow-wrap:break-word;hanging-punctuation:allow-end}
${q('.tt,.st,.lb,.txt,.ds,.ch,.pt,.cp,.sub,.lb2,.hd,figcaption,.sum span,p')}{text-wrap:balance}
${q('.vv,.no,.ix,.yr,.chip,.tag,.rec,.res,.kk,.mast,.dl,.nb')}{white-space:nowrap}
${q('.acc,.cardish')}{background:var(--bg);color:var(--fg);border:${ac.border}px solid ${rgba(tk.acc, glass ? 0.55 : 0.45)};border-radius:var(--rad);box-shadow:0 ${(ac.shadow / 40).toFixed(2)}cqmin ${(ac.shadow / 12).toFixed(2)}cqmin ${rgba('#000000', ac.shadow / 160)};backdrop-filter:blur(${ac.frost}px) saturate(1.2);-webkit-backdrop-filter:blur(${ac.frost}px) saturate(1.2)}
${q('.acc')}{width:min(${ac.width}%,${ac.width >= 99 ? 100 : 160}cqmin);padding:5cqmin 5.4cqmin;font-weight:${ac.weight};line-height:1.22;position:relative;overflow:hidden}@container (max-aspect-ratio: 3/4){${q('.acc')}{width:min(${Math.min(96, ac.width + 6)}%,${ac.width >= 99 ? 100 : 160}cqmin)}}
${q('.acc.bare')}{background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;overflow:visible}
${q('.tt')}{font-size:${(7.4 * ac.titleScale).toFixed(2)}cqmin;font-weight:${ac.weight};letter-spacing:-.01em;line-height:1.12;margin:0 0 1.1cqmin}
${q('.st')}{font-size:${(3.6 * ac.subScale).toFixed(2)}cqmin;font-weight:600;opacity:.7;margin:0 0 3cqmin}
${q('.vv')}{font-variant-numeric:tabular-nums;font-size:${(5.4 * ac.valueScale).toFixed(2)}cqmin;font-weight:${Math.min(900, ac.weight + 50)};white-space:nowrap}
${q('.lb')}{font-size:${(4.2 * ac.subScale).toFixed(2)}cqmin;font-weight:${Math.max(500, ac.weight - 150)}}`;
  const skinEd = ['editorial', 'scrap', 'doodle'].includes(ac.skin) && !['ac-hook-countdown', 'ac-hook-year-pill', 'ac-ui-viewfinder-hud', 'ac-ui-search-type', 'ac-ui-spotlight-callout', 'ac-person-role-tags', 'ac-grade-quad-compare', 'ac-chart-stat-pop', 'ac-doc-prompt-anatomy', 'ac-story-hook-reveal'].includes(id);
  if (skinEd) { const ink0 = paperKit(q, ac, tk).ink; tk.fg = ink0; tk.bg = tk.card || '#ffffff'; tk.bgA = tk.bg; }
  if (skinEd) {
    const pk = paperKit(q, ac, tk);
    // 編輯紙卡：白卡深字、主色偏移影、類別小標用主色、標題下主色短橫；保留各組件自己嘅版面。
    css += `${R}{--fg:${pk.ink};--bg:${pk.card};color:${pk.ink}}${q('.acc')}{background:${pk.card};color:${pk.ink};border:.28cqmin solid ${pk.ink};border-radius:var(--rad);box-shadow:1cqmin 1cqmin 0 ${pk.acc};backdrop-filter:none;-webkit-backdrop-filter:none}${q('.tt')}{color:${pk.ink};letter-spacing:-.02em}${q('.tt::after')}{content:'';display:block;width:7cqmin;height:.7cqmin;margin-top:1.4cqmin;border-radius:99px;background:${pk.acc}}${q('.st')}{color:${pk.ink};opacity:.55}${q('.cardish')}{background:${pk.card};color:${pk.ink};border:.25cqmin solid ${pk.ink};border-radius:var(--rad);box-shadow:.6cqmin .6cqmin 0 ${pk.acc};backdrop-filter:none}`;
  }
  const head = (cls = '') => `${f.title ? `<div class="tt ${cls}">${esc(f.title)}</div>` : ''}${f.subtitle ? `<div class="st">${esc(f.subtitle)}</div>` : ''}`;
  let body = '', motion = fx(q('.acc'), { opacity: 0, yPercent: 6, scale: 0.94 }, { opacity: 1, yPercent: 0, scale: 1 }, 0);
  motion += f.title ? fx(q('.tt'), { opacity: 0, y: 14 }, { opacity: 1, y: 0 }, 0.12) : '';
  const rows = ac.rows;

  if (id === 'ac-chart-rank-bars') {
    const sorted = rows.map((r, i) => ({ ...r, i, p: parseNumber(r.value) })).sort((a, b) => b.p.n - a.p.n);
    const max = Math.max(1, ...sorted.map((r) => r.p.n));
    body = head() + `<div class="list">${sorted.map((r, k) => `<div class="r r${k}"><b class="n">${String(k + 1).padStart(2, '0')}</b><span class="lb">${esc(r.label)}</span><span class="vv" id="${sc}-v${k}">${esc(fmt(r.p, 0))}${f.unit ? '' : ''}</span><i class="tr"><i class="bar" style="width:${(r.p.n / max * 100).toFixed(1)}%"></i></i></div>`).join('')}</div>`;
    css += `${q('.list')}{display:grid;gap:2.3cqmin}${q('.r')}{display:grid;grid-template-columns:8cqmin 1fr auto;column-gap:2cqmin;row-gap:1cqmin;align-items:center}${q('.n')}{grid-row:span 2;font:800 ${(3.4 * ac.valueScale).toFixed(2)}cqmin/1 ${AC_FONTS.mono[1]};opacity:.65}${q('.r0 .n')}{color:var(--acc);opacity:1}${q('.tr')}{grid-column:2/4;height:2.2cqmin;border-radius:99px;background:${rgba(tk.fg, 0.1)};overflow:hidden;display:block}${q('.bar')}{display:block;height:100%;border-radius:inherit;background:${rgba(tk.acc, 0.55)};transform-origin:left}${q('.r0 .bar')}{background:var(--acc)}${q('.r0 .vv')}{color:var(--acc)}`;
    sorted.forEach((r, k) => {
      const at = T(sorted.length - 1 - k);
      motion += fx(q(`.r${k}`), { opacity: 0, y: 26 }, { opacity: 1, y: 0 }, at, 0.45) + fx(q(`.r${k} .bar`), { scaleX: 0 }, { scaleX: 1 }, at + 0.1, 0.9, 'power2.out') + counter(`#${sc}-v${k}`, { ...r.p, suffix: r.p.suffix + (f.unit ? ' ' + f.unit : '') }, 0, at + 0.1, 0.9);
    });
    motion += fx(q('.r0'), { scale: 1 }, { scale: 1.04 }, T(sorted.length - 1) + 1.05, 0.28, 'back.out(3)');
  } else if (id === 'ac-chart-kpi-counter') {
    const ps = rows.map((r) => parseNumber(r.value));
    body = head() + `<div class="grid">${rows.map((r, i) => `<div class="k k${i}"><span class="lb">${esc(r.label)}</span><span class="vv" id="${sc}-v${i}">${esc(fmt(ps[i], 0))}</span><i class="ul"></i></div>`).join('')}</div>`;
    css += `${q('.grid')}{display:grid;grid-template-columns:repeat(auto-fit,minmax(40cqmin,1fr));gap:2.6cqmin}${R}.dock-left .grid,${R}.dock-right .grid{grid-template-columns:1fr}@container (min-aspect-ratio: 4/3){${q('.grid')}{grid-template-columns:repeat(${Math.min(rows.length, 4)},minmax(0,1fr))}${q('.k .vv')}{font-size:${(7.6 * ac.valueScale).toFixed(2)}cqmin}}${q('.k')}{display:flex;flex-direction:column;gap:1cqmin;padding:2.6cqmin 2.8cqmin;border-radius:calc(var(--rad)*.7);background:${rgba(tk.fg, 0.06)}}${q('.k .lb')}{opacity:.75}${q('.k .vv')}{font-size:${(9.5 * ac.valueScale).toFixed(2)}cqmin;color:var(--acc);line-height:1.05}${q('.ul')}{display:block;height:.7cqmin;border-radius:99px;background:var(--acc);transform-origin:left;width:46%}`;
    rows.forEach((r, i) => { const at = T(i); motion += fx(q(`.k${i}`), { opacity: 0, y: 22, scale: 0.92 }, { opacity: 1, y: 0, scale: 1 }, at, 0.42) + fx(q(`.k${i} .ul`), { scaleX: 0 }, { scaleX: 1 }, at + 0.15, 1.3, 'power2.out') + counter(`#${sc}-v${i}`, ps[i], 0, at + 0.1, 1.4); });
  } else if (id === 'ac-chart-donut-share') {
    const ps = rows.map((r) => parseNumber(r.value)), total = Math.max(1e-6, ps.reduce((s, p) => s + Math.max(0, p.n), 0)), Cc = 238.76;
    let acc0 = 0;
    const segs = ps.map((p, i) => { const len = Math.max(0, p.n) / total * Cc, s = { len, off: acc0, color: i === 0 ? tk.acc : `color-mix(in srgb, ${tk.acc} ${Math.max(14, 78 - i * 20)}%, ${tk.fg})` }; acc0 += len; return s; });
    const top = ps.reduce((b, p, i) => (p.n > ps[b].n ? i : b), 0);
    body = head() + `<div class="dn"><div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" class="bgc"/>${segs.map((s, i) => `<circle cx="50" cy="50" r="38" class="sg sg${i}" style="stroke:${s.color}" stroke-dasharray="0 ${Cc}" stroke-dashoffset="${(-s.off).toFixed(2)}"/>`).join('')}</svg><div class="ctr"><span class="vv" id="${sc}-c">0%</span><span class="lb">${esc(f.centerLabel || rows[top]?.label || '')}</span></div></div><div class="lg">${rows.map((r, i) => `<div class="li li${i}"><i style="background:${segs[i].color}"></i><span class="lb">${esc(r.label)}</span><b class="vv">${esc(r.value)}${/%/.test(r.value) ? '' : '%'}</b></div>`).join('')}</div></div>`;
    css += `${q('.dn')}{display:flex;flex-wrap:wrap;gap:4cqmin;align-items:center;justify-content:center}${q('.ring')}{position:relative;width:44cqmin;aspect-ratio:1}${q('svg')}{width:100%;height:100%;transform:rotate(-90deg)}${q('circle')}{fill:none;stroke-width:13}${q('.bgc')}{stroke:${rgba(tk.fg, 0.1)}}${q('.ctr')}{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}${q('.ctr .vv')}{font-size:${(8.5 * ac.valueScale).toFixed(2)}cqmin;color:var(--acc);line-height:1}${q('.ctr .lb')}{font-size:${(2.8 * ac.subScale).toFixed(2)}cqmin;opacity:.75;max-width:30cqmin}${q('.lg')}{display:grid;gap:1.6cqmin;min-width:38cqmin}${q('.li')}{display:grid;grid-template-columns:2.6cqmin 1fr auto;gap:1.8cqmin;align-items:center}${q('.li i')}{width:2.6cqmin;height:2.6cqmin;border-radius:.7cqmin}${q('.li .vv')}{font-size:${(3.6 * ac.valueScale).toFixed(2)}cqmin}`;
    segs.forEach((s, i) => { const at = T(i); motion += `tl.fromTo(${JSON.stringify(q('.sg' + i))},{attr:{'stroke-dasharray':'0 ${Cc}'}},{attr:{'stroke-dasharray':'${s.len.toFixed(2)} ${Cc}'},duration:0.7,ease:'power2.inOut'},${at.toFixed(3)});` + fx(q(`.li${i}`), { opacity: 0, x: -16 }, { opacity: 1, x: 0 }, at, 0.4); });
    motion += counter(`#${sc}-c`, { ...ps[top], prefix: '', suffix: '%', dec: 0, comma: false, n: Math.round(ps[top].n / total * 100) }, 0, T(0), Math.max(0.8, T(segs.length - 1) - T(0) + 0.7));
  } else if (id === 'ac-chart-bar-line') {
    const ps = rows.map((r) => parseNumber(r.value)), max = Math.max(1, ...ps.map((p) => p.n)) * 1.18, n = rows.length, w = 100 / n;
    const peak = ps.reduce((b, p, i) => (p.n > ps[b].n ? i : b), 0);
    const pt = (i) => [(i + 0.5) * w, 100 - ps[i].n / max * 100];
    const linePts = rows.map((_, i) => pt(i).map((v) => v.toFixed(2)).join(',')).join(' ');
    const [px, py] = pt(peak);
    body = head() + `<div class="plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${[25, 50, 75].map((y) => `<line x1="0" x2="100" y1="${y}" y2="${y}" class="gd"/>`).join('')}${rows.map((_, i) => { const h = ps[i].n / max * 100; return `<rect class="b b${i}" x="${(i * w + w * 0.2).toFixed(2)}" y="${(100 - h).toFixed(2)}" width="${(w * 0.6).toFixed(2)}" height="${h.toFixed(2)}" rx="1"/>`; }).join('')}<polyline class="ln" points="${linePts}" pathLength="100"/></svg>${rows.map((_, i) => { const [x, y] = pt(i); return `<i class="dt dt${i}${i === peak ? ' pk' : ''}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%"></i>`; }).join('')}<div class="co" style="left:${px.toFixed(2)}%;top:${py.toFixed(2)}%"><b class="vv">${esc(rows[peak].value)}</b><span>${esc(f.peakLabel || '')}</span></div></div><div class="xl" style="grid-template-columns:repeat(${n},1fr)">${rows.map((r) => `<span>${esc(r.label)}</span>`).join('')}</div>`;
    css += `${q('.plot')}{position:relative;height:40cqmin;margin:12cqmin 2cqmin 0}${q('svg')}{position:absolute;inset:0;width:100%;height:100%;overflow:visible}${q('.gd')}{stroke:${rgba(tk.fg, 0.12)};stroke-width:1;vector-effect:non-scaling-stroke}${q('.b')}{fill:${rgba(tk.acc, 0.35)}}${q('.b' + peak)}{fill:${rgba(tk.acc, 0.75)}}${q('.ln')}{fill:none;stroke:var(--acc);stroke-width:3.2;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke;stroke-dasharray:100;stroke-dashoffset:100}${q('.dt')}{position:absolute;width:2.4cqmin;height:2.4cqmin;margin:-1.2cqmin 0 0 -1.2cqmin;border-radius:50%;background:var(--fg);border:.6cqmin solid var(--acc)}${q('.dt.pk')}{width:3.6cqmin;height:3.6cqmin;margin:-1.8cqmin 0 0 -1.8cqmin;background:var(--acc);box-shadow:0 0 0 1.4cqmin ${rgba(tk.acc, 0.25)}}${q('.co')}{position:absolute;transform:translate(-50%,calc(-100% - 3.4cqmin));background:var(--acc);color:${tk.bg};padding:1cqmin 2.2cqmin;border-radius:1.4cqmin;white-space:nowrap;display:flex;gap:1.4cqmin;align-items:baseline;font-size:${(3 * ac.subScale).toFixed(2)}cqmin;font-weight:700}${q('.co .vv')}{font-size:${(4.4 * ac.valueScale).toFixed(2)}cqmin}${q('.xl')}{display:grid;margin-top:1.6cqmin;text-align:center;font-size:${(2.9 * ac.subScale).toFixed(2)}cqmin;opacity:.72}`;
    rows.forEach((_, i) => { const at = T(i); motion += `tl.fromTo(${JSON.stringify(q('.b' + i))},{scaleY:0},{scaleY:1,transformOrigin:'50% 100%',duration:0.55,ease:'${ease}'},${at.toFixed(3)});` + fx(q(`.dt${i}`), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1 }, at + 0.35, 0.3, 'back.out(2.4)'); });
    const lineStart = T(0) + 0.35, lineEnd = T(n - 1) + 0.35;
    motion += `tl.fromTo(${JSON.stringify(q('.ln'))},{strokeDashoffset:100},{strokeDashoffset:0,duration:${Math.max(0.4, lineEnd - lineStart).toFixed(3)},ease:'none'},${lineStart.toFixed(3)});`;
    motion += fx(q('.co'), { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1 }, Math.max(T(peak) + 0.65, lineEnd), 0.45, 'back.out(2.2)');
  } else if (id === 'ac-chart-compare-bars') {
    const data = rows.map((r) => ({ r, a: parseNumber(r.value), b: parseNumber(r.value2) }));
    const lifts = data.filter((d) => d.a.n > 0).map((d) => (d.b.n - d.a.n) / d.a.n * 100);
    const roi = lifts.length ? Math.round(lifts.reduce((s, x) => s + x, 0) / lifts.length) : 0;
    body = head() + `<div class="lgd"><span><i class="gb"></i>${esc(f.beforeLabel)}</span><span><i class="ab"></i>${esc(f.afterLabel)}</span></div><div class="list">${data.map((d, i) => { const mx = Math.max(1e-6, d.a.n, d.b.n); return `<div class="r r${i}"><span class="lb">${esc(d.r.label)}</span><div class="pair"><i class="br before" style="width:${(d.a.n / mx * 100).toFixed(1)}%"></i><span class="vv sm" id="${sc}-a${i}">${esc(fmt(d.a, 0))}</span><i class="br after" style="width:${(d.b.n / mx * 100).toFixed(1)}%"></i><span class="vv" id="${sc}-b${i}">${esc(fmt(d.b, 0))}</span></div></div>`; }).join('')}</div><div class="roi"><b class="vv" id="${sc}-roi">+0%</b><span>${esc(f.roiLabel)}</span></div>`;
    css += `${q('.lgd')}{display:flex;gap:3cqmin;font-size:${(2.8 * ac.subScale).toFixed(2)}cqmin;opacity:.8;margin-bottom:2.4cqmin}${q('.lgd i')}{display:inline-block;width:2.4cqmin;height:2.4cqmin;border-radius:.6cqmin;margin-right:1cqmin;vertical-align:-.3cqmin}${q('.gb,.before')}{background:${rgba(tk.fg, 0.28)}}${q('.ab,.after')}{background:var(--acc)}${q('.list')}{display:grid;gap:3cqmin}${q('.pair')}{display:grid;grid-template-columns:1fr auto;gap:.9cqmin 2cqmin;align-items:center;margin-top:1.2cqmin}${q('.br')}{display:block;height:3cqmin;border-radius:.8cqmin;transform-origin:left}${q('.vv.sm')}{font-size:${(3.2 * ac.valueScale).toFixed(2)}cqmin;opacity:.7}${q('.after+.vv')}{color:var(--acc)}${q('.roi')}{position:absolute;right:3.4cqmin;top:3.4cqmin;display:flex;flex-direction:column;align-items:center;justify-content:center;width:22cqmin;height:22cqmin;border-radius:50%;background:var(--acc);color:${tk.bg};transform:rotate(-10deg);text-align:center;font-size:${(2.6 * ac.subScale).toFixed(2)}cqmin;font-weight:700;line-height:1.1}${q('.roi .vv')}{font-size:${(Math.min(6, 21 / Math.max(3, String(roi).length + 2)) * ac.valueScale).toFixed(2)}cqmin;letter-spacing:-.04em}${q('.tt')}{padding-right:22cqmin}@container (min-aspect-ratio: 4/3){${q('.list')}{grid-template-columns:repeat(${Math.min(data.length, 3)},1fr);gap:4cqmin}}`;
    data.forEach((d, i) => { const at = T(i); motion += fx(q(`.r${i}`), { opacity: 0, y: 18 }, { opacity: 1, y: 0 }, at, 0.35) + fx(q(`.r${i} .before`), { scaleX: 0 }, { scaleX: 1 }, at + 0.05, 0.5, 'power2.out') + counter(`#${sc}-a${i}`, d.a, 0, at + 0.05, 0.5) + fx(q(`.r${i} .after`), { scaleX: 0 }, { scaleX: 1 }, at + 0.35, 0.75, ease) + counter(`#${sc}-b${i}`, d.b, 0, at + 0.35, 0.75); });
    const rAt = T(data.length - 1) + 1.1;
    motion += fx(q('.roi'), { scale: 2.2, opacity: 0, rotation: -30 }, { scale: 1, opacity: 1, rotation: -10 }, rAt, 0.4, 'back.out(1.6)') + counter(`#${sc}-roi`, { prefix: roi >= 0 ? '+' : '', n: roi, dec: 0, suffix: '%', comma: false, ok: true }, 0, rAt, 0.8);
  } else if (id === 'ac-doc-news-strike') {
    body = `<div class="paper"><div class="mast">${esc(f.subtitle)}</div><div class="tt">${esc(f.title)}</div><i class="rule"></i>${rows.map((r, i) => `<p class="ln ln${i}">${r.value && r.value !== 'none' ? `<span class="mk mk-${esc(r.value)}"><i></i>${esc(r.label)}</span>` : esc(r.label)}</p>`).join('')}</div>`;
    css += `${q('.acc')}{background:none;border:0;box-shadow:none;backdrop-filter:none;padding:0;overflow:visible}${q('.paper')}{background:var(--bg);color:var(--fg);padding:5cqmin 5.4cqmin;border-radius:calc(var(--rad)*.25);box-shadow:0 2cqmin 6cqmin ${rgba('#000000', ac.shadow / 130)};transform:rotate(-3.5deg);background-image:repeating-linear-gradient(0deg,transparent 0 3.2cqmin,${rgba(tk.fg, 0.04)} 3.2cqmin 3.3cqmin)}${q('.mast')}{font:700 ${(2.5 * ac.subScale).toFixed(2)}cqmin/1.2 ${AC_FONTS.sans[1]};letter-spacing:.16em;text-transform:uppercase;opacity:.65;margin-bottom:1.6cqmin}${q('.tt')}{font-size:${(6.6 * ac.titleScale).toFixed(2)}cqmin}${q('.rule')}{display:block;height:.4cqmin;background:var(--fg);opacity:.75;margin:2cqmin 0 2.6cqmin}${q('.ln')}{margin:0 0 1.6cqmin;font-size:${(3.9 * ac.valueScale).toFixed(2)}cqmin;font-weight:${Math.max(400, ac.weight - 300)};line-height:1.45}${q('.mk')}{position:relative;z-index:0;white-space:normal}${q('.mk i')}{position:absolute;z-index:-1;transform-origin:left;display:block}${q('.mk-highlight i')}{left:-.15em;right:-.15em;top:.18em;bottom:.02em;background:${rgba(tk.acc, 0.38)};border-radius:.12em}${q('.mk-underline i')}{left:0;right:0;bottom:-.06em;height:.13em;background:var(--acc);border-radius:99px}${q('.mk-strike i')}{left:-.05em;right:-.05em;top:52%;height:.11em;background:var(--acc);z-index:1}${q('.mk-strike')}{opacity:.9}${q('.mk-circle i')}{inset:-.3em -.4em;border:.14em solid var(--acc);border-radius:50%;transform:rotate(-2deg)}`;
    motion = fx(q('.paper'), { opacity: 0, scale: 1.35, rotation: -11, yPercent: 8 }, { opacity: 1, scale: 1, rotation: -3.5, yPercent: 0 }, 0, Math.max(0.5, inDur + 0.2), ease) + `tl.fromTo(${JSON.stringify(q('.paper'))},{scale:1},{scale:1.07,duration:${Math.max(0.5, dur - inDur - 0.3).toFixed(3)},ease:'none'},${(inDur + 0.2).toFixed(3)});`;
    rows.forEach((r, i) => { const at = T(i); motion += fx(q(`.ln${i}`), { opacity: 0.25 }, { opacity: 1 }, Math.max(0, at - 0.5), 0.3, 'none'); if (r.value && r.value !== 'none') motion += r.value === 'circle' ? fx(q(`.ln${i} .mk i`), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }, at, 0.55, 'power1.inOut') : fx(q(`.ln${i} .mk i`), { scaleX: 0 }, { scaleX: 1 }, at, 0.55, 'power2.inOut'); });
  } else if (id === 'ac-doc-versus') {
    const win = f.winner === 'left' ? 'L' : f.winner === 'right' ? 'R' : '';
    body = head() + `<div class="vs"><div class="col cL${win === 'L' ? ' win' : ''}"><div class="ch">${esc(f.leftTitle)}</div>${rows.map((r, i) => `<div class="pt pL${i}">${esc(r.label)}</div>`).join('')}</div><b class="badge">VS</b><div class="col cR${win === 'R' ? ' win' : ''}"><div class="ch">${esc(f.rightTitle)}</div>${rows.map((r, i) => `<div class="pt pR${i}">${esc(r.value)}</div>`).join('')}</div></div>`;
    css += `${q('.vs')}{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:6cqmin}${q('.col')}{display:grid;gap:1.8cqmin;align-content:start;padding:2.6cqmin;border-radius:calc(var(--rad)*.7);background:${rgba(tk.fg, 0.05)};border:.4cqmin solid transparent}${q('.ch')}{font-size:${(4.2 * ac.subScale).toFixed(2)}cqmin;font-weight:${ac.weight};padding-bottom:1.4cqmin;border-bottom:.3cqmin solid ${rgba(tk.fg, 0.2)}}${q('.cR .ch')}{color:var(--acc)}${q('.pt')}{font-size:${(3.4 * ac.valueScale).toFixed(2)}cqmin;font-weight:${Math.max(500, ac.weight - 200)};line-height:1.3}${q('.badge')}{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:9cqmin;height:9cqmin;border-radius:50%;display:grid;place-items:center;background:var(--acc);color:${tk.bg};font:900 3.4cqmin/1 ${AC_FONTS.sans[1]};z-index:2}${q('.col.win')}{border-color:var(--acc);background:${rgba(tk.acc, 0.14)}}${q('.col.win .ch::after')}{content:' ✓';color:var(--acc)}`;
    motion += fx(q('.cL'), { opacity: 0, xPercent: -14 }, { opacity: 1, xPercent: 0 }, 0.2) + fx(q('.cR'), { opacity: 0, xPercent: 14 }, { opacity: 1, xPercent: 0 }, 0.2) + fx(q('.badge'), { scale: 0, rotation: -90 }, { scale: 1, rotation: 0 }, 0.45, 0.45, 'back.out(2.2)');
    rows.forEach((_, i) => { const at = T(i); motion += fx(q(`.pL${i}`), { opacity: 0, x: -22 }, { opacity: 1, x: 0 }, at, 0.35) + fx(q(`.pR${i}`), { opacity: 0, x: 22 }, { opacity: 1, x: 0 }, at + 0.25, 0.35); });
    if (win) motion += `tl.set(${JSON.stringify(q('.win'))},{borderColor:'transparent',backgroundColor:'${rgba(tk.fg, 0.05)}'},0);` + fx(q('.win'), { borderColor: 'rgba(0,0,0,0)', backgroundColor: rgba(tk.fg, 0.05) }, { borderColor: tk.acc, backgroundColor: rgba(tk.acc, 0.14) }, T(rows.length - 1) + 0.8, 0.4, 'power1.out');
  } else if (id === 'ac-doc-timeline') {
    body = head() + `<div class="tl"><i class="rail"><i class="fill"></i></i>${rows.map((r, i) => `<div class="stp s${i}"><b class="nd"><span class="no">${i + 1}</span><span class="ok">✓</span></b><div class="tx"><div class="lb">${esc(r.label)}</div>${r.value ? `<div class="ds">${esc(r.value)}</div>` : ''}</div></div>`).join('')}</div>`;
    css += `${q('.tl')}{position:relative;display:grid;gap:3.2cqmin;padding-left:0}${q('.rail')}{position:absolute;left:3.5cqmin;top:3.5cqmin;bottom:3.5cqmin;width:.7cqmin;background:${rgba(tk.fg, 0.14)};border-radius:99px;display:block}${q('.fill')}{position:absolute;inset:0;background:var(--acc);border-radius:inherit;transform-origin:top;display:block}${q('.stp')}{position:relative;display:grid;grid-template-columns:7cqmin 1fr;gap:2.6cqmin;align-items:center}${q('.nd')}{position:relative;width:7cqmin;height:7cqmin;border-radius:50%;display:grid;place-items:center;background:${tk.bg};border:.5cqmin solid ${rgba(tk.fg, 0.3)};font:800 3.2cqmin/1 ${AC_FONTS.mono[1]};z-index:1}${q('.nd span')}{grid-area:1/1}${q('.ok')}{color:${tk.bg};opacity:0}${q('.stp .lb')}{font-size:${(4 * ac.valueScale).toFixed(2)}cqmin;font-weight:${ac.weight}}${q('.ds')}{font-size:${(2.9 * ac.subScale).toFixed(2)}cqmin;opacity:.7;font-weight:500;margin-top:.5cqmin}
@container (min-aspect-ratio: 4/3){${q('.tl')}{grid-template-columns:repeat(${rows.length},1fr);gap:2.4cqmin}${q('.rail')}{left:3.5cqmin;right:3.5cqmin;top:3.15cqmin;bottom:auto;width:auto;height:.7cqmin}${q('.fill')}{transform-origin:left}${q('.stp')}{grid-template-columns:1fr;align-items:start}}`;
    const first = T(0), last = T(rows.length - 1);
    motion += `tl.fromTo(${JSON.stringify(q('.fill'))},{scaleY:0,scaleX:0},{scaleY:1,scaleX:1,duration:${Math.max(0.4, last - first + 0.2).toFixed(3)},ease:'none'},${first.toFixed(3)});`;
    rows.forEach((_, i) => { const at = T(i); motion += fx(q(`.s${i} .tx`), { opacity: 0, x: 18 }, { opacity: 1, x: 0 }, Math.max(0, at - 0.25), 0.4) + fx(q(`.s${i} .nd`), { scale: 0.6, backgroundColor: tk.bg, borderColor: rgba(tk.fg, 0.3) }, { scale: 1, backgroundColor: tk.acc, borderColor: tk.acc }, at, 0.35, 'back.out(2.4)') + fx(q(`.s${i} .no`), { opacity: 1 }, { opacity: 0 }, at + 0.1, 0.15, 'none') + fx(q(`.s${i} .ok`), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }, at + 0.12, 0.3, 'back.out(3)'); });
  } else if (id === 'ac-doc-evidence') {
    const isCjkEv = /[\u4e00-\u9fff]/.test(`${f.title || ''}${rows[0]?.label || ''}`);
    body = head() + `<div class="cards">${rows.map((r, i) => `<div class="ev e${i}"><b class="ix">${String(i + 1).padStart(2, '0')}</b><div class="lb">${esc(r.label)}</div>${r.value ? `<div class="src"><span>${isCjkEv ? '來源' : 'Source'}</span>${esc(r.value)}</div>` : ''}</div>`).join('')}</div>${f.summary ? `<div class="sum"><i></i><span>${esc(f.summary)}</span></div>` : ''}`;
    css += `${q('.cards')}{display:grid;gap:2.2cqmin}@container (min-aspect-ratio: 4/3){${q('.cards')}{grid-template-columns:repeat(${Math.min(rows.length, 3)},1fr)}}${q('.ev')}{position:relative;padding:2.6cqmin 3cqmin;border-radius:calc(var(--rad)*.6);background:${rgba(tk.fg, 0.07)};border-left:1cqmin solid var(--acc)}${q('.ix')}{font:800 ${(3 * ac.valueScale).toFixed(2)}cqmin/1 ${AC_FONTS.mono[1]};color:var(--acc)}${q('.ev .lb')}{font-size:${(3.9 * ac.valueScale).toFixed(2)}cqmin;font-weight:${ac.weight};margin:1cqmin 0}${q('.src')}{font-size:${(2.6 * ac.subScale).toFixed(2)}cqmin;opacity:.75;font-weight:500}${q('.src span')}{display:inline-block;padding:.2cqmin 1.2cqmin;margin-right:1.2cqmin;border-radius:99px;border:.25cqmin solid currentColor;font-weight:700}${q('.sum')}{position:relative;margin-top:3cqmin;padding:2.4cqmin 3cqmin;border-radius:calc(var(--rad)*.6);overflow:hidden;font-size:${(3.8 * ac.valueScale).toFixed(2)}cqmin;font-weight:${ac.weight};color:${tk.bg}}${q('.sum i')}{position:absolute;inset:0;background:var(--acc);transform-origin:left;display:block}${q('.sum span')}{position:relative}`;
    rows.forEach((_, i) => { motion += fx(q(`.e${i}`), { opacity: 0, x: i % 2 ? 40 : -40, rotation: i % 2 ? 4 : -4 }, { opacity: 1, x: 0, rotation: 0 }, T(i), 0.5, ease); });
    if (f.summary) { const sAt = T(rows.length - 1) + 1; motion += fx(q('.sum i'), { scaleX: 0 }, { scaleX: 1 }, sAt, 0.5, 'power2.inOut') + fx(q('.sum span'), { opacity: 0, y: 10 }, { opacity: 1, y: 0 }, sAt + 0.3, 0.4); }
  } else if (id === 'ac-ui-notify-stack') {
    const order = rows.map((r, i) => ({ r, i })).reverse();
    body = `<div class="stk">${order.map(({ r, i }) => `<div class="nw n${i}"><div class="cardish nt"><b class="ic">${esc(Array.from(r.label || '?')[0].toUpperCase())}</b><div class="mx"><div class="hd"><span>${esc(r.label)}</span><em>${esc(f.timeLabel)}</em></div><div class="lb">${esc(r.value)}</div></div></div></div>`).join('')}</div>`;
    css += `${q('.acc')}{background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;overflow:visible}${q('.stk')}{display:flex;flex-direction:column}${q('.nw')}{overflow:hidden;height:0}${q('.nt')}{display:grid;grid-template-columns:8cqmin 1fr;gap:2.2cqmin;align-items:center;padding:2.2cqmin 2.6cqmin;margin-bottom:1.6cqmin}${q('.ic')}{width:8cqmin;height:8cqmin;border-radius:2cqmin;display:grid;place-items:center;background:var(--acc);color:#fff;font:800 3.8cqmin/1 ${AC_FONTS.sans[1]}}${q('.hd')}{display:flex;justify-content:space-between;gap:2cqmin;font-size:${(2.7 * ac.subScale).toFixed(2)}cqmin;font-weight:700;opacity:.8}${q('.hd em')}{font-style:normal;font-weight:500;opacity:.8}${q('.nt .lb')}{font-size:${(3.5 * ac.valueScale).toFixed(2)}cqmin;font-weight:${Math.max(500, ac.weight - 150)};margin-top:.4cqmin}`;
    motion = '';
    rows.forEach((_, i) => { const at = T(i); motion += `tl.fromTo(${JSON.stringify(q('.n' + i))},{height:0},{height:'auto',duration:0.42,ease:'${ease}'},${at.toFixed(3)});` + fx(q(`.n${i} .nt`), { yPercent: -70, opacity: 0, scale: 0.96 }, { yPercent: 0, opacity: 1, scale: 1 }, at, 0.45, ease); });
  } else if (id === 'ac-ui-chat-thread') {
    body = `${f.title ? `<div class="bar"><i></i><span>${esc(f.title)}</span></div>` : ''}<div class="msgs">${rows.map((r, i) => { const ai = /^(ai|bot|助手|assistant)/i.test(r.label); return `${ai ? `<div class="ty y${i}"><div class="bb ai dots"><i></i><i></i><i></i></div></div>` : ''}<div class="mw m${i}"><div class="bb ${ai ? 'ai' : 'me'}"><span class="who">${esc(r.label)}</span>${esc(r.value)}</div></div>`; }).join('')}</div>`;
    css += `${q('.acc')}{padding:0;display:flex;flex-direction:column;min-height:min(44cqh,80cqmin)}${q('.bar')}{display:flex;align-items:center;gap:1.6cqmin;padding:2.4cqmin 3.4cqmin;border-bottom:.25cqmin solid ${rgba(tk.fg, 0.12)};font-size:${(3.2 * ac.subScale).toFixed(2)}cqmin;font-weight:700}${q('.bar i')}{width:2cqmin;height:2cqmin;border-radius:50%;background:var(--acc);box-shadow:0 0 0 .8cqmin ${rgba(tk.acc, 0.25)}}${q('.msgs')}{flex:1;display:flex;flex-direction:column;justify-content:flex-end;padding:2.4cqmin 3cqmin;overflow:hidden}${q('.mw,.ty')}{overflow:hidden;height:0;display:flex}${q('.bb')}{max-width:82%;margin:1cqmin 0;padding:2cqmin 2.8cqmin;border-radius:3cqmin;font-size:${(3.5 * ac.valueScale).toFixed(2)}cqmin;font-weight:${Math.max(500, ac.weight - 200)};line-height:1.35}${q('.who')}{display:block;font-size:.66em;font-weight:800;opacity:.65;margin-bottom:.5cqmin}${q('.me')}{margin-left:auto;background:var(--acc);color:#fff;border-bottom-right-radius:.8cqmin}${q('.who')}{color:inherit}${q('.ai')}{background:${rgba(tk.fg, 0.1)};border-bottom-left-radius:.8cqmin}${q('.dots')}{display:flex;gap:1cqmin;padding:2.4cqmin 3cqmin}${q('.dots i')}{width:1.6cqmin;height:1.6cqmin;border-radius:50%;background:currentColor;opacity:.45}`;
    motion += `tl.fromTo(${JSON.stringify(q('.acc'))},{scale:0.97},{scale:1.08,duration:${Math.max(0.5, dur - 0.2).toFixed(3)},ease:'none'},0.2);`;
    rows.forEach((r, i) => {
      const at = T(i), ai = /^(ai|bot|助手|assistant)/i.test(r.label);
      if (ai) { const ts = Math.max(0.1, at - 0.75); motion += `tl.fromTo(${JSON.stringify(q('.y' + i))},{height:0},{height:'auto',duration:0.25,ease:'power2.out'},${ts.toFixed(3)});` + `tl.fromTo(${JSON.stringify(q('.y' + i + ' .dots i'))},{opacity:0.25},{opacity:0.9,duration:0.22,stagger:0.12,repeat:1,yoyo:true,ease:'sine.inOut'},${(ts + 0.1).toFixed(3)});` + `tl.to(${JSON.stringify(q('.y' + i))},{height:0,duration:0.18,ease:'power2.in'},${(at - 0.05).toFixed(3)});`; }
      motion += `tl.fromTo(${JSON.stringify(q('.m' + i))},{height:0},{height:'auto',duration:0.38,ease:'${ease}'},${at.toFixed(3)});` + fx(q(`.m${i} .bb`), { opacity: 0, y: 16, scale: 0.9 }, { opacity: 1, y: 0, scale: 1 }, at, 0.4, 'back.out(1.6)');
    });
  } else if (id === 'ac-ui-spotlight-callout') {
    const dim = num(f.dim, 0, 95, 62) / 100;
    const reg = rows.map((r) => { const v = String(r.value).split(/[,\s]+/).map(Number); const [x, y, w, h] = [0, 1, 2, 3].map((k) => (Number.isFinite(v[k]) ? v[k] : [10, 10, 50, 15][k])); return { x: num(x, 0, 100, 10), y: num(y, 0, 100, 10), w: num(w, 2, 100, 50), h: num(h, 2, 100, 15) }; });
    const isCjkSpot = /[\u4e00-\u9fff]/.test(`${f.demoTitle || ''}${f.demoInput || ''}${rows[0]?.label || ''}`);
    const demo = f.demo !== 'off' ? `<div class="demo"><div class="dh"><i></i><i></i><i></i></div><div class="dq">${esc(f.demoTitle || (isCjkSpot ? '下一步做什麼？' : 'What next?'))}</div><div class="din"><span>${esc(f.demoInput || (isCjkSpot ? '整理今天的片段' : "Tidy up today's clips"))}</span><b>↑</b></div><div class="dc"><span>${isCjkSpot ? '📁 品牌素材' : 'Brand kit'}</span><span>${isCjkSpot ? '🌐 網頁' : 'Web'}</span></div><div class="dl">${isCjkSpot ? '● 已儲存的品牌設定' : '● Saved brand preset'}</div></div>` : '';
    body = `${demo}<i class="hole"></i>${reg.map((g, i) => { const below = g.y + g.h < 78; return `<div class="cl c${i}" style="left:${Math.min(g.x, 62).toFixed(1)}%;top:${(below ? g.y + g.h + 2.2 : g.y - 2.2).toFixed(1)}%;${below ? '' : 'transform:translateY(-100%)'}"><b>${i + 1}</b><span>${esc(rows[i].label)}</span></div>`; }).join('')}<i class="cur"><i class="pulse"></i></i>`;
    css += `${R}{padding:0;display:block}${q('.acc')}{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;border-radius:0;overflow:hidden}${q('.demo')}{position:absolute;left:10%;top:18%;width:80%;padding:3.4cqmin;border-radius:2.2cqmin;background:#fff;color:#16161a;border:.28cqmin solid #16161a;box-shadow:1cqmin 1cqmin 0 ${tk.acc}}${q('.dh')}{display:flex;gap:1cqmin;margin-bottom:2.4cqmin}${q('.dh i')}{width:1.6cqmin;height:1.6cqmin;border-radius:50%;background:#ff5f57}${q('.dh i:nth-child(2)')}{background:#febc2e}${q('.dh i:nth-child(3)')}{background:#28c840}${q('.dq')}{font-size:6.4cqmin;font-weight:800;margin-bottom:2.4cqmin}${q('.din')}{display:flex;justify-content:space-between;align-items:center;padding:2cqmin 2.4cqmin;border-radius:1.4cqmin;border:.25cqmin solid #d4d4d8;font-size:3.6cqmin}${q('.din b')}{width:4.6cqmin;height:4.6cqmin;border-radius:1cqmin;background:#16161a;color:#fff;display:grid;place-items:center}${q('.dc')}{display:flex;gap:1.6cqmin;margin-top:2.2cqmin}${q('.dc span')}{padding:1cqmin 2cqmin;border-radius:99px;border:.25cqmin solid #d4d4d8;font-size:2.8cqmin}${q('.dl')}{margin-top:2.2cqmin;display:inline-block;padding:1.2cqmin 2.4cqmin;border-radius:1cqmin;background:#16161a;color:#fff;font-size:2.8cqmin}${q('.hole')}{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:calc(var(--rad)*.7);border:.5cqmin solid var(--acc);box-shadow:0 0 0 300cqmax rgba(4,6,14,${dim.toFixed(2)}),0 0 4cqmin ${rgba(tk.acc, 0.55)};display:block}${q('.cl')}{position:absolute;display:flex;align-items:center;gap:1.6cqmin;max-width:min(80%,90cqmin);padding:1.6cqmin 2.6cqmin;border-radius:99px;background:var(--acc);color:#fff;font-size:${(3.4 * ac.valueScale).toFixed(2)}cqmin;font-weight:${ac.weight};box-shadow:0 1cqmin 3cqmin rgba(0,0,0,.35);opacity:0}${q('.cl b')}{width:5cqmin;height:5cqmin;border-radius:50%;background:#fff;color:var(--acc);display:grid;place-items:center;font-size:2.8cqmin;flex:none}${q('.cur')}{position:absolute;left:50%;top:50%;width:5cqmin;height:5cqmin;margin:-2.5cqmin 0 0 -2.5cqmin;border-radius:50%;background:#fff;border:.6cqmin solid var(--acc);display:block;box-shadow:0 .6cqmin 2cqmin rgba(0,0,0,.4)}${q('.pulse')}{position:absolute;inset:-.6cqmin;border-radius:50%;border:.5cqmin solid #fff;display:block;opacity:0}@container (max-aspect-ratio: 3/4){${q('.demo')}{left:6%;width:88%;top:24%;padding:5cqmin}${q('.dq')}{font-size:8.4cqmin}${q('.din')}{font-size:5cqmin;padding:3cqmin}${q('.dc span')}{font-size:4cqmin;padding:1.6cqmin 3cqmin}${q('.dl')}{font-size:4cqmin;padding:1.8cqmin 3cqmin}}`;
    motion = `tl.fromTo(${JSON.stringify(q('.hole'))},{left:'0%',top:'0%',width:'100%',height:'100%',boxShadow:'0 0 0 300cqmax rgba(4,6,14,0)'},{left:'0%',top:'0%',width:'100%',height:'100%',boxShadow:'0 0 0 300cqmax rgba(4,6,14,${dim.toFixed(2)})',duration:${inDur.toFixed(3)},ease:'none'},0);` + fx(q('.cur'), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }, 0.1, 0.3, 'back.out(2)');
    const useDemo = f.demo !== 'off', targets = ['.din', '.dc', '.dl'];
    if (useDemo) motion += `var __acBox=function(sel){var r=document.querySelector(${JSON.stringify(R)}),e=r&&r.querySelector(sel);if(!r||!e)return null;var a=r.getBoundingClientRect(),b=e.getBoundingClientRect();var p=1.2;return {left:((b.left-a.left)/a.width*100-p)+'%',top:((b.top-a.top)/a.height*100-p)+'%',width:(b.width/a.width*100+2*p)+'%',height:(b.height/a.height*100+2*p)+'%'};};`;
    reg.forEach((g, i) => {
      const at = T(i), end = i + 1 < reg.length ? T(i + 1) - 0.05 : dur;
      motion += useDemo && targets[i] ? `(function(){var bx=__acBox(${JSON.stringify(targets[i])})||{left:'${g.x}%',top:'${g.y}%',width:'${g.w}%',height:'${g.h}%'};tl.to(${JSON.stringify(q('.hole'))},Object.assign(bx,{duration:0.6,ease:'${ease}'}),${at.toFixed(3)});var cl=document.querySelector(${JSON.stringify(q('.c' + i))});if(cl){cl.style.left=bx.left;cl.style.top='calc('+bx.top+' + '+bx.height+' + 2%)';cl.style.transform='none';}})();` : `tl.to(${JSON.stringify(q('.hole'))},{left:'${g.x}%',top:'${g.y}%',width:'${g.w}%',height:'${g.h}%',duration:0.6,ease:'${ease}'},${at.toFixed(3)});`;
      motion += useDemo && targets[i] ? `(function(){var bx=__acBox(${JSON.stringify(targets[i])});if(!bx)return;tl.to(${JSON.stringify(q('.cur'))},{left:'calc('+bx.left+' + '+bx.width+' * .8)',top:'calc('+bx.top+' + '+bx.height+' * .6)',duration:0.55,ease:'power2.inOut'},${(at + 0.05).toFixed(3)});})();` : `tl.to(${JSON.stringify(q('.cur'))},{left:'${(g.x + g.w * 0.72).toFixed(1)}%',top:'${(g.y + g.h * 0.62).toFixed(1)}%',duration:0.55,ease:'power2.inOut'},${(at + 0.05).toFixed(3)});`;
      motion += fx(q('.cur'), { scale: 1 }, { scale: 0.72 }, at + 0.62, 0.1, 'power1.in') + fx(q('.cur'), { scale: 0.72 }, { scale: 1 }, at + 0.72, 0.18, 'back.out(3)') + fx(q('.pulse'), { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 2.6 }, at + 0.66, 0.5, 'power1.out', false);
      motion += fx(q(`.c${i}`), { opacity: 0, y: 12, scale: 0.9 }, { opacity: 1, y: 0, scale: 1 }, at + 0.7, 0.35, 'back.out(1.8)');
      if (end < dur - 0.01) motion += `tl.to(${JSON.stringify(q('.c' + i))},{opacity:0,duration:0.2,ease:'none'},${end.toFixed(3)});`;
    });
  } else if (id === 'ac-story-chapter-card') {
    // 章節開場：全畫面點陣框、細章節號、大標題其中一個詞用主色螢光、底部章節進度點
    const cur = Math.round(num(f.current, 1, rows.length, 1)) - 1, pk = paperKit(q, ac, tk);
    const q0 = rows[cur]?.label || f.title, hi = f.highlight || '';
    const head2 = hi && q0.includes(hi) ? esc(q0).replace(esc(hi), `<span class="mk"><i></i>${esc(hi)}</span>`) : esc(q0);
    body = `<i class="gridbg"></i><div class="frame"><span class="pill kick">CHAPTER ${String(cur + 1).padStart(2, '0')} · ${esc(f.title)}</span><div class="big">${head2}</div>${rows[cur]?.value ? `<div class="sub2">${esc(rows[cur].value)}</div>` : ''}<div class="dots">${rows.map((r, i) => `<i class="d${i}${i === cur ? ' on' : i < cur ? ' done' : ''}"></i>`).join('')}</div></div>`;
    css += pk.css + `${R}{padding:0;display:block}${q('.acc')}{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;border-radius:0}${q('.frame')}{position:absolute;inset:6cqmin;border:.5cqmin dotted ${pk.ink};border-radius:2.4cqmin;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:3cqmin;padding:6cqmin;color:${pk.ink}}${q('.big')}{font-size:${(10 * ac.titleScale).toFixed(2)}cqmin;font-weight:800;line-height:1.12;letter-spacing:-.02em;max-width:90%}${q('.mk')}{position:relative;z-index:0;padding:0 .14em}${q('.mk i')}{position:absolute;z-index:-1;left:0;right:0;top:14%;bottom:4%;background:${pk.acc}55;border-radius:.3em;transform-origin:left;display:block}${q('.sub2')}{font-size:${(3.8 * ac.subScale).toFixed(2)}cqmin;opacity:.6}${q('.dots')}{display:flex;gap:1.6cqmin;margin-top:2cqmin}${q('.dots i')}{width:2cqmin;height:2cqmin;border-radius:50%;border:.3cqmin solid ${pk.ink};opacity:.35}${q('.dots i.done')}{background:${pk.ink};opacity:.6}${q('.dots i.on')}{width:6cqmin;border-radius:99px;background:${pk.acc};border-color:${pk.acc};opacity:1}`;
    motion = fx(q('.frame'), { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1 }, 0, 0.5) + fx(q('.kick'), { opacity: 0, y: -10 }, { opacity: 1, y: 0 }, 0.25, 0.35) + fx(q('.big'), { opacity: 0, y: 24 }, { opacity: 1, y: 0 }, 0.45, 0.55, ease) + fx(q('.mk i'), { scaleX: 0 }, { scaleX: 1 }, 1.05, 0.5, 'power2.inOut') + fx(q('.sub2'), { opacity: 0 }, { opacity: 0.6 }, 1.2, 0.4) + rows.map((_, i) => fx(q(`.d${i}`), { scale: 0 }, { scale: 1 }, 1.3 + i * 0.08, 0.25, 'back.out(2)')).join('');
    body+=`<div class="progress">${rows.map((_,i)=>`<span><i class="seg${i}"></i></span>`).join('')}</div>
      <div class="chapters">${rows.map((r,i)=>`<span class="chapter${i}">${i<=cur?`<b class="tick${i}">✓</b>`:''}${esc(r.label)}</span>`).join('')}</div>`;
    css+=`${q('.progress')},${q('.chapters')}{position:absolute;left:10%;right:10%;display:flex;gap:1.3cqmin;color:${pk.ink}}
      ${q('.progress')}{top:10cqmin}${q('.progress span')}{flex:1;background:#8884;height:1.1cqmin}
      ${q('.progress i')}{display:block;height:100%;background:${pk.acc};transform-origin:left;transform:scaleX(0)}
      ${q('.chapters')}{bottom:11cqmin;justify-content:center;flex-wrap:wrap;font-size:2.7cqmin}
      ${q('.chapters span')}{padding:.6cqmin 1cqmin;max-width:94%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
      ${q('.chapters b')}{color:${pk.acc};margin-right:.6cqmin;display:inline-block}
      ${q('.chapter'+cur)}{font-weight:800;border-bottom:.35cqmin solid ${pk.acc}}`;
    for(let i=0;i<=cur;i++){
      const at=.25+i*Math.min(.52,dur*.62/(cur+1));
      motion+=fx(q('.seg'+i),{scaleX:0},{scaleX:1},at,.32)+fx(q('.tick'+i),{scale:0},{scale:1},at+.22,.22,'back.out(2)');
      if(i===cur)motion+=fx(q('.chapter'+i),{scale:.86},{scale:1.12},at+.33,.34);
    }
  } else if (id === 'ac-story-hook-reveal') {
    // 痛點→反轉→結果：大字痛點被主色線劃走；格仔牆由亂到齊；底部結果膠囊
    const pk = paperKit(q, ac, tk), pain = rows[0]?.value || '', twist = rows[1]?.value || '', res = rows[rows.length - 1]?.value || '';
    const cells = Array.from({ length: 24 }, (_, i) => `<i class="c c${i}"></i>`).join('');
    body = `<i class="gridbg"></i><div class="hr"><div class="pain"><span class="pt">${esc(pain)}</span><i class="sk"></i></div><div class="tw">${esc(twist)}</div><div class="wall">${cells}</div><span class="pill dark res">✓ ${esc(res)}</span></div>`;
    css += pk.css + `${R}{padding:0;display:block}${q('.acc')}{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;border-radius:0}${q('.hr')}{position:absolute;inset:8cqmin 7cqmin;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3cqmin;color:${pk.ink};text-align:center}${q('.pain')}{position:relative;font-size:${(8.4 * ac.titleScale).toFixed(2)}cqmin;font-weight:800;letter-spacing:-.02em;line-height:1.15}${q('.sk')}{position:absolute;left:-3%;right:-3%;top:54%;height:.14em;border-radius:99px;background:${pk.acc};transform-origin:left;display:block}${q('.tw')}{font-size:${(5.4 * ac.subScale).toFixed(2)}cqmin;font-weight:700;opacity:0}${q('.wall')}{display:grid;grid-template-columns:repeat(6,1fr);gap:1.2cqmin;width:min(100%,120cqmin);padding:2.4cqmin;border-radius:2.2cqmin;background:${pk.card};border:.28cqmin solid ${pk.ink};box-shadow:1cqmin 1cqmin 0 ${pk.acc}}${q('.wall .c')}{aspect-ratio:2.4/1;border-radius:.8cqmin;border:.22cqmin solid rgba(0,0,0,.12);background:#f4f2ec!important}${q('.wall .c.on')}{background:${pk.ink}!important}${q('.wall .c.hot')}{background:${pk.acc}!important;border-color:${pk.acc}}${q('.res')}{font-size:${(3.6 * ac.valueScale).toFixed(2)}cqmin;padding:1.4cqmin 3.4cqmin}@container (max-aspect-ratio: 3/4){${q('.hr')}{gap:5cqmin}${q('.pain')}{font-size:${(11 * ac.titleScale).toFixed(2)}cqmin}${q('.tw')}{font-size:${(7 * ac.subScale).toFixed(2)}cqmin}${q('.wall')}{grid-template-columns:repeat(4,1fr);gap:2cqmin;padding:3.4cqmin}${q('.wall .c')}{aspect-ratio:1.6/1}${q('.res')}{font-size:${(5.4 * ac.valueScale).toFixed(2)}cqmin;padding:2cqmin 4.6cqmin}}`;
    motion = fx(q('.pain'), { opacity: 0, y: 20 }, { opacity: 1, y: 0 }, 0.1, 0.45) + fx(q('.sk'), { scaleX: 0 }, { scaleX: 1 }, T(1) - 0.4, 0.45, 'power2.in') + fx(q('.pt'), { opacity: 1 }, { opacity: 0.45 }, T(1) - 0.05, 0.3, 'none') + fx(q('.wall'), { opacity: 0, y: 20 }, { opacity: 1, y: 0 }, 0.4, 0.45);
    const order = [3, 9, 14, 20, 1, 7, 16, 22, 5, 11, 18, 0, 12, 23, 8, 15, 2, 19, 6, 13, 10, 21, 4, 17];
    order.forEach((k, n) => { const at = T(1) + 0.2 + n * 0.04; motion += `tl.set(${JSON.stringify(q('.c' + k))},{className:'c c${k}'},0);tl.set(${JSON.stringify(q('.c' + k))},{className:'c c${k} ${n >= 21 ? 'hot' : 'on'}'},${at.toFixed(3)});`; });
    motion += fx(q('.tw'), { opacity: 0, y: 12 }, { opacity: 1, y: 0 }, T(1), 0.4) + fx(q('.res'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }, T(2), 0.45, 'back.out(2)');
  }
  if (id === 'ac-doc-tier-pyramid') {
    const n = rows.length, pk = paperKit(q, ac, tk);
    body = `<i class="gridbg"></i>${f.title ? `<div class="htitle">${esc(f.title)}</div>` : ''}<div class="py">${rows.map((r, i) => { const w = 40 + (i / Math.max(1, n - 1)) * 60; return `<div class="tier t${i}${i === 0 ? ' top' : ''}"><div class="bw"><div class="blk" style="width:${w.toFixed(1)}%"><small>${String(i + 1).padStart(2, '0')}</small> ${esc(r.label)}</div></div><i class="lk"></i><div class="nt pcard"><small>TIER ${String(i + 1).padStart(2, '0')}</small><b>${esc(r.label)}</b>${r.value ? `<span>${esc(r.value)}</span>` : ''}<i class="dot"></i></div></div>`; }).join('')}</div>`;
    css += pk.css + `${R}{padding:0}${q('.acc')}{position:relative;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;width:min(${ac.width}%,160cqmin);overflow:visible}${q('.htitle')}{margin-bottom:3cqmin}${q('.py')}{display:grid;gap:1.6cqmin}${q('.tier')}{display:grid;grid-template-columns:1.1fr 6cqmin 1fr;align-items:center}${q('.bw')}{display:flex;justify-content:center}${q('.blk')}{height:13cqmin;display:flex;align-items:center;justify-content:center;gap:1.4cqmin;clip-path:polygon(12% 0,88% 0,100% 100%,0 100%);background:#ece9e1;color:${pk.ink};font-size:${(4.2 * ac.valueScale).toFixed(2)}cqmin;font-weight:800;padding:0 !important;border-radius:0 !important}${q('.blk small')}{font-size:.6em;opacity:.55}${q('.top .blk')}{background:${pk.ink};color:${pk.onInk};clip-path:polygon(38% 0,62% 0,100% 100%,0 100%)}${q('.lk')}{height:.3cqmin;background:${pk.ink};display:block}${q('.nt')}{position:relative;padding:2.2cqmin 2.8cqmin;display:flex;flex-direction:column;gap:.6cqmin}${q('.nt small')}{font:700 ${(2.2 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]};letter-spacing:.14em;color:${pk.acc}}${q('.nt b')}{font-size:${(4.2 * ac.valueScale).toFixed(2)}cqmin;font-weight:800}${q('.nt span')}{font-size:${(3 * ac.subScale).toFixed(2)}cqmin;opacity:.6}${q('.dot')}{position:absolute;right:2cqmin;top:2cqmin;width:2.4cqmin;height:2.4cqmin;border-radius:50%;background:${pk.acc}}@container (max-aspect-ratio: 3/4){${q('.acc')}{width:90%}${q('.tier')}{grid-template-columns:1fr 3cqmin 1.2fr}${q('.top .blk')}{clip-path:polygon(28% 0,72% 0,100% 100%,0 100%)}${q('.blk small')}{display:none}${q('.blk')}{height:16cqmin;font-size:${(5 * ac.valueScale).toFixed(2)}cqmin}${q('.nt b')}{font-size:${(5.2 * ac.valueScale).toFixed(2)}cqmin}${q('.nt span')}{font-size:${(3.6 * ac.subScale).toFixed(2)}cqmin}${q('.htitle')}{font-size:${(9 * ac.titleScale).toFixed(2)}cqmin}}`;
    rows.map((_, i) => n - 1 - i).forEach((i, k) => { const at = T(k); motion += fx(q(`.t${i} .blk`), { opacity: 0, y: 20, scaleX: 0.7 }, { opacity: 1, y: 0, scaleX: 1 }, at, 0.45, ease) + fx(q(`.t${i} .lk`), { scaleX: 0 }, { scaleX: 1 }, at + 0.2, 0.25) + fx(q(`.t${i} .nt`), { opacity: 0, x: -16 }, { opacity: 1, x: 0 }, at + 0.3, 0.35); });
  } else if (id === 'ac-chart-funnel' && f.mode === 'merge') {
    // 素材匯聚：上排縮圖倒入漏斗 → 中間膠囊 → 結果卡
    const pk = paperKit(q, ac, tk), imgs = ['broll-bridge', 'broll-cliffhouse', 'girl-talk-sofa', 'broll-kitchen', 'broll-sneakers'];
    const isCjkFn = /[\u4e00-\u9fff]/.test(`${f.title || ''}${rows[0]?.label || ''}`);
    body = `<i class="gridbg"></i><div class="mg"><div class="th">${rows.slice(0, 5).map((r, i) => `<figure class="pcard t${i}"><img src="/showcase-media/${imgs[i % imgs.length]}.jpg" alt=""><figcaption>${esc(r.label)}</figcaption></figure>`).join('')}</div><svg class="fun" viewBox="0 0 100 30" preserveAspectRatio="none"><path d="M4 0 L40 26 H60 L96 0"/></svg><span class="pill dark mid">${esc(f.unit || `${rows.length} ${isCjkFn ? '段素材' : 'clips'}`)}</span><i class="arr">↓</i><div class="res pcard"><b>▶</b><div><strong>${esc(f.title)}</strong><small>${esc(f.result || (isCjkFn ? '一條完整成片' : '1 final edit'))}</small></div></div></div>`;
    css += pk.css + `${R}{padding:0}${q('.acc')}{position:relative;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;width:min(92%,160cqmin);overflow:visible}${q('.mg')}{display:flex;flex-direction:column;align-items:center}${q('.th')}{display:grid;grid-template-columns:repeat(${Math.min(5, rows.length)},1fr);gap:1.6cqmin;width:100%}${q('.th figure')}{margin:0;padding:.8cqmin;border-radius:1.4cqmin}${q('.th img')}{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:.8cqmin;display:block}${q('figcaption')}{text-align:center;font-size:${(2.4 * ac.subScale).toFixed(2)}cqmin;margin-top:.6cqmin;font-weight:600}${q('.fun')}{width:80%;height:10cqmin;fill:none;stroke:${pk.ink};stroke-width:.5;vector-effect:non-scaling-stroke;margin-top:1cqmin}${q('.mid')}{margin-top:-4.6cqmin;font-size:${(2.8 * ac.subScale).toFixed(2)}cqmin}${q('.arr')}{font-style:normal;margin:1.6cqmin 0;width:4cqmin;height:4cqmin;border-radius:50%;background:${pk.ink};color:${pk.onInk};display:grid;place-items:center;font-size:2.4cqmin}${q('.res')}{display:flex;align-items:center;gap:2cqmin;padding:2.2cqmin 3.4cqmin}${q('.res b')}{width:5cqmin;height:5cqmin;border-radius:1cqmin;background:${pk.ink};color:${pk.onInk};display:grid;place-items:center;font-size:2.4cqmin}${q('.res strong')}{display:block;font-size:${(5 * ac.titleScale).toFixed(2)}cqmin}${q('.res small')}{display:block;font-size:${(2.6 * ac.subScale).toFixed(2)}cqmin;opacity:.55}@container (max-aspect-ratio: 3/4){${q('.th')}{grid-template-columns:repeat(3,1fr)}${q('figcaption')}{font-size:3.4cqmin}${q('.res strong')}{font-size:7cqmin}}`;
    motion = rows.slice(0, 5).map((_, i) => fx(q(`.t${i}`), { opacity: 0, y: -20 }, { opacity: 1, y: 0 }, 0.1 + i * 0.12, 0.4, 'back.out(1.6)')).join('') + rows.slice(0, 5).map((_, i) => fx(q(`.t${i}`), { y: 0, scale: 1 }, { y: '6cqmin', scale: 0.92 }, 1.4 + i * 0.05, 0.4)).join('') + `tl.fromTo(${JSON.stringify(q('.fun path'))},{strokeDasharray:200,strokeDashoffset:200},{strokeDashoffset:0,duration:.6},.9);` + fx(q('.mid'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }, 1.6, 0.35, 'back.out(2)') + fx(q('.arr'), { opacity: 0, y: -8 }, { opacity: 1, y: 0 }, 1.9, 0.3) + fx(q('.res'), { opacity: 0, y: 20, scale: 0.9 }, { opacity: 1, y: 0, scale: 1 }, 2.2, 0.5, 'back.out(1.6)');
  } else if (id === 'ac-chart-funnel') {
    const ps = rows.map((r) => parseNumber(r.value)), n = rows.length;
    body = head() + `<div class="fn">${rows.map((r, i) => { const w = 100 - (i / Math.max(1, n - 1)) * 52; return `<div class="ly l${i}${i === n - 1 ? ' last' : ''}" style="width:${w.toFixed(1)}%"><span class="lb">${esc(r.label)}</span><b class="vv" id="${sc}-f${i}">${esc(fmt(ps[i], 0))}</b></div>`; }).join('')}</div>${n > 1 && ps[0].n > 0 ? `<div class="rate">${esc(f.result || ((/[\u4e00-\u9fff]/.test(rows[0]?.label || '') ? '整體轉化 ' : 'Overall ') + (ps[n - 1].n / ps[0].n * 100).toFixed(ps[n - 1].n / ps[0].n < 0.1 ? 1 : 0) + '%'))}</div>` : ''}`;
    css += `${q('.fn')}{display:grid;gap:1cqmin;justify-items:center}${q('.ly')}{display:flex;justify-content:space-between;align-items:center;gap:2cqmin;padding:1.8cqmin 3cqmin;background:${rgba(tk.fg, 0.1)};clip-path:polygon(0 0,100% 0,96% 100%,4% 100%);transform-origin:top}${q('.ly .lb')}{font-size:${(3.2 * ac.subScale).toFixed(2)}cqmin;font-weight:600}${q('.ly .vv')}{font-size:${(4.2 * ac.valueScale).toFixed(2)}cqmin}${q('.last')}{background:var(--acc);color:${tk.bg}}${q('.rate')}{display:table;margin:1.6cqmin auto 0;padding:.9cqmin 2.4cqmin;border-radius:99px;border:.25cqmin solid var(--acc);color:var(--acc);font-size:${(2.8 * ac.subScale).toFixed(2)}cqmin;font-weight:800;white-space:nowrap}@container (max-aspect-ratio: 3/4){${q('.ly')}{padding:2.6cqmin 3.4cqmin}${q('.ly .lb')}{font-size:${(4.2 * ac.subScale).toFixed(2)}cqmin}${q('.ly .vv')}{font-size:${(5.6 * ac.valueScale).toFixed(2)}cqmin}${q('.rate')}{font-size:${(3.6 * ac.subScale).toFixed(2)}cqmin}}`;
    rows.forEach((_, i) => { const at = T(i); motion += fx(q(`.l${i}`), { opacity: 0, scaleY: 0.3 }, { opacity: 1, scaleY: 1 }, at, 0.4, ease) + counter(`#${sc}-f${i}`, ps[i], 0, at + 0.1, 0.8); });
    motion += fx(q('.rate'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }, T(n - 1) + 0.6, 0.35, 'back.out(2)');
  } else if (id === 'ac-doc-radial-branches') {
    const n = rows.length, pk = paperKit(q, ac, tk);
    const slots = [[50, 16], [16, 50], [84, 50], [22, 84], [78, 84], [50, 86]];
    const slotsTall = [[50, 14], [25, 32], [75, 32], [25, 70], [75, 70], [50, 88]];
    const pos = rows.map((_, i) => slots[i % slots.length]);
    const icons = ['▶', '✉', '◎', '◆', '✦', '●'];
    body = `<i class="gridbg"></i><svg class="ln" viewBox="0 0 100 100" preserveAspectRatio="none">${pos.map(([x, y], i) => `<polyline class="l${i}" points="50,50 ${x},50 ${x},${y}" pathLength="1"/>`).join('')}</svg><div class="hub"><i>✦</i>${esc(f.title)}</div>${rows.map((r, i) => `<div class="br pcard b${i}" style="left:${pos[i][0]}%;top:${pos[i][1]}%"><span class="ic">${icons[i % icons.length]}</span><div><b>${esc(r.label)}</b><small>${r.value ? esc(r.value) : 'OUTLET ' + String(i + 1).padStart(2, '0')}</small></div><i class="ok">✓</i></div>`).join('')}`;
    css += pk.css + `${R}{padding:0;display:block}${q('.acc')}{position:absolute;inset:6% 5%;width:auto;height:auto;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;overflow:visible}${q('.ln')}{position:absolute;inset:0;width:100%;height:100%;overflow:visible}${q('.ln polyline')}{fill:none;stroke:${pk.ink};stroke-width:1.5;vector-effect:non-scaling-stroke;stroke-dasharray:1;stroke-dashoffset:1}${q('.hub')}{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:1.6cqmin;padding:2.4cqmin 3.6cqmin;border-radius:1.8cqmin;background:${pk.card};color:${pk.ink};border:.3cqmin solid ${pk.ink};box-shadow:.9cqmin .9cqmin 0 ${pk.acc};font-size:${(4.8 * ac.titleScale).toFixed(2)}cqmin;font-weight:800;white-space:nowrap;z-index:2}${q('.hub i')}{font-style:normal;width:5cqmin;height:5cqmin;border-radius:1cqmin;background:${pk.ink};color:${pk.onInk};display:grid;place-items:center;font-size:2.8cqmin}${q('.br')}{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:1.6cqmin;padding:1.6cqmin 2.2cqmin;white-space:nowrap;z-index:2}${q('.ic')}{width:4.6cqmin;height:4.6cqmin;border-radius:1cqmin;border:.25cqmin solid ${pk.ink};display:grid;place-items:center;font-size:2.4cqmin}${q('.br b')}{display:block;font-size:${(3.4 * ac.valueScale).toFixed(2)}cqmin;font-weight:800}${q('.br small')}{display:block;font-size:${(1.9 * ac.subScale).toFixed(2)}cqmin;letter-spacing:.12em;opacity:.5}${q('.ok')}{font-style:normal;width:3.4cqmin;height:3.4cqmin;border-radius:50%;background:${pk.acc};color:#fff;display:grid;place-items:center;font-size:2cqmin;margin-left:1cqmin}@container (max-aspect-ratio: 3/4){${rows.map((_, i) => `${q('.b' + i)}{left:${slotsTall[i % 6][0]}%!important;top:${slotsTall[i % 6][1]}%!important}`).join('')}${q('.ln')}{display:none}${q('.br')}{padding:2.4cqmin 3cqmin}${q('.ic')}{width:6.4cqmin;height:6.4cqmin;font-size:3.4cqmin}${q('.br small')}{font-size:2.6cqmin}${q('.ok')}{width:4.6cqmin;height:4.6cqmin;font-size:2.6cqmin}${q('.br b')}{font-size:${(4.6 * ac.valueScale).toFixed(2)}cqmin}${q('.hub')}{font-size:${(6 * ac.titleScale).toFixed(2)}cqmin}}`;
    motion = fx(q('.hub'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }, 0.2, 0.45, 'back.out(2)');
    rows.forEach((_, i) => { const at = T(i); motion += `tl.fromTo(${JSON.stringify(q('.l' + i))},{strokeDashoffset:1},{strokeDashoffset:0,duration:0.4,ease:'power2.out'},${at.toFixed(3)});` + fx(q(`.b${i}`), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }, at + 0.3, 0.35, 'back.out(2)') + fx(q(`.b${i} .ok`), { scale: 0 }, { scale: 1 }, at + 0.65, 0.25, 'back.out(3)'); });
  } else if (id === 'ac-chart-bento-grid') {
    const ps = rows.map((r) => parseNumber(r.value)), pk = paperKit(q, ac, tk);
    const cells = rows.map((r, i) => `<div class="bx pcard x${i}"><span class="ic">${['▲', '◆', '●', '■', '✦'][i % 5]}</span><b class="vv"><span id="${sc}-b${i}">${esc(ps[i].prefix + '0')}</span><em>${esc(ps[i].suffix)}</em></b><span class="lb">${esc(r.label)}</span><i class="ul"></i></div>`);
    const mid = Math.min(2, cells.length);
    body = `<i class="gridbg"></i><div class="htitle">${esc(f.title)}</div><div class="bg">${cells.slice(0, mid).join('')}<div class="hero pcard"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 30H22V44M0 70H22V56M100 30H78V44M100 70H78V56"/></svg><div class="chip"><b>${esc(f.hero)}</b><span>${esc(f.heroLabel)}</span></div></div>${cells.slice(mid).join('')}</div>`;
    css += pk.css + `${R}{padding:0}${q('.acc')}{position:relative;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;width:min(${ac.width}%,160cqmin);overflow:visible;text-align:center}${q('.htitle')}{margin-bottom:3cqmin}${q('.htitle::after')}{margin-left:auto;margin-right:auto}${q('.bg')}{display:grid;grid-template-columns:1fr 1.15fr 1fr;grid-auto-rows:minmax(20cqmin,auto);gap:1.8cqmin;text-align:left}${q('.bx')}{display:flex;flex-direction:column;justify-content:flex-end;gap:.8cqmin;padding:2.4cqmin;position:relative}${q('.ic')}{position:absolute;left:2.4cqmin;top:2.4cqmin;width:3.6cqmin;height:3.6cqmin;border-radius:.8cqmin;background:${pk.acc}22;color:${pk.acc};display:grid;place-items:center;font-size:1.8cqmin;line-height:1}${q('.x0')}{grid-column:1;grid-row:1}${q('.x1')}{grid-column:1;grid-row:2}${q('.hero')}{grid-column:2;grid-row:1/3;position:relative;display:grid;place-items:center;padding:0}${q('.hero svg')}{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:${pk.ink};stroke-width:.6;opacity:.5}${q('.chip')}{width:52%;aspect-ratio:1;border-radius:2cqmin;background:${isLight(pk.ink) ? pk.acc : pk.ink};color:${isLight(pk.ink) ? '#06080a' : '#fff'};display:grid;place-items:center;align-content:center;gap:.6cqmin;box-shadow:0 0 0 1cqmin ${pk.acc}55,0 2cqmin 4cqmin rgba(0,0,0,.3)}${q('.chip b')}{font-size:${(9 * ac.titleScale).toFixed(2)}cqmin;font-weight:900;line-height:1}${q('.chip span')}{font-size:${(2.4 * ac.subScale).toFixed(2)}cqmin;opacity:.7}${q('.x2')}{grid-column:3;grid-row:1}${q('.x3')}{grid-column:3;grid-row:2}${q('.x4')}{grid-column:1/4}${q('.bx .vv')}{display:flex;align-items:baseline;gap:.4cqmin;font-size:${(8.4 * ac.valueScale).toFixed(2)}cqmin;line-height:1;letter-spacing:-.03em}${q('.bx .vv em')}{font-style:normal;font-size:.45em;color:${pk.acc}}${q('.bx .lb')}{font-size:${(2.8 * ac.subScale).toFixed(2)}cqmin;opacity:.6;font-weight:600}${q('.ul')}{display:block;height:.6cqmin;border-radius:99px;background:${pk.ink};transform-origin:left;width:70%}@container (max-aspect-ratio: 3/4){${q('.acc')}{width:92%}${q('.bg')}{grid-template-columns:1fr 1fr;grid-auto-rows:minmax(26cqmin,auto)}${q('.hero')}{grid-column:1/3;grid-row:1;min-height:36cqmin}${q('.x0')}{grid-column:1;grid-row:2}${q('.x1')}{grid-column:2;grid-row:2}${q('.x2')}{grid-column:1;grid-row:3}${q('.x3')}{grid-column:2;grid-row:3}${q('.x4')}{grid-column:1/3;grid-row:4}${q('.chip')}{width:34%}${q('.htitle')}{font-size:${(9 * ac.titleScale).toFixed(2)}cqmin}${q('.bx .vv')}{font-size:${(11 * ac.valueScale).toFixed(2)}cqmin}}`;
    motion += fx(q('.hero'), { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1 }, ac.start, 0.5, 'back.out(1.6)') + fx(q('.chip'), { rotationY: 90 }, { rotationY: 0 }, ac.start + 0.2, 0.6, 'power3.out');
    rows.forEach((_, i) => { const at = T(i) + 0.3; motion += fx(q(`.x${i}`), { opacity: 0, y: 16 }, { opacity: 1, y: 0 }, at, 0.4, ease) + counter(`#${sc}-b${i}`, { ...ps[i], suffix: '' }, 0, at + 0.05, 0.9) + fx(q(`.x${i} .ul`), { scaleX: 0 }, { scaleX: 1 }, at + 0.1, 0.9, 'power2.out'); });
  }
  if (id === 'ac-person-role-tags') {
    if(/^\/showcase-media\/girl-street-/.test(f.image))css+=`${q('.hero img')}{object-position:50% 18%}`;
    const n = rows.length, pk = paperKit(q, ac, tk), onVideo = f.mode === 'video';
    // 卡片模式：中間係圖片卡，標籤喺上、左、右；影片模式：標籤圍住畫面中嘅人。
    const slots = [[50, 22], [28, 32], [72, 32], [16, 56], [84, 56], [22, 78], [78, 78]];
    const order = n <= 3 ? [0, 1, 2] : n === 4 ? [1, 2, 3, 4] : [3, 1, 0, 2, 4, 5, 6];
    const pos = rows.map((_, i) => slots[order[i] ?? i] || [50, 50]);
    const box = onVideo ? null : [32, 38, 68, 82];
    const anchor = ([x, y]) => box ? [Math.min(box[2], Math.max(box[0], x)), Math.min(box[3], Math.max(box[1], y))] : [x < 50 ? 38 : x > 50 ? 62 : 50, y < 40 ? 38 : y];
    body = `${onVideo ? '' : '<i class="gridbg"></i>'}${f.title ? `<div class="htitle top">${esc(f.title)}</div>` : ''}${box ? `<div class="hero pcard"><img src="${esc(f.image || '/showcase-media/girl-talk-sofa.jpg')}" alt=""></div>` : ''}<svg class="ln" viewBox="0 0 100 100" preserveAspectRatio="none">${pos.map((p, i) => { const [ax, ay] = anchor(p); return `<polyline class="l${i}" points="${p[0]},${p[1]} ${p[0]},${ay} ${ax},${ay}" pathLength="1"/>`; }).join('')}</svg>${rows.map((r, i) => `<span class="pill tag g${i}" style="left:${pos[i][0]}%;top:${pos[i][1]}%"><i></i>${esc(r.label)}</span>`).join('')}`;
    css += pk.css + `${R}{padding:0;display:block}${q('.acc')}{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;border-radius:0;overflow:visible}${q('.top')}{position:absolute;left:0;right:0;top:${(ac.margin + 3).toFixed(1)}%;text-align:center;${onVideo ? 'color:#fff;text-shadow:0 .4cqmin 2cqmin rgba(0,0,0,.45);' : ''}}${q('.hero')}{position:absolute;left:32%;top:38%;width:36%;height:44%;overflow:hidden;padding:0}${q('.hero img')}{width:100%;height:100%;object-fit:cover;display:block}${q('.ph')}{position:absolute;inset:0;background:linear-gradient(160deg,#e9e4da,#cdbfa8 60%,#9b8b72)}${q('.ln')}{position:absolute;inset:0;width:100%;height:100%;overflow:visible}${q('.ln polyline')}{fill:none;stroke:${onVideo ? 'rgba(255,255,255,.9)' : pk.ink};stroke-width:1.4;vector-effect:non-scaling-stroke;stroke-dasharray:1;stroke-dashoffset:1}${q('.tag')}{position:absolute;transform:translate(-50%,-50%);font-size:${(3 * ac.valueScale).toFixed(2)}cqmin;padding:1.2cqmin 2.8cqmin}${q('.tag i')}{width:2.6cqmin;height:2.6cqmin;border-radius:.6cqmin;border:.25cqmin solid currentColor;background:${tk.acc}22}`;
    motion = (f.title ? fx(q('.top'), { opacity: 0, y: -12 }, { opacity: 1, y: 0 }, 0.05, 0.4) : '') + (box ? fx(q('.hero'), { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1 }, 0.2, 0.5, 'back.out(1.6)') : '');
    rows.forEach((_, i) => { const at = T(i); motion += `tl.fromTo(${JSON.stringify(q('.l' + i))},{strokeDashoffset:1},{strokeDashoffset:0,duration:0.4,ease:'power2.out'},${at.toFixed(3)});` + fx(q(`.g${i}`), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }, at + 0.2, 0.4, 'back.out(2.2)'); });
  } else if (id === 'ac-ui-viewfinder-hud') {
    const g = (() => { const v = String(rows[0]?.value || '').split(/[,\s]+/).map(Number); return [0, 1, 2, 3].map((k) => (Number.isFinite(v[k]) ? v[k] : [30, 26, 40, 34][k])); })();
    body = `<i class="cn c1"></i><i class="cn c2"></i><i class="cn c3"></i><i class="cn c4"></i><span class="rec"><b></b>${esc(f.rec)} <em id="${sc}-tc">00:00:00</em></span>${f.cornerR ? `<span class="rs">${esc(f.cornerR)}</span>` : ''}<div class="box"><span class="st2">${esc(rows[0]?.label || '')}</span><span class="lk">${esc(f.lockLabel)}</span></div>${f.title ? `<div class="tt hd">${esc(f.title)}</div>` : ''}`;
    css += `${R}{padding:0;display:block}${q('.acc')}{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;border-radius:0;overflow:hidden;color:#fff}${q('.cn')}{position:absolute;width:9cqmin;height:9cqmin;border:0 solid #fff;opacity:.9}${q('.c1')}{left:${ac.margin}%;top:${ac.margin}%;border-left-width:.5cqmin;border-top-width:.5cqmin}${q('.c2')}{right:${ac.margin}%;top:${ac.margin}%;border-right-width:.5cqmin;border-top-width:.5cqmin}${q('.c3')}{left:${ac.margin}%;bottom:${ac.margin}%;border-left-width:.5cqmin;border-bottom-width:.5cqmin}${q('.c4')}{right:${ac.margin}%;bottom:${ac.margin}%;border-right-width:.5cqmin;border-bottom-width:.5cqmin}${q('.rec')}{position:absolute;left:calc(${ac.margin}% + 3cqmin);top:calc(${ac.margin}% + 3cqmin);display:flex;align-items:center;gap:1.2cqmin;font:700 ${(2.8 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.mono[1]};padding:.8cqmin 1.6cqmin;border-radius:99px;background:rgba(0,0,0,.45)}${q('.rec b')}{width:1.6cqmin;height:1.6cqmin;border-radius:50%;background:#ef4444}${q('.rec em')}{font-style:normal}${q('.box')}{position:absolute;left:${g[0]}%;top:${g[1]}%;width:${g[2]}%;height:${g[3]}%;border:.35cqmin solid #fff;border-radius:1.4cqmin;box-shadow:0 0 0 .15cqmin rgba(0,0,0,.2)}${q('.box span')}{position:absolute;left:50%;top:-1.2cqmin;transform:translate(-50%,-100%);padding:.6cqmin 1.6cqmin;border-radius:99px;font:700 ${(2.6 * ac.subScale).toFixed(2)}cqmin/1 ${tk.font};white-space:nowrap;background:rgba(0,0,0,.55)}${q('.lk')}{background:#fff!important;color:#111;opacity:0}${q('.rs')}{position:absolute;right:calc(${ac.margin}% + 3cqmin);top:calc(${ac.margin}% + 3cqmin);padding:.8cqmin 1.8cqmin;border-radius:99px;background:rgba(0,0,0,.5);font:700 ${(2.6 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]}}${q('.hd')}{position:absolute;left:calc(${ac.margin}% + 3cqmin);bottom:calc(${ac.margin}% + 4cqmin);max-width:70%;font-size:${(9.5 * ac.titleScale).toFixed(2)}cqmin;font-weight:700;letter-spacing:-.01em;line-height:1.08;text-shadow:0 .5cqmin 3cqmin rgba(0,0,0,.55);margin:0}`;
    const lockAt = T(0) + 1.2;
    motion = fx(q('.cn'), { opacity: 0, scale: 1.3 }, { opacity: 0.9, scale: 1 }, 0, 0.45) + fx(q('.rec'), { opacity: 0 }, { opacity: 1 }, 0.15, 0.3) + `tl.fromTo(${JSON.stringify(q('.rec b'))},{opacity:1},{opacity:0.15,duration:0.5,repeat:${Math.max(1, Math.floor(dur * 2) - 1)},yoyo:true,ease:'steps(1)'},0.2);` + counter(`#${sc}-tc`, { prefix: '00:00:', n: Math.round(dur * 10) / 10 * 10, dec: 0, suffix: '', comma: false, ok: true }, 0, 0, dur, 'none');
    motion += fx(q('.box'), { left: '6%', top: '10%', width: '88%', height: '76%', opacity: 0 }, { left: g[0] + '%', top: g[1] + '%', width: g[2] + '%', height: g[3] + '%', opacity: 1 }, T(0), 1.1, 'power3.inOut') + fx(q('.st2'), { opacity: 1 }, { opacity: 0 }, lockAt, 0.15, 'none') + fx(q('.lk'), { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1 }, lockAt, 0.3, 'back.out(2.4)') + fx(q('.box'), { scale: 1 }, { scale: 0.96 }, lockAt, 0.12, 'power1.in');
    if (f.title) motion += fx(q('.hd'), { opacity: 0, y: 24 }, { opacity: 1, y: 0 }, lockAt + 0.5, 0.5, ease);
  } else if (id === 'ac-hook-countdown') {
    const from = Math.max(1, Math.min(60, Math.round(num(f.from, 1, 60, 10)))), step = Math.max(0.3, (dur - ac.start - 0.4) / from), cp = cornerPills(q, f, esc, ac.subScale);
    const dh = 22 * ac.valueScale;
    body = `<div class="cd-wrap"><div class="lb2">${esc(f.title)}</div><div class="cd"><i class="vbar"></i><span class="px">${esc(f.prefix)}</span><span class="win"><span class="col">${Array.from({ length: from + 1 }, (_, k) => `<b>${from - k}</b>`).join('')}</span></span><span class="un">${esc(f.unit)}</span></div><div class="ft"><span class="sub">${esc(rows[0]?.label || '')}</span><i class="bar"><i></i></i></div></div>${cp.html}`;
    css += `${R}{padding:0;display:block}${q('.acc')}{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;border-radius:0;color:#fff}${q('.cd-wrap')}{position:absolute;left:6cqmin;bottom:${(ac.margin + 6).toFixed(1)}cqh;text-shadow:0 .4cqmin 3cqmin rgba(0,0,0,.45)}${q('.lb2')}{font-size:${(7 * ac.titleScale).toFixed(2)}cqmin;font-weight:700;letter-spacing:-.01em;margin-bottom:1.6cqmin}${q('.cd')}{display:flex;align-items:center;gap:2cqmin;line-height:1}${q('.vbar')}{width:${(dh * 0.18).toFixed(2)}cqmin;height:${(dh * 0.18).toFixed(2)}cqmin;border-radius:50%;background:${tk.acc};box-shadow:0 0 0 1cqmin ${tk.acc}40;align-self:flex-start;margin-top:${(dh * 0.12).toFixed(2)}cqmin}${q('.px')}{font-size:${(7 * ac.subScale).toFixed(2)}cqmin;font-weight:500;opacity:.92;align-self:flex-start;margin-top:${(dh * 0.18).toFixed(2)}cqmin}${q('.win')}{height:${dh.toFixed(2)}cqmin;overflow:hidden;display:block;min-width:${(dh * 0.62).toFixed(2)}cqmin;text-align:center}${q('.col')}{display:flex;flex-direction:column}${q('.win b')}{display:block;height:${dh.toFixed(2)}cqmin;font:800 ${dh.toFixed(2)}cqmin/1 ${tk.font};font-variant-numeric:tabular-nums;letter-spacing:-.04em}${q('.un')}{font-size:${(6 * ac.subScale).toFixed(2)}cqmin;font-weight:600;align-self:flex-end;margin-bottom:${(dh * 0.12).toFixed(2)}cqmin;margin-left:2cqmin}${q('.ft')}{display:flex;align-items:center;gap:2.4cqmin;margin-top:2.2cqmin}${q('.sub')}{padding:.9cqmin 2.2cqmin;border-radius:.8cqmin;background:${tk.acc};color:#fff;font:700 ${(2.3 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]};letter-spacing:.1em;text-transform:uppercase;text-shadow:none}${q('.bar')}{display:block;width:30cqmin;height:.5cqmin;background:rgba(255,255,255,.3);border-radius:99px;overflow:hidden}${q('.bar i')}{display:block;height:100%;background:${tk.acc};transform-origin:left}${cp.css}`;
    motion = fx(q('.cd-wrap'), { opacity: 0, x: -30 }, { opacity: 1, x: 0 }, 0, inDur) + fx(q('.cp'), { opacity: 0, y: -8 }, { opacity: 1, y: 0 }, 0.1, 0.35) + `tl.fromTo(${JSON.stringify(q('.bar i'))},{scaleX:0},{scaleX:1,duration:${(from * step).toFixed(3)},ease:'none'},${ac.start.toFixed(3)});`;
    for (let k = 1; k <= from; k++) motion += `tl.to(${JSON.stringify(q('.col'))},{y:'${(-dh * k).toFixed(2)}cqmin',duration:0.28,ease:'power3.inOut'},${(ac.start + k * step - 0.28).toFixed(3)});`;
  } else if (id === 'ac-hook-year-pill') {
    const y0 = Math.round(num(f.from, 0, 9999, 2000)), y1 = Math.round(num(f.to, 0, 9999, 2030)), span = Math.max(1, y1 - y0), cp = cornerPills(q, f, esc, ac.subScale);
    const marks = rows.map((r) => ({ r, y: Math.round(num(r.value, 0, 9999, y1)) })).filter((m) => m.y >= y0 && m.y <= y1).sort((a, b) => a.y - b.y);
    const seg = Math.max(0.6, (dur - ac.start - 0.6) / Math.max(1, marks.length));
    const at = (i) => ac.start + i * seg, words = (t) => Array.from(t).map((c) => `<i>${esc(c)}</i>`).join('');
    body = `<div class="yp"><div class="pill"><span class="tk"></span><span class="yr" id="${sc}-y">${marks[0]?.y ?? y0}</span><span class="tk"></span></div><div class="axis"><span class="e0">${y0}</span><span class="trk"><i class="fill"></i><i class="knob"></i></span><span class="e1">${y1}</span></div><div class="cap">${marks.map((m, i) => `<span class="cw c${i}">${words(m.r.label)}</span>`).join('')}</div></div>${cp.html}`;
    css += `${R}{padding:0;display:block}${q('.acc')}{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;border-radius:0;color:#fff}${q('.yp')}{position:absolute;left:50%;bottom:${(ac.margin + 5).toFixed(1)}cqh;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:2cqmin;width:min(80cqw,110cqmin)}${q('.pill')}{display:flex;align-items:center;gap:3cqmin;padding:1.6cqmin 5cqmin;border-radius:2.4cqmin;background:rgba(12,14,20,.72);border:.25cqmin solid rgba(255,255,255,.25);backdrop-filter:blur(8px);box-shadow:0 1.4cqmin 5cqmin rgba(0,0,0,.35)}${q('.tk')}{width:1.4cqmin;height:1.4cqmin;background:${tk.acc};border-radius:50%;box-shadow:0 0 1.6cqmin ${tk.acc}}${q('.yr')}{font:800 ${(13 * ac.valueScale).toFixed(2)}cqmin/1 ${tk.font};font-variant-numeric:tabular-nums;letter-spacing:-.02em}${q('.axis')}{display:flex;align-items:center;gap:2cqmin;width:70%;font:600 ${(2.4 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]};opacity:.9}${q('.trk')}{position:relative;flex:1;height:.45cqmin;background:rgba(255,255,255,.3);border-radius:99px}${q('.fill')}{position:absolute;left:0;top:0;bottom:0;background:${tk.acc};border-radius:99px;transform-origin:left;width:100%}${q('.knob')}{position:absolute;top:50%;width:2.6cqmin;height:2.6cqmin;margin:-1.3cqmin 0 0 -1.3cqmin;border-radius:50%;background:${tk.acc};border:.4cqmin solid #fff;box-shadow:0 0 1.6cqmin ${tk.acc}}${q('.cap')}{position:relative;height:6cqmin;width:100%}${q('.cw')}{position:absolute;left:0;right:0;text-align:center;font-size:${(4.2 * ac.subScale).toFixed(2)}cqmin;font-weight:700;text-shadow:0 .4cqmin 2cqmin rgba(0,0,0,.5)}${q('.cw i')}{font-style:normal;opacity:0}${cp.css}`;
    motion = fx(q('.yp'), { opacity: 0, y: 30 }, { opacity: 1, y: 0 }, 0, inDur) + fx(q('.cp'), { opacity: 0 }, { opacity: 1 }, 0.1, 0.4);
    let prev = y0;
    marks.forEach((m, i) => {
      const t = at(i), pct = (m.y - y0) / span * 100;
      motion += counter(`#${sc}-y`, { prefix: '', n: m.y, dec: 0, suffix: '', comma: false, ok: true }, prev, t, 0.7, 'power2.inOut') + `tl.to(${JSON.stringify(q('.knob'))},{left:'${pct.toFixed(1)}%',duration:0.7,ease:'power2.inOut'},${t.toFixed(3)});tl.to(${JSON.stringify(q('.fill'))},{scaleX:${(pct / 100).toFixed(3)},duration:0.7,ease:'power2.inOut'},${t.toFixed(3)});`;
      motion += `tl.fromTo(${JSON.stringify(q('.c' + i + ' i'))},{opacity:0},{opacity:1,duration:0.18,stagger:${Math.min(0.06, 0.6 / Math.max(1, m.r.label.length)).toFixed(3)},ease:'none'},${(t + 0.5).toFixed(3)});`;
      if (i + 1 < marks.length) motion += `tl.to(${JSON.stringify(q('.c' + i))},{opacity:0,duration:0.2},${(at(i + 1) - 0.05).toFixed(3)});`;
      prev = m.y;
    });
    motion += `tl.set(${JSON.stringify(q('.fill'))},{scaleX:0},0);tl.set(${JSON.stringify(q('.knob'))},{left:'0%'},0);`;
  } else if (id === 'ac-grade-quad-compare') {
    const n = rows.length, pk = paperKit(q, ac, tk), src = f.image || '/showcase-media/broll-bridge.jpg';
    body = `${f.grid !== 'off' ? '<i class="gridbg"></i>' : ''}<div class="htitle">${esc(f.title)}</div><div class="qs">${rows.map((r, i) => `<figure class="pn p${i}${i === n - 1 ? ' fin' : ''}"><div class="img" style="filter:${esc(r.value && r.value !== 'none' ? r.value : 'none')}">${src ? `<img src="${esc(src)}" alt="">` : ''}</div><figcaption><span class="pill${i === n - 1 ? ' dark' : ''}">${i === n - 1 ? '✓' : `<small>${String(i + 1).padStart(2, '0')}</small>`} ${esc(r.label)}</span></figcaption></figure>`).join('')}</div>`;
    css += pk.css + `${R}{padding:0}${q('.acc')}{position:relative;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;width:min(${ac.width}%,150cqmin);overflow:visible}${q('.htitle')}{margin-bottom:3cqmin}${q('.qs')}{display:grid;grid-template-columns:repeat(${n},1fr);gap:1.4cqmin;perspective:160cqmin}${q('.pn')}{margin:0;transform:rotateY(-18deg);transform-origin:right center}${q('.img')}{aspect-ratio:3/4;border-radius:1.2cqmin;overflow:hidden;box-shadow:0 1.4cqmin 4cqmin rgba(0,0,0,.18);background:linear-gradient(180deg,#cfe0ef 0%,#eef2f6 34%,#8fa3b5 52%,#4a5a68 70%,#283039 100%);position:relative}${q('.img img')}{width:100%;height:100%;object-fit:cover;display:block}${q('.img:not(:has(img))::after')}{content:'';position:absolute;left:0;right:0;bottom:30%;height:22%;background:linear-gradient(170deg,transparent 30%,#f4f6f8 31%,#c9d2da 55%,#6b7782 56%)}${q('.fin .img')}{outline:.5cqmin solid ${pk.ink};outline-offset:-.1cqmin}${q('figcaption')}{margin-top:1.8cqmin}${q('.pill small')}{font-size:.8em;opacity:.55}@container (max-aspect-ratio: 3/4){${q('.qs')}{grid-template-columns:1fr 1fr;gap:3cqmin}${q('.pn')}{transform:rotateY(-8deg)}${q('.htitle')}{font-size:${(8.5 * ac.titleScale).toFixed(2)}cqmin}}`;
    rows.forEach((_, i) => { motion += fx(q(`.p${i}`), { opacity: 0, y: 40, rotationY: -50 }, { opacity: 1, y: 0, rotationY: -18 }, T(i), 0.5, ease); });
    motion += fx(q('.fin'), { scale: 1, rotationY: -18, zIndex: 1 }, { scale: 1.07, rotationY: -6, zIndex: 2 }, T(n - 1) + 0.9, 0.5, 'back.out(1.6)') + fx(q('.htitle'), { opacity: 0, y: 12 }, { opacity: 1, y: 0 }, 0.05, 0.4);
  } else if (id === 'ac-chart-stat-pop') {
    const p = parseNumber(f.value), r0 = rows[0] || { label: '' }, pk = paperKit(q, ac, tk);
    body = `${f.grid !== 'off' ? '<i class="gridbg"></i>' : ''}<div class="ex pcard"><div class="kk"><i></i>${esc(f.kicker)}</div><i class="gl"></i><i class="gl s"></i><p class="ln0"><span class="mk"><i></i>${esc(r0.label)}</span></p>${rows.slice(1).map((r) => `<p class="lnx">${esc(r.label)}</p>`).join('')}<i class="gl"></i></div><div class="big"><span class="tab">${esc(f.delta || '')}</span><b class="vv"><span id="${sc}-v">${esc(p.prefix + '0')}</span><em>${esc(p.suffix)}</em></b></div>`;
    css += pk.css + `${R}{padding:0}${q('.acc')}{background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;width:min(${ac.width}%,150cqmin);display:flex;align-items:center;gap:6cqmin;flex-wrap:wrap;justify-content:center;overflow:visible;position:relative}${q('.ex')}{flex:1 1 58cqmin;max-width:80cqmin;padding:4cqmin 4.4cqmin}${q('.kk')}{display:flex;align-items:center;gap:1.4cqmin;font:700 ${(2.4 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]};letter-spacing:.14em;text-transform:uppercase;color:${pk.acc};margin-bottom:2.4cqmin}${q('.kk i')}{width:2.2cqmin;height:2.2cqmin;border-radius:50%;background:${pk.acc}}${q('p')}{margin:2cqmin 0;font-size:${(5 * ac.valueScale).toFixed(2)}cqmin;font-weight:${ac.weight};line-height:1.4}${q('.lnx')}{opacity:.55;font-weight:500}${q('.mk')}{position:relative;z-index:0;padding:0 .18em;box-decoration-break:clone;-webkit-box-decoration-break:clone}${q('.mk i')}{position:absolute;z-index:-1;left:0;right:0;top:12%;bottom:6%;background:${pk.acc}40;transform-origin:left;display:block;border-radius:.35em}${q('.gl')}{display:block;height:1.1cqmin;border-radius:99px;background:rgba(0,0,0,.06);margin:1.2cqmin 0;width:84%}${q('.gl.s')}{width:58%}${q('.big')}{position:relative;display:flex;flex-direction:column;align-items:flex-start}${q('.tab')}{position:relative;z-index:1;margin-left:2.4cqmin;margin-bottom:-.2cqmin;padding:1cqmin 2.4cqmin 1.4cqmin;border-radius:1.4cqmin 1.4cqmin 0 0;background:${pk.acc};color:#fff;font:700 ${(2.6 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]};letter-spacing:.04em}${q('.tab:empty')}{display:none}${q('.big .vv')}{display:flex;align-items:baseline;gap:.6cqmin;padding:3cqmin 5.6cqmin 3.4cqmin;border-radius:2.4cqmin;background:${pk.ink};color:${pk.onInk};font-size:${(17 * ac.valueScale).toFixed(2)}cqmin;font-weight:800;line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums;box-shadow:0 2.4cqmin 5cqmin rgba(0,0,0,.22)}${q('.vv em')}{font-style:normal;font-size:.5em;color:${pk.acc};letter-spacing:0}@container (max-aspect-ratio: 3/4){${q('.acc')}{flex-direction:column;width:88%;gap:5cqmin}${q('.ex')}{max-width:none;width:100%;flex:none}${q('p')}{font-size:${(6.2 * ac.valueScale).toFixed(2)}cqmin}${q('.big .vv')}{font-size:${(26 * ac.valueScale).toFixed(2)}cqmin}}`;
    motion = fx(q('.ex'), { opacity: 0, y: 30, scale: 0.94 }, { opacity: 1, y: 0, scale: 1 }, 0, inDur) + fx(q('.ln0 .mk i'), { scaleX: 0 }, { scaleX: 1 }, ac.start + 0.3, 0.55, 'power2.inOut') + fx(q('.big .vv'), { opacity: 0, y: 40, scale: 0.8 }, { opacity: 1, y: 0, scale: 1 }, ac.start + ac.stagger + 0.3, 0.55, 'back.out(1.7)') + counter(`#${sc}-v`, { ...p, suffix: '' }, 0, ac.start + ac.stagger + 0.3, 0.9) + (f.delta ? fx(q('.tab'), { opacity: 0, y: 16 }, { opacity: 1, y: 0 }, ac.start + ac.stagger + 1.0, 0.35, 'back.out(2)') : '');
  } else if (id === 'ac-doc-prompt-anatomy') {
    const pk = paperKit(q, ac, tk);
    body = `${f.grid !== 'off' ? '<i class="gridbg"></i>' : ''}<span class="pill kick">◆ ${esc(f.kicker || 'PROMPT STRUCTURE')}</span><div class="htitle">${esc(f.title)}</div><div class="pcard pa">${rows.map((r, i) => `<div class="pr r${i}"><span class="chip">${esc(r.label)}</span><span class="seg"><span class="blk hl">${esc(r.value)}</span>${r.value2 ? `<span class="rest">${esc(r.value2)}</span>` : ''}</span></div>`).join('')}</div>`;
    css += pk.css + `${R}{padding:0}${q('.acc')}{position:relative;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;width:min(${ac.width}%,140cqmin);overflow:visible}${q('.kick')}{margin-bottom:1.6cqmin}${q('.htitle')}{margin-bottom:2.4cqmin}${q('.pa')}{padding:1.6cqmin;display:grid;gap:1.2cqmin}${q('.pr')}{display:grid;grid-template-columns:15cqmin 1fr;align-items:center;gap:2.4cqmin;padding:1.4cqmin 1.8cqmin;border-radius:1cqmin;background:rgba(0,0,0,.035)}${q('.chip')}{justify-self:start;padding:.5cqmin 1.8cqmin;border-radius:99px;border:.22cqmin solid ${pk.ink};color:${pk.ink};font:700 ${(2.6 * ac.subScale).toFixed(2)}cqmin/1.3 ${AC_FONTS.sans[1]};letter-spacing:.08em;text-transform:uppercase;white-space:nowrap}${q('.seg')}{font-size:${(4.6 * ac.valueScale).toFixed(2)}cqmin;font-weight:600;color:${pk.ink}}${q('.rest')}{opacity:.75;margin-left:.3em}${q('.hl')}{display:inline-block;transform-origin:left}`;
    motion = fx(q('.kick'), { opacity: 0, y: -8 }, { opacity: 1, y: 0 }, 0, 0.35) + fx(q('.htitle'), { opacity: 0, y: 12 }, { opacity: 1, y: 0 }, 0.1, 0.4) + fx(q('.pa'), { opacity: 0, y: 20 }, { opacity: 1, y: 0 }, 0.25, inDur);
    rows.forEach((_, i) => { const at = T(i); motion += fx(q(`.r${i}`), { opacity: 0.25 }, { opacity: 1 }, Math.max(0, at - 0.2), 0.25, 'none') + fx(q(`.r${i} .hl`), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }, at, 0.45, 'power2.inOut') + fx(q(`.r${i} .rest`), { opacity: 0 }, { opacity: 0.75 }, at + 0.35, 0.3, 'none'); });
  } else if (id === 'ac-ui-search-type') {
    const q0 = Array.from(rows[0]?.label || ''), t0 = ac.start + 0.2, per = Math.min(0.11, Math.max(0.05, (dur * 0.42) / Math.max(1, q0.length))), cp = cornerPills(q, f, esc, ac.subScale);
    body = `<div class="sw"><i class="cn c1"></i><i class="cn c2"></i><i class="cn c3"></i><i class="cn c4"></i><div class="sb"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span class="tx" id="${sc}-q"></span><i class="caret"></i></div></div>${f.result ? `<div class="res"><b>✓</b>${esc(f.result)}</div>` : ''}${cp.html}`;
    css += `${R}{padding:0;display:block}${q('.acc')}{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;border-radius:0;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.6cqmin}${q('.sw')}{position:relative;padding:1.4cqmin}${q('.cn')}{position:absolute;width:4.6cqmin;height:4.6cqmin;border:0 solid rgba(255,255,255,.95)}${q('.c1')}{left:0;top:0;border-left-width:.4cqmin;border-top-width:.4cqmin;border-top-left-radius:1cqmin}${q('.c2')}{right:0;top:0;border-right-width:.4cqmin;border-top-width:.4cqmin;border-top-right-radius:1cqmin}${q('.c3')}{left:0;bottom:0;border-left-width:.4cqmin;border-bottom-width:.4cqmin;border-bottom-left-radius:1cqmin}${q('.c4')}{right:0;bottom:0;border-right-width:.4cqmin;border-bottom-width:.4cqmin;border-bottom-right-radius:1cqmin}${q('.sb')}{display:flex;align-items:center;gap:2.6cqmin;min-width:min(68cqw,96cqmin);padding:2.8cqmin 3.6cqmin;border-radius:1.4cqmin;background:rgba(14,18,24,.72);border:.2cqmin solid rgba(255,255,255,.12);backdrop-filter:blur(8px);font-size:${(7 * ac.valueScale).toFixed(2)}cqmin;font-weight:600;letter-spacing:-.01em}${q('.sb svg')}{flex:none;opacity:.9;font-size:.8em}${q('.tx')}{white-space:pre}${q('.caret')}{width:.35cqmin;height:1.05em;background:#fff}${q('.res')}{display:flex;align-items:center;gap:1.4cqmin;padding:1cqmin 2.4cqmin;border-radius:99px;background:rgba(14,18,24,.72);font:500 ${(2.6 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.mono[1]}}${q('.res b')}{width:2.4cqmin;height:2.4cqmin;border-radius:50%;background:#fff;color:#111;display:grid;place-items:center;font-size:1.6cqmin}${cp.css}`;
    motion = fx(q('.cn'), { opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1 }, 0, 0.45) + fx(q('.sb'), { opacity: 0, scaleX: 0.7 }, { opacity: 1, scaleX: 1 }, 0.15, inDur) + fx(q('.cp'), { opacity: 0 }, { opacity: 1 }, 0.1, 0.35) + `tl.set(${JSON.stringify('#' + sc + '-q')},{textContent:''},0);` + `tl.fromTo(${JSON.stringify(q('.caret'))},{opacity:1},{opacity:0,duration:0.4,repeat:${Math.max(1, Math.floor(dur / 0.4) - 1)},yoyo:true,ease:'steps(1)'},0.2);`;
    q0.forEach((_, k) => { motion += `tl.set(${JSON.stringify('#' + sc + '-q')},{textContent:${JSON.stringify(q0.slice(0, k + 1).join(''))}},${(t0 + k * per).toFixed(3)});`; });
    if (f.result) motion += fx(q('.res'), { opacity: 0, y: -10 }, { opacity: 1, y: 0 }, t0 + q0.length * per + 0.35, 0.35, 'back.out(2)');
  } else if (id === 'ac-ui-client-bubble') {
    const accent = /^#[0-9a-f]{6}$/i.test(f.accentColor || '') ? f.accentColor : tk.acc;
    const isDark = f.theme === 'dark';
    const cardBg = isDark ? 'rgba(18,20,28,0.88)' : '#fffefa';
    const cardInk = isDark ? '#f8fafc' : '#1b2623';
    const nameInk = isDark ? '#f8fafc' : '#1b2623';
    const msg = f.message || rows[0]?.label || '';
    const sender = f.sender || 'Client';
    const badge = (f.badgeText || Array.from(sender)[0] || 'C').slice(0, 3);
    const alignRight = /right$/.test(ac.dock || '');
    const bubbleRadius = alignRight ? '2.6cqmin .6cqmin 2.6cqmin 2.6cqmin' : '.6cqmin 2.6cqmin 2.6cqmin 2.6cqmin';
    body = `<div class="cb-head"><span class="cb-av" style="background:${esc(accent)}">${esc(badge)}</span><span class="cb-name">${esc(sender)}</span></div><div class="cb-msg">${esc(msg)}</div>`;
    css += `${q('.acc')}{display:flex;flex-direction:column;align-items:${alignRight ? 'flex-end' : 'flex-start'};background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;width:auto;max-width:min(84%,120cqmin);overflow:visible}`
      + `${q('.cb-head')}{display:inline-flex;align-items:center;${alignRight ? 'flex-direction:row-reverse;' : ''}gap:1.4cqmin;margin-bottom:1.1cqmin}`
      + `${q('.cb-av')}{width:5.4cqmin;height:5.4cqmin;border-radius:50%;display:grid;place-items:center;color:#fff;font:800 ${(2.8 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]};box-shadow:0 .6cqmin 1.8cqmin rgba(0,0,0,.22);flex:none}`
      + `${q('.cb-name')}{font:700 ${(3.1 * ac.subScale).toFixed(2)}cqmin/1.1 ${AC_FONTS.sans[1]};color:${nameInk};text-shadow:${isDark ? '0 1px 6px rgba(0,0,0,.65)' : '0 1px 4px rgba(255,255,255,.88)'};white-space:nowrap}`
      + `${q('.cb-msg')}{display:inline-block;padding:1.8cqmin 2.8cqmin;border-radius:${bubbleRadius};background:${cardBg};color:${cardInk};font:600 ${(3.9 * ac.valueScale).toFixed(2)}cqmin/1.3 ${AC_FONTS.sans[1]};box-shadow:0 1.2cqmin 3.4cqmin rgba(11,32,28,.22);border:.18cqmin solid ${isDark ? 'rgba(255,255,255,.16)' : 'rgba(27,38,35,.1)'};white-space:normal;max-width:100%}`;
    motion = fx(q('.acc'), { opacity: 0, y: 22, x: -6, scale: 0.94 }, { opacity: 1, y: 0, x: 0, scale: 1 }, 0, Math.min(inDur, 0.36), ease);
  } else if (id === 'ac-doc-recipe-card') {
    const isStickers = f.mode === 'stickers';
    if (isStickers) {
      body = `<div class="rc-stickers">${rows.map((r, i) => `<div class="rc-pill r${i}"><b class="rc-no">${i + 1}</b><span class="rc-lb">${esc(r.label)}</span>${r.value ? `<em class="rc-vl">${esc(r.value)}</em>` : ''}</div>`).join('')}</div>`;
      css += `${q('.acc')}{background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;overflow:visible;width:auto;max-width:min(${ac.width}%,140cqmin)}`
        + `${q('.rc-stickers')}{display:flex;flex-direction:column;gap:1.6cqmin;align-items:flex-start}`
        + `${q('.rc-pill')}{display:inline-flex;align-items:center;gap:1.6cqmin;padding:1cqmin 2.8cqmin 1cqmin 1.1cqmin;border-radius:99px;background:#ffe17b;color:#1b2623;box-shadow:0 .8cqmin 2cqmin rgba(27,38,35,.22);font:800 ${(3.7 * ac.valueScale).toFixed(2)}cqmin/1.1 ${AC_FONTS.sans[1]};white-space:nowrap}`
        + `${q('.rc-pill:nth-child(even)')}{background:#fffdf4}`
        + `${q('.rc-no')}{width:5.2cqmin;height:5.2cqmin;border-radius:50%;background:#1b2623;color:#fffdf4;display:grid;place-items:center;font:800 ${(3 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.mono[1]};flex:none}`
        + `${q('.rc-vl')}{font-style:normal;opacity:.68;font-size:.82em;font-weight:700}`;
      motion = '';
      rows.forEach((_, i) => { motion += fx(q(`.r${i}`), { opacity: 0, x: -24, scale: 0.9, rotation: i % 2 ? 3 : -3 }, { opacity: 1, x: 0, scale: 1, rotation: i % 2 ? 1.2 : -1.5 }, T(i), 0.36, 'back.out(1.7)'); });
    } else {
      body = head() + `<div class="rc-list">${rows.map((r, i) => `<div class="rc-row r${i}"><b class="rc-no">${String(i + 1).padStart(2, '0')}</b><span class="rc-lb">${esc(r.label)}</span>${r.value ? `<span class="rc-vl">${esc(r.value)}</span>` : ''}</div>`).join('')}</div>`;
      css += `${q('.rc-list')}{display:grid;gap:1.8cqmin}`
        + `${q('.rc-row')}{display:grid;grid-template-columns:5.6cqmin 1fr auto;gap:1.8cqmin;align-items:center;padding:1.4cqmin 2cqmin;border-radius:1.4cqmin;background:${rgba(tk.fg, 0.06)}}`
        + `${q('.rc-no')}{width:5.2cqmin;height:5.2cqmin;border-radius:50%;background:var(--acc);color:#fff;display:grid;place-items:center;font:800 ${(2.5 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.mono[1]}}`
        + `${q('.rc-lb')}{font-size:${(3.6 * ac.valueScale).toFixed(2)}cqmin;font-weight:700}`
        + `${q('.rc-vl')}{font-size:${(3.2 * ac.subScale).toFixed(2)}cqmin;font-weight:700;color:var(--acc);white-space:nowrap}`;
      rows.forEach((_, i) => { motion += fx(q(`.r${i}`), { opacity: 0, x: -16 }, { opacity: 1, x: 0 }, T(i), 0.35, ease); });
    }
  } else if (id === 'ac-ui-price-tag') {
    const pNum = parseNumber(f.price || '$1,280');
    const isBudget = f.mode === 'budget';
    body = `<div class="pt-wrap">${f.badge ? `<span class="pt-badge">${esc(f.badge)}</span>` : ''}${f.title ? `<div class="pt-title">${esc(f.title)}</div>` : ''}<div class="pt-main"><b class="vv pt-price" id="${sc}-price">${esc(f.price || '$1,280')}</b>${f.originalPrice ? `<s class="pt-orig">${esc(f.originalPrice)}</s>` : ''}</div>${isBudget && rows.length ? `<div class="pt-tiers">${rows.map((r, i) => `<div class="pt-tier t${i}"><span>${esc(r.value || r.label)}</span><small>${esc(r.label)}</small></div>`).join('')}</div>` : ''}${f.cta ? `<span class="pt-cta">${esc(f.cta)}</span>` : ''}</div>`;
    css += `${q('.pt-wrap')}{display:flex;flex-direction:column;gap:1.5cqmin;align-items:flex-start}`
      + `${q('.pt-badge')}{display:inline-flex;align-items:center;padding:.7cqmin 1.9cqmin;border-radius:99px;background:var(--acc);color:#fff;font:800 ${(2.6 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]};letter-spacing:.04em;white-space:nowrap}`
      + `${q('.pt-title')}{font-size:${(4 * ac.titleScale).toFixed(2)}cqmin;font-weight:800;letter-spacing:-.01em}`
      + `${q('.pt-main')}{display:flex;align-items:baseline;gap:2cqmin;flex-wrap:wrap}`
      + `${q('.pt-price')}{font-size:${(9.6 * ac.valueScale).toFixed(2)}cqmin;font-weight:900;color:var(--acc);line-height:1;letter-spacing:-.03em}`
      + `${q('.pt-orig')}{font-size:${(4.1 * ac.subScale).toFixed(2)}cqmin;opacity:.55;font-weight:600;white-space:nowrap}`
      + `${q('.pt-tiers')}{display:grid;grid-template-columns:repeat(${Math.max(1, rows.length)},minmax(0,1fr));gap:1.4cqmin;width:100%;margin-top:.8cqmin}`
      + `${q('.pt-tier')}{display:flex;flex-direction:column;align-items:center;gap:.5cqmin;padding:1.4cqmin;border-radius:1.4cqmin;background:${rgba(tk.fg, 0.08)};font-weight:800;font-size:${(3.4 * ac.subScale).toFixed(2)}cqmin}`
      + `${q('.pt-tier small')}{font-size:.7em;opacity:.7;font-weight:600}`
      + `${q('.pt-cta')}{margin-top:.6cqmin;display:inline-flex;align-items:center;padding:1.1cqmin 2.6cqmin;border-radius:99px;background:var(--fg);color:var(--bg);font:700 ${(2.8 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]};white-space:nowrap}`;
    motion += (pNum.ok ? counter(`#${sc}-price`, pNum, 0, 0.12, 0.85) : '') + (f.badge ? fx(q('.pt-badge'), { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1 }, 0.18, 0.35, 'back.out(2)') : '');
    if (isBudget) rows.forEach((_, i) => { motion += fx(q(`.t${i}`), { opacity: 0, y: 14 }, { opacity: 1, y: 0 }, T(i), 0.32, ease); });
  } else if (id === 'ac-person-lower-third') {
    const accent = /^#[0-9a-f]{6}$/i.test(f.accentColor || '') ? f.accentColor : tk.acc;
    const isBug = f.variant === 'brand-bug';
    if (isBug) {
      body = `<div class="lt-bug">${f.tag ? `<span class="lt-tag" style="background:${esc(accent)}">${esc(f.tag)}</span>` : ''}<span class="lt-word">${esc(f.title || 'BRAND')}</span>${f.subtitle ? `<span class="lt-sub">${esc(f.subtitle)}</span>` : ''}</div>`;
      css += `${q('.acc')}{background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;width:auto;overflow:visible}`
        + `${q('.lt-bug')}{display:inline-flex;flex-direction:column;gap:.5cqmin;text-shadow:0 .4cqmin 1.8cqmin rgba(0,0,0,.55)}`
        + `${q('.lt-tag')}{align-self:flex-start;padding:.45cqmin 1.4cqmin;border-radius:99px;color:#111;font:800 ${(2.1 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]};letter-spacing:.1em;text-shadow:none}`
        + `${q('.lt-word')}{font:800 ${(5.2 * ac.titleScale).toFixed(2)}cqmin/1.05 ${AC_FONTS.sans[1]};letter-spacing:.09em;color:#fff;white-space:nowrap}`
        + `${q('.lt-sub')}{font:600 ${(2.6 * ac.subScale).toFixed(2)}cqmin/1.2 ${AC_FONTS.sans[1]};letter-spacing:.08em;color:rgba(255,255,255,.86);white-space:nowrap}`;
      motion = fx(q('.lt-bug'), { opacity: 0, y: 12 }, { opacity: 1, y: 0 }, 0, Math.min(inDur, 0.35), ease);
    } else {
      body = `<div class="lt-card"><i class="lt-bar" style="background:${esc(accent)}"></i><div class="lt-tx">${f.tag ? `<span class="lt-chip" style="color:${esc(accent)}">${esc(f.tag)}</span>` : ''}<div class="lt-name">${esc(f.title || 'Name')}</div>${f.subtitle ? `<div class="lt-role">${esc(f.subtitle)}</div>` : ''}</div></div>`;
      css += `${q('.acc')}{background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;width:auto;max-width:min(82%,110cqmin);overflow:visible}`
        + `${q('.lt-card')}{display:flex;align-items:stretch;gap:0;border-radius:1.6cqmin;overflow:hidden;background:rgba(26,22,21,.88);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 1.4cqmin 3.6cqmin rgba(0,0,0,.32);color:#fffdf4}`
        + `${q('.lt-bar')}{width:1.1cqmin;flex:none}`
        + `${q('.lt-tx')}{padding:2cqmin 3.4cqmin 2cqmin 2.6cqmin;display:flex;flex-direction:column;gap:.5cqmin}`
        + `${q('.lt-chip')}{font:700 ${(2.2 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.mono[1]};letter-spacing:.1em;text-transform:uppercase}`
        + `${q('.lt-name')}{font:700 ${(6 * ac.titleScale).toFixed(2)}cqmin/1.05 ${AC_FONTS.serif[1]};font-style:italic;white-space:nowrap}`
        + `${q('.lt-role')}{font:600 ${(2.9 * ac.subScale).toFixed(2)}cqmin/1.15 ${AC_FONTS.sans[1]};letter-spacing:.08em;color:${esc(accent)};opacity:.95;white-space:nowrap}`;
      motion = fx(q('.lt-card'), { opacity: 0, x: -24 }, { opacity: 1, x: 0 }, 0, Math.min(inDur, 0.38), ease);
    }
  } else if (id === 'ac-custom-mg') {
    const spec = props.mgSpec && typeof props.mgSpec === 'object' ? props.mgSpec : {};
    const accent = /^#[0-9a-f]{6}$/i.test(f.accentColor || '') ? f.accentColor : tk.acc;
    const interp = (tpl) => String(tpl || '').replace(/\{\{([a-zA-Z0-9_-]{1,32})\}\}/g, (_, k) => esc(f[k] ?? ''));
    const safeHtml = spec.html ? interp(spec.html).replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\bon[a-z]+\s*=/gi, 'data-blocked=') : '';
    const safeSvg = spec.svg ? interp(spec.svg).replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\bon[a-z]+\s*=/gi, 'data-blocked=') : '';
    const safeCss = spec.css ? String(spec.css).replace(/<\/style>/gi, '') : '';
    if (safeHtml || safeSvg) {
      body = `${safeSvg ? `<div class="mg-svg">${safeSvg}</div>` : ''}${safeHtml ? `<div class="mg-html">${safeHtml}</div>` : ''}`;
      css += `${q('.acc')}{background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;width:auto;max-width:100%;overflow:visible}${safeCss}`;
    } else {
      body = `<div class="mg-card" style="border-color:${esc(accent)}">${f.badge ? `<span class="mg-badge" style="background:${esc(accent)}">${esc(f.badge)}</span>` : ''}${f.title ? `<div class="mg-title">${esc(f.title)}</div>` : ''}${f.subtitle ? `<div class="mg-sub">${esc(f.subtitle)}</div>` : ''}${rows.filter((r) => r.label && r.value).length ? `<div class="mg-rows">${rows.filter((r) => r.label && r.value).map((r) => `<div class="mg-r"><span>${esc(r.label)}</span><b>${esc(r.value)}</b></div>`).join('')}</div>` : ''}</div>`;
      css += `${q('.acc')}{background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;width:auto;max-width:min(86%,120cqmin);overflow:visible}`
        + `${q('.mg-card')}{padding:2.4cqmin 3.2cqmin;border-radius:1.8cqmin;background:rgba(16,18,28,.86);border:.28cqmin solid;color:#fff;box-shadow:0 1.4cqmin 3.6cqmin rgba(0,0,0,.32)}`
        + `${q('.mg-badge')}{display:inline-flex;padding:.5cqmin 1.4cqmin;border-radius:99px;font:700 ${(2.2 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]};color:#fff;margin-bottom:1cqmin}`
        + `${q('.mg-title')}{font:800 ${(5.2 * ac.titleScale).toFixed(2)}cqmin/1.12 ${AC_FONTS.sans[1]}}`
        + `${q('.mg-sub')}{font:500 ${(3.1 * ac.subScale).toFixed(2)}cqmin/1.3 ${AC_FONTS.sans[1]};opacity:.8;margin-top:.8cqmin}`
        + `${q('.mg-rows')}{display:grid;gap:1cqmin;margin-top:1.4cqmin}`
        + `${q('.mg-r')}{display:flex;justify-content:space-between;gap:2.4cqmin;font-size:${(3 * ac.valueScale).toFixed(2)}cqmin}`;
    }
    motion = fx(q('.acc'), { opacity: 0, y: 14, scale: 0.96 }, { opacity: 1, y: 0, scale: 1 }, 0, Math.min(inDur, 0.35), ease);
  }
  let pipHtml = '', pipWrap = false;
  if (ac.pip !== 'none' && skinEd !== undefined) {
    const src = ac.pipSrc || '/showcase-media/girl-talk-sofa.mp4', pk = paperKit(q, ac, tk);
    const media = /\.(jpe?g|png|webp)$/i.test(src) ? `<img src="${esc(src)}" alt="">` : `<video src="${esc(src)}" muted playsinline autoplay loop preload="auto"></video>`;
    pipHtml = `<div class="pip pip-${ac.pip}">${media}${ac.pipName ? `<span class="pn">${esc(ac.pipName)}</span>` : ''}</div>`;
    pipWrap = ac.pip === 'left';
    css += `${q('.pipwrap')}{display:flex;align-items:stretch;gap:3cqmin;width:min(96%,160cqmin)}${q('.pipwrap>.acc')}{flex:1;min-width:0}${q('.pip')}{position:relative;overflow:hidden;background:#ddd;border:.28cqmin solid ${pk.ink};box-shadow:1cqmin 1cqmin 0 ${pk.acc}}${q('.pip video,.pip img')}{width:100%;height:100%;object-fit:cover;display:block}${q('.pip-left')}{flex:0 0 34%;border-radius:2.2cqmin;aspect-ratio:3/4}${q('.acc:has(.pip-circle)')}{overflow:visible;margin-right:8cqmin;margin-top:8cqmin}${q('.pip-circle')}{position:absolute;right:-8cqmin;top:-10cqmin;width:21cqmin;height:21cqmin;border-radius:50%;border-width:.5cqmin;box-shadow:0 0 0 .9cqmin ${pk.acc},0 2cqmin 4cqmin rgba(0,0,0,.25);z-index:3}${q('.pn')}{position:absolute;left:1.6cqmin;bottom:1.6cqmin;padding:.7cqmin 1.8cqmin;border-radius:99px;background:${pk.card};color:${pk.ink};font:700 ${(2.4 * ac.subScale).toFixed(2)}cqmin/1 ${AC_FONTS.sans[1]}}${q('.pip-circle .pn')}{display:none}`;
    motion += fx(q('.pip'), { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1 }, 0.15, 0.5, 'back.out(1.6)');
  }
  const post = acStyleLayer(q, R, ac, tk, id);
  css += post.css;
  const inner = `<div class="acc skin-${ac.skin}">${post.before}${body}${ac.pip === 'circle' ? pipHtml : ''}</div>`;
  const html = `<div id="${sc}-ac" class="dock-${ac.dock}">${pipWrap ? `<div class="pipwrap">${pipHtml}${inner}</div>` : inner}</div>`;
  // 同一元素第二段起的 fromTo 不預先套用起始值，否則向後拖播放頭會殘留後段狀態。
  const prelude = `var __acSeen={};function __acFT(t,f,v,p){if(typeof t==='string'){if(__acSeen[t])v=Object.assign({},v,{immediateRender:false});__acSeen[t]=1;}return tl.fromTo(t,f,v,p);}`;
  motion += post.motion(fx);
  return { html, css, gsapScript: prelude + motion.replaceAll('tl.fromTo(', '__acFT(') };
}

// 驗收用：起、中、末三個時間點（相對圖層起點，秒）。
export function acCheckTimes(id, ac, dur, inDur = 0.45, outDur = 0.3) {
  const n = ac.rows.length, mid = n ? rowTime(ac, Math.floor((n - 1) / 2)) + 0.5 : dur / 2;
  return [Math.min(dur, inDur + 0.15), Math.min(dur - 0.2, mid), Math.max(0, dur - Math.max(outDur, 0.05) - 0.15)].map((x) => Math.round(x * 100) / 100);
}

// 剪輯器與展示庫共用的創作者分類（調色濾鏡與轉場在剪輯器另有獨立面板，此處仍收錄轉場類動態效果）。
export const CREATOR_GROUP_ORDER = ['hook', 'person', 'chart', 'doc', 'ui', 'title', 'collage', 'grade'];
const RECIPE_GROUP = { H: 'hook', C: 'title', L: 'collage', P: 'collage', X: 'grade', M: 'ui', V: 'title', B: 'doc' };
const BEHIND = /orbit|behind|editors|target|gradword|tunnel/;
export function creatorGroupOf(id, meta, recipeGroup) {
  const ac = acMeta(id);
  if (ac) return ac.cat;
  // 人手核對過嘅舊效果分類（2026-12-13）：按實際畫面用途，唔跟舊配方代號。
  const FIX = { A004: 'ui', A028: 'title', A033: 'doc', A063: 'hook', A044: 'ui', 'mf-flicker': 'hook' };
  if (FIX[id]) return FIX[id];
  if (meta?.defaultBehind || BEHIND.test(id) || ['A001', 'A015', 'A018', 'A020', 'A025', 'A051', 'A055', 'A064'].includes(id)) return 'person';
  if (/chart|stat|count|motivation|meter/.test(id) || ['A007', 'A011', 'A017', 'A057'].includes(id)) return 'chart';
  if (/steps|list|checklist|connected|tag-wall|marker/.test(id) || ['A005', 'A035', 'A043', 'A045', 'A060'].includes(id)) return 'doc';
  if (meta?.category === 'social-card' || /chat|comment|prompt|browser|ui-|social/.test(id) || ['A009', 'A010', 'A022', 'A026', 'A038', 'A042', 'A046', 'A047', 'A048', 'A061', 'A062'].includes(id)) return 'ui';
  if (meta?.category === 'multi-media') return 'collage';
  if (/hook|intro|last|direction|burnout/.test(id) || ['A050', 'A065', 'A014', 'A016', 'A036'].includes(id)) return 'hook';
  if (recipeGroup && RECIPE_GROUP[recipeGroup]) return RECIPE_GROUP[recipeGroup];
  return 'title';
}

// 可複製即用提示詞：完全由「目前檢視欄數值」組成，剪輯器與展示庫共用同一函數。
export function acPrompt(item, renderLayer) {
  const id = item.presetId, m = acMeta(id);
  if (!m) return '';
  const props = item.props || {}, ac = normalizeAc(id, props.ac), tk = acTokens(ac), f = ac.fields;
  const dur = Number(item.duration) || m.dur, ease = props.ease || 'apple-out', inDur = Number(props.inDur ?? 0.45), outDur = Number(props.outDur ?? 0.3);
  const name = m.labels[0], cols = AC_COLUMN_LABELS[m.valueKind];
  const rowsTxt = ac.rows.map((r, i) => `${i + 1}. ${cols[0]}「${r.label}」｜${cols[1]}「${m.valueKind === 'mark' ? AC_MARKS[r.value] || r.value : r.value}」${cols[2] ? `｜${cols[2]}「${r.value2 ?? ''}」` : ''}｜觸發 ${rowTime(ac, i).toFixed(2)} 秒`).join('\n');
  const fieldsTxt = Object.entries(f).filter(([, v]) => v !== '').map(([k, v]) => `${AC_FIELD_LABELS[k] || k}「${v}」`).join('；');
  const raw = renderLayer ? renderLayer({ ...item, duration: dur, props: { ...props, ac } }) : '';
  const css = (raw.match(/<style>([\s\S]*?)<\/style>/)?.[1] || '').replace(/@font-face\s*\{[^}]*\}/g, '').replace(/\s+/g, ' ').trim();
  const html = (raw.split('</style>')[1]?.split('<script>')[0] || '').replace(/\s+/g, ' ').trim();
  const motion = (raw.split('var tl = gsap.timeline({ paused: true });')[1]?.split('window.__timelines')[0] || '').replace(/\s+/g, ' ').trim();
  const checks = acCheckTimes(id, ac, dur, inDur, outDur);
  const apply = { kind: 'mofast', presetId: id, start: 0, duration: dur, behindPerson: !!item.behindPerson, props: { ease, inDur, outDur, ac } };
  return [
    `製作一段 ${dur} 秒的「${name}」動態圖層（${m.labels[1]}）。${m.desc[0]}。畫幅：9:16 直幅與 16:9 橫幅皆可，元素以畫布短邊（cqmin）為單位縮放，兩種比例都不爆框。`,
    `可替換文字：${fieldsTxt || '（無）'}。\n逐列數據（共 ${ac.rows.length} 列，按此次序與秒數出場）：\n${rowsTxt}`,
    `視覺設定：色板「${AC_PALETTES[ac.palette].name}」；主色 ${tk.acc}、底卡 ${tk.bg}（不透明度 ${ac.cardOpacity}%）、文字 ${tk.fg}；邊框 ${ac.border}px、陰影 ${ac.shadow}%、磨砂 ${ac.frost}px、圓角 ${ac.radius}px。字體「${AC_FONTS[ac.font][0]}」，字重 ${ac.weight}；主標 ×${ac.titleScale}、副標 ×${ac.subScale}、數值 ×${ac.valueScale}。停靠「${AC_DOCKS[ac.dock][0]}」，卡片闊 ${ac.width}%，安全邊距 ${ac.margin}%。配色組合「${AC_COMBOS[ac.combo].name}」${tk.acc2 ? `（第二強調 ${tk.acc2}、紙底 ${tk.paper}）` : ''}；卡片風格「${AC_SKINS[ac.skin]}」${(ac.skin === 'scrap' || ac.skin === 'doodle') ? (ac.deco ? '，含裝飾' : '，無裝飾') : ''}；字體堆疊 ${AC_FONTS[ac.font][1]}；文字加工「${AC_TEXT_FX[ac.textFx]}」${ac.textFxColor ? ` ${ac.textFxColor}` : ''}；字距 ${ac.tracking}em、行距 ${ac.lineHeight}；擺放「${AC_TILTS[ac.tilt]}」。`,
    `節奏：首列 ${ac.start} 秒出場，之後每列相隔 ${ac.stagger} 秒（個別列另有指定秒數者以上表為準）；入場 ${inDur} 秒，緩動 ${ease}（GSAP ${EASE[ease] || 'power3.out'}）；${outDur > 0.05 ? `最後 ${outDur} 秒淡出。` : '結尾不淡出，停在最後一幀。'}數值以「由 0 跳到目標值」呈現，保留原本的前綴、千位逗號、小數位與單位。`,
    `合成：${item.behindPerson ? '先鋪原片，再放本圖層，最上層疊回同幀真人 alpha（人物在前）。' : '疊在原片上方；底片不變，圖層位置與時間固定。'}不要額外加入標誌、示範水印或其他鏡頭。`,
    css && `實作參照（外框為滿幅容器，container-type:size；其他剪片工具照搬尺寸、錨點及關鍵幀即可重現）：\n版式 CSS：${css}\n圖層結構：${html}\n秒制關鍵幀（tl 為 GSAP 時間線，最後一項為開始秒數；__acFT 等同 tl.fromTo）：${motion}`,
    `驗收：檢查 ${checks.map((t) => t + ' 秒').join('、')} 三幀——第一幀主體已入場、中段數據或標記正在變化、最後一幀全部文字完整可讀；人物眼口不被遮住，文字不出畫框，顏色與上述設定一致。`,
    `Alter Cut 一鍵套用（MCP altercut_update_timeline 的 patch.layers 其中一項，或 CLI 匯入 JSON）：\n${JSON.stringify(apply)}`,
  ].filter(Boolean).join('\n\n');
}
