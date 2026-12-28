export const langs = ['zh-Hant', 'en', 'ko', 'ja'];

const rows = `
appTitle|Alter Cut IG 剪輯工作台|Alter Cut IG Video Editor|Alter Cut 비디오 에디터|Alter Cut 動画エディター
projects|我的專案|Projects|프로젝트|プロジェクト
backProjects|專案列表|Projects|프로젝트 목록|プロジェクト一覧
aiCopilot|修改標註|Review Pins|수정 메모|修正メモ
export|匯出|Export|내보내기|書き出し
working|輸出影片中…|Rendering video…|렌더링 중…|書き出し中…
busyimport|正在準備本機素材…|Preparing local media…|로컬 미디어 준비 중…|素材を準備中…
busyprepare|正在生成人物遮罩與影片縮圖…|Preparing Vision mask & filmstrip…|인물 마스크 및 필름 생성 중…|人物マスク生成中…
save|儲存|Save|저장|保存
saved|已同步儲存|Saved & synced|저장 및 동기화됨|保存・同期済み
sseOnline|MCP · 即時連線|MCP · Live|MCP 실시간 동기화|MCPライブ同期
light|淺色|Light|라이트|ライト
dark|深色|Dark|다크|ダーク
undo|復原|Undo|실행 취소|元に戻す
redo|重做|Redo|다시 실행|やり直す
skip|跳至主要工作區|Skip to workspace|작업 공간으로 건너뛰기|作業エリアへ移動
aspect|畫幅|Aspect|화면 비율|比率
safeZone|安全參考線|Safe zone|안전 영역|セーフゾーン
play|播放|Play|재생|再生
pause|暫停|Pause|일시정지|一時停止
prevFrame|上一格|Prev frame|이전 프레임|前のコマ
nextFrame|下一格|Next frame|다음 프레임|次のコマ
import|匯入影片|Import|가져오기|読み込み
replace|替換|Replace|교체|置換
add|加入|Append|추가|追加
split|分割|Split|분할|分割
duplicate|複製|Duplicate|복제|複製
remove|移除|Remove|제거|削除
autoRoughCut|剪走停頓|Cut pauses|무음 제거|無音カット
analyzing|正在偵測靜音與語音段落…|Analyzing speech & cuts…|음성 및 컷 분석 중…|音声・カット解析中…
analyzedDone|已按人聲段落自動粗剪並建立字幕|Rough-cut & captions applied|음성 컷 및 자막 생성 완료|自動カットと字幕適用完了
timeline|時間軸|Timeline|타임라인|タイムライン
tools|參數調整|Inspector|속성 편집|プロパティ
in|起點 (秒)|In (s)|시작 (초)|開始 (秒)
out|終點 (秒)|Out (s)|종료 (초)|終了 (秒)
clipSpeed|片段節奏|Clip pacing|클립 배속|クリップ速度
globalSpeed|整體節奏|Master pacing|전체 배속|全体速度
text|主標題／字幕|Main title / caption|제목 / 자막 문구|見出し・字幕テキスト
comment|輔助標註|Sub-note|보조 문구|サブ注釈
mute|靜音原聲|Mute source|원본 음소거|原音ミュート
font|字體|Typeface|글꼴|書体
sans|無襯線 Inter|Sans Inter|고딕 Inter|ゴシック Inter
serif|襯線 Lora|Serif Lora|명조 Lora|明朝 Lora
monofont|等寬 Mono|Mono|고정폭|等幅
railMedia|影片素材|Media|미디어|素材
railReels|Reels・多圖|Reels & PRO|릴스・PRO|リール・PRO
railRecipes|動態效果|Motion effects|모션 효과|モーション効果
railFilters|濾鏡・轉場|Filters & FX|필터・전환|フィルター
railAudio|音源素材庫|Audio & SFX|오디오・효과음|音源・効果音
railCaptions|字幕|Captions|자막|字幕
look|調色濾鏡|Look|필터|カラー
motion|鏡頭動態|Camera|모션|カメラ
transition|轉場過渡|Transition|전환|切り替え
caption|字幕樣式|Caption|자막|字幕
speed|節奏|Speed|속도|速度
clean|原色|Original|원본|オリジナル
mono|黑白|Monochrome|흑백|モノクロ
warm|暖調|Warm film|따뜻한 필름|暖色フィルム
noir|高對比黑白|Film noir|누아르|ノワール
still|固定|Static|고정|固定
push|慢推近|Slow push|서서히 줌인|スローズーム
drift|橫向移鏡|Lateral drift|가로 이동|横移動
off|不套用|None|사용 안 함|なし
rail|底部字幕條|Bottom bar|하단 자막 바|下部バー
type|逐字打字機|Typewriter|타자기 효과|タイプライター
pop|彈跳強調|Pop bounce|팝 바운스|ポップ強調
glitch|故障閃切|Glitch flash|글리치 플래시|グリッチ
star|重點高亮|Highlight glow|강조 하이라이트|ハイライト
search|搜尋效果名稱、檔案名或用途…|Search presets, filenames, or use-case…|검색…|検索…
noMatch|沒有符合的項目，試清除搜尋條件|No matching items|일치하는 항목 없음|該当項目なし
talk|桌前口播|Desk Talk|책상 토크|デスク収録
food|料理特寫|Food Close-up|요리 클로즈업|料理アップ
untitled|未命名 IG 短片專案|Untitled Reels Project|제목 없는 프로젝트|名称未設定プロジェクト
newReels|新增 IG Reels (9:16)|New IG Reels (9:16)|새 릴스 (9:16)|新規 Reels (9:16)
newWide|新增橫式影片 (16:9)|New Wide Video (16:9)|새 가로 영상 (16:9)|新規 16:9 動画
newSquare|新增方片 (1:1)|New Square (1:1)|새 정사각형 (1:1)|新規 1:1 動画
recentProjects|我的剪輯專案|My Video Projects|내 프로젝트|プロジェクト一覧
starterTemplates|從 IG 實戰樣板快速開剪|Start with IG Creator Starters|빠른 시작 템플릿|スターターテンプレート
open|進入剪輯|Open Editor|편집하기|編集を開く
delete|刪除|Delete|삭제|削除
confirmDelete|再按一次確認刪除|Click again to confirm|삭제 확인|もう一度押して削除
close|關閉|Close|닫기|閉じる
agentTitle|AI 剪輯代理|AI Agent|대상 AI|AI連携
mcpHint|MCP 連線設定|MCP Config|MCP 설정|MCP設定
copyMcp|複製 MCP 設定|Copy MCP Config|복사|コピー
applyNowBtn|一鍵套用|Apply|적용|適用
fxOnlyMode|純效果 FX|FX Only|효과만|FXのみ
appliedMode|實片套用 After|After on Video|영상 적용|実写適用
selectMedia|選擇多格素材|Select Media|미디어 선택|素材を選択
behindPerson|人像前景遮擋（放在人物後方）|Behind person (subject foreground)|인물 뒤 배치 (피사체 전경)|人物の背後に配置（被写体前景）
exportComposition|匯出工程|Export composition|편집 파일|編集データ
assetPacks|加入素材包|Add asset pack|소재 팩 추가|素材パックを追加
promptEffectApply|一句提示詞直接剪輯／配音|1-Prompt AI Edit & Sound Design|원프롬프트 AI 편집|1プロンプト編集
trackFx|FX 視覺效果|FX / Presets|FX 레이어|FX 演出
trackText|T 字幕|T Captions|자막|字幕
trackVideo|V1 主畫面|V1 Video|V1 비디오|V1 映像
trackAudio|A1 音效・配樂|A1 Audio / SFX|A1 오디오|A1 音声・効果音
detectPauses|偵測靜音切段|Detect pauses|무음 구간 분석|無音解析
timedCues|逐句時間字幕|Timed Captions|시간별 자막|タイム字幕
addCue|新增字幕句|Add Cue|자막 추가|字幕追加
detectBeats|偵測鼓點|Detect Beats|비트 감지|ビート検出
snapOn|磁吸|Snap|스냅|スナップ
layerTransform|圖層參數與位置|Layer Parameters|레이어 속성|レイヤー設定
resetTransform|重設位置|Reset|초기화|リセット
dropToTimeline|拖拉至舞台或時間軸，或直接點擊加入|Drag to Stage/Timeline or click to add|드래그 또는 클릭 추가|ドラッグまたはクリック追加
beatsDetected|已偵測音樂鼓點並標記到時間軸|Beat markers synced to timeline|비트 마커 동기화 완료|ビートを反映しました
exportDone|成片已完成匯出|Render complete|내보내기 완료|書き出し完了
downloadMp4|下載 MP4 成片|Download MP4|MP4 다운로드|MP4保存
cancel|取消算圖|Cancel|취소|中止
cancelled|已取消算圖|Cancelled|취소됨|中止しました
audioSfxKit|內建音效|Sound library|내장 음원|内蔵音源
audioEarshot|合成音效|Sound synthesis|효과음 합성|効果音合成
audioOpenverse|搜尋音效|Sound search|음원 검색|音源検索
audioAutoMatch|AI 按畫面與檔名自動配音|AI Auto-Match by Screen & Filenames|AI 자동 효과음 매칭|AI 自動効果音マッチング
format|無法讀取影片，請嘗試 MP4 或 MOV。|Cannot read video. Try MP4 or MOV.|영상을 읽을 수 없습니다.|動画を読み込めません
limit|檔案上限 250 MB / 10 分鐘。|Limit: 250 MB / 10 min.|파일 제한 초과|ファイル制限超過
range|終點必須大於起點。|Out must be after In.|종료 시간 오류|終了点エラー
missing|找不到本機素材。|Local media missing.|미디어 없음|素材がありません
length|單次匯出上限 3 分鐘。|Max export length: 3 minutes.|최대 3분|最大3分
busy|本機正在處理另一項媒體任務，請稍候。|Another task is running.|작업 중|処理中
failed|無法完成操作，請確認本機服務狀態。|Action failed.|작업 실패|処理失敗
recipe|無法套用這份剪輯配方。|Invalid edit recipe.|잘못된 레시피|無効なレシピ
`.trim().split('\n');

export const dict = Object.fromEntries(
  rows.map((r) => {
    const [k, ...v] = r.split('|');
    return [k, v];
  })
);

export const translator = (i) => (k) => dict[k]?.[i] ?? String(k);
