const GRAIN = ['grain', ['紙紋深淺', 'Paper texture', '종이 질감', '紙の質感'], 0, 200, 100];
export const EDIT_B = {
  'v7-ink-word': {
    colors: [['墨色', 'Ink', '먹색', '墨の色'], ['印章', 'Seal', '도장', '印'], ['整句', 'Full line', '전체 문장', '全文'], ['紙光與印章字', 'Paper light and seal text', '종이 빛과 도장 글자', '紙の光と印の文字']],
    parts: [['word', 0], ['sentence', 1], ['seal', 2], ['light', null, ['紙光', 'Paper light', '종이 빛', '紙の光']]],
    knobs: [['dry', ['飛白', 'Dry brush', '갈필', 'かすれ'], 0, 260, 100], ['light', ['紙光深淺', 'Paper light strength', '종이 빛 세기', '紙の光の強さ'], 0, 100, 35]],
  },
  'v7-chalk-slate': {
    colors: [['板身黑漆', 'Black paint', '검은 칠', '黒い塗料'], ['粉筆字', 'Chalk', '분필', 'チョーク'], ['斜條與漆印字', 'Stripes and painted text', '줄무늬와 인쇄 글자', '縞と印字'], ['露出的木', 'Bare wood', '드러난 나무', '見えている木']],
    parts: [['title', 0], ['scene', 1], ['take', 2], ['board', null, ['場記板', 'Board', '슬레이트', 'カチンコ']], ['arm', null, ['拍板臂', 'Clapper arm', '윗막대', '上の棒']], ['dust', null, ['粉塵', 'Chalk dust', '분필 가루', 'チョークの粉']]],
    knobs: [['open', ['板臂張開', 'Arm opening', '벌어짐', '開き具合'], 0, 260, 100], ['chalk', ['粉粒', 'Chalk grain', '분필 질감', '粉っぽさ'], 0, 190, 100], ['smear', ['抹粉痕', 'Smears', '문지른 자국', 'こすれた跡'], 0, 260, 100], ['worn', ['漆面磨損', 'Paint wear', '칠 벗겨짐', '塗料のはがれ'], 0, 260, 100]],
  },
  'v7-toy-blocks': {
    colors: [['第一色漆', 'First paint', '첫째 페인트', '一つ目の塗料'], ['第二色漆', 'Second paint', '둘째 페인트', '二つ目の塗料'], ['第三色漆與屋頂', 'Third paint and roof', '셋째 페인트와 지붕', '三つ目の塗料と屋根'], ['木色', 'Wood', '나무색', '木の色'], ['淺色字', 'Light letters', '밝은 글자', '明るい文字'], ['牆上鉛筆字', 'Pencil line on the wall', '벽의 연필 글씨', '壁の鉛筆の文字']],
    parts: [['title', 0], ['line', 1], ['plain', null, ['底板', 'Base board', '받침 블록', '土台の積み木']], ['roof', null, ['屋頂積木', 'Roof block', '지붕 블록', '屋根の積み木']]],
    knobs: [['messy', ['擺放凌亂', 'Uneven placing', '흐트러짐', '並べ方の乱れ'], 0, 250, 100], ['block', ['積木大細', 'Block size', '블록 크기', '積み木の大きさ'], 60, 115, 100], ['wear', ['漆面磨損', 'Paint wear', '페인트 닳음', '塗料のすれ'], 0, 260, 100]],
  },
  'v7-dash-word': {
    colors: [['大標題', 'Title', '제목', '見出し'], ['拖影', 'Motion trail', '잔상', '残像'], ['補充字', 'Support line', '보조 문구', '補足']],
    parts: [['title', 0], ['line', 1], ['trail', null, ['拖影', 'Motion trail', '잔상', '残像']], ['cut', null, ['人像讓位（換片可收起）', 'Person cut-out (hide for other footage)', '인물 자리 (다른 영상이면 숨기기)', '人物の抜き（別の映像では非表示に）']]],
    knobs: [['trail', ['拖影長短', 'Trail length', '잔상 길이', '残像の長さ'], 0, 300, 100], ['lean', ['前傾斜度', 'Lean', '기울기', '傾き'], -150, 220, 100]],
  },
  'v7-step-trail': {
    colors: [['號碼與線端圓點', 'Numbers and line dots', '번호와 선 끝 점', '番号と線の先の点'], ['標題與步驟字', 'Title and step text', '제목과 단계 글자', '見出しと手順の文字'], ['幼線', 'Thin lines', '가는 선', '細い線']],
    parts: [['title', 0], ['s0', 1], ['s1', 2], ['s2', 3], ['l0', null, ['第一條線', 'Line 1', '첫째 선', '一本目の線'], 'ends'], ['l1', null, ['第二條線', 'Line 2', '둘째 선', '二本目の線'], 'ends'], ['l2', null, ['第三條線', 'Line 3', '셋째 선', '三本目の線'], 'ends']],
    knobs: [['badge', ['號碼大小', 'Number size', '번호 크기', '番号の大きさ'], 50, 200, 100], ['line', ['線粗幼', 'Line thickness', '선 굵기', '線の太さ'], 30, 260, 100]],
  },
};
