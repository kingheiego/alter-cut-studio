// v7 補譯：每行「繁中|英|韓|日」。{} 係會變嘅內容（名稱、數字），次序要一致。
const ROWS = `
手機剪輯情境面板|Editing panel|편집 패널|編集パネル
手機快捷剪輯工具列|Quick tools|빠른 도구|クイックツール
手機剪輯底欄|Main navigation|기본 메뉴|メインメニュー
強調 *語*|Emphasis *word*|강조 *단어*|強調 *ことば*
{} 滑桿|{} slider|{} 슬라이더|{}のスライダー
重設{}|Reset {}|{} 초기화|{}をリセット
還原預設值|Reset to default|기본값으로 되돌리기|初期値に戻す
按住左右拖動；Shift 精調；點擊直接輸入|Drag sideways to change; hold Shift for fine steps; click to type|좌우로 끌어 조절, Shift로 미세 조정, 클릭하여 입력|左右にドラッグで調整、Shift で微調整、クリックで入力
預覽圖層檢視|Preview layers|미리보기 레이어|プレビュー表示
FX 動態圖層|FX layers|FX 레이어|FX レイヤー
主字幕 T1|Captions T1|자막 T1|字幕 T1
字幕軌 {}|Caption track {}|자막 트랙 {}|字幕トラック {}
畫布比例 {}|Canvas ratio {}|캔버스 비율 {}|キャンバス比率 {}
收藏至品牌|Save to brand|브랜드에 저장|ブランドに保存
收藏至品牌：{}|Save to brand: {}|브랜드에 저장: {}|ブランドに保存：{}
取消 {} 收藏|Remove from {}|{}에서 제거|{} から削除
亞裔直式人像特寫|Portrait close-up|인물 클로즈업|人物クローズアップ
不是支援的效果包|This is not a supported effect pack|지원하지 않는 효과 팩입니다|対応していない効果パックです
這個版本尚未啟用效果包簽名，暫時不能加入|Effect packs are not enabled in this version yet|이 버전에서는 아직 효과 팩을 사용할 수 없습니다|このバージョンでは効果パックをまだ使えません
效果包簽名無效，已拒絕加入|This pack’s signature is not valid, so it was not added|팩 서명이 올바르지 않아 추가하지 않았습니다|署名が正しくないため、追加しませんでした
效果包內容曾被改動，已拒絕加入|This pack was altered, so it was not added|팩 내용이 변경되어 추가하지 않았습니다|内容が変更されているため、追加しませんでした
匯入包|Import pack|팩 가져오기|パックを読み込む
匯入 .acpack 或 ZIP 每週效果包|Import a weekly pack (.acpack or ZIP)|주간 팩 가져오기(.acpack, ZIP)|週替わりパックを読み込む（.acpack / ZIP）
加推甩轉場＋氣流聲|Whip transition + whoosh|휩 전환 + 바람 소리|ウィップ切り替え＋風切り音
特寫推鏡＋暖金調|Push-in + warm tone|줌인 + 따뜻한 색감|寄り＋あたたかい色
加 1-2-3 重點標題|Add 1-2-3 key points|1-2-3 핵심 제목 추가|1・2・3 の要点を追加
全片自動配音|Add SFX to the whole video|전체 영상에 효과음 넣기|全体に効果音を追加
前往解構影片|Go to Deconstruct|영상 분석으로 이동|動画分析へ
V1 片段 #{} ({})|V1 clip #{} ({})|V1 클립 #{} ({})|V1 クリップ #{}（{}）
並列原片尺寸、畫布基底與實際匯出尺寸|Source, canvas and export size|원본·캔버스·내보내기 크기|元動画・キャンバス・書き出しサイズ
低|Low|낮음|低
中|Medium|보통|中
高|High|높음|高
極高|Very high|매우 높음|最高
原片|Source|원본|元動画
畫布|Canvas|캔버스|キャンバス
輸出|Export|내보내기|書き出し
繁中|繁中|繁中|繁中
MP4 · 通用影片|MP4 · works everywhere|MP4 · 가장 널리 사용|MP4 · 一般的な動画
MOV · 剪輯/ProRes|MOV · editing / ProRes|MOV · 편집용/ProRes|MOV · 編集用 / ProRes
WebM · 網頁串流|WebM · web|WebM · 웹|WebM · ウェブ
GIF · 動態圖|GIF · animation|GIF · 움직이는 이미지|GIF · アニメーション
H.264 (相容最高)|H.264 (most compatible)|H.264 (호환성 최고)|H.264（互換性が最も高い）
YUV 4:2:0 (標準)|YUV 4:2:0 (standard)|YUV 4:2:0 (표준)|YUV 4:2:0（標準）
微光星塵 Sparkles|Sparkles|반짝임|きらめき
柔和景深光斑 Bokeh|Soft bokeh|부드러운 보케|やわらかいボケ
暖金餘燼 Embers|Warm embers|따뜻한 불씨|あたたかい火の粉
細雪飄落 Snow|Falling snow|내리는 눈|降る雪
節慶彩紙 Confetti|Confetti|색종이|紙吹雪
iPhone Pro 直屏框|iPhone Pro frame|iPhone Pro 프레임|iPhone Pro フレーム
MacBook Pro 筆電框|MacBook Pro frame|MacBook Pro 프레임|MacBook Pro フレーム
桌面瀏覽器視窗|Desktop browser window|데스크톱 브라우저 창|デスクトップのブラウザ
iPad Pro 創作平板|iPad Pro frame|iPad Pro 프레임|iPad Pro フレーム
左上錯位衝擊|Offset impact, top left|왼쪽 위 어긋난 임팩트|左上のずらし文字
左上劃線揭題|Underline reveal, top left|왼쪽 위 밑줄 공개|左上の下線見出し
播放／暫停|Play / pause|재생/일시 정지|再生／一時停止
全螢幕播放預覽|Full-screen preview|전체 화면 미리보기|全画面プレビュー
停止播放|Stop|정지|停止
前進一秒|Forward 1 second|1초 앞으로|1 秒進む
後退一秒|Back 1 second|1초 뒤로|1 秒戻る
下一格|Next frame|다음 프레임|次のフレーム
上一格|Previous frame|이전 프레임|前のフレーム
前進五秒|Forward 5 seconds|5초 앞으로|5 秒進む
後退五秒|Back 5 seconds|5초 뒤로|5 秒戻る
跳至開頭|Go to start|처음으로|先頭へ
跳至結尾|Go to end|끝으로|末尾へ
移除選取項目|Delete selection|선택 항목 삭제|選択項目を削除
複製選取|Copy selection|선택 항목 복사|選択項目をコピー
貼到播放頭|Paste at playhead|재생 위치에 붙여넣기|再生位置に貼り付け
複製到原段之後|Duplicate after the original|원본 뒤에 복제|元の直後に複製
切換時間吸附|Toggle snapping|스냅 켜기/끄기|スナップを切り替え
切換連動刪剪|Toggle ripple editing|리플 편집 켜기/끄기|リップル編集を切り替え
分離／連結原聲|Detach / link clip audio|원본 소리 분리/연결|元の音声を分離／連結
插入定格幀 2s|Insert a 2 s freeze frame|2초 정지 화면 삽입|2 秒の静止画を挿入
選取工具 (Edits)|Select tool|선택 도구|選択ツール
滑移修剪工具 (Edits)|Slip tool|슬립 도구|スリップツール
刀片點擊分割工具 (Edits)|Blade tool|자르기 도구|ブレードツール
抓手平移時間軸 (Edits)|Hand tool|손 도구|手のひらツール
調高選取音量 (+1.5dB)|Volume up (+1.5 dB)|음량 높이기 (+1.5dB)|音量を上げる（+1.5dB）
調低選取音量 (-1.5dB)|Volume down (-1.5 dB)|음량 낮추기 (-1.5dB)|音量を下げる（-1.5dB）
跳到上一個剪接點 (Edits)|Previous cut|이전 컷으로|前のカットへ
跳到下一個剪接點 (Edits)|Next cut|다음 컷으로|次のカットへ
加入／移除時間書籤|Add / remove marker|마커 추가/삭제|マーカーを追加／削除
時間軸適應全片|Fit timeline|타임라인 전체 보기|タイムラインを全体表示
全選片段與效果|Select all|모두 선택|すべて選択
取消全部選取|Deselect all|모두 선택 해제|すべて選択解除
取消目前選取|Cancel selection|선택 취소|選択を取り消す
選取項目靜音／開聲|Mute / unmute selection|선택 항목 음소거/해제|選択項目をミュート／解除
隱藏／顯示選取項目|Hide / show selection|선택 항목 숨기기/표시|選択項目を隠す／表示
切換 9:16 安全區參考線|Toggle 9:16 safe-area guides|9:16 안전 영역 표시|9:16 セーフエリアを切り替え
開啟全局搜尋與指令面板|Open search|검색 열기|検索を開く
從素材庫移除所選素材|Remove the selected media|선택한 미디어 제거|選択した素材を取り除く
從素材庫移除多選素材|Remove all selected media|선택한 미디어 모두 제거|選択した素材をすべて取り除く
復原|Undo|실행 취소|元に戻す
重做|Redo|다시 실행|やり直し
未設定|Not set|설정 안 됨|未設定
解構影片|Deconstruct a video|영상 분석|動画を分析
解構影片專屬工作區|Deconstruct workspace|영상 분석 작업 공간|動画分析ワークスペース
返回剪片介面|Back to editing|편집으로 돌아가기|編集に戻る
放開即可加入這段影片|Drop to add this video|놓으면 영상이 추가됩니다|離すと動画を追加します
支援 MP4、MOV、WebM、HEVC|MP4, MOV, WebM and HEVC|MP4, MOV, WebM, HEVC 지원|MP4・MOV・WebM・HEVC 対応
1. 貼上影片連結|1. Paste a video link|1. 영상 링크 붙여넣기|1. 動画のリンクを貼り付け
小紅書、TikTok、抖音、IG、YouTube、Bilibili 連結，可貼多條（每行一條）|TikTok, Instagram, YouTube, Xiaohongshu, Douyin or Bilibili links, one per line|TikTok, Instagram, YouTube, 샤오홍슈, 더우인, Bilibili 링크(한 줄에 하나씩)|TikTok・Instagram・YouTube・小紅書・抖音・Bilibili のリンク（1 行に 1 つ）
影片連結|Video link|영상 링크|動画リンク
或者把影片拖入這個畫面任何位置|Or drop a video anywhere on this screen|또는 화면 아무 곳에나 영상을 놓으세요|または画面のどこかに動画をドロップ
加入中…|Adding…|추가 중…|追加中…
選擇影片|Choose a video|영상 선택|動画を選択
2. 想要甚麼結果|2. What do you want?|2. 원하는 결과|2. ほしい結果
拆解並用我的素材還原|Rebuild it with my footage|내 영상으로 다시 만들기|自分の素材で作り直す
剪接、字卡、彈出方式、字幕、聲效、轉場全部拆出，再用我的片重建成可修改的工程|Breaks down cuts, titles, motion, captions, sound and transitions, then rebuilds them as an editable project|컷, 제목, 모션, 자막, 소리, 전환을 분석해 편집 가능한 프로젝트로 다시 만듭니다|カット・文字・動き・字幕・音・切り替えを分析し、編集できるプロジェクトとして再現
只拆解，出分鏡報告|Breakdown report only|분석 보고서만|分析レポートだけ
列出每一刀、每句字卡和聲效位置，附原幀截圖及「重建後效果」預覽，讓我勾選|Lists every cut, title and sound with frames and previews for you to pick from|모든 컷·제목·소리를 화면 캡처와 함께 정리해 고를 수 있습니다|すべてのカット・文字・音を画像とプレビュー付きで一覧にします
拆成系列模板|Turn it into a series template|시리즈 템플릿으로 만들기|シリーズ用テンプレートにする
找出可重用的結構，下集只換素材|Finds the reusable structure, so next time you only swap footage|재사용할 구조를 찾아 다음 편은 영상만 바꾸면 됩니다|使い回せる構成を取り出し、次回は素材だけ差し替え
補充說明|Extra notes|추가 설명|補足
補充（選填），例如：重點學佢嘅字卡彈出方式|Optional note, e.g. focus on how the titles pop in|추가 설명(선택) 예: 제목이 나타나는 방식에 집중|補足（任意）例：文字の出方を重点的に
已複製，貼到 AI 聊天即可|Copied. Paste it into your AI chat|복사됨. AI 대화에 붙여 넣으세요|コピーしました。AI のチャットに貼り付けてください
3. 複製提示詞交給 AI|3. Copy the prompt for your AI|3. AI용 프롬프트 복사|3. AI 用の指示をコピー
下載及分析都由你正在用的 AI 完成；Alter Cut 只負責收片和接收結果。完成後，解構結果會出現在下面「已解構紀錄」。|Your AI downloads and analyses the video. Results appear under “Finished breakdowns” below.|다운로드와 분석은 사용 중인 AI가 합니다. 결과는 아래 ‘완료된 분석’에 표시됩니다.|ダウンロードと分析はお使いの AI が行います。結果は下の「分析済み」に表示されます。
已解構紀錄 ({})|Finished breakdowns ({})|완료된 분석 ({})|分析済み（{}）
暫無紀錄|Nothing here yet|아직 없습니다|まだありません
放入短片即可自動拆解鏡頭與對白|Add a short video to break down its shots and speech|짧은 영상을 넣으면 컷과 대사를 분석합니다|短い動画を入れると、カットと台詞を分析します
一鍵套用節奏到時間軸|Apply this pacing to the timeline|이 리듬을 타임라인에 적용|このテンポをタイムラインに適用
切點與轉場|Cuts and transitions|컷과 전환|カットと切り替え
同款色調|Matching colour|같은 색감|同じ色味
動態標題卡|Animated titles|움직이는 제목|動くタイトル
字幕＋對白|Captions and speech|자막과 대사|字幕と台詞
字幕樣式|Caption style|자막 스타일|字幕スタイル
節拍與音效|Beat and sound effects|비트와 효과음|ビートと効果音
寫入時間軸中…|Writing to the timeline…|타임라인에 적용 중…|タイムラインに反映中…
套用並返回剪片|Apply and go back|적용하고 돌아가기|適用して戻る
自然|Natural|자연스러움|ナチュラル
開啟完整拉片報告|Open the full report|전체 보고서 열기|詳細レポートを開く
全螢幕預覽|Full-screen preview|전체 화면 미리보기|全画面プレビュー
複製逐字稿|Copy transcript|대본 복사|文字起こしをコピー
匯入素材|Import media|미디어 가져오기|素材を読み込む
重新比對|Match again|다시 맞추기|もう一度照合
已配對|Matched|맞춤|一致
切分代用|Split to fill|나눠서 사용|分割して代用
待補拍|Needs filming|촬영 필요|撮影が必要
複製補拍提示詞|Copy filming prompt|촬영 프롬프트 복사|撮影用の指示をコピー
正在檢查素材配對…|Checking your footage…|영상 확인 중…|素材を確認中…
搜尋 B-Roll 影片|Search B-roll|B-roll 검색|Bロールを検索
搜尋標題、檔案名或關鍵字…|Search B-roll|B-roll 검색|Bロールを検索
畫面比例|Aspect ratio|화면 비율|画面比率
B-Roll 分類|B-roll categories|B-roll 분류|Bロールの分類
全部比例|Any ratio|모든 비율|すべての比率
9:16 直幅|9:16 vertical|9:16 세로|9:16 縦
16:9 橫幅|16:9 wide|16:9 가로|16:9 横
可商用授權|Licensed for commercial use|상업적 이용 가능|商用利用可
目前顯示|Shown|표시 중|表示中
下載中…|Downloading…|다운로드 중…|ダウンロード中…
已加入|Added|추가됨|追加済み
+ 加入時間軸|+ Timeline|+ 타임라인|+ タイムライン
B-Roll 素材庫|B-roll|B-roll|Bロール
正在載入商用 B-Roll 素材庫…|Loading B-roll…|B-roll 불러오는 중…|Bロールを読み込み中…
找不到符合條件的 B-Roll 影片。|No B-roll matches this filter.|조건에 맞는 B-roll이 없습니다.|条件に合うBロールがありません。
下載 B-Roll 素材失敗|Could not download this clip|클립을 다운로드하지 못했습니다|クリップをダウンロードできませんでした
匯入素材時發生網路錯誤|Network error while importing|가져오는 중 네트워크 오류가 발생했습니다|読み込み中に通信エラーが発生しました
貼圖／GIF 庫|Stickers and GIFs|스티커와 GIF|ステッカーと GIF
搜尋動態貼圖與 GIF|Search stickers and GIFs|스티커·GIF 검색|ステッカー・GIF を検索
搜尋動態貼圖、GIF、箭頭或標籤…|Search stickers and GIFs|스티커·GIF 검색|ステッカー・GIF を検索
類型篩選|Type|종류|種類
貼圖分類|Sticker categories|스티커 분류|ステッカーの分類
全部可用|Total|전체|全体
動態 GIF|GIFs|GIF|GIF
向量貼圖|Stickers|스티커|ステッカー
全部分類|All categories|모든 분류|すべての分類
正在載入動態貼圖與 GIF 庫…|Loading stickers…|스티커 불러오는 중…|ステッカーを読み込み中…
找不到符合條件的貼圖或 GIF。|Nothing matches this filter.|조건에 맞는 항목이 없습니다.|条件に合うものがありません。
已加入時間軸|Added to timeline|타임라인에 추가됨|タイムラインに追加済み
動態能量爆發 GIF|Burst GIFs|폭발 GIF|弾ける GIF
旋轉徽章標牌 GIF|Badge GIFs|배지 GIF|バッジ GIF
賽博取景波形 GIF|HUD and wave GIFs|HUD·파형 GIF|HUD・波形 GIF
手繪引導焦點 GIF|Pointer GIFs|가리키기 GIF|指さし GIF
電商社群動態 GIF|Promo GIFs|프로모션 GIF|販促 GIF
旅拍裝飾點綴 GIF|Vlog GIFs|브이로그 GIF|Vlog GIF
手繪箭頭與圈選|Arrows and circles|화살표·동그라미|矢印・囲み
創作者互動 CTA|Creator CTAs|크리에이터 CTA|クリエイター CTA
攝影取景與膠片|Viewfinder and film|뷰파인더·필름|ファインダー・フィルム
漫畫衝擊與情緒|Comic impact|만화 효과|マンガ表現
數據與教學圖標|Data and explainers|데이터·설명|データ・解説
紙張膠帶拼貼|Paper collage|종이 콜라주|紙とテープのコラージュ
霓虹幾何科技|Neon and tech|네온·테크|ネオン・テック
探店與生活標牌|Shops and lifestyle|맛집·일상|お店・暮らし
情緒反應與貼紙|Reactions|리액션|リアクション
電影裝飾與片頭|Cinema titles|영화 타이틀|映画風タイトル
電商促銷與開箱|Shop and unboxing|쇼핑·언박싱|販促・開封
社群通知與互動|Social and live|소셜·라이브|SNS・ライブ
多平台追蹤 CTA（可改帳號）|Follow CTAs (editable handle)|팔로우 CTA(계정 변경 가능)|フォロー CTA（アカウント変更可）
人物與創作者|Creators and portraits|크리에이터·인물|クリエイター・人物
自然與空拍|Nature and aerial|자연·항공|自然・空撮
城市與街景|City and street|도시·거리|街・ストリート
辦公與科技|Work and tech|업무·기술|仕事・テクノロジー
美食與餐飲|Food and dining|음식·식당|グルメ・レストラン
咖啡與日常|Café and daily life|카페·일상|カフェ・日常
時尚與美妝|Fashion and beauty|패션·뷰티|ファッション・美容
商業與職場|Business and office|비즈니스·사무실|ビジネス・オフィス
健身與健康|Fitness|피트니스|フィットネス
旅行與交通|Travel|여행·교통|旅・移動
瑜珈與冥想|Yoga and mindfulness|요가·명상|ヨガ・瞑想
寵物與動物|Pets and animals|반려동물·동물|ペット・動物
抽象與光影|Abstract and light|추상·빛|抽象・光
男性創作者|Male creators|남성 크리에이터|男性クリエイター
山脈與健行|Mountains and hiking|산·하이킹|山・ハイキング
日落與晨曦|Sunset and dawn|일몰·새벽|夕焼け・朝焼け
運動與競技|Sports|스포츠|スポーツ
星空與科幻|Space and sci-fi|우주·SF|宇宙・SF
現代建築美學|Modern architecture|현대 건축|モダン建築
購物與選物|Shopping|쇼핑|ショッピング
健康與醫療|Health and medical|건강·의료|健康・医療
雨景與氣候|Rain and weather|비·날씨|雨・天気
藝術與設計|Art and design|예술·디자인|アート・デザイン
家庭與親子|Family|가족|家族
影棚與極簡|Studio and minimal|스튜디오·미니멀|スタジオ・ミニマル
直幅短片精選|Vertical picks|세로 영상 추천|縦動画のおすすめ
電影與膠片|Cinema and film|영화·필름|映画・フィルム
海灘與盛夏|Beach and summer|해변·여름|ビーチ・夏
學習與閱讀|Study and reading|공부·독서|勉強・読書
舞蹈與表演|Dance and stage|춤·공연|ダンス・舞台
光斑與散景|Lights and bokeh|조명·보케|光・ボケ
煙霧與火焰|Smoke and fire|연기·불|煙・炎
電競與遊戲|Gaming|게임|ゲーム
冬季與雪景|Winter and snow|겨울·눈|冬・雪
茶飲與咖啡師|Tea and baristas|차·바리스타|お茶・バリスタ
美妝與保養|Beauty and skincare|뷰티·스킨케어|美容・スキンケア
金融與創業|Finance and startups|금융·창업|金融・起業
森林與秘境|Forest|숲|森
水流與浪花|Water|물·파도|水・波
浪漫與婚禮|Romance and weddings|로맨스·결혼|ロマンス・結婚式
攝影與器材|Cameras and gear|카메라·장비|カメラ・機材
夜景與霓虹|Night and neon|야경·네온|夜景・ネオン
復古與懷舊|Vintage and retro|빈티지·레트로|ヴィンテージ・レトロ
筆電與程式|Laptop and coding|노트북·코딩|PC・コーディング
質感生活實拍|Everyday life|일상 실사|暮らしの実写
汽車與公路|Cars and roads|자동차·도로|車・道路
手機與社群|Phone and social|휴대폰·소셜|スマホ・SNS
料理與廚房|Cooking and kitchen|요리·주방|料理・キッチン
已匯入素材：{}（點一下即可加到時間軸）|Imported {}. Tap it to add to the timeline|{} 가져옴. 눌러서 타임라인에 추가하세요|{} を読み込みました。タップでタイムラインに追加
正在讀取素材包，內建效果與影片案例可先使用。|Loading packs. Built-in effects are ready to use.|팩을 불러오는 중입니다. 기본 효과는 바로 사용할 수 있습니다.|パックを読み込み中です。内蔵の効果はすぐに使えます。
AI 已完成解構，結果已加入「已解構紀錄」|AI finished the breakdown. See Finished breakdowns.|AI 분석이 끝났습니다. ‘완료된 분석’에서 확인하세요.|AI の分析が完了しました。「分析済み」をご覧ください。
正在試看候選版本；請先選「原片」再修改。|You are viewing a proposed version. Choose Original before editing.|후보 버전을 보는 중입니다. 편집하려면 ‘원본’을 선택하세요.|候補版を表示中です。編集するには「元の版」を選んでください。
觀看模式只可回答問題；請先關閉觀看模式再修改。|Watch mode is view-only. Turn it off to edit.|보기 모드에서는 편집할 수 없습니다. 먼저 끄세요.|閲覧モードでは編集できません。先にオフにしてください。
正在預覽原片；請切回「剪輯後」再修改。|You are viewing the source. Switch back to Edited to make changes.|원본을 보는 중입니다. ‘편집본’으로 돌아가세요.|元動画を表示中です。「編集後」に戻してください。
請先點「+ 加素材」加入一段影片，再套用濾鏡或轉場|Add a video before applying a filter or transition|필터나 전환을 적용하기 전에 영상을 추가하세요|フィルターや切り替えの前に動画を追加してください
已套用濾鏡：{}|Filter applied: {}|필터 적용: {}|フィルターを適用：{}
正在下載免費音效並加入聲軌…|Downloading the sound…|소리를 다운로드하는 중…|音をダウンロード中…
音效下載失敗|Could not download this sound|소리를 다운로드하지 못했습니다|音をダウンロードできませんでした
已套用：{}|Applied: {}|적용됨: {}|適用しました：{}
軌道已滿，請改放在空白時段|No room here. Pick an empty spot|공간이 없습니다. 빈 곳을 선택하세요|空きがありません。別の位置を選んでください
軌道已滿|This track is full|트랙이 가득 찼습니다|トラックがいっぱいです
聲軌已滿|This audio track is full|오디오 트랙이 가득 찼습니다|音声トラックがいっぱいです
已加入時間軸：{}|Added to timeline: {}|타임라인에 추가됨: {}|タイムラインに追加：{}
已合併 3D 裝置至片段（可右鍵分離）：{}|Device frame added to the clip: {}|클립에 기기 프레임 추가: {}|クリップに端末フレームを追加：{}
已套用至字幕軌（不另開 FX 圖層）：{}|Applied to captions: {}|자막에 적용: {}|字幕に適用：{}
已加入音效：{}|Sound added: {}|소리 추가됨: {}|音を追加：{}
已套用效果：{}（目前位置無人物片段，已以前景圖層顯示）|Added {} in front (no person in this shot)|{} 추가됨 (이 장면에 인물이 없어 앞에 표시)|{} を手前に追加（この場面に人物がいません）
已即時套用「{}」（背景準備人物去背遮罩中…）|Added {}. Separating the person in the background…|{} 추가됨. 인물을 분리하는 중…|{} を追加。人物を切り抜いています…
已完成人物分離：{} 已切至人物後方|{} is now behind the person|{}이(가) 인물 뒤로 이동했습니다|{} を人物の後ろに配置しました
已套用效果：{}（以前景圖層套用）|Added {} in front|{}을(를) 앞에 추가했습니다|{} を手前に追加しました
已套用效果：{}|Effect added: {}|효과 추가됨: {}|効果を追加：{}
已依字幕口播時段自動產生 BGM 閃避音量曲線|Music now drops under the captions|자막 구간에서 음악을 낮췄습니다|字幕のある間、音楽を下げました
已依主軌畫面時段自動產生 BGM 閃避音量曲線|Music now drops under the main clips|주요 클립 구간에서 음악을 낮췄습니다|メインのクリップの間、音楽を下げました
已還原水平翻轉|Flip removed|좌우 반전 해제|左右反転を解除しました
已水平鏡像翻轉|Flipped horizontally|좌우 반전했습니다|左右反転しました
請先點選要定格的影片片段|Select a clip to freeze first|정지할 클립을 먼저 선택하세요|静止させるクリップを選んでください
正在擷取定格畫面…|Capturing the frame…|화면을 캡처하는 중…|フレームを取り込み中…
已插入 2.0s 定格幀|Added a 2 s freeze frame|2초 정지 화면을 넣었습니다|2 秒の静止画を挿入しました
定格失敗，請稍後再試|Could not freeze this frame. Try again|정지 화면을 만들지 못했습니다. 다시 시도하세요|静止画を作れませんでした。もう一度お試しください
請先點選要倒放的影片片段|Select a clip to reverse first|거꾸로 재생할 클립을 선택하세요|逆再生するクリップを選んでください
正在生成倒放片段…|Reversing the clip…|클립을 거꾸로 만드는 중…|逆再生クリップを作成中…
已完成片段倒放|Clip reversed|역재생을 적용했습니다|逆再生にしました
片段倒放失敗，請確認素材格式|Could not reverse this clip. Check the file format|역재생하지 못했습니다. 파일 형식을 확인하세요|逆再生できませんでした。ファイル形式をご確認ください
已將 {} 項素材加入目前專案|Added {} items to this project|{}개를 프로젝트에 추가했습니다|{} 件をプロジェクトに追加しました
已將 {} 項素材移出目前專案|Removed {} items from this project|{}개를 프로젝트에서 제거했습니다|{} 件をプロジェクトから外しました
已將 {} 項素材加入時間軸 V1|Added {} clips to V1|V1에 {}개 클립을 추가했습니다|V1 に {} 件追加しました
已將 3D 裝置分離至獨立 FX 軌|Device frame moved to its own track|기기 프레임을 별도 트랙으로 분리했습니다|端末フレームを別トラックに分離しました
找不到可合併的影像片段|No clip to merge with|합칠 클립이 없습니다|結合できるクリップがありません
已將 3D 裝置合併至影像片段|Device frame merged into the clip|기기 프레임을 클립에 합쳤습니다|端末フレームをクリップに結合しました
已複製片段|Clip duplicated|클립을 복제했습니다|クリップを複製しました
後方無足夠空間可複製|Not enough room to duplicate|복제할 공간이 없습니다|複製する空きがありません
已複製圖層|Layer duplicated|레이어를 복제했습니다|レイヤーを複製しました
已複製字幕|Caption duplicated|자막을 복제했습니다|字幕を複製しました
已刪除選取項目|Deleted|삭제했습니다|削除しました
已在所選圖層標記書籤|Marker added to the layer|레이어에 마커를 추가했습니다|レイヤーにマーカーを付けました
已在所選字幕標記書籤|Marker added to the caption|자막에 마커를 추가했습니다|字幕にマーカーを付けました
已在片段 #{} 標記書籤|Marker added to clip #{}|클립 #{}에 마커를 추가했습니다|クリップ #{} にマーカーを付けました
已關閉連動刪剪|Ripple editing off|리플 편집 끔|リップル編集をオフにしました
已開啟連動刪剪|Ripple editing on|리플 편집 켬|リップル編集をオンにしました
已關閉主軌磁吸緊貼|Main-track magnet off|메인 트랙 자석 끔|メイントラックの吸着をオフにしました
已開啟主軌磁吸緊貼|Main-track magnet on|메인 트랙 자석 켬|メイントラックの吸着をオンにしました
選取的片段沒有原聲|This clip has no sound|이 클립에는 소리가 없습니다|このクリップには音声がありません
請先在影片素材勾選項目|Tick some media first|먼저 미디어를 선택하세요|先に素材を選んでください
選取工具 (A)|Select tool (A)|선택 도구 (A)|選択ツール (A)
滑移修剪工具 (T) · 橫拉片段原地移動原片視窗|Slip tool (T) · drag a clip to shift its content|슬립 도구 (T) · 끌어서 내용 이동|スリップツール (T)・ドラッグで中身を移動
刀片工具 (B) · 點擊片段即時分割|Blade tool (B) · click a clip to cut|자르기 도구 (B) · 클릭하여 자르기|ブレード (B)・クリックで分割
抓手工具 · 拖曳平移時間軸|Hand tool · drag to scroll|손 도구 · 끌어서 이동|手のひらツール・ドラッグで移動
音樂音量：{} dB|Music volume: {} dB|음악 음량: {} dB|音楽の音量：{} dB
片段音量：{} dB|Clip volume: {} dB|클립 음량: {} dB|クリップの音量：{} dB
效果時段沒有可分離的人物片段|No person in this part of the video|이 구간에 인물이 없습니다|この区間に人物がいません
人像分離工具未能啟動；文字會留在人物前面|The person cut-out tool could not start, so the text stays in front|인물 분리 도구를 시작하지 못해 글자를 인물 앞에 둡니다|人物の切り抜きを開始できなかったため、文字は手前に表示します
找不到人像輪廓；未啟用人物遮擋|Could not find a person, so the text stays in front|인물을 찾지 못해 글자를 앞에 표시합니다|人物が見つからないため、文字は手前に表示します
已用 {} 自動上好 {} 句字幕|{} added {} captions|{}(으)로 자막 {}개를 추가했습니다|{} で字幕を {} 件追加しました
自動上字幕失敗，請確認時間軸有含聲片段或改匯入 .SRT|Auto captions failed. Check that a clip has sound, or import an .SRT|자동 자막에 실패했습니다. 소리가 있는지 확인하거나 .SRT를 가져오세요|自動字幕に失敗しました。音声があるか確認するか、.SRT を読み込んでください
已匯入 {} 句字幕|Imported {} captions|자막 {}개를 가져왔습니다|字幕を {} 件読み込みました
已匯入 {} 句字幕（{}）|Imported {} captions ({})|자막 {}개를 가져왔습니다 ({})|字幕を {} 件読み込みました（{}）
無法分析口播段落|Could not analyse the speech|말하는 구간을 분석하지 못했습니다|話している部分を分析できませんでした
已完成靜音初剪（保留 {} 段）並建立字幕|Pauses removed. Kept {} parts and added captions|공백을 제거했습니다. {}개 구간을 남기고 자막을 추가했습니다|無音をカットし、{} 区間を残して字幕を付けました
已建立 {} 句時間字幕|Added {} timed captions|시간에 맞춘 자막 {}개를 추가했습니다|時間付きの字幕を {} 件追加しました
AI 已配好音訊並放入 A1：{}|AI added sounds to A1: {}|AI가 A1에 소리를 넣었습니다: {}|AI が A1 に音を追加：{}
已加入「修改標註」：{}|Note added: {}|메모 추가됨: {}|修正メモを追加：{}
已複製提示詞並同步至 AI 待辦佇列，貼到聊天室即可，隨時可切換去做其他事|Prompt copied. Paste it into your AI chat|프롬프트를 복사했습니다. AI 대화에 붙여 넣으세요|指示をコピーしました。AI のチャットに貼り付けてください
對白模型已準備好（{}）|Speech model ready ({})|음성 인식 모델 준비 완료 ({})|音声認識モデルの準備ができました（{}）
對白模型設定完成|Speech model ready|음성 인식 모델 준비 완료|音声認識モデルの準備ができました
無法安裝對白辨識模型|Could not install the speech model|음성 인식 모델을 설치하지 못했습니다|音声認識モデルをインストールできませんでした
加入影片失敗（{}）|Could not add the video ({})|영상을 추가하지 못했습니다 ({})|動画を追加できませんでした（{}）
已加入：{}|Added: {}|추가됨: {}|追加しました：{}
已補齊對白逐字稿（共 {} 句）|Transcript completed ({} lines)|대본을 완성했습니다 ({}줄)|文字起こしが完了しました（{} 行）
補跑對白失敗|Could not finish the transcript|대본을 완성하지 못했습니다|文字起こしを完了できませんでした
已將解構結構寫入時間軸並切回剪片介面|Applied to the timeline|타임라인에 적용했습니다|タイムラインに反映しました
套用解構結構失敗|Could not apply this breakdown|분석 결과를 적용하지 못했습니다|分析結果を適用できませんでした
未能套用素材包|Could not apply this pack|팩을 적용하지 못했습니다|パックを適用できませんでした
工程正在載入，請稍後再試|The project is still loading. Try again shortly|프로젝트를 불러오는 중입니다. 잠시 후 다시 시도하세요|プロジェクトを読み込み中です。少し待ってからお試しください
正在從裝置匯入 {} 段影片…|Importing {} videos…|영상 {}개를 가져오는 중…|動画を {} 件読み込み中…
未能開啟工程：請選 .altercut.json，並確認原素材仍在本機素材庫。|Could not open the project. Choose an .altercut.json file and check that its media is still on this computer.|프로젝트를 열지 못했습니다. .altercut.json 파일을 선택하고 미디어가 이 컴퓨터에 있는지 확인하세요.|プロジェクトを開けませんでした。.altercut.json を選び、素材がこの端末にあるか確認してください。
未能儲存，已保留目前剪輯。請重試後再返回。|Could not save. Your edit is still here; try again before leaving.|저장하지 못했습니다. 편집 내용은 남아 있으니 다시 시도하세요.|保存できませんでした。編集内容は残っています。もう一度お試しください。
請先選取影像片段|Select a clip first|먼저 클립을 선택하세요|先にクリップを選んでください
未能套用調色|Could not apply this look|색감을 적용하지 못했습니다|色味を適用できませんでした
請先加入對應亮度遮罩素材包|Install the matching matte pack first|해당 매트 팩을 먼저 설치하세요|先に対応するマットパックを追加してください
已取代目前片段：{}|Clip replaced: {}|클립 교체됨: {}|クリップを差し替え：{}
中間是預覽舞台：所有文字、標題、裝置框都可以直接拖拉！|This is the preview. Drag any text, title or frame directly.|미리보기입니다. 글자, 제목, 프레임을 직접 끌어 보세요.|ここはプレビューです。文字やフレームを直接ドラッグできます。
下面是時間軸：點任何一格再按右側「加入修改標註」即可記錄！|This is the timeline. Click any item, then add a note on the right.|타임라인입니다. 항목을 누르고 오른쪽에서 메모를 추가하세요.|ここはタイムラインです。項目を選び、右側でメモを追加できます。
已安裝課程包：{}|Pack installed: {}|팩 설치됨: {}|パックを追加：{}
{} 鏡|{} shots|{}컷|{} カット
平均 {}s|Average {}s|평균 {}초|平均 {} 秒
字幕 Y={}%|Captions at {}%|자막 위치 {}%|字幕の位置 {}%
對白逐字稿 ({})|Transcript ({})|대본 ({})|文字起こし（{}）
素材配對|Footage match|영상 맞추기|素材の照合
可用 {} 段 ({}s)|{} clips available ({}s)|사용 가능 {}개 ({}초)|使える素材 {} 件（{} 秒）
需 {} 鏡 ({}s)|{} shots needed ({}s)|필요한 컷 {}개 ({}초)|必要なカット {} 件（{} 秒）
拉片報告|Breakdown report|분석 보고서|分析レポート
放大檢視|View larger|크게 보기|拡大表示
標題放到人物背後|Put the title behind the person|제목을 인물 뒤로|タイトルを人物の後ろに
進場加彈出音效|Add a pop sound on entry|나올 때 팝 소리 추가|登場時にポップ音
改成淺色簡潔風|Make it light and simple|밝고 깔끔하게|明るくシンプルに
改成卡拉 OK 高亮|Karaoke highlight|노래방식 강조|カラオケ風に強調
字幕字體稍微放大|Slightly larger captions|자막을 조금 크게|字幕を少し大きく
改成無底框大字|Large text, no background|배경 없는 큰 글자|背景なしの大きな文字
在新視窗打開／列印 PDF|Open in a new window / print PDF|새 창에서 열기/PDF 인쇄|新しいウィンドウで開く／PDF 印刷
移除|Remove|제거|取り除く
已複製完整對白逐字稿|Transcript copied|대본을 복사했습니다|文字起こしをコピーしました
已複製補拍提示詞|Filming prompt copied|촬영 프롬프트를 복사했습니다|撮影用の指示をコピーしました
已套用轉場：{}|Transition applied: {}|전환 적용됨: {}|切り替えを適用：{}
點擊上方「一鍵產生分鏡草稿」，系統會為每個分鏡產生 A／B／C 三款真實畫面預覽。在「先預覽」模式下，批准前不會改動時間軸。|Press “Create storyboard” above to get three real previews for each shot. With “Preview first” on, the timeline stays as it is until you approve.|위의 ‘스토리보드 만들기’를 누르면 컷마다 실제 화면 미리보기 3가지가 나옵니다. ‘먼저 보기’ 모드에서는 승인 전까지 타임라인이 바뀌지 않습니다.|上の「絵コンテを作成」を押すと、カットごとに実際の画面で 3 案を表示します。「先に確認」では、承認するまでタイムラインは変わりません。
輸入這個分鏡的文字指示或字幕重點（儲存後自動更新 A／B／C 畫面預覽）|Write what this shot should say or show. Saving updates the A/B/C previews.|이 컷의 지시나 자막 핵심을 적으세요. 저장하면 A/B/C 미리보기가 바뀝니다.|このカットの指示や字幕の要点を入力。保存すると A／B／C が更新されます。
已產生 A／B／C 真實畫面分鏡草稿（未批准前不會修改時間軸）|Storyboard ready. The timeline changes only after you approve.|스토리보드가 준비되었습니다. 승인 전에는 타임라인이 바뀌지 않습니다.|絵コンテができました。承認するまでタイムラインは変わりません。
尚有未批准的分鏡，批准後才可套用至時間軸|Approve every shot before applying|모든 컷을 승인해야 적용할 수 있습니다|すべてのカットを承認すると適用できます
自動導演已批准並套用至時間軸（版本 r{}）|Auto director applied the storyboard (r{})|자동 연출이 적용했습니다(r{})|おまかせ演出が適用しました（r{}）
分鏡 #{} · A／B／C 放大比較預覽|Shot #{} · compare A/B/C|컷 #{} · A/B/C 비교|カット #{} · A／B／C 比較
已批准 {} 個分鏡（尚未套用至時間軸）|{} shots approved, not applied yet|컷 {}개 승인, 아직 적용 전|{} カットを承認（未適用）
已套用分鏡方案至時間軸（版本 r{}）|Storyboard applied to the timeline (r{})|타임라인에 적용했습니다(r{})|タイムラインに適用しました（r{}）
已同步草稿至最新時間軸版本 r{}|Storyboard synced to timeline r{}|타임라인 r{}에 맞췄습니다|タイムライン r{} に合わせました
立即產生 A／B／C 分鏡預覽|Create A/B/C previews|A/B/C 미리보기 만들기|A／B／C のプレビューを作成
已更新分鏡指示並重新產生預覽|Notes saved and previews updated|메모를 저장하고 미리보기를 새로 만들었습니다|メモを保存し、プレビューを更新しました
已選擇並批准分鏡 #{} 方案 {}|Shot #{}: option {} chosen and approved|컷 #{} {}안을 선택하고 승인했습니다|カット #{} は{}案を選んで承認しました
草稿基底 r{} · 時間軸 r{}|Draft from r{} · timeline r{}|초안 기준 r{} · 타임라인 r{}|下書きの元 r{} · タイムライン r{}
已更換分鏡 #{} 素材為「{}」|Shot #{} now uses “{}”|컷 #{} 소재를 “{}”(으)로 바꿨습니다|カット #{} の素材を「{}」に変更しました
重新產生 A／B／C 草稿|Make new A/B/C options|A/B/C 다시 만들기|A／B／C を作り直す
分鏡 {} 方案 {} 真實預覽|Shot {}, option {} preview|컷 {} {}안 미리보기|カット {} {}案のプレビュー
已切換至「自動導演」模式|Auto director is on|자동 연출 모드로 바꿨습니다|「おまかせ演出」に切り替えました
套用已批准方案至時間軸|Put approved shots on the timeline|승인한 컷을 타임라인에 적용|承認したカットをタイムラインに適用
已切換至「先預覽」模式|Preview first is on|먼저 보기 모드로 바꿨습니다|「先に確認」に切り替えました
放大預覽分鏡 {} 方案 {}|Larger preview of shot {}, option {}|컷 {} {}안 크게 보기|カット {} {}案を拡大表示
AI 分鏡審批工作台|Storyboard review|스토리보드 검토|絵コンテの確認
同步最新版本 (r{})|Sync to latest (r{})|최신 버전으로 맞추기 (r{})|最新版に合わせる (r{})
自動導演：批准並套用|Auto director: approve and apply|자동 연출: 승인 후 적용|おまかせ演出：承認して適用
更換分鏡 #{} 素材|Change media for shot #{}|컷 #{} 소재 바꾸기|カット #{} の素材を変更
一鍵產生分鏡草稿|Create storyboard|스토리보드 만들기|絵コンテを作成
全部批准 ({}/{})|Approve all ({}/{})|모두 승인 ({}/{})|すべて承認 ({}/{})
分鏡 {} 修改指示|Notes for shot {}|컷 {} 수정 메모|カット {} の修正メモ
尚未建立分鏡草稿|No storyboard yet|아직 스토리보드가 없습니다|絵コンテはまだありません
選擇並批准方案 {}|Choose and approve option {}|{}안 선택 후 승인|{}案を選んで承認
找不到相符素材|No matching media|일치하는 소재가 없습니다|一致する素材がありません
搜尋素材檔名…|Search media…|소재 이름 검색…|素材名で検索…
操作失敗 ({})|That did not work ({})|작업에 실패했습니다 ({})|操作に失敗しました ({})
{} · 方案 {}|{} · Option {}|{} · {}안|{} · {}案
分鏡執行模式|Storyboard mode|스토리보드 모드|絵コンテのモード
套用至時間軸|Apply to timeline|타임라인에 적용|タイムラインに適用
已批准方案 {}|Option {} approved|{}안 승인됨|{}案を承認済み
產生預覽中…|Making previews…|미리보기 만드는 중…|プレビューを作成中…
已選方案 {}|Option {} chosen|{}안 선택됨|{}案を選択中
選擇方案 {}|Choose option {}|{}안 선택|{}案を選ぶ
預覽時間軸|Preview timeline|미리보기 타임라인|プレビューのタイムライン
套用中…|Applying…|적용 중…|適用中…
播放預覽|Play preview|미리보기 재생|プレビューを再生
放大預覽|Larger preview|크게 보기|拡大表示
更換素材|Change media|소재 바꾸기|素材を変更
更新預覽|Update preview|미리보기 업데이트|プレビューを更新
自動導演|Auto director|자동 연출|おまかせ演出
返回剪片|Back to editing|편집으로 돌아가기|編集に戻る
連線失敗|Connection failed|연결하지 못했습니다|接続できませんでした
先預覽|Preview first|먼저 보기|先に確認
已批准|Approved|승인됨|承認済み
已鎖定|Locked|잠김|ロック中
待審批|Waiting for approval|승인 대기|承認待ち
批准|Approve|승인|承認
推薦|Recommended|추천|おすすめ
暫停|Pause|일시정지|一時停止
解鎖|Unlock|잠금 해제|ロック解除
鎖定|Lock|잠금|ロック
全部功能|All tools|모든 기능|すべての機能
搜尋全部功能|Search all tools|모든 기능 검색|すべての機能を検索
`;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const MORE = {}, MORE_RULES = [];
for (const line of ROWS.trim().split('\n')) {
  const [zh, ...rest] = line.split('|');
  if (!zh.includes('{}')) { MORE[zh] = rest; continue; }
  MORE_RULES.push([new RegExp(`^${zh.split('{}').map(esc).join('([\\s\\S]*?)')}$`), rest]);
}
export const fill = (tpl, m) => { let i = 1; return tpl.replace(/\{\}/g, () => m[i++] ?? ''); };
