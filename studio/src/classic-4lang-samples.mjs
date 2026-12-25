// Classic Core OSS motion presets: true 4-language sample copy (zh / en / ko+EN / ja+EN)
// Language index: 0 = zh (Traditional Chinese), 1 = en (pure English), 2 = ko (KO+EN), 3 = ja (JA+EN)

export const LANG_CODES = ['zh', 'en', 'ko', 'ja'];
export const langIndexOf = (v) => {
  if (typeof v === 'number' && v >= 0 && v <= 3) return v;
  const s = String(v || '').toLowerCase();
  if (s === 'en' || s === '1') return 1;
  if (s === 'ko' || s === '2') return 2;
  if (s === 'ja' || s === '3') return 3;
  return 0;
};

// 16 tm-* + 10 cam-* text items: [zh, en, ko+EN, ja+EN]
export const CLASSIC_ITEMS_4LANG = {
  // === 16 Text & Motion (tm-*) ===
  'tm-text-slam': ['拍板定案', 'FINAL CALL', 'FINAL CALL · 확정', 'FINAL CALL · 決定'],
  'tm-pop-in': ['搶眼', 'STAND OUT', 'POP · 시선 집중', 'POP · 目を引く'],
  'tm-blur-reveal': ['清晰聚焦', 'SHARP FOCUS', 'FOCUS · 선명하게', 'FOCUS · くっきり'],
  'tm-tracking-in': ['精緻美學', 'PURE CRAFT', 'CRAFT · 정교한 미학', 'CRAFT · 繊細な美学'],
  'tm-stagger-in': ['一字一頓', 'BEAT BY BEAT', 'STAGGER · 한 글자씩', 'STAGGER · 一文字ずつ'],
  'tm-typewriter': ['今晚想吃什麼？', "What's for dinner?", 'DINNER · 오늘 뭐 먹지?', 'DINNER · 今夜は何食べる？'],
  'tm-rolling-counter': ['8,888 讚', '8,888 LIKES', '8,888 LIKES · 좋아요', '8,888 LIKES · いいね'],
  'tm-karaoke-highlight': ['今晚唱通宵', 'Sing all night long', 'ALL NIGHT · 오늘 밤 노래', 'ALL NIGHT · 今夜は歌おう'],
  'tm-line-reveal': ['慢慢來／比較快', 'Slow down / go further', 'SLOW · 천천히 / 더 멀리', 'SLOW · ゆっくり / 遠くへ'],
  'tm-swing-in': ['盛大開幕', 'GRAND OPENING', 'OPENING · 그랜드 오픈', 'OPENING · グランドオープン'],
  'tm-highlighter': ['核心重點', 'KEY TAKEAWAY', 'KEY POINT · 핵심 포인트', 'KEY POINT · 重要ポイント'],
  'tm-strikethrough': ['原價 → 半價', 'WAS $40 → NOW $20', 'SALE · 정가 → 50% OFF', 'SALE · 定価 → 50% OFF'],
  'tm-split-flap': ['中環', 'CENTRAL', 'SEOUL · 서울', 'TOKYO · 東京'],
  'tm-recipe-timer-bar': ['90 秒｜大火收汁起鍋', '90s SEAR · High heat finish', '90s TIMER · 강불 마무리', '90s TIMER · 強火で仕上げ'],
  'tm-makeup-shade-tag': ['#04 烏龍烤奶｜黃皮秒顯白', '#04 MILK TEA · Warm glow', '#04 MILK TEA · 웜톤 찰떡', '#04 MILK TEA · 肌なじみ◎'],
  'tm-search-type-bar': ['如何剪出電影感短片？', 'How to edit cinematic Reels?', 'cinematic Reels · 편집 팁', 'cinematic Reels · 編集コツ'],

  // === 10 Camera Moves (cam-*) ===
  'cam-dolly-in': ['推軌前進 · 85mm', 'DOLLY IN · 85mm', 'DOLLY IN · 85mm 전진', 'DOLLY IN · 85mm 前進'],
  'cam-dolly-out': ['推軌後退', 'DOLLY OUT', 'DOLLY OUT · 뒤로 이동', 'DOLLY OUT · 後ろへ引く'],
  'cam-pan': ['水平搖鏡 →', 'PAN RIGHT →', 'PAN → 수평 패닝', 'PAN → 横パン'],
  'cam-tilt': ['垂直搖鏡 ↑', 'TILT UP ↑', 'TILT ↑ 수직 틸트', 'TILT ↑ 縦ティルト'],
  'cam-crane-up': ['吊臂上升 ↗', 'CRANE UP ↗', 'CRANE UP ↗ 상승', 'CRANE UP ↗ 上昇'],
  'cam-orbit': ['360° 環繞', '360° ORBIT', 'ORBIT · 360° 회전', 'ORBIT · 360° 回り込み'],
  'cam-whip-pan': ['極速甩鏡 »', 'WHIP PAN »', 'WHIP PAN » 빠른 전환', 'WHIP PAN » 速い振り'],
  'cam-handheld': ['手持紀實', 'HANDHELD DOC', 'HANDHELD · 핸드헬드', 'HANDHELD · 手持ち感'],
  'cam-snap-zoom': ['三拍節奏推進', 'BEAT SNAP ZOOM', 'SNAP ZOOM · 3박자 줌', 'SNAP ZOOM · 三拍ズーム'],
  'cam-rack-focus': ['前景 → 背景移焦', 'RACK FOCUS SHIFT', 'RACK FOCUS · 초점 이동', 'RACK FOCUS · ピント移動'],
};

// 7 Cutout Backdrop templates: [line1, line2, kicker] per language
export const CLASSIC_CUTOUT_4LANG = {
  'cutout-05': [
    ['高留存開頭', '四個萬用公式', '前 3 秒關鍵'],
    ['4 VIRAL HOOK', 'FORMULAS', 'FIRST 3 SECONDS'],
    ['4 HOOK FORMULA', '높은 유지율 공식', 'FIRST 3 SEC · 첫 3초'],
    ['4 HOOK FORMULA', '伸びる冒頭の公式', 'FIRST 3 SEC · 最初の3秒'],
  ],
  'cutout-55': [
    ['好的穿搭是', '取悅自己的心情', '日常靈感'],
    ['STYLE IS HOW', 'YOU FEEL INSIDE', 'STYLE QUOTE'],
    ['STYLE QUOTE', '나를 위한 오늘의 옷', 'DAILY MOOD · 데일리'],
    ['STYLE QUOTE', '自分を機嫌よくする服', 'DAILY MOOD · 今日の服'],
  ],
  'cutout-87': [
    ['未完待續', '青春篇章', '終章預告'],
    ['TO BE', 'CONTINUED', 'EPILOGUE'],
    ['TO BE CONTINUED', '이어지는 청춘 기록', 'EPILOGUE · 예고'],
    ['TO BE CONTINUED', '続いていく青春の章', 'EPILOGUE · 予告'],
  ],
  'cutout-89': [
    ['STREET EDIT', '巴黎早秋穿搭特輯', 'ISSUE 24 · 2026'],
    ['STREET EDIT', 'PARIS AUTUMN STYLE', 'ISSUE 24 · 2026'],
    ['STREET EDIT', '파리 가을 스트리트 특집', 'ISSUE 24 · 2026'],
    ['STREET EDIT', 'パリ初秋ストリート特集', 'ISSUE 24 · 2026'],
  ],
  'cutout-97': [
    ['300%', '三個月營收翻倍實戰', '實戰數據復盤'],
    ['300%', 'REVENUE GROWTH IN 90D', 'REAL GROWTH'],
    ['300%', '90일 매출 성장 리포트', 'REAL GROWTH · 데이터'],
    ['300%', '90日で売上成長の記録', 'REAL GROWTH · 実測'],
  ],
  'cutout-119': [
    ['巴黎午後日記', '轉角遇見熱可頌', 'OCT 2026 · PARIS'],
    ['PARIS AFTERNOON', 'SUNLIGHT & CROISSANT', 'OCT 2026 · PARIS'],
    ['PARIS DIARY', '햇살과 따뜻한 크루아상', 'OCT 2026 · PARIS'],
    ['PARIS DIARY', '陽だまりと焼きたてパン', 'OCT 2026 · PARIS'],
  ],
  'cutout-135': [
    ['原始素材', '→ 電影感成片', '前後實測'],
    ['RAW CLIP', '→ FINAL EDIT', 'BEFORE & AFTER'],
    ['RAW CLIP', '→ 시네마틱 컷 완성', 'BEFORE & AFTER'],
    ['RAW CLIP', '→ 映画調カット完成', 'BEFORE & AFTER'],
  ],
};

// 12 ac-* rich components: localized { fields, rows } for en(1), ko(2), ja(3)
// (zh(0) uses the built-in acDefaults verbatim)
export const CLASSIC_AC_4LANG = {
  'ac-story-chapter-card': {
    en: { fields: { title: 'In this episode', current: '3', highlight: 'Tested' }, rows: [['The question', 'Why does nobody finish your video?'], ['Three fixes', 'Results within a month'], ['Tested: how big is the difference?', 'Same clip, two edits'], ['Wrap-up', '']] },
    ko: { fields: { title: 'CHAPTER · 이번 화 내용', current: '3', highlight: 'TEST' }, rows: [['질문', '왜 끝까지 안 볼까요?'], ['세 가지 해법', '한 달 안에 변화 체감'], ['TEST: 얼마나 다를까?', '같은 클립, 두 가지 편집'], ['정리', '']] },
    ja: { fields: { title: 'CHAPTER · 今回の内容', current: '3', highlight: 'TEST' }, rows: [['疑問', 'なぜ最後まで見られない？'], ['三つの対策', '一か月で変化を実感'], ['TEST: どれだけ違う？', '同じ素材で二通り編集'], ['まとめ', '']] },
  },
  'ac-story-hook-reveal': {
    en: { fields: {}, rows: [['Problem', '1,000 random ways to edit'], ['Twist', '90% of steps repeat'], ['Result', '10 templates are enough']] },
    ko: { fields: {}, rows: [['PROBLEM', '제각각인 1,000가지 편집법'], ['TWIST', '90%는 반복되는 단계'], ['RESULT', '10개 템플릿이면 충분']] },
    ja: { fields: {}, rows: [['PROBLEM', 'バラバラな1,000の編集法'], ['TWIST', '90%は同じ手順の繰り返し'], ['RESULT', '10個のテンプレートで十分']] },
  },
  'ac-ui-notify-stack': {
    en: { fields: { timeLabel: 'now' }, rows: [['Instagram', 'Your Reel just passed 100K views'], ['Alter Cut', 'Export finished: episode 3'], ['Messages', 'Can you teach me how you edit?'], ['Instagram', '128 people saved your post']] },
    ko: { fields: { timeLabel: 'NOW' }, rows: [['Instagram', 'Reels 조회수 10만 돌파!'], ['Alter Cut', 'EXPORT 완료: Episode 03'], ['Messages', '어떻게 편집했는지 알려주세요'], ['Instagram', '128명이 저장했어요']] },
    ja: { fields: { timeLabel: 'NOW' }, rows: [['Instagram', 'Reels が10万再生を突破！'], ['Alter Cut', 'EXPORT 完了: Episode 03'], ['Messages', 'この編集、教えてほしいです'], ['Instagram', '128人が保存しました']] },
  },
  'ac-ui-chat-thread': {
    en: { fields: { title: 'Alter Cut assistant' }, rows: [['You', 'How do I make the first 3 seconds pop?'], ['AI', 'Lead with the result and big clean type.'], ['You', 'Give me an example?'], ['AI', '"Edited a whole week in 40 minutes."']] },
    ko: { fields: { title: 'Alter Cut AI 어시스턴트' }, rows: [['YOU', '첫 3초를 더 강하게 만들려면?'], ['AI', '결과부터 보여주고 큰 타이포를 넣으세요.'], ['YOU', '예시를 하나 알려줄래?'], ['AI', '"일주일 치 영상을 40분 만에 완성"']] },
    ja: { fields: { title: 'Alter Cut AI アシスタント' }, rows: [['YOU', '最初の3秒を強くするには？'], ['AI', 'まず結果を見せ、大きな文字を置きます。'], ['YOU', '例をひとつ教えて'], ['AI', '「一週間分の動画を40分で完成」']] },
  },
  'ac-doc-versus': {
    en: { fields: { title: 'Manual vs Templates', leftTitle: 'Manual', rightTitle: 'Templates', winner: 'right' }, rows: [['3 hours per clip', '40 minutes per clip'], ['Style drifts', 'Consistent look'], ['Edit by hand', 'Update live']] },
    ko: { fields: { title: 'MANUAL vs TEMPLATES', leftTitle: '직접 편집', rightTitle: '템플릿', winner: 'right' }, rows: [['클립당 3시간', '클립당 40분'], ['톤이 매번 다름', '시리즈 톤 통일'], ['수동 숫자 수정', '실시간 자동 반영']] },
    ja: { fields: { title: 'MANUAL vs TEMPLATES', leftTitle: '手作業', rightTitle: 'テンプレート', winner: 'right' }, rows: [['1本あたり3時間', '1本あたり40分'], ['見た目がぶれる', 'シリーズ感を統一'], ['数字を手入力', '即時アップデート']] },
  },
  'ac-doc-evidence': {
    en: { fields: { title: 'Why add captions?', summary: 'Captions are the easiest retention boost' }, rows: [['Most watch on mute', 'Platform survey'], ['30% more finish', 'Internal A/B test'], ['Searchable keywords', 'SEO guide']] },
    ko: { fields: { title: '자막이 필요한 이유', summary: '가장 확실한 RETENTION 도구' }, rows: [['대부분 무음으로 시청', 'SURVEY 조사'], ['완시청률 약 30% 상승', 'A/B TEST 결과'], ['키워드 검색 노출', 'SEO 가이드']] },
    ja: { fields: { title: '字幕を入れる理由', summary: 'いちばん手軽な RETENTION 対策' }, rows: [['多くが無音で視聴', 'SURVEY 調査'], ['完視聴率が約30%向上', 'A/B TEST 結果'], ['キーワードが検索可能', 'SEO ガイド']] },
  },
  'ac-chart-stat-pop': {
    en: { fields: { kicker: 'Market report', value: '40%', delta: '+12% vs last year', grid: 'on' }, rows: [['Four in ten creators already edit with AI.', 'highlight']] },
    ko: { fields: { kicker: 'MARKET REPORT', value: '40%', delta: '전년 대비 +12%', grid: 'on' }, rows: [['크리에이터 10명 중 4명이 AI로 편집합니다.', 'highlight']] },
    ja: { fields: { kicker: 'MARKET REPORT', value: '40%', delta: '前年比 +12%', grid: 'on' }, rows: [['クリエイターの4割がすでに AI 編集を活用。', 'highlight']] },
  },
  'ac-chart-kpi-counter': {
    en: { fields: { title: '30-Day Results', subtitle: '12 Reels in one series' }, rows: [['Views', '128,400'], ['Completion', '68%'], ['Saves', '9,320'], ['Followers', '+2,140']] },
    ko: { fields: { title: '30 DAYS · 한 달 성과', subtitle: '12 REELS 합계 지표' }, rows: [['VIEWS 조회수', '128,400'], ['COMPLETE 완시청', '68%'], ['SAVES 저장', '9,320'], ['NEW 팔로우', '+2,140']] },
    ja: { fields: { title: '30 DAYS · 30日間の成果', subtitle: '12 REELS 合計データ' }, rows: [['VIEWS 再生数', '128,400'], ['COMPLETE 完視聴', '68%'], ['SAVES 保存', '9,320'], ['NEW 登録', '+2,140']] },
  },
  'ac-chart-compare-bars': {
    en: { fields: { title: 'Before & After', subtitle: 'Avg. across 10 clips', beforeLabel: 'Before', afterLabel: 'After', roiLabel: 'Total Lift' }, rows: [['Completion %', '32', '58'], ['Avg. Watch (s)', '7.4', '12.9'], ['Shares', '140', '410']] },
    ko: { fields: { title: 'BEFORE vs AFTER', subtitle: '동일 채널 · 각 10개 평균', beforeLabel: 'BEFORE', afterLabel: 'AFTER', roiLabel: 'LIFT' }, rows: [['완시청률 %', '32', '58'], ['평균 시청초', '7.4', '12.9'], ['공유 수', '140', '410']] },
    ja: { fields: { title: 'BEFORE vs AFTER', subtitle: '同チャンネル・各10本平均', beforeLabel: 'BEFORE', afterLabel: 'AFTER', roiLabel: 'LIFT' }, rows: [['完視聴率 %', '32', '58'], ['平均視聴秒', '7.4', '12.9'], ['シェア数', '140', '410']] },
  },
  'ac-chart-donut-share': {
    en: { fields: { title: 'Audience Source', subtitle: 'Last 7 days', centerLabel: 'Top Driver' }, rows: [['Reels feed', '46'], ['Explore', '24'], ['Profile', '18'], ['Shares', '12']] },
    ko: { fields: { title: 'AUDIENCE · 유입 경로', subtitle: '최근 7 DAYS', centerLabel: 'TOP' }, rows: [['Reels 피드', '46'], ['Explore 탐색', '24'], ['프로필', '18'], ['공유', '12']] },
    ja: { fields: { title: 'AUDIENCE · 流入元', subtitle: '直近 7 DAYS', centerLabel: 'TOP' }, rows: [['Reels フィード', '46'], ['Explore 発見', '24'], ['プロフィール', '18'], ['シェア', '12']] },
  },
  'ac-person-lower-third': {
    en: { fields: { title: 'Alex Chen', subtitle: 'Host · Creative Director', tag: 'HOST', variant: 'lower-third', accentColor: '#ffb56f' }, rows: [['Episode 04', '']] },
    ko: { fields: { title: '김서연 · SEOYEON', subtitle: 'HOST · 크리에이티브 디렉터', tag: 'HOST', variant: 'lower-third', accentColor: '#ffb56f' }, rows: [['EP 04', '']] },
    ja: { fields: { title: '佐藤 凛 · RIN', subtitle: 'HOST · クリエイティブディレクター', tag: 'HOST', variant: 'lower-third', accentColor: '#ffb56f' }, rows: [['EP 04', '']] },
  },
  'ac-ui-price-tag': {
    en: { fields: { title: 'Limited Bundle', price: '$149', originalPrice: '$199', badge: '25% OFF', cta: 'Learn More', mode: 'tag' }, rows: [['Starter', '$'], ['Standard', '$$'], ['Full Set', '$$$']] },
    ko: { fields: { title: 'LIMITED · 한정 번들', price: '₩189,000', originalPrice: '₩249,000', badge: '24% OFF', cta: '자세히 보기', mode: 'tag' }, rows: [['BASIC', '$'], ['STANDARD', '$$'], ['FULL', '$$$']] },
    ja: { fields: { title: 'LIMITED · 限定セット', price: '¥19,800', originalPrice: '¥26,000', badge: '24% OFF', cta: '詳しく見る', mode: 'tag' }, rows: [['BASIC', '$'], ['STANDARD', '$$'], ['FULL', '$$$']] },
  },
};

// 4 mockup-* + 5 atmo-* metadata labels (zh, en, ko+EN, ja+EN)
export const CLASSIC_DEVICE_ATMO_LABELS = {
  'mockup-iphone': ['iPhone Pro 直屏框', 'iPhone Pro Vertical Frame', 'iPhone Pro · 세로 프레임', 'iPhone Pro・縦フレーム'],
  'mockup-macbook': ['MacBook Pro 筆電框', 'MacBook Pro Laptop Frame', 'MacBook Pro · 노트북 프레임', 'MacBook Pro・PCフレーム'],
  'mockup-browser': ['桌面瀏覽器視窗', 'Desktop Browser Window', 'BROWSER · 데스크톱 창', 'BROWSER・デスクトップ窓'],
  'mockup-ipad': ['iPad Pro 創作平板', 'iPad Pro Tablet Frame', 'iPad Pro · 태블릿 프레임', 'iPad Pro・タブレット枠'],
  'atmo-sparkles': ['微光星塵', 'Ambient Sparkles', 'SPARKLES · 별빛 입자', 'SPARKLES・きらめき粒子'],
  'atmo-bokeh': ['柔和景深光斑', 'Soft Bokeh Lights', 'BOKEH · 부드러운 빛망울', 'BOKEH・柔らかな玉ボケ'],
  'atmo-embers': ['暖金餘燼', 'Warm Gold Embers', 'EMBERS · 따뜻한 불씨', 'EMBERS・暖かな火の粉'],
  'atmo-snow': ['細雪飄落', 'Gentle Snowfall', 'SNOW · 잔잔한 눈송이', 'SNOW・静かな粉雪'],
  'atmo-confetti': ['節慶彩紙', 'Celebration Confetti', 'CONFETTI · 축하 꽃가루', 'CONFETTI・祝祭コンフェティ'],
};

export function classicItemsFor(id, lang = 0) {
  const lg = langIndexOf(lang);
  const cut = CLASSIC_CUTOUT_4LANG[id];
  if (cut) {
    const [l1, l2, kicker] = cut[lg] || cut[0];
    return [`${l1} / ${l2}`, l2, kicker];
  }
  const it = CLASSIC_ITEMS_4LANG[id];
  if (it) return [it[lg] ?? it[0]];
  return null;
}

export function classicAcFor(id, lang = 0) {
  const lg = langIndexOf(lang);
  if (lg === 0) return null;
  const code = LANG_CODES[lg];
  const baseId = String(id || '').split('--')[0];
  const entry = CLASSIC_AC_4LANG[baseId]?.[code];
  if (!entry) return null;
  return {
    fields: { ...entry.fields },
    rows: entry.rows.map(([label, value, value2]) => ({ label, value, ...(value2 !== undefined ? { value2 } : {}), t: null })),
  };
}

export function classicLabelsFor(id) {
  const key = String(id || '').split('--')[0];
  if (CLASSIC_DEVICE_ATMO_LABELS[key]) return CLASSIC_DEVICE_ATMO_LABELS[key];
  return null;
}

export const CLASSIC_CORE_54_IDS = [
  ...Object.keys(CLASSIC_ITEMS_4LANG),
  ...Object.keys(CLASSIC_CUTOUT_4LANG),
  ...Object.keys(CLASSIC_AC_4LANG),
  ...Object.keys(CLASSIC_DEVICE_ATMO_LABELS),
];
