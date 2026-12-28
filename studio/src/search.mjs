// 統一搜尋：頂部搜尋、各面板同 AI 工具共用。
// 四語、口語、同義詞、簡繁、假名、少量錯字都搵到。新增講法只需要加喺 CONCEPTS。

// 簡體 → 繁體（只收剪片常用字），兩邊都摺成同一個寫法先比較
const HANS = '抠摳图圖转轉场場换換音音静靜声聲频頻乐樂录錄旁旁配配词詞读讀语語言言动動态態画畫标標题題签籤贴貼纸紙价價钱錢优優惠惠牌牌滤濾镜鏡颜顏调調黑黑复復还還恢恢进進条條输輸出出导導剪剪辑輯开開删刪减減静靜顿頓慢慢倒倒数數计計时時间間夜夜间間语語设設备備机機框框电電脑腦屏屏网網页頁对對话話脸臉人人像像体體验驗检檢评評分分镜鏡头頭库庫包包过過渡渡闪閃叠疊运運动動变變亲親声聲节節奏奏鼓鼓点點击擊鼠鼠导導箭箭圆圓圈圈划劃线線强強问問选選择擇项項结結尾尾关關注注订訂阅閱联聯系繫绍紹课課团團热熱门門发發现現区區块塊双雙单單边邊张張华華丽麗简簡洁潔应應用用历歷史史无無级級总總账賬户戶权權两兩个個们們会會来來这這种種样樣让讓给給说說请請谢謝欢歡迎迎欧歐韩韓国國东東长長宽寬横橫竖豎尺尺寸寸缩縮大大小小显顯示示隐隱藏藏层層叠疊图圖标標';
const FOLD = new Map(); { const a = Array.from(HANS); for (let i = 0; i + 1 < a.length; i += 2) if (a[i] !== a[i + 1]) FOLD.set(a[i], a[i + 1]); }
const VARIANT = { 裡: '裏', 臺: '台', 啟: '啓', 峯: '峰', 綫: '線', 鷄: '雞' };
export const fold = (s) => Array.from(String(s ?? '').normalize('NFKC').toLowerCase()).map((c) => {
  const n = c.codePointAt(0);
  if (n >= 0x30a1 && n <= 0x30f6) return String.fromCodePoint(n - 0x60); // 片假名 → 平假名
  return VARIANT[c] || FOLD.get(c) || c;
}).join('');
const tight = (s) => fold(s).replace(/[\s\-_・·.,，。、:：/／'"「」『』()（）!！?？&+]+/gu, '');
const LATIN = /^[a-z0-9]+$/, CJK = /[㐀-鿿ぁ-ゖー가-힣]/u;

// 一個概念＝同一件事嘅所有講法。次序唔重要；| 分隔。
export const CONCEPTS = {
  distort: '四角變形|四角拉伸|四角透視|拉角|拉四角|透視|透視變形|變形|歪曲|貼上牆|貼牆|貼地|貼落地下|貼上招牌|corner pin|corner distort|distort|perspective|warp|skew|모서리 왜곡|원근|왜곡|변형|四隅変形|四隅|遠近|遠近感|パース|変形|歪み',
  dropshadow: '人物陰影|陰影|加陰影|影子|投影|落影|drop shadow|shadow|person shadow|그림자|그림자 추가|影|影を付ける|ドロップシャドウ',
  keyframe: '關鍵影格|關鍵幀|影格動畫|keyframe|keyframes|key frame|키프레임|키 프레임|キーフレーム',
  flip: '左右反轉|左右反|鏡像|水平翻轉|翻轉|上下反轉|反轉畫面|flip|mirror|flip horizontal|mirrored|좌우 반전|상하 반전|뒤집기|거울|左右反転|反転|鏡|ミラー',
  rotate: '旋轉|轉角度|擺正|打側|側咗|歪咗|rotate|rotation|straighten|tilt|회전|돌리기|기울기|回転|傾き|まっすぐ',
  opacity: '透明度|不透明度|半透明|變淡|淡啲|opacity|transparency|transparent|see through|투명도|불투명도|반투명|不透明度|透明|薄くする',
  blend: '混合模式|疊加模式|濾色|正片疊底|blend mode|blending|multiply|screen mode|혼합 모드|블렌드|곱하기|描画モード|ブレンド|乗算',
  reframe: '追蹤人物|追蹤人臉|追蹤主體|跟住個人|自動轉直片|橫片轉直片|智能構圖|auto reframe|smart reframe|reframe|track face|follow person|face tracking|인물 추적|자동 리프레임|얼굴 추적|人物を追う|自動リフレーム|被写体追跡|顔を追う',
  duplicate: '複製|複製片段|複製一份|複製圖層|整多份|duplicate|copy clip|make a copy|clone clip|복제|복사|클립 복사|複製する|コピー|もう一つ',
  detach: '分離原聲|分離聲音|聲畫分離|拆聲|抽聲|detach audio|separate audio|unlink audio|extract audio|소리 분리|오디오 분리|音声分離|音声を分離|音を分ける',
  track: '加軌道|新增軌道|加多條軌|加一軌|影像軌道|聲音軌道|軌道|add track|new track|video track|audio track|트랙 추가|트랙|トラックを追加|トラック追加|トラック',
  fit: '顯示整條時間軸|睇晒成條|縮細時間軸|時間軸全覽|fit timeline|zoom to fit|show whole timeline|타임라인 전체|전체 보기|タイムライン全体|全体表示',
  safe: '安全區|安全框|安全範圍|參考線|safe zone|safe area|safe guides|title safe|안전 영역|안전 구역|セーフゾーン|セーフエリア|安全領域',
  fullscreen: '全螢幕|全屏|全畫面|放大預覽|fullscreen|full screen|전체 화면|전체화면|全画面|フルスクリーン',
  projects: '我的專案|專案列表|開舊檔|開專案|舊片|我的作品|my projects|open project|project list|프로젝트 열기|프로젝트 목록|내 프로젝트|プロジェクトを開く|プロジェクト一覧|作品一覧',
  installpack: '安裝素材包|裝包|裝素材包|加素材包|安裝包|匯入素材包|install pack|add pack|install a pack|팩 설치|팩 추가|パックを追加|パック追加|パックを入れる',
  mute: '靜音|冇咗聲|整走把聲|整走聲|攞走聲|收聲|消聲|熄聲|閂聲|冇聲|關聲|關掉聲音|唔要聲|去除原聲|mute|unmute|silence clip|turn off sound|no sound|음소거|무음 처리|소리 끄기|소리 없애기|소리 제거|ミュート|消音|音を消す|無音にする',
  pausecut: '剪走停頓|停頓|氣口|剪氣口|去停頓|空白位|自動粗剪|粗剪|jump cut|jumpcut|remove silence|cut silence|silence removal|cut pauses|pauses|dead air|무음 컷|무음 제거|무음 구간|공백 제거|無音カット|間を詰める|ジャンプカット|ジェットカット',
  voice: '旁白|配音|讀稿|讀字|讀出嚟|文字轉語音|文字轉聲音|語音合成|聲線|人聲旁白|旁百|voiceover|voice over|narration|narrator|tts|text to speech|dub|dubbing|ai voice|더빙|내레이션|나레이션|음성 합성|읽어주기|ナレーション|読み上げ|吹き替え|音声合成|ボイスオーバー',
  music: '音樂|背景音樂|配樂|歌曲|首歌|bgm|music|soundtrack|background music|song|배경음악|배경 음악|음악|노래|브금|音楽|曲|ビージーエム',
  sfx: '音效|聲效|擬音|sfx|sound effect|foley|효과음|効果音',
  typesound: '打字聲|鍵盤聲|鍵盤音|keyboard|typing sound|keyboard sound|키보드 소리|타자 소리|キーボード音|タイプ音',
  whoosh: '咻|嗖|氣流聲|風聲|whoosh|swoosh|휙|휘익|シュッ|風切り音',
  click: '咔嚓|咔噠|撳掣聲|點擊聲|click|클릭|カチッ|クリック音',
  duck: '壓低音樂|音樂太大聲|讓開人聲|蓋過人聲|閃避|ducking|duck|lower music|음악 낮추기|덕킹|ダッキング|音楽を下げる',
  denoise: '降噪|去雜音|雜音|底噪|背景噪音|noise|denoise|noise reduction|noise removal|background noise|잡음 제거|노이즈 제거|ノイズ除去|雑音',
  cutout: '去背|摳圖|剪影人像|去除背景|去背景|移除背景|人物前面|字放人後面|人後面|人背後|身後|文字後置|behind person|text behind|cutout|cut out|remove background|background removal|matte|배경 제거|누끼|切り抜き|背景削除|背景透過|人物の後ろ',
  greenscreen: '綠幕|綠布|green screen|chroma key|크로마키|グリーンバック',
  transition: '轉場|過場|切換|過渡|銜接|transition|scene change|전환|화면 전환|トランジション|切り替え|場面転換',
  fade: '淡入淡出|淡入|淡出|疊化|溶接|fade|crossfade|cross fade|dissolve|페이드|디졸브|フェード|ディゾルブ',
  price: '價錢牌|價錢|吊牌|價格標籤|價格|價目|幾錢|特價|減價|優惠價|price tag|price|pricetag|discount|sale|offer|가격표|가격|할인|세일|値札|価格|割引|セール',
  typewriter: '打字機|打字效果|逐字打出|typewriter|typing effect|type on|타자기|타이핑|タイプライター|タイピング',
  karaoke: '逐字字幕|逐詞字幕|卡拉ok字幕|卡拉ok|逐字高亮|逐字|跟住讀字會亮|karaoke captions|karaoke|word by word|word-by-word|highlighted captions|카라오케 자막|카라오케|단어별 자막|한 글자씩|カラオケ|一字ずつ字幕|一字ずつ|文字ハイライト',
  captions: '字幕|上字幕|自動上字幕|自動字幕|對白|逐字稿|字母|srt|subtitles|subtitle|captions|caption|closed captions|auto caption|transcript|자막|자동 자막|テロップ|字幕を付ける|文字起こし',
  export: '匯出|輸出|出片|導出|下載影片|儲存影片|export|render|save video|download video|mp4|mov|내보내기|추출|저장|렌더링|書き出し|出力|エクスポート|保存',
  split: '剪開|分割|切開|斬開|一開二|剪刀|split|cut clip|slice|razor|blade|분할|자르기|分割する|カット|切る',
  trim: '修剪|剪短|剪頭尾|trim|shorten|다듬기|길이 조절|トリミング|短くする',
  speed: '慢鏡|慢動作|快鏡|變速|加速|減速|快播|slow motion|slow mo|slowmo|speed|fast forward|speed ramp|timelapse|슬로우|슬로모션|배속|속도|スロー|スローモーション|早送り|速度|倍速',
  reverse: '倒放|倒轉|倒帶|反轉播放|倒播|reverse|play backwards|backwards|rewind|역재생|거꾸로|逆再生|巻き戻し',
  freeze: '定格|停格|凝固畫面|freeze frame|freeze|still frame|정지 화면|프레임 고정|静止画|フリーズ',
  ratio: '畫面比例|比例|直片|橫片|直片變橫片|正方形|直度|橫度|16:9|9:16|1:1|4:5|aspect ratio|aspect|vertical|horizontal|portrait|landscape|resize canvas|화면 비율|비율|세로 영상|가로 영상|アスペクト比|縦動画|横動画|画面比率',
  bw: '黑白|單色|灰階|black and white|b&w|bw|monochrome|mono|grayscale|흑백|모노크롬|白黒|モノクロ|モノトーン',
  filter: '濾鏡|調色|色調|色溫|暖色|冷色|菲林色|filter|color grade|colour grade|lut|look|film look|필터|색보정|フィルター|色味|色補正|カラグレ',
  phone: '手機框|手機外框|電話框|手機模型|phone mockup|phone frame|iphone frame|device frame|iphone|목업|휴대폰 프레임|폰 목업|スマホ枠|スマホフレーム|モックアップ',
  laptop: '電腦框|筆電框|筆記本電腦|瀏覽器框|laptop mockup|macbook|browser frame|노트북 목업|ノートpc|パソコン枠',
  countdown: '倒數|倒計時|倒數計時|計時器|countdown|timer|count down|카운트다운|타이머|カウントダウン|タイマー',
  progress: '進度條|進度|progress bar|progress|loading bar|진행 바|진행률|プログレスバー|進捗バー|進行状況',
  sticker: '貼紙|貼圖|表情|動圖|sticker|stickers|emoji|gif|스티커|이모지|움짤|ステッカー|スタンプ|絵文字',
  brand: '品牌|標誌|商標|浮水印|水印|公司標誌|logo|watermark|brand kit|brand|로고|워터마크|브랜드|ロゴ|透かし|ブランド|ウォーターマーク',
  template: '模板|套版|套模板|範本|樣板|版型|template|templates|preset layout|템플릿|テンプレート|テンプレ|ひな形',
  zoom: '放大|推鏡|拉近|鏡頭推近|縮細畫面|zoom|zoom in|punch in|push in|ken burns|줌|확대|줌인|ズーム|拡大|寄り',
  camera: '運鏡|鏡頭動態|搖鏡|手持感|camera move|camera movement|pan|shake|handheld|카메라 무빙|흔들림|カメラワーク|手ブレ風',
  undo: '復原|還原|還原上一步|上一步|做錯|撤銷|undo|go back|revert|실행 취소|되돌리기|元に戻す|取り消し|やり直す前',
  redo: '重做|下一步|取消復原|redo|다시 실행|やり直し',
  dark: '夜間模式|深色模式|暗黑模式|黑色介面|淺色模式|dark mode|night mode|light mode|theme|다크 모드|어두운 화면|테마|ダークモード|夜間モード|テーマ',
  language: '語言|轉語言|轉英文|介面語言|change language|language|switch to english|언어|언어 변경|言語|言語を変える|日本語にする',
  import: '加圖片|匯入圖片|加相|add image|add photo|add picture|insert image|이미지 추가|사진 추가|画像を追加|写真を追加|入片|匯入|加片|上載|上傳|擺片|放片|加影片|加相片|import|upload|add video|add footage|add clip|가져오기|업로드|영상 추가|読み込み|取り込み|アップロード|動画を追加',
  screen: '錄屏|螢幕錄影|錄螢幕|螢幕錄製|教學片|操作示範|screen recording|screen record|screencast|tutorial recording|화면 녹화|스크린 녹화|画面録画|画面収録',
  arrow: '箭嘴|箭咀|箭頭|指住|指向|指示|arrow|pointer|point at|화살표|가리키기|矢印|指さし',
  circle: '圓圈|圈住|圈起|畫圈|circle|ring|highlight circle|동그라미|원 표시|丸で囲む|丸|囲み',
  steps: '步驟|教學步驟|流程|第幾步|steps|step by step|how to|process|단계|순서|手順|ステップ',
  quote: '金句|語錄|名言|引言|quote|saying|testimonial|명언|인용|名言カード|引用',
  title: '標題|大字|字卡|封面字|主題字|title|headline|big text|heading|제목|큰 글자|타이틀|タイトル|見出し|大きい文字',
  cta: '叫人關注|關注|留言|訂閱|訂閱掣|登録ボタン|登録|追蹤|行動呼籲|私訊|call to action|cta|subscribe|follow|comment below|구독|팔로우|댓글|행동 유도|フォロー|チャンネル登録|コメント',
  chart: '圖表|數據|統計|棒形圖|數字跳動|chart|graph|data|statistics|counter|그래프|차트|통계|グラフ|チャート|統計',
  compare: '對比|比較|前後對比|before after|before and after|compare|versus|vs|비교|전후 비교|比較する|ビフォーアフター',
  particles: '粒子|雪花|落雪|下雪|飄雪|星光|閃粉|彩紙|火花|散景|particles|snow|confetti|sparkle|bokeh|입자|눈|색종이|パーティクル|紙吹雪|雪|キラキラ',
  glitch: '故障|訊號干擾|雜訊畫面|glitch|vhs|static|글리치|노이즈 화면|グリッチ|ノイズ演出',
  handwrite: '手寫|手寫字|粉筆|蠟筆|毛筆|書法|handwriting|handwritten|chalk|crayon|brush|손글씨|붓글씨|분필|手書き|筆文字|チョーク',
  neon: '霓虹|燈牌|招牌|夜店|neon|sign|네온|간판|ネオン|看板',
  birthday: '生日|慶祝|派對|birthday|party|celebration|생일|파티|축하|誕生日|パーティー|お祝い',
  food: '食物|餐廳|咖啡|美食|food|restaurant|cafe|coffee|recipe|음식|맛집|카페|グルメ|料理|カフェ',
  beats: '卡點|踩點|鼓點|節拍|跟拍|beat|beat sync|beats|bpm|rhythm|비트|박자|リズム|ビート|音ハメ',
  annotate: '標註|註解|備註|改呢度|指出要改|annotate|note|comment on frame|메모|주석|注釈|コメントを付ける|修正指示',
  review: '審片|篩片|揀片|標要|review clips|select clips|culling|클립 고르기|검토|クリップ選別|チェック',
  storyboard: '分鏡|分鏡表|storyboard|shot list|스토리보드|콘티|絵コンテ|ストーリーボード',
  deconstruct: '解構|拆片|拉片|參考影片|學人哋點剪|deconstruct|analyse video|analyze video|reference video|breakdown|영상 분석|레퍼런스|動画分析|参考動画',
  hookcheck: '體檢|開頭唔夠吸引|唔夠吸引|開頭悶|boring intro|weak hook|開頭三秒|開頭檢查|留人|揀靚鏡|評分|hook|first 3 seconds|best shots|score|도입부|첫 3초|훅|冒頭|つかみ|ベストショット',
  broll: '空鏡|素材片|免費影片|b-roll|broll|stock footage|stock video|비롤|스톡 영상|bロール|フリー素材|素材動画',
  packs: '素材包|擴充包|效果包|pack|asset pack|add-on|팩|확장 팩|パック|拡張|素材集',
  versions: '版本|比較版本|投選|ab版本|versions|variants|version|버전|バージョン|版の比較',
  connect: '連接ai|接駁ai|mcp|claude|chatgpt|codex|connect ai|ai tools|ai 연결|ai連携|ai接続',
  settings: '設定|工程設定|settings|preferences|project settings|설정|設定画面|環境設定',
  bookmark: '書籤|記號|marker|bookmark|북마크|마커|マーカー|しおり',
  snap: '吸附|對齊|自動貼齊|snap|snapping|magnet|스냅|자석|スナップ|吸着',
  ripple: '連動|自動補位|自動合攏|ripple|close gaps|리플|빈틈 닫기|リップル|隙間を詰める',
  font: '字體|字款|字型|改字體|轉字款|font|fonts|typeface|폰트|글꼴|글씨체|서체 변경|서체|フォント|書体',
  volume: '音量|大聲啲|細聲啲|聲音太細|聲音太大|調大聲|調細聲|較大聲|volume|louder|quieter|too loud|too quiet|audio level|음량|볼륨|소리 크게|소리 작게|音を大きく|音を小さく|ボリューム',
  delete: '刪除|刪走|刪咗|剷走|攞走|唔要呢段|唔要嗰段|移除片段|delete|remove clip|delete clip|erase|삭제|지우기|클립 삭제|削除|消す|クリップを削除',
  crop: '裁切|裁剪|剪裁|裁走邊|構圖|黑邊|填滿畫面|crop|cropping|fill screen|black bars|크롭|화면 자르기|검은 여백|クロップ|切り取り|黒帯|構図',
  textsize: '字太細|字太小|字太大|放大字|字體大小|字大啲|字細啲|make text bigger|bigger text|text size|font size|larger text|글자 크기|글씨 크게|글자 크게|文字を大きく|文字サイズ|文字の大きさ|字を大きく',
  textanim: '字郁|郁字|字識郁|文字動畫|動態文字|字動起來|animate text|text animation|animated text|moving text|kinetic|글자 애니메이션|움직이는 글자|텍스트 효과|文字アニメーション|動く文字|文字を動かす',
  color: '改顏色|換顏色|文字顏色|字幕顏色|字嘅顏色|change color|change colour|text color|caption color|색 바꾸기|글자 색|자막 색|色を変える|文字の色|字幕の色',
  background: '背景顏色|黑色背景|白色背景|換背景色|純色背景|background color|background colour|black background|white background|배경색|검은 배경|背景色|黒い背景|白い背景',
  applause: '掌聲|拍手|鼓掌|歡呼|applause|clap|clapping|cheer|crowd|박수|환호|拍手|歓声',
  bell: '鈴聲|叮|鐘聲|門鐘|提示聲|通知聲|ding|bell|chime|notification sound|벨소리|알림음|딩동|ベル|通知音|チャイム',
  heart: '愛心|心心|心形|讚好|heart|hearts|love|하트|사랑|ハート|いいね',
  vintage: '復古|懷舊|舊時|舊相機|舊片|菲林感|old film|old camera|老派|古典|vintage|retro|old school|nostalgic|빈티지|레트로|옛날 느낌|レトロ|ヴィンテージ|昭和|懐かしい',
  cinematic: '電影感|電影風|映画っぽい|映画っぽく|大片感|史詩|cinematic|film look|epic|영화 느낌|시네마틱|映画風|シネマティック',
  cute: '可愛|少女|卡通|童趣|cute|kawaii|playful|cartoon|귀여운|귀엽게|카툰|かわいい|ポップ|アニメ風',
  luxury: '高級感|奢華|金色|燙金|luxury|elegant|gold|premium|고급스러운|골드|高級感|ゴールド|上品',
  minimal: '簡約|極簡|乾淨|minimal|minimalist|clean|simple|미니멀|깔끔한|シンプル|ミニマル',
  cyber: '賽博|科技感|未來感|cyber|cyberpunk|futuristic|tech|사이버|미래적인|サイバー|近未来',
  fire: '火焰|着火|燃燒|火|fire|flame|flames|burning|ember|embers|불꽃|불|炎|燃える',
  explosion: '爆炸|爆開|爆發|轟|explosion|explode|boom|burst|폭발|爆発|ドカン',
  bubble: '對話框|對話泡|氣泡框|聊天框|訊息框|speech bubble|chat bubble|message bubble|말풍선|채팅|吹き出し|チャット',
  check: '打勾|剔號|清單|待辦|check mark|checkmark|checklist|tick|체크|체크리스트|チェックリスト|チェックマーク',
  warning: '警告|注意|小心|危險|warning|alert|caution|danger|경고|주의|警告|注意喚起',
  question: '問號|問題|疑問|你問我答|question|question mark|q&a|faq|물음표|질문|疑問|はてな|質問',
  paper: '紙|撕紙|報紙|剪報|便條|paper|torn paper|newspaper|sticky note|종이|신문|메모지|紙|新聞|付箋',
  location: '地點|地圖|定位|景點|location|map|pin|place|위치|지도|場所|地図',
  money: '錢|金錢|硬幣|賺錢|收入|money|cash|coin|income|돈|동전|수입|お金|コイン|収入',
  star: '星星|評分|五星|好評|star|stars|rating|review stars|별점|별|星|評価',
  pip: '畫中畫|人頭細窗|細窗|子母畫面|鏡頭小窗|picture in picture|pip|webcam|camera bubble|화면 속 화면|웹캠|얼굴 카메라|ワイプ|小窓|ピクチャーインピクチャー',
  shortcut: '快捷鍵|熱鍵|shortcut|hotkey|keyboard shortcuts|단축키|ショートカット',
  cite: '文獻|論文|引用文獻|出處|資料來源|citation|bibliography|research paper|논문|출처|참고 문헌|論文|出典|参考文献',
  webpage: '網頁|網站|官網|website|web page|webpage|homepage|landing page|웹사이트|웹페이지|홈페이지|ウェブサイト|ウェブページ|ホームページ',
  product: '產品|產品展示|商品|新品|貨品|product|product shot|product launch|제품|상품|신제품|商品|製品|新商品',
  history: '年份|歷史|年表|大事年表|時間線|history|timeline|chronology|연표|역사|타임라인|年表|歴史|タイムライン',
  hours: '營業時間|營業中|開門|opening hours|business hours|store hours|we are open|영업시간|영업 중|営業時間|営業中|開店',
  praise: '評價|客人評價|好評|用家評語|customer review|testimonial|후기|고객 후기|리뷰|口コミ|お客様の声|レビュー',
  measure: '尺寸|量度|大小|長度|measure|dimensions|size guide|치수|길이|크기|寸法|サイズ|長さ',
  define: '定義|解釋|名詞解釋|詞語解釋|definition|glossary|meaning|용어|정의|뜻|用語|定義|意味',
  news: '報紙|剪報|新聞|newspaper|news|press|신문|기사|뉴스|新聞|記事|ニュース',
  summer: '沙灘|夏天|海邊|beach|summer|seaside|해변|여름|바다|砂浜|夏|海辺',
  street: '街頭|塗鴉|噴漆|graffiti|street art|spray paint|거리|그래피티|스프레이|ストリート|落書き|スプレー',
  weather: '天氣|好天氣|落雨|下雨|太陽|雨天|weather|sunny|sunshine|rain|날씨|햇살|맑음|비 오는|天気|晴れ|太陽|雨',
};
// 日常講法：只用嚟估用家想搵乜，唔會攞去同素材名比對，所以可以寫得闊啲
const SPOKEN = {
  price: '賣幾多錢|標價|平賣|打折|折扣|半價|平啲|cost|how much|bargain|deal|cheap|on sale|half price|50% off|얼마|값|반값|특가|싸게|가격 표시|値段|いくら|半額|安売り|特価|値引き|お得|收費|報價|買一送一|清倉|優惠券|平價|蝕本|團購|pricing|rates|clearance|coupon|voucher|fee|buy one get one|markdown|요금|저렴한|저렴|쿠폰|1+1|떨이|料金|お値段|クーポン|在庫処分|格安|割引券|幾多蚊|早鳥價|早鳥|原價|免運費|包郵|special price|starting from|free shipping|원가|얼마예요|무료 배송|배송비|定価|送料無料|いくらですか|早割|劈價|會員價|訂金|save money|price drop|최저가|정가|가격 인하|最安値|値下げ|会員価格',
  steps: '教程|分步|做法|逐步|食譜|instructions|instruction|tutorial steps|recipe steps|방법|절차|따라하기|만드는 법|레시피|やり方|作り方|段取り|順番|レシピ|點整|點做|跟住做|整嘢食|第一步|指南|攻略|懶人包|walkthrough|guide|step 1|how do i|tips|조리법|튜토리얼|가이드|꿀팁|1단계|使い方|チュートリアル|ガイド|コツ|料理の手順|點樣做|三個步驟|流程圖|method|three steps|instructions for use|과정|하는 방법|세 단계|方法|流れ|三つのステップ|程序|入門|in order|beginner|初心者向け|초보자',
  title: '開場字|片名|大標題|開頭字|opening title|intro text|film title|오프닝|오프닝 제목|영상 제목|題名|オープニング|大きなタイトル|冒頭の文字|粗體字|開頭|主題|封面標題|big letters|opener|bold text|cover text|headline text|굵은 글자|첫 화면|표지 글자|大文字|出だし|太い文字|表紙の文字',
  cta: '叫人follow|加關注|追蹤我|follow me|get subscribers|sub button|팔로잉|팔로우 해주세요|구독 버튼|フォローして|登録してね|登録ボタン|留言畀我|私訊我|撳連結|link in bio|dm me|comment below|댓글 달아|링크 클릭|コメントして|リンクはこちら',
  location: '喺邊|地名|打卡|where|place name|travel location|어디|지명|여행지|どこ|地名|観光地|行き先|目的地|邊個城市|地址|城市|景點|destination|city name|address|city|목적지|도시 이름|도시|주소|目的地|街の名前|住所|都市|位置|香港|旅遊景點|會場|landmark|neighbourhood|neighborhood|venue|관광지|동네|명소|名所|近所|会場|旅行目的地|拍攝地點|旅行先|撮影場所|filming location|촬영 장소',
  compare: '前後分別|比較圖|二選一|分別|difference|side by side|which one|a vs b|차이|둘 중 하나|비교하기|違い|どっち|前後比較|使用前後|邊個好啲|差別|改造|改造前後|新舊|transformation|old vs new|makeover|glow up|변신|어느 쪽|이전 이후|変化|どちらがいい|新旧|変身|之前之後|優缺點|好壞|左右對比|pros and cons|then and now|장단점|예전과 지금|長所と短所|昔と今|メリット|裝修前後|新舊對照|二つを比べる|compare two|두 개 비교',
  phone: '手機畫面|展示app|示範app|手機介面|show my app|phone screen|app demo|mobile app|앱 화면|휴대폰 화면|스마트폰|スマホ画面|アプリ紹介|携帯|アプリ画面|電話畫面|應用程式|對話截圖|電話|智能手機|app screenshot|phone display|smartphone|핸드폰|앱 캡처|앱|スマートフォン|スマホ|アプリ|app介面|錄手機|手機截圖|app interface|mobile mockup|mobile|모바일|앱 화면 캡처|モバイル|アプリのui',
  webpage: '介紹網站|截圖|screenshot|url|웹 캡처|サイト|サイト紹介|スクショ|網上商店頁|網址|瀏覽器|web design|browser window|browser|웹 디자인|브라우저|ウェブデザイン|ブラウザ',
  countdown: '仲有幾耐|剩餘時間|time left|countdown clock|남은 시간|초읽기|残り時間|秒読み|最後三日|時鐘|截止|限時|last 3 days|clock|stopwatch|deadline|마감 임박|시계|마감|締め切り|時計|あと何日',
  bw: '無色|冇色|no color|no colour|black white|greyscale|무채색|흑백 필터|色なし|白黒フィルター',
  speed: '放慢|慢鏡頭|快鏡頭|slow down|speed up|faster|slower|느리게|빠르게|천천히|ゆっくり|速くする|遅くする|2x|兩倍速|調速度|hyperlapse|half speed|timelapse|타임랩스|2배속|タイムラプス|2倍速|慢慢播|加快|make it slower|speed it up|속도 올리기|느린 화면|느린|速さを変える|速さ|スピード|播快啲|遅い動画|早回し|slower video|fast motion|빨리 감기|느린 영상',
  mute: '關聲|冇聲|靜晒|silent|no sound|turn off sound|소리 끄기|무음|音を消す|消音|音なし',
  captions: '加字幕|出字幕|words on screen|add subtitles|자막 넣기|자막 달기|字幕をつける|對白字|歌詞|自動打字幕|lyrics|speech to text|대사|받아쓰기|가사|セリフ|歌詞|自動字幕|生成字幕|中文字幕|generate captions|subs|자막 생성|한글 자막|字幕を作る|日本語字幕',
  voice: 'ai聲|讀出文字|錄音|read aloud|ai voice|text to voice|목소리|ai 음성|声|ai音声|文章を読む|録音|用電腦讀|畫外音|代讀|robot voice|speak my script|성우|대본 읽기|낭독|ナレーター|台本を読む|朗読|真人聲|語音|speech|narrate|narrator voice|음성 만들기|내레이터|音声を作る|しゃべらせる|喋らせる',
  export: '出片|存檔|download|finish video|다운로드|저장하기|ダウンロード|保存する|存去手機|攞條片|攞片|get my video|save to phone|영상 뽑기|파일로 저장|動画にする|ファイル保存|完成影片|出高清|render video|완성하기|완성|完成させる|mp4で保存',
  transition: '接駁片段|駁片|兩段之間|between clips|scene switch|장면 전환|화면 넘기기|つなぎ|切替|場面切り替え',
  birthday: '氣球|生日派對|balloon|balloons|celebrate|풍선|생일 파티|風船|誕生日会|恭喜|周年|周年紀念|開心|一百人|破千|anniversary|congrats|congratulations|1000 followers|기념일|축하해요|記念日|おめでとう|達成|周年|賀壽|開張誌喜|感謝支持|開張|新婚|happy birthday|thank you|개업 축하|감사합니다|ハッピーバースデー|開店祝い|ありがとう|慶祝周年|一周年|we hit 10k|1주년|一周年',
  food: '餐牌|菜單|咖啡店|茶餐廳|menu board|cafe menu|coffee shop|메뉴|메뉴판|커피숍|카페 메뉴|メニュー|メニュー表|喫茶店|カフェメニュー|食肆|甜品|飲品|麵包舖|小食|drinks|bakery|bistro|dessert|snack|음료|빵집|식당|디저트|간식|飲み物|パン屋|食堂|スイーツ|おやつ|奶茶|今日推介|午餐|早餐|晚餐|latte|lunch|lunch menu|today special|breakfast|라떼|점심|오늘의 메뉴|ラテ|ランチ|本日のおすすめ|朝食',
  product: '賣貨|展示產品|show product|제품 소개|상품 보여주기|商品紹介|商品を見せる|介紹新貨|護膚品|淘寶|化妝品|網店|新到|new arrival|skincare|cosmetics|ecommerce|online shop|신상|화장품|쇼핑몰|온라인 쇼핑몰|新作|化粧品|通販|コスメ|ネットショップ|主打產品|產品相|新系列|系列|hero product|product photo|collection|대표 상품|제품 사진|컬렉션|看板商品|商品写真|コレクション',
  history: '年ごと|by year|years|연도별|發展里程|公司歷史|沿革|会社の歴史|회사 연혁|company history|our story',
  hours: '幾點開|open|문 열어요|오픈 시간|何時から|開いてる|收舖|幾點收工|今日休息|休息|打烊|閂門|closing time|closed today|휴무|마감 시간|문 닫|定休日|閉店時間|閉店|休業|開舖|試業|試營業|星期日休息|即將開幕|opening soon|now open|오픈 예정|정기 휴무|オープン予定|本日休業|近日オープン|開放時間|照常營業|假期照常營業|年中無休|매일 영업|운영 시간|working hours|open all week',
  cite: '參考資料|reference|source|sources|자료|参考資料|研究|書本|出自邊度|證據|根據|study|studies|book quote|evidence|연구|연구 결과|책 인용|근거|研究|本の引用|根拠|エビデンス|期刊|書摘|來源|註腳|journal|footnote|excerpt|각주|발췌|학술지|脚注|抜粋|学術誌|引用元|學術文章|參考書目|cited from|参考書|学術論文|참고 자료',
  undo: '唔小心刪咗|取消上一步|搞錯|restore|oops|원래대로|취소|元通り|取り消したい|やり直し',
  praise: '客人話好|使用心得|推薦|用後感|feedback|what customers say|recommended|사용 후기|추천사|추천|만족|感想|お客さんの声|おすすめ|使ってみた|顧客留言|五星|回頭客|熟客|client feedback|5 star review|고객 의견|별 다섯 개|단골|お客様の感想|星五つ|リピーター|客戶好評|用家分享|購入者の声|評判|구매 후기|user reviews|happy customer',
  measure: '幾長|幾大|幾闊|幾高|how big|how long|inches|centimetres|얼마나 커요|길이 재기|몇 센티|何センチ|大きさ|どのくらい',
  define: '咩意思|乜嘢係|專有名詞|點解叫|what does it mean|what is|terminology|jargon|무슨 뜻|전문 용어|이란|どういう意味|専門用語|とは',
  news: '頭條|舊報紙|快訊|breaking news|old newspaper|속보|옛날 신문|速報|昔の新聞',
  summer: '暑假|沙灘字|去玩|summer holiday|written in sand|vacation|여름휴가|모래 글씨|휴가|夏休み|砂に書いた文字|バカンス',
  street: '潮流|牆上寫字|嘻哈|urban|wall art|hip hop|힙합|벽화|ヒップホップ|壁の絵|壁に書く',
  arrow: '睇呢度|指向|look here|pointing|over here|여기 보세요|표시하기|ここを見て|こっち',
  circle: '圈出嚟|圈起嚟|circle it|mark it|印をつける|まるをつける',
  handwrite: '手寫感|似筆記|寫字|筆記|handwritten note|pen|marker|손으로 쓴|펜 글씨|필기|手書き風|ペン字|ノート風|手寫字體|毛筆字|hand drawn text|brush lettering|손글씨 느낌|毛筆の字|手書き文字',
  cute: '得意|小朋友|卡通字|細路仔|兒童|for kids|adorable|playful letters|아기자기한|어린이|아이들|キュート|子ども向け|キッズ',
  weather: '出太陽|冷|熱|nice day|눈 오는|いい天気',
  cutout: '摳走背景|배경 지우기|背景を消す|remove the background|text behind me',
  music: '輕鬆音樂|加歌|chill music|잔잔한 음악|落ち着いた曲|曲を入れる',
};

// 錯字：拉丁字容許一個編輯距離（包括相鄰調位）；漢字三個字以上容許錯一個；韓文拆做字母再比
function near(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let p2 = [], p1 = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(p1[j] + 1, row[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], p2[j - 2] + 1);
    }
    p2 = p1; p1 = row;
  }
  return p1[b.length] <= max;
}
function fuzzy(q, w) {
  if (LATIN.test(q) && LATIN.test(w)) return q.length >= 4 && w.length >= 4 && near(q, w, q.length >= 9 ? 2 : 1);
  if (/[가-힣]/u.test(q)) { const a = q.normalize('NFD'), b = w.normalize('NFD'); return a.length >= 6 && near(a, b, 1); }
  return CJK.test(q) && q.length >= 3 && q.length === w.length && near(q, w, 1);
}
// 口語填充字：先切開，淨返有意思嘅片段
const FILL = /點樣|點解|怎樣|怎麼|如何|我想|想要|幫我|可唔可以|可以|唔到|一下|啲|嘅|咗|喺|在|的|把|條|個|件|隻|呢|嗰|佢|它|想|要|太|將|令|我|你|整|做|搞|を|に|が|は|の|で|たい|したい|하고 싶어|하기|하는 법|어떻게/gu;
const STOP = new Set('how do does i to the a an my me can you is of on in for with and make add put get some this that it want need please sound button'.split(' '));
const padded = (s) => ` ${fold(s).replace(/[^a-z0-9㐀-鿿ぁ-ゖー가-힣:]+/gu, ' ').trim()} `;
// 一個講法同查詢有幾近：100 完全一樣 → 0 無關
function wordScore(q, qp, w) {
  if (q === w.t) return 100;
  if (LATIN.test(w.t) && /^[a-z0-9 :]+$/.test(qp)) {
    if (qp.includes(w.p)) return 64 + Math.round((w.t.length / q.length) * 24);
    if (q.length >= 3 && w.p.startsWith(` ${qp.trim()}`)) return 86 - Math.min(20, w.t.length - q.length);
    if (q.length >= 4 && w.p.includes(` ${qp.trim()}`)) return 58;
    return fuzzy(q, w.t) ? 52 : 0;
  }
  if (Math.min(q.length, w.t.length) >= 2) {
    if (w.t.startsWith(q)) return 86 - Math.min(20, w.t.length - q.length);
    if (q.includes(w.t)) return 60 + Math.round((w.t.length / q.length) * 24);
    if (w.t.includes(q)) return 58;
  }
  return fuzzy(q, w.t) ? 52 : 0;
}
const TABLE = Object.entries(CONCEPTS).map(([id, s]) => ({ id, words: [...new Map(`${s}|${SPOKEN[id] || ''}`.split('|').filter(Boolean).map((x) => [tight(x), { t: tight(x), p: padded(x) }])).values()] }));
// 畀素材比對用嘅詞：太短或者一詞多義嘅唔用，免得一搜就全部中
const TOO_WIDE = new Set(['切換', '比例', '對齊', '指示', '進度', '保存', '저장', '눈', '丸', '曲', '雪', '速度', '속도', '전환', 'look', 'data', 'pan', 'note', 'sign', 'static', 'mono', 'offer', 'sale', 'score', 'step', 'beat', 'hook', 'title', '標題', '數據', '設定', '확대', '拡大', '放大', '放片', '關注', '留言', 'follow', 'comment', 'crowd', 'love', '사랑', '背景', '構圖', 'cafe', 'party', '축하', 'ring', '圖表', '紙', '火', '불', '星', '별', '돈', '錢', 'gold', 'tech', 'clean', 'simple', 'place', 'pin', 'stars', 'epic', '注意', '問題', '古典', 'burst'].map(tight));
const NARROW = new Map(Object.entries(CONCEPTS).map(([id, s]) => [id, new Set(s.split('|').map(tight))]));
const TAGS = new Map(TABLE.map((c) => [c.id, c.words.filter((w) => NARROW.get(c.id).has(w.t) && !TOO_WIDE.has(w.t) && (LATIN.test(w.t) ? w.t.length >= 4 || w.t === 'gif' : w.t.length >= 2))]));

// 效果嘅用途標籤同邊個概念有兩個或以上講法一樣，就算屬於嗰個概念
export const conceptsOf = (find) => { const own = new Set(String(find || '').split('|').map(tight)); return TABLE.filter((c) => c.words.filter((w) => own.has(w.t)).length >= 2).map((c) => c.id); };

const foldRe = (src) => src.replace(/[ァ-ヶ㐀-鿿]/gu, (c) => fold(c));
// 句式：動作＋對象，唔使逐句死記。次序緊要，愈具體愈前；一句可以中多個
const INTENTS = [
  ['pausecut', /停頓|氣口|(無|冇|沒).{0,3}(講嘢|說話|講話)|(silen|pause|gap|um).{0,12}(cut|remov|delet)|(cut|remov|delet).{0,16}(silen|pause|gap|\bum)/],
  ['denoise', /(雜|嘈|噪|沙沙|嗡嗡|風).{0,3}(聲|音)|(hiss|hum|noisy|background noise)|(잡음|소음|노이즈)|(雑音|ノイズ).{0,3}(消|除|減|取)/],
  ['duck', /(音樂|bgm|歌).{0,6}(遮|蓋|冚|太大聲|太嘈|嘈過)|(music|song).{0,14}(too loud|over|drown|lower)/],
  ['volume', /(聲|音量|聲音).{0,4}(大|細|小|高|低)(啲|一點|些)?|大聲|細聲|(loud|quiet|volume)|(소리|음량|볼륨).{0,8}(크|커|작|높|낮|줄|키)|音.{0,3}(大き|小さ|上げ|下げ)/],
  ['mute', /(無|冇|沒有|消|去|關|熄|閂|走|攞走|移除|刪|唔要|不要).{0,3}(原聲|人聲|聲音|聲|音)(?!樂|效)|(原聲|聲音|聲).{0,3}(消|除去|去掉|關|熄|閂|攞走|唔要|唔好|不要)|(turn off|remove|kill|cut|no).{0,10}(sound|audio)|(소리|음성).{0,4}(없|끄|꺼|제거|지우)|(声|音|音声).{0,2}(消|切|なし|無し|オフ)/],
  ['voice', /(讀|朗讀|唸).{0,6}(字|稿|文|出|畀)|(字|稿|文).{0,4}(變|轉).{0,3}(聲|講|語音)|(生成|整|做|加|要).{0,3}(人聲|把聲|旁白)|(read|speak).{0,12}(text|script|aloud|this)|(목소리|음성).{0,4}(넣|추가|만들|생성)|(声|音声).{0,3}(入れ|付け|作|追加)|読んで/],
  ['music', /(換|加|轉|搵|揀|插|配).{0,3}(歌|音樂|曲)|(add|change|find|need).{0,10}(music|song|track)|(음악|노래).{0,4}(넣|추가|바꾸|찾)|(音楽|曲).{0,3}(入れ|付け|変え|追加|探)/],
  ['speed', /慢(動作|啲|鏡|放|速)|快(啲|鏡|放|轉|速)|(加|減|變|改|調).{0,2}(速|快|慢)|(slow|fast|speed).{0,4}(er|down|up|motion|it)?|(느리|빠르|빨리|천천히)|ゆっくり|(速|早|遅)(く|め)|倍速/],
  ['reverse', /(倒|反).{0,2}(播|放|轉播|住播)|(play|run).{0,10}(backward|reverse)|거꾸로|逆(から|再生)/],
  ['ratio', /(轉|變|改|調|做).{0,4}(橫|直|正方|方形)|(橫|直)(向|度|片|屏)|(sideways|vertical|horizontal|landscape|portrait|square)|(tiktok|reels|shorts|youtube|ig|小紅書|抖音).{0,3}(size|尺寸|比例|大小)|(가로|세로|정사각).{0,4}|(縦|横|正方形).{0,2}(に|長|向き|動画)/],
  ['crop', /(裁|切).{0,2}(走|邊|畫面)|黑邊|(crop|trim the edge|black bar)|(여백|잘라).{0,4}|(黒|余白).{0,3}(消|取|帯)/],
  ['delete', /(唔要|不要|刪|剷|攞走|移除).{0,5}(段|片|呢個|嗰個|圖層|片段)|(段|片段).{0,3}(唔要|不要|刪|剷)|(delete|remove|get rid).{0,12}(clip|part|this|layer|section)|(클립|부분|구간).{0,4}(삭제|지우|빼)|(クリップ|部分|この).{0,4}(消|削除|いらない)/],
  ['split', /(剪|切|斬|割).{0,2}(開|斷|兩|做兩)|(cut|split|chop).{0,10}(here|half|two|clip|video)|(영상|클립).{0,4}(자르|나누)|(動画|クリップ).{0,3}(切|分け)/],
  ['export', /(出|匯出|輸出|儲存|下載|save).{0,4}(片|影片|4k|2k|1080|mp4|高清|手機|電腦|相簿)|4k|(download|save|export).{0,10}(video|file|phone|it)?$|(영상|파일).{0,4}(저장|다운|내보)|(動画|ファイル)?.{0,2}(保存|書き出|ダウンロード)/],
  ['captions', /(上|加|出|整|打).{0,3}字(幕|$)|(add|make|auto).{0,10}(caption|subtitle)|자막.{0,4}(넣|추가|달|만들)|字幕.{0,3}(付け|入れ|作)/],
  ['textsize', /字.{0,4}(大|細|小)|(text|font|letters).{0,8}(big|small|large|size)|(글자|글씨|텍스트).{0,4}(크|작|키)|(文字|字|フォント).{0,3}(大き|小さ|サイズ)/],
  ['textanim', /字.{0,4}(郁|動|跳|飛|彈)|(animate|moving|bounce).{0,8}(text|title|word)|(글자|글씨).{0,4}(움직|애니)|(文字|字).{0,4}(動|アニメ|跳)/],
  ['color', /(改|換|轉|調).{0,4}(色|顏色)|(change|pick).{0,10}(colou?r)|색.{0,3}(바꾸|변경)|色.{0,3}(変え|変更)/],
  ['brand', /(公司|品牌|自己).{0,4}(logo|標誌|商標|標)|(my|our|company).{0,6}logo|(회사|브랜드).{0,4}(로고)?|(会社|自社).{0,4}(ロゴ)/],
  ['undo', /(做|整|撳|按|剪|刪).{0,2}錯|返(轉頭|去上一步|番上一步)|(oops|mistake|go back|wrong)|(실수|잘못)|(間違|戻し|戻す|戻る)/],
  ['deconstruct', /(學|抄|跟|照).{0,6}(點剪|點樣剪|人條片|人哋|佢條片|剪法)|(copy|like|recreate).{0,14}(style|video|reel|edit)|(따라|비슷하게)|(真似|同じように)/],
  ['pip', /(人頭|樣|鏡頭|自己).{0,4}(細窗|小窗|角落)|(face|camera).{0,10}(corner|bubble|window)|(얼굴|카메라).{0,4}(작게|구석)|顔.{0,4}(小さ|隅|ワイプ)/],
  ['transition', /(兩|段).{0,4}(中間|之間|接住|駁)|between.{0,6}clips|(장면|화면).{0,3}(전환|바뀔)|場面.{0,3}(切|変)/],
  ['cutout', /(字|文字|標題).{0,6}(人|身).{0,2}(後|背)|(behind).{0,8}(me|person|people|subject)|사람.{0,3}뒤|人.{0,2}(後ろ|背後)/],
  ['import', /(加|入|擺|放|揀).{0,3}(片|相|相片|圖|影片)|(add|upload|import).{0,10}(video|photo|clip|file|picture)|(영상|사진).{0,4}(추가|올리|넣|가져)|(動画|写真).{0,3}(追加|入れ|読み込)/],
  ['language', /(轉|換|改|變|用).{0,4}(英文|中文|日文|韓文|語言)|(switch|change).{0,8}(language|english|chinese|japanese|korean)|(영어|한국어|일본어)로|(英語|日本語|中国語|韓国語)に/],
].map(([id, re]) => [id, new RegExp(foldRe(re.source))]);
export function prepare(query) {
  const q = tight(query);
  if (!q) return null;
  const words = padded(query).trim().split(' ').filter(Boolean), kept = words.filter((w) => !STOP.has(w));
  // 逐個寫法試：原句 → 去咗虛字嘅句 → 逐個片段（分數打折，避免一個字帶走全局）
  const forms = [{ q, p: padded(query), cut: 0 }];
  const core = kept.join(' '); if (kept.length && kept.length < words.length) forms.push({ q: tight(core), p: ` ${core} `, cut: 2 });
  const parts = CJK.test(q) ? fold(query).replace(FILL, ' ').split(/[\s、，。！？!?]+/u).map(tight).filter((x) => x.length >= 2 && x !== q) : kept.length > 1 ? kept.filter((x) => x.length >= 4) : [];
  for (const x of new Set(parts)) forms.push({ q: x, p: ` ${x} `, cut: 14 });
  const hits = new Map();
  const scan = (list) => { for (const c of TABLE) { let s = hits.get(c.id) || 0; for (const f of list) for (const w of c.words) { const v = wordScore(f.q, f.p, w); if (v) s = Math.max(s, v - f.cut); } if (s >= 44) hits.set(c.id, s); } };
  scan(forms.filter((f) => f.cut < 10));
  const said = fold(query); let near2 = 0;
  for (const [id, re] of INTENTS) if (re.test(said) && (hits.get(id) || 0) < 90) { hits.set(id, Math.max(hits.get(id) || 0, 88 - near2 * 3)); near2++; }
  if (Math.max(0, ...hits.values()) < 64) scan(forms.filter((f) => f.cut >= 10));
  const best = Math.max(0, ...hits.values());
  for (const [id, s] of hits) if (s < best - 26 || (best === 100 && s < 80)) hits.delete(id);
  return { q, p: padded(query).trim(), terms: (kept.length ? kept : words).map(tight).filter(Boolean), parts: [...new Set(parts)], hits };
}
// 項目：title（目前語言）、text（四語名稱＋標籤＋代號）、concepts（明確屬於邊個概念）
const cache = new Map();
const flat = (s) => { let v = cache.get(s); if (!v) { v = { t: tight(s), p: padded(s) }; if (cache.size > 20000) cache.clear(); cache.set(s, v); } return v; };
// 拉丁字要由詞頭開始先算，唔會將 lettering 當成 ring
const has = (f, q, p) => (/^[a-z0-9 :]+$/.test(p) ? f.p.includes(` ${p}`) || (q.length >= 6 && f.t.includes(q)) : f.t.includes(q));
export function scoreItem(pq, { title = '', text = '', tags = null, concepts = null, strict = false }) {
  const t = flat(title), all = flat(`${title} ${text}`);
  let s = 0;
  if (t.t === pq.q) s = 104;      // 名稱完全一樣，一定排最前
  else if (t.t.startsWith(pq.q)) s = 90;
  else if (has(t, pq.q, pq.p)) s = 82;
  else if (has(all, pq.q, pq.p)) s = 74;
  else if (pq.terms.length > 1 && pq.terms.every((w) => has(all, w, w))) s = 68;
  else if (!strict && pq.parts.some((w) => has(t, w, w))) s = 50;
  for (const [id, h] of pq.hits) {
    if (concepts?.includes(id)) s = Math.max(s, h);
    else if (!strict && s < 66 && h >= 50 && TAGS.get(id).some((w) => (LATIN.test(w.t) ? all.p.includes(` ${w.p.trim()}`) : all.t.includes(w.t)))) s = Math.max(s, Math.min(72, h - 12));
  }
  // 效果自己寫明嘅用途：完全一樣就排最前
  if (tags) for (const x of tags) { const w = flat(x); if (w.t === pq.q) s = Math.max(s, 102); else if (w.t.length >= 2 && pq.q.length >= 2 && (w.t.startsWith(pq.q) || (CJK.test(w.t) && pq.q.includes(w.t)))) s = Math.max(s, 78); }
  if (!s && title && fuzzy(pq.q, t.t)) s = 45;
  return s;
}
// 完全冇結果先用：逐兩個字（或者逐個英文字）同所有講法比對，搵最似嗰一兩個意思
const pairsOf = (t) => { const c = [...t], o = new Set(); for (let i = 0; i < c.length - 1; i++) if (!/[a-z0-9]/.test(c[i] + c[i + 1])) o.add(c[i] + c[i + 1]); return o; };
export function guessConcepts(query) {
  const said = fold(query).replace(FILL, ' '), two = new Set(said.split(/\s+/).flatMap((x) => [...pairsOf(tight(x))])), en = padded(query).trim().split(' ').filter((w) => /^[a-z]{4,}$/.test(w) && !STOP.has(w)), rank = [];
  for (const c of TABLE) {
    let s = 0;
    for (const w of c.words) { let v = 0; if (two.size) { const p = pairsOf(w.t); let k = 0; for (const x of p) if (two.has(x)) k++; if (k) v = k / Math.sqrt(p.size * two.size); } for (const e of en) if (w.p.includes(` ${e.slice(0, Math.max(4, e.length - 2))}`)) v = Math.max(v, 0.6); s = Math.max(s, v); }
    if (s >= 0.32) rank.push([c.id, s]);
  }
  rank.sort((a, b) => b[1] - a[1]);
  return rank.filter((r) => r[1] >= rank[0][1] - 0.12).slice(0, 3).map((r) => r[0]);
}
// 打兩個字或以上（例如「產品 耳機」）：有項目全部字都中，就淨係留返佢哋
export function narrow(list, query, textOf) {
  const words = fold(query).split(/\s+/).map(tight).filter((w) => w && !STOP.has(w));
  if (words.length < 2) return list;
  const full = list.filter((x) => { const f = flat(textOf(x)); return words.every((w) => has(f, w, w)); });
  return full.length ? full : list;
}
// 面板用：回傳相關嘅項目，最貼近排最前；空白查詢原封不動
export function searchList(list, query, describe) {
  const pq = prepare(query);
  if (!pq) return list;
  return list.map((x, i) => ({ x, i, s: scoreItem(pq, describe(x)) })).filter((r) => r.s > 0).sort((a, b) => b.s - a.s || a.i - b.i).map((r) => r.x);
}
