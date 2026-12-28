// 貼圖同動圖嘅韓文、日文名。格式：代號|韓文|日文
const ROWS = `
stk-cta-ig-type|IG 계정 입력 + 팔로우 클릭|IGアカウント入力＋フォロー
stk-cta-yt-type|YouTube 채널 입력 + 구독과 알림|YouTubeチャンネル入力＋登録とベル
stk-cta-tt-type|TikTok 계정 입력 + 팔로우|TikTokアカウント入力＋フォロー
stk-cta-th-type|Threads 계정 입력 + 팔로우|Threadsアカウント入力＋フォロー
stk-cta-x-type|X 계정 입력 + 팔로우|Xアカウント入力＋フォロー
stk-cta-red-type|샤오홍슈 계정 입력 + 팔로우|RED（小紅書）アカウント入力＋フォロー
stk-cta-ig-bar|IG 좋아요·저장·공유 바|IG いいね・保存・シェアのバー
stk-cta-yt-bar|YouTube 좋아요·구독·알림 바|YouTube 高評価・登録・ベルのバー
stk-cta-tt-bar|TikTok 하트·저장·공유 바|TikTok ハート・保存・シェアのバー
stk-cta-th-bar|Threads 리포스트·댓글 바|Threads 再投稿・返信のバー
stk-cta-fb-bar|Facebook 페이지 팔로우·공유 바|Facebookページ フォロー・シェアのバー
stk-cta-red-bar|샤오홍슈 좋아요·저장·팔로우 바|RED（小紅書）いいね・保存・フォローのバー
stk-cta-ig-dm|IG 댓글 키워드 DM 카드|IG コメントでDMが届くカード
stk-cta-ig-bio|IG 프로필 링크 안내 캡슐|IG プロフィールのリンク案内
stk-cta-yt-bell|YouTube 매주 업로드 알림 안내|YouTube 毎週更新の通知案内
stk-cta-tt-share|TikTok 공유 부탁 카드|TikTok シェアのお願いカード
stk-cta-line-dm|LINE 공식 계정 추가 카드|LINE公式アカウント追加カード
stk-cta-wa-dm|WhatsApp 문의 안내 카드|WhatsApp お問い合わせカード
stk-cta-web-url|웹사이트 주소 안내 카드|サイトURLの案内カード
stk-cta-fb-page|Facebook 페이지 입력 + 팔로우 클릭|Facebookページ入力＋フォロー
stk-cta-x-repost|X 리포스트·북마크 바|X リポスト・ブックマークのバー
stk-cta-multi-3|IG·YouTube·TikTok 통합 팔로우|IG・YouTube・TikTok まとめてフォロー
stk-cta-multi-4|4개 플랫폼 계정 모음 카드|4つのSNSアカウント一覧
stk-cta-search-follow|검색창에 계정 입력 + 팔로우|検索窓にアカウント入力＋フォロー
stk-arr-curve|손그림 곡선 화살표|手描きの曲がった矢印
stk-arr-loop|한 바퀴 도는 화살표|くるっと回る矢印
stk-arr-circle|손그림 동그라미 표시|手描きの丸囲み
stk-arr-dbl-line|두 줄 강조 밑줄|二重の強調下線
stk-arr-star-ptr|별 모양 포인트 표시|星の注目マーク
stk-arr-bracket|강조 대괄호 틀|強調のかぎ括弧フレーム
stk-arr-dashed|점선 경로 화살표|点線の矢印
stk-arr-zigzag|지그재그 강조선|ジグザグの強調線
stk-arr-target|조준점 포커스 링|照準のフォーカスリング
stk-arr-check|움직이는 체크 표시|動くチェックマーク
stk-cta-subscribe|구독 버튼 팝업|チャンネル登録ボタン
stk-cta-follow|팔로우 배지|フォローのバッジ
stk-cta-heart|두근거리는 하트|脈打つハート
stk-cta-save|저장 북마크 안내|保存のしおりマーク
stk-cta-bell|흔들리는 알림 종|揺れる通知ベル
stk-cta-share|종이비행기 공유 표시|紙飛行機のシェアマーク
stk-cta-swipe|위로 밀기 안내|上へスワイプの案内
stk-cta-bio|프로필 링크 캡슐|プロフィールのリンク
stk-cta-comment|댓글 말풍선|コメントの吹き出し
stk-cta-new|톱니 모양 신상품 배지|ギザギザの新着バッジ
stk-hud-rec|깜빡이는 녹화 표시|点滅する録画マーク
stk-hud-tc|영화 타임코드 표시|シネマのタイムコード
stk-hud-film|16mm 필름 구멍 틀|16mmフィルムの枠
stk-hud-cross|안전 영역 뷰파인더|セーフエリアのファインダー
stk-hud-batt|카메라 배터리 표시|カメラのバッテリー表示
stk-hud-wave|움직이는 음성 파형|動く音声波形
stk-hud-clap|촬영 슬레이트|撮影のカチンコ
stk-hud-focus|자동 초점 추적 틀|オートフォーカスの枠
stk-hud-expo|노출 측정 눈금|露出メーター
stk-hud-4k|4K 60fps 화질 도장|4K 60fps の画質スタンプ
stk-imp-speed|만화 집중선|漫画の集中線
stk-imp-burst|폭발 말풍선|爆発の吹き出し
stk-imp-bolt|번쩍이는 번개|稲妻のインパクト
stk-imp-spark|네 갈래 반짝임|四つ角のきらめき
stk-imp-qmark|흔들리는 물음표|揺れるはてなマーク
stk-imp-exclam|느낌표 세 개|びっくりマーク三つ
stk-imp-ripple|퍼지는 음파 동심원|広がる音の波紋
stk-imp-swoosh|휙 지나가는 붓 자국|勢いのある筆の弧
stk-imp-crown|떠 있는 왕관|浮かぶ王冠
stk-imp-confetti|축하 색종이|お祝いの紙吹雪
stk-dat-growth|쑥쑥 오르는 성장 그래프|右肩上がりの成長グラフ
stk-dat-bar|가로 진행률 바|横の進捗バー
stk-dat-ring|원형 달성률|円形の達成率
stk-dat-vs|VS 대결 배지|VS 対決バッジ
stk-dat-steps|1-2-3 단계 표시|ステップ 1-2-3
stk-dat-stars|별 다섯 개 평점|五つ星の評価
stk-dat-timer|카운트다운 스톱워치|カウントダウンのストップウォッチ
stk-dat-list|체크리스트 카드|チェックリストのカード
stk-dat-pin|지도 위치 핀|地図のピン
stk-dat-quote|잡지풍 큰따옴표|雑誌風の引用符
stk-col-tape|마스킹 테이프 라벨|マスキングテープのラベル
stk-col-polaroid|폴라로이드 사진틀|ポラロイドのフレーム
stk-col-stamp|옛날 우표 테두리|レトロな切手の枠
stk-col-ticket|영화표 반쪽|映画の半券
stk-col-tag|추천 상품 행택|おすすめの下げ札
stk-col-barcode|바코드 장식|バーコードの飾り
stk-col-halftone|팝아트 망점|ポップな網点
stk-col-torn|찢은 종이 메모|ちぎった紙のメモ
stk-col-grid|설계도 모눈 조각|設計図の方眼
stk-col-clip|종이 클립 장식|シンプルなクリップ
stk-neo-brackets|네온 모서리 틀|ネオンのコーナー枠
stk-neo-ring|회전하는 홀로그램 링|回るホログラムの輪
stk-neo-cube|떠 있는 선 큐브|浮かぶワイヤーキューブ
stk-neo-scan|레이저 스캔 틀|レーザースキャンの枠
stk-neo-eq|네온 이퀄라이저|ネオンのイコライザー
stk-neo-underline|빛나는 네온 밑줄|光るネオンの下線
stk-neo-orbit|두 겹 궤도 링|二重の軌道リング
stk-neo-radar|레이더 스캔 원판|レーダーの円盤
stk-neo-sun|신스웨이브 노을|シンセウェーブの夕日
stk-neo-ai|AI 칩 배지|AIチップのバッジ
stk-life-top|올해의 추천 1위 도장|今年のイチオシ印
stk-life-map|도시 체크인 캡슐|街のチェックイン表示
stk-life-open|카페 영업 중 간판|営業中の吊り看板
stk-life-sale|50% 할인 배지|半額セールのバッジ
stk-life-board|여행 탑승권 라벨|旅の搭乗券ラベル
stk-life-coffee|김 나는 커피잔|湯気の立つコーヒー
stk-life-sun|맑은 날 해|晴れの日の太陽
stk-life-day|브이로그 DAY 01 달력|Vlog DAY 01 のカレンダー
stk-life-chap|영화 장 구분 장식|映画の章区切り
stk-life-must|에디터 추천 도장|編集部おすすめの印
stk-rea-mindblown|머리가 띵 폭발|衝撃を受けた爆発
stk-rea-100|100점 만점 글자|100点満点の文字
stk-rea-omg|OMG 폭발 도장|OMG の爆発マーク
stk-rea-wow|WOW 감탄 캡슐|WOW のリアクション
stk-rea-yes|YES 인증 도장|YES の承認印
stk-rea-no|NOPE 금지 표시|NOPE の禁止マーク
stk-rea-wait|잠깐만요 WAIT 배너|ちょっと待って WAIT
stk-rea-shh|비밀 팁 말풍선|秘密のコツの吹き出し
stk-rea-idea|아이디어 전구|ひらめき電球
stk-rea-clap|브라보 별 도장|ブラボーの星印
stk-flm-reel|돌아가는 필름 릴|回るフィルムリール
stk-flm-sprocket|35mm 필름 구멍 띠|35mmフィルムの帯
stk-flm-countdown|옛날 영화 카운트다운|映画冒頭のカウントダウン
stk-flm-slate|장면·롤 번호 슬레이트|シーン番号のカチンコ
stk-flm-lens|렌즈 조리개 링|レンズの絞りリング
stk-flm-award|영화제 월계관|映画祭の月桂冠
stk-flm-director|감독 이름 자막판|監督クレジット
stk-flm-scene|2막 장 제목 카드|第二幕のタイトルカード
stk-flm-vignette|2.39:1 와이드 화면 틀|2.39:1 シネマスコープ枠
stk-flm-hdr|HDR10 화질 도장|HDR10 の画質スタンプ
stk-eco-hot|인기 상품 HOT 별|大人気 HOT の星
stk-eco-limited|한정 수량 태그|数量限定のタグ
stk-eco-verified|정품 인증 배지|正規品の認証バッジ
stk-eco-cart|지금 구매 버튼|今すぐ購入ボタン
stk-eco-price|특가 가격표|お買い得の値札
stk-eco-free|무료 증정 배지|無料プレゼントのバッジ
stk-eco-flash|반짝 세일 알림|タイムセールのお知らせ
stk-eco-gift|선물 상자|プレゼントの箱
stk-eco-best|판매 1위 도장|売上ナンバーワンの印
stk-eco-unbox|언박싱 상자|開封する箱
stk-soc-dm|DM 키워드 캡슐|DMキーワードの表示
stk-soc-live|라이브 중 표시|ライブ配信中のマーク
stk-soc-poll|A/B 투표 카드|A/B 投票カード
stk-soc-link|링크 누르기 캡슐|リンクをタップ
stk-soc-audio|오리지널 음원 LP|オリジナル音源のレコード
stk-soc-repost|리포스트 화살표|リポストの矢印
stk-soc-pin|상단 고정 태그|固定表示のタグ
stk-soc-verified|공식 인증 별|公式認証の星
stk-soc-mention|@친구 태그하기|@友だちをタグ付け
stk-soc-trend|급상승 배지|急上昇のバッジ
gif-01|만화 폭발 GIF|漫画の爆発 GIF
gif-02|별빛 반짝임 GIF|星のきらめき GIF
gif-03|축하 색종이 GIF|お祝いの紙吹雪 GIF
gif-04|퍼지는 음파 GIF|広がる音の波 GIF
gif-05|강한 타격 GIF|強い一撃 GIF
gif-06|청록빛 반짝임 GIF|シアンのきらめき GIF
gif-07|당첨 색종이 GIF|当選の紙吹雪 GIF
gif-08|박자 맞춘 동심원 GIF|リズムの同心円 GIF
gif-09|1등 금별 회전 GIF|No.1 の金の星 GIF
gif-10|마법 별빛 GIF|魔法の星明かり GIF
gif-11|돌아가는 LP판 GIF|回るレコード GIF
gif-12|홀로그램 스캔 링 GIF|ホログラムのスキャン GIF
gif-13|흔들리는 인증 도장 GIF|揺れる承認スタンプ GIF
gif-14|분홍 LP판 GIF|ピンクのレコード GIF
gif-15|초록 달성률 링 GIF|緑の達成率リング GIF
gif-16|추천 행택 GIF|おすすめの下げ札 GIF
gif-17|신상품 회전 별 GIF|新発売の星 GIF
gif-18|프로 등급 배지 GIF|プロ級バッジ GIF
gif-19|단독 한정 도장 GIF|限定スタンプ GIF
gif-20|로파이 LP판 GIF|ローファイのレコード GIF
gif-21|사이버 이퀄라이저 GIF|サイバーなイコライザー GIF
gif-22|카메라 녹화 화면 GIF|カメラの録画画面 GIF
gif-23|주황 음성 파형 GIF|オレンジの音声波形 GIF
gif-24|자동 초점 틀 GIF|オートフォーカス枠 GIF
gif-25|AI 동기화 레이더 GIF|AI同期レーダー GIF
gif-26|팟캐스트 초록 파형 GIF|ポッドキャストの波形 GIF
gif-27|16mm 필름 안전 틀 GIF|16mmフィルムの枠 GIF
gif-28|네온 시스템 준비 GIF|ネオンの起動表示 GIF
gif-29|HDR 모니터 틀 GIF|HDRモニター枠 GIF
gif-30|묵직한 저음 이퀄라이저 GIF|重低音のイコライザー GIF
gif-31|주황 손그림 화살표 GIF|オレンジの手描き矢印 GIF
gif-32|빨간 핵심 화살표 GIF|赤い注目矢印 GIF
gif-33|탭 물결 표시 GIF|タップの波紋 GIF
gif-34|청록 안내 화살표 GIF|シアンの案内矢印 GIF
gif-35|1단계 화살표 GIF|ステップ1の矢印 GIF
gif-36|초점 고정 링 GIF|フォーカスリング GIF
gif-37|보라 비밀 화살표 GIF|紫のヒミツ矢印 GIF
gif-38|금색 체크 화살표 GIF|金色のチェック矢印 GIF
gif-39|여기 표시 링 GIF|ここだよリング GIF
gif-40|분홍 밀기 안내 GIF|ピンクのスワイプ案内 GIF
gif-41|빨간 구독 버튼 GIF|赤い登録ボタン GIF
gif-42|팔로우 버튼 GIF|フォローボタン GIF
gif-43|라이브 빨간 점 GIF|ライブ中の赤い点 GIF
gif-44|50% 한정 할인 GIF|期間限定の半額 GIF
gif-45|프로필 링크 카드 GIF|プロフィールのリンク GIF
gif-46|이 글 저장하기 GIF|この投稿を保存 GIF
gif-47|DM으로 가이드 받기 GIF|DMでガイドを受け取る GIF
gif-48|오늘의 특가 별 GIF|本日の特価の星 GIF
gif-49|댓글 남기기 GIF|コメントしてね GIF
gif-50|품절 축하 표시 GIF|完売のお祝い GIF
gif-51|여행 브이로그 첫날 GIF|旅Vlog 1日目 GIF
gif-52|카페 투어 태그 GIF|カフェ巡りの札 GIF
gif-53|오늘의 코디 GIF|今日のコーデ GIF
gif-54|항공 우편 도장 GIF|航空便のスタンプ GIF
gif-55|TOP 5 순위 카드 GIF|ランキング TOP 5 GIF
gif-56|감성 별빛 장식 GIF|雰囲気のある星 GIF
gif-57|이야기 1장 카드 GIF|物語の第1章 GIF
gif-58|맛집 별점 도장 GIF|グルメの星評価 GIF
gif-59|아침 일상 카드 GIF|朝のルーティン GIF
gif-60|영상 끝 네온 GIF|動画の終わりのネオン GIF
arrows|손그림 화살표와 동그라미|手描きの矢印と丸囲み
cta|참여 유도 버튼|フォローと反応をうながす
hud|촬영 화면과 필름|撮影画面とフィルム
impact|만화 효과와 감정|漫画のインパクト
data|데이터와 설명 아이콘|データと解説のアイコン
collage|종이와 테이프 콜라주|紙とテープのコラージュ
neon|네온과 테크|ネオンとテック
lifestyle|가게 탐방과 일상|お店めぐりと暮らし
react|리액션과 강조|リアクションと強調
filmfx|영화 장식과 오프닝|映画の飾りとオープニング
ecom|쇼핑 할인과 언박싱|セールと開封
social|SNS 알림과 참여|SNSの通知と反応
social-cta|플랫폼별 팔로우 안내(계정 수정 가능)|SNS別のフォロー案内（アカウント変更可）
gif-burst|폭발하는 움직임 GIF|勢いのある動き GIF
gif-badge|회전 배지 GIF|回るバッジ GIF
gif-hud|촬영 화면과 파형 GIF|撮影画面と波形 GIF
gif-arrow|손그림 안내 GIF|手描きの案内 GIF
gif-promo|쇼핑과 SNS GIF|セールとSNS GIF
gif-vlog|여행 브이로그 장식 GIF|旅Vlogの飾り GIF`;
export const STICKER_NAMES = Object.fromEntries(ROWS.trim().split('\n').map((r) => { const [id, ko, ja] = r.split('|'); return [id, [ko, ja]]; }));
