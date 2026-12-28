// 口播文字嘅現成選擇：位置、字體組合、配色、大細、特效字，同一按套晒嘅組合。成個效果或者單獨一句都用得；揀完照樣可以再改
export const PLACES = ['top-left', 'top', 'top-right', 'left', 'middle', 'right', 'bottom-left', 'bottom', 'bottom-right'];
export const PLACE_NAMES = { 'top-left': ['左上', 'Top left', '왼쪽 위', '左上'], top: ['上方', 'Top', '위', '上'], 'top-right': ['右上', 'Top right', '오른쪽 위', '右上'], left: ['左邊', 'Left', '왼쪽', '左'], middle: ['中間', 'Middle', '가운데', '中央'], right: ['右邊', 'Right', '오른쪽', '右'], 'bottom-left': ['左下', 'Bottom left', '왼쪽 아래', '左下'], bottom: ['下方', 'Bottom', '아래', '下'], 'bottom-right': ['右下', 'Bottom right', '오른쪽 아래', '右下'] };
const F = (id, names, role, fat = role) => ({ id, names, role: { zh: role[0], en: role[1], ko: role[2], ja: role[3] }, fat: { zh: [fat[0], 'notosanstc'], en: [fat[1]], ko: [fat[2], 'notosanskr'], ja: [fat[3], 'notosansjp'] } });
export const FONT_SETS = [
  F('clean', ['俐落粗體', 'Clean bold', '깔끔한 굵은체', 'すっきり太字'], ['notosanstc', 'montserrat', 'notosanskr', 'notosansjp']),
  F('heavy', ['厚重標題', 'Heavy title', '묵직한 제목', '重い見出し'], ['notosanstc', 'anton', 'blackhansans', 'delagothic'], ['sweigothicleg', 'anton', 'blackhansans', 'delagothic']),
  F('round', ['圓潤親切', 'Friendly round', '둥근 글씨', '丸くやさしい'], ['chirongoroundtc', 'poppins', 'jua', 'mplusrounded'], ['sweixdpearl', 'poppins', 'jua', 'mochiypop']),
  F('serif', ['雜誌襯線', 'Magazine serif', '잡지 명조', '雑誌の明朝'], ['notoseriftc', 'playfair', 'notoserifkr', 'shipporiminchob1']),
  F('contrast', ['黑體配襯線', 'Sans and serif', '고딕과 명조', 'ゴシックと明朝'], ['notosanstc', 'archivoblack', 'notosanskr', 'notosansjp'], ['notoseriftc', 'abril', 'notoserifkr', 'shipporiminchob1']),
  F('playful', ['活潑跳脫', 'Playful', '발랄하게', '元気な文字'], ['sweibonesans', 'rubik', 'jua', 'mochiypop'], ['sweibonesans', 'chango', 'bagelfatone', 'mochiypop']),
  F('poster', ['海報大字', 'Poster', '포스터', 'ポスター'], ['sweifansans', 'kanit', 'dohyeon', 'rocknroll'], ['sweifansans', 'bowlbyone', 'gasoekone', 'rocknroll']),
  F('story', ['溫柔故事', 'Soft story', '잔잔한 이야기', 'やさしい物語'], ['notoseriftc', 'fraunces', 'notoserifkr', 'shipporiminchob1'], ['sweimeatball', 'fraunces', 'notoserifkr', 'shipporiminchob1']),
];
// c＝[字, 重點字, 邊同陰影]
export const TONES = [
  { id: 'sun', names: ['白配陽光黃', 'White and yellow', '흰색·노랑', '白と黄'], c: ['#fffaf0', '#ffd54a', '#120f0c'] }, { id: 'lime', names: ['白配青檸', 'White and lime', '흰색·라임', '白とライム'], c: ['#fffdf5', '#c8f558', '#10130c'] },
  { id: 'mint', names: ['白配薄荷', 'White and mint', '흰색·민트', '白とミント'], c: ['#fbfffd', '#7df2c8', '#0c1411'] }, { id: 'sky', names: ['白配天藍', 'White and sky blue', '흰색·하늘', '白と空色'], c: ['#fbfdff', '#8fd3ff', '#0d1218'] },
  { id: 'lilac', names: ['白配淡紫', 'White and lilac', '흰색·라일락', '白とライラック'], c: ['#fdfbff', '#d6c2ff', '#120f18'] }, { id: 'pink', names: ['白配粉紅', 'White and pink', '흰색·분홍', '白とピンク'], c: ['#fffbfd', '#ffa8d2', '#170f13'] },
  { id: 'peach', names: ['白配蜜桃', 'White and peach', '흰색·복숭아', '白とピーチ'], c: ['#fffbf8', '#ffb199', '#180f0c'] }, { id: 'orange', names: ['白配橙', 'White and orange', '흰색·주황', '白とオレンジ'], c: ['#fffaf2', '#ffab4a', '#160f08'] },
  { id: 'white', names: ['全白', 'All white', '모두 흰색', 'すべて白'], c: ['#ffffff', '#ffffff', '#111318'] }, { id: 'gold', names: ['黃配白', 'Yellow and white', '노랑·흰색', '黄と白'], c: ['#ffdf6b', '#ffffff', '#140f07'] },
  { id: 'ink', names: ['墨黑配紅', 'Ink and red', '먹색·빨강', '墨と赤'], c: ['#17130f', '#b81f16', '#fffaf0'] }, { id: 'navy', names: ['深藍配藍', 'Navy and blue', '남색·파랑', '紺と青'], c: ['#10203a', '#1c4fc4', '#f7fbff'] },
];
export const SIZES = [{ id: 80, names: ['細', 'Small', '작게', '小'] }, { id: 100, names: ['標準', 'Normal', '보통', '標準'] }, { id: 125, names: ['大', 'Large', '크게', '大'] }, { id: 150, names: ['特大', 'Extra large', '아주 크게', '特大'] }];
export const FINISHES = [{ id: '', names: ['乾淨', 'Clean', '깔끔하게', 'シンプル'] }, { id: 'thick', names: ['粗邊', 'Thick edge', '굵은 테두리', '太いふち'] }, { id: 'solid', names: ['立體', 'Raised', '입체', '立体'] }, { id: 'glow', names: ['發光', 'Glow', '빛나게', '光る'] }, { id: 'double', names: ['雙邊', 'Double edge', '이중 테두리', '二重のふち'] }];
export const LOOKS = [
  { id: 'fresh', names: ['清爽口播', 'Fresh talk', '산뜻한 토크', 'さわやかトーク'], font: 'clean', tone: 'sun', size: 100, finish: '' }, { id: 'loud', names: ['大聲開場', 'Loud opener', '강한 오프닝', '強いつかみ'], font: 'heavy', tone: 'lime', size: 125, finish: 'thick' },
  { id: 'warm', names: ['親切分享', 'Warm share', '다정한 이야기', '親しみトーク'], font: 'round', tone: 'peach', size: 100, finish: '' }, { id: 'press', names: ['雜誌專訪', 'Interview', '잡지 인터뷰', '雑誌インタビュー'], font: 'serif', tone: 'white', size: 100, finish: '' },
  { id: 'sale', names: ['優惠快訊', 'Deal alert', '할인 소식', 'お得情報'], font: 'poster', tone: 'gold', size: 125, finish: 'solid' }, { id: 'night', names: ['夜晚霓虹', 'Night neon', '밤의 네온', '夜のネオン'], font: 'round', tone: 'sky', size: 100, finish: 'glow' },
  { id: 'vlog', names: ['生活日常', 'Daily vlog', '일상 브이로그', '日常ブログ'], font: 'playful', tone: 'pink', size: 100, finish: 'double' }, { id: 'lesson', names: ['教學重點', 'Lesson notes', '강의 핵심', '授業の要点'], font: 'contrast', tone: 'mint', size: 100, finish: '' },
  { id: 'story', names: ['慢慢講故事', 'Slow story', '천천히 이야기', 'ゆっくり物語'], font: 'story', tone: 'lilac', size: 100, finish: '' }, { id: 'bright', names: ['淺色畫面', 'Bright footage', '밝은 화면', '明るい画面'], font: 'clean', tone: 'ink', size: 100, finish: 'thick' },
];
const has = (list, id) => list.some((q) => q.id === id), HEX = /^#[0-9a-f]{6}$/i;
export const setOf = (id) => FONT_SETS.find((q) => q.id === id) || null, toneOf = (id) => TONES.find((q) => q.id === id)?.c || null, lookOf = (id) => LOOKS.find((q) => q.id === id) || null;
// 一句字自己嘅樣：只留合法而又有改過嘅
export function cleanStyle(x) {
  const size = Math.round(Number(x?.size)), hue = String(x?.hue || '').toLowerCase();
  return { ...(has(FONT_SETS, x?.font) ? { font: x.font } : {}), ...(has(TONES, x?.tone) ? { tone: x.tone } : {}), ...(HEX.test(hue) ? { hue } : {}), ...(x?.finish !== undefined && x.finish !== null && (has(FINISHES, x.finish) || x.finish === 'none') ? { finish: x.finish || 'none' } : {}), ...(Number.isFinite(size) && size >= 50 && size <= 200 && size !== 100 ? { size } : {}) };
}
