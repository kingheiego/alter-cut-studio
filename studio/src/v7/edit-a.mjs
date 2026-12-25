const GRAIN = ['grain', ['紙紋深淺', 'Paper texture', '종이 질감', '紙の質感'], 0, 200, 100];
const SMALL = ['小字', 'Small text', '작은 글', '小さい文字'];
export const EDIT_A = {
  'v7-band-title': {
    colors: [['大標題', 'Title', '제목', '見出し'], ['補充字', 'Support line', '보조 문구', '補足'], ['角落小字', 'Corner note', '모서리 글', '隅の小文字']],
    parts: [['title', 0], ['sub', 1], ['note', 2], ['cut', null, ['人像讓位（換片可收起）', 'Person cut-out (hide for other footage)', '인물 자리 (다른 영상이면 숨기기)', '人物の抜き（別の映像では非表示に）']]],
    knobs: [['size', ['字的大小', 'Letter size', '글자 크기', '文字の大きさ'], 50, 112, 100], ['sink', ['藏在人後多少', 'How far behind him', '인물 뒤로 들어간 정도', '人物の後ろに隠れる量'], 0, 190, 100], ['grain', ['顆粒', 'Grain', '입자', '粒子'], 0, 200, 100]],
  },
  'v7-neon-strips': {
    colors: [['大膠紙', 'Big tape', '큰 테이프', '大きなテープ'], ['白膠紙', 'White tape', '흰 테이프', '白いテープ'], ['字', 'Lettering', '글자', '文字']],
    parts: [['s0', 0], ['s1', 1], ['s2', 2], ['s3', 3]],
    knobs: [['lean', ['跟隨透視', 'Follow perspective', '원근 따라가기', '遠近に合わせる'], 0, 130, 100], ['ribs', ['坑紋摺痕', 'Shutter creases', '셔터 주름', '溝の折り目'], 0, 200, 100], ['pad', ['膠紙闊度', 'Tape width', '테이프 폭', 'テープの幅'], 80, 160, 100]],
  },
  'v7-riso-sale': {
    colors: [['西柚版油墨', 'Fruit ink', '자몽 잉크', '果実のインク'], ['大字版油墨', 'Lettering ink', '글자 잉크', '文字のインク'], ['西柚內文', 'Text in the fruit', '자몽 안 글자', '果実の中の文字']],
    parts: [['title', 0], ['detail', 1], ['number', 2], ['burst', null, ['整片西柚', 'Grapefruit slice', '자몽 조각', '果実の輪切り']]],
    knobs: [['offset', ['套印錯位', 'Misregistration', '인쇄 어긋남', '版ずれ'], 0, 350, 100], ['dots', ['網點深淺', 'Halftone', '망점', '網点'], 0, 200, 100], ['grain', ['油墨斑駁', 'Ink speckle', '잉크 얼룩', 'インクのむら'], 0, 200, 100]],
  },
  'v7-kraft-price': {
    colors: [['牛皮牌身', 'Kraft tag', '크라프트 태그', 'クラフトの値札'], ['劃走舊價的筆', 'Strike line', '취소선', '取り消し線'], ['墨色與牆上字', 'Ink and wall lettering', '잉크와 벽 글자', 'インクと壁の文字'], ['棉繩', 'Cotton string', '면끈', '綿ひも'], ['孔圈貼紙', 'Eyelet patch', '구멍 보강 스티커', '穴の補強シール']],
    parts: [['item', 0], ['was', 1], ['now', 2], ['stamp', 3], ['tag', null, ['整個吊牌', 'Whole tag', '태그 전체', '値札全体']], ['patch', null, ['孔圈貼紙', 'Eyelet patch', '구멍 보강 스티커', '穴の補強シール']], ['cord', null, ['棉繩', 'String', '끈', 'ひも'], 'bend'], ['point', null, ['繩結位置', 'Knot', '매듭 위치', '結び目'], 'anchor']],
    knobs: [['cord', ['繩粗幼', 'String thickness', '끈 굵기', 'ひもの太さ'], 30, 350, 100], ['wall', ['牆上字褪色', 'Wall lettering wear', '벽 글자 바램', '壁文字のかすれ'], 0, 200, 100], GRAIN],
  },
  'v7-crayon-point': {
    colors: [['圈與箭嘴', 'Ring and arrow', '동그라미와 화살표', '丸と矢印'], ['重點字與細字', 'Callout and note', '강조 글자와 메모', 'ポイントとメモの文字']],
    parts: [['title', 0], ['note', 1], ['ring', null, ['圓圈', 'Circle', '동그라미', '丸'], 'anchor'], ['arrow', null, ['箭嘴', 'Arrow', '화살표', '矢印'], 'ends']],
    knobs: [['ring', ['圈大細', 'Circle size', '원 크기', '丸の大きさ'], 40, 260, 100], ['line', ['線粗幼', 'Line thickness', '선 굵기', '線の太さ'], 30, 300, 100], ['rough', ['蠟筆粗糙', 'Wax texture', '크레용 거칠기', 'クレヨンの荒さ'], 0, 300, 100]],
  },
  'v7-rhinestone': {
    colors: [['水鑽', 'Stones', '큐빅', 'ストーン'], ['鑽底與摺位', 'Setting and folds', '바탕과 주름', '台座とひだ'], ['香檳色鑽', 'Champagne stones', '샴페인색 큐빅', 'シャンパン色の石'], ['小字', 'Small line', '작은 글', '小さい文字']],
    parts: [['title', 0], ['line', 1], ['glints', null, ['閃光', 'Glints', '반짝임', '輝き']]],
    knobs: [['gem', ['鑽粒大細', 'Stone size', '큐빅 크기', '石の大きさ'], 70, 190, 100], ['drape', ['垂墜弧度', 'Drape', '늘어진 정도', '布のたるみ'], -150, 300, 100], ['fold', ['布摺起伏', 'Satin folds', '천 주름', '布のひだ'], 0, 140, 100], ['glint', ['閃光強弱', 'Glint strength', '반짝임 세기', '輝きの強さ'], 0, 100, 90]],
  },
  'v7-arrow-sign': {
    colors: [['鐵皮漆色', 'Sign paint', '철판 칠', '鉄板の塗装'], ['鐵鏽', 'Rust', '녹', '錆'], ['字', 'Lettering', '글자', '文字'], ['鐵柱', 'Post', '기둥', '支柱']],
    parts: [['action', 0], ['next', 1], ['pole', null, ['鐵柱與地上的影', 'Post and ground shadow', '기둥과 땅 그림자', '支柱と地面の影']], ['sign', null, ['整塊箭嘴牌', 'Whole arrow', '화살표 간판 전체', '矢印看板全体']]],
    knobs: [['wear', ['生鏽與褪色', 'Rust and fading', '녹과 바램', '錆と色あせ'], 0, 200, 100], ['turn', ['轉向公路', 'Turn towards the road', '길 쪽으로 돌리기', '道路への向き'], 0, 130, 100]],
  },
};
