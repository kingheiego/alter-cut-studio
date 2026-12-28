// 濾鏡同轉場嘅名稱：每行「代號|繁中|英|韓|日」。
// 規矩：名稱只講睇得到嘅色調或動作；唔用菲林牌子、相機牌子、電影名、導演名。代號係舊工程用，唔可以改。
const FILTERS = `
none|原色|Original|원본|オリジナル
alpine|高山冷調|Alpine cool|산정의 차가움|高原の涼しさ
amber|夕陽琥珀|Golden hour|노을빛 호박|夕陽の琥珀
silver|銀鹽黑白|Silver black and white|은빛 흑백|銀塩モノクロ
pastel|柔霧粉彩|Soft pastel|부드러운 파스텔|やわらかパステル
faded|褪色底片|Faded film|바랜 필름|色あせたフィルム
vivid|鮮明山色|Vivid landscape|선명한 풍경|鮮やかな風景
matcha-latte|抹茶拿鐵|Matcha latte|말차 라테|抹茶ラテ
peach-soda|蜜桃汽水|Peach soda|복숭아 소다|ピーチソーダ
tokyo-night|夜行列車|Night train|밤 열차|夜行列車
kodak-gold|暖金日常|Warm gold daily|따뜻한 금빛 일상|暖かな金色の日常
cine-teal|青橙對比|Teal and orange|청록과 주황|青緑とオレンジ
ocean-mint|海鹽薄荷|Ocean mint|바다 민트|海塩ミント
ink-noir|墨色低調|Ink noir|먹빛 어둠|墨色のノワール
sakura|櫻花霧粉|Sakura mist|벚꽃 안개|桜がすみ
seoul-clean|清透白皙|Clear and fair|맑고 환한 피부|透明感のある肌
emerald-cine|翡翠綠影|Emerald shade|에메랄드 그림자|エメラルドの影
arctic-blue|極地冰藍|Arctic blue|극지 블루|極地ブルー
matte-doc|霧面紀錄|Matte documentary|무광 다큐|マットな記録
nordic-grey|冷灰極簡|Cool grey minimal|차가운 회색|クールグレー
deep-glow|高光柔暈|Deep glow|깊은 빛 번짐|深いグロー
vhs-tape|錄影帶|Video tape|비디오테이프|ビデオテープ
film-stock|粗粒底片|Grainy film|거친 필름|粗い粒子
halation|暖紅光暈|Warm halation|붉은 빛 번짐|赤いにじみ
vignette|暗角聚光|Vignette|비네트|周辺を暗く
paper-grain|紙紋|Paper grain|종이 결|紙の質感
warm-leak|暖色漏光|Warm light leak|따뜻한 빛샘|暖色の光漏れ
mono-warm-selenium|暖調黑白|Warm mono|따뜻한 흑백|暖色モノクロ
mono-cyanotype|藍曬|Cyanotype|청사진|青写真
`;
const TRANSITIONS = `
whip-left|向左甩鏡|Whip left|왼쪽 휩|左へウィップ
whip-right|向右甩鏡|Whip right|오른쪽 휩|右へウィップ
film-burn|底片燒灼|Film burn|필름 번|フィルムの焼け
shutter-blink|快門閃切|Shutter blink|셔터 깜빡임|シャッター
page-peel|翻頁|Page peel|페이지 넘기기|ページめくり
slide-down|向下滑入|Slide down|아래로 슬라이드|下へスライド
slide-left|向左推入|Slide left|왼쪽 슬라이드|左へスライド
slide-right|向右推入|Slide right|오른쪽 슬라이드|右へスライド
clock-wipe|時鐘掃描|Clock wipe|시계 와이프|時計ワイプ
dip-white|白場過渡|Dip to white|흰색 전환|白フェード
brush-stroke|毛筆橫掃|Brush stroke|붓 터치|筆のひと掃き
`;
const parse = (s) => Object.fromEntries(s.trim().split('\n').map((l) => { const [id, ...n] = l.split('|'); return [id, n]; }));
export const FILTER_NAMES = parse(FILTERS), TRANSITION_NAMES = parse(TRANSITIONS);
