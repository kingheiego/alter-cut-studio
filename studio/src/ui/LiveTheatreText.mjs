// Four-language copy for the live AI theatre (zh = Traditional Chinese written form).
const L = ['zh', 'en', 'ko', 'ja'];
export const pick = (v, lang = 0) => (typeof v === 'string' ? v : v && typeof v === 'object' ? v[L[lang]] || (lang ? v.en : '') || v.zh || v.en || '' : '');

const S = {
  liveTitle: ['AI 即時剪輯', 'Live AI edit', 'AI 실시간 편집', 'AIライブ編集'],
  running: ['執行中', 'Running', '실행 중', '実行中'],
  waiting: ['等待你回答', 'Waiting for you', '답변 대기', '回答待ち'],
  done: ['已完成', 'Done', '완료', '完了'],
  log: ['執行紀錄', 'Log', '실행 기록', '実行ログ'],
  cuts: ['剪走片段', 'Cuts', '잘라낸 구간', 'カット一覧'],
  questions: ['問題', 'Questions', '질문', '質問'],
  collapse: ['收起面板', 'Collapse panel', '패널 접기', 'パネルを閉じる'],
  expand: ['展開 AI 面板', 'Open AI panel', 'AI 패널 열기', 'AIパネルを開く'],
  spectate: ['觀看模式', 'Spectator', '관전 모드', '観覧モード'],
  spectateOn: ['觀看模式：只可查看進度及回答問題', 'Spectator mode: watch progress and answer questions only', '관전 모드: 진행 상황 보기와 질문 답변만 가능', '観覧モード：進捗の確認と質問への回答のみ'],
  leave: ['離開', 'Exit', '나가기', '終了'],
  cursors: ['AI 游標', 'AI cursors', 'AI 커서', 'AIカーソル'],
  connections: ['顯示連線', 'Show connections', '연결선 표시', '接続線を表示'],
  stepActive: ['進行中', 'In progress', '진행 중', '進行中'],
  stepWaiting: ['等待你回答', 'Needs your answer', '답변 필요', '回答が必要'],
  stepDone: ['完成', 'Done', '완료', '完了'],
  stepPending: ['排隊中', 'Queued', '대기', '待機中'],
  stepError: ['出錯', 'Error', '오류', 'エラー'],
  summaryTitle: ['AI 已完成這一輪修改', 'AI finished this pass', 'AI가 이번 수정을 마쳤습니다', 'AIが今回の編集を完了'],
  view: ['查看', 'View', '보기', '見る'],
  cutN: ['剪走 {n} 段', '{n} cuts', '{n}개 컷', '{n}箇所カット'],
  captionsN: ['新增 {n} 句字幕', '{n} captions added', '자막 {n}개 추가', '字幕{n}件追加'],
  questionsN: ['{n} 個問題待你決定', '{n} questions for you', '질문 {n}개', '質問{n}件'],
  noQuestions: ['沒有待決定的問題', 'No open questions', '남은 질문 없음', '未回答の質問なし'],
  mCuts: ['剪接', 'Cuts', '컷', 'カット'],
  mCaptions: ['字幕', 'Captions', '자막', '字幕'],
  mBroll: ['B-roll', 'B-roll', 'B롤', 'Bロール'],
  mEffects: ['特效', 'Effects', '효과', 'エフェクト'],
  original: ['原片', 'Original', '원본', '元の動画'],
  edited: ['剪輯後', 'Edited', '편집본', '編集後'],
  restore: ['還原', 'Restore', '복원', '戻す'],
  restoreAll: ['全部還原', 'Restore all', '모두 복원', 'すべて戻す'],
  restored: ['已還原', 'Restored', '복원됨', '復元済み'],
  noCuts: ['暫時沒有剪走的片段', 'No cuts yet', '아직 잘라낸 구간이 없습니다', 'まだカットはありません'],
  previewOriginal: ['正在預覽原片，切回「剪輯後」才可以修改', 'Previewing the original. Switch back to Edited to keep editing.', '원본 미리보기 중입니다. 편집하려면 편집본으로 돌아가세요.', '元の動画をプレビュー中。編集するには「編集後」に戻してください。'],
  qOf: ['問題 {i}/{n}', 'Question {i}/{n}', '질문 {i}/{n}', '質問 {i}/{n}'],
  aiChoice: ['AI 目前的選擇', "AI's current choice", 'AI의 현재 선택', 'AIの現在の選択'],
  recommended: ['AI 建議', 'AI suggests', 'AI 추천', 'AIのおすすめ'],
  keepAi: ['保持 AI 的選擇', "Keep AI's choice", 'AI 선택 유지', 'AIの選択のまま'],
  letAi: ['交給 AI 決定', 'Let AI pick', 'AI에게 맡기기', 'AIに任せる'],
  copyPrompt: ['複製提示詞', 'Copy prompt', '프롬프트 복사', 'プロンプトをコピー'],
  copied: ['已複製，可貼給你的 AI 代理', 'Copied. Paste it to your AI agent.', '복사됨. AI 에이전트에 붙여 넣으세요.', 'コピーしました。AIエージェントに貼り付けてください。'],
  answered: ['已套用 {k}', 'Applied {k}', '{k} 적용됨', '{k}を適用'],
  byAi: ['由 AI 決定', 'chosen by AI', 'AI가 선택', 'AIが選択'],
  byYou: ['由你決定', 'chosen by you', '직접 선택', 'あなたが選択'],
  undoHint: ['想改回可按 ⌘Z 復原', 'Press ⌘Z to undo', '되돌리려면 ⌘Z', '元に戻すには ⌘Z'],
  close: ['關閉', 'Close', '닫기', '閉じる'],
  details: ['詳情', 'Details', '자세히', '詳細'],
  applying: ['套用中…', 'Applying…', '적용 중…', '適用中…'],
  openQ: ['待回答', 'Open', '미답변', '未回答'],
  jump: ['跳到這裡', 'Jump here', '여기로 이동', 'ここへ移動'],
  liveFinished: ['AI 已完成，{n} 個問題待你決定', 'AI finished. {n} questions need you.', 'AI 완료. 질문 {n}개가 남았습니다.', 'AI完了。質問が{n}件あります。'],
  liveFinishedNoQ: ['AI 已完成全部修改', 'AI finished all changes', 'AI가 모든 수정을 마쳤습니다', 'AIがすべての編集を完了'],
  duration: ['長度', 'Length', '길이', '長さ'],
  agents: ['協作中的 AI', 'Agents at work', '작업 중인 AI', '作業中のAI'],
  idle: ['待命', 'Idle', '대기', '待機'],
  copyAnswerLine: ['回覆示範：{ex}', 'Reply example: {ex}', '답변 예: {ex}', '返信例：{ex}'],
};
export const REASONS = {
  pause: ['停頓', 'Pause', '멈춤', '間'],
  noise: ['雜音', 'Noise', '잡음', 'ノイズ'],
  slip: ['口誤', 'Slip', '말실수', '言い間違い'],
  repeat: ['重複', 'Repeat', '반복', '繰り返し'],
  other: ['其他', 'Other', '기타', 'その他'],
};
export const KIND_LABEL = {
  caption: ['字幕', 'Caption', '자막', '字幕'],
  broll: ['B-roll', 'B-roll', 'B롤', 'Bロール'],
  effect: ['特效', 'Effect', '효과', 'エフェクト'],
  sound: ['音效', 'Sound', '사운드', 'サウンド'],
  clip: ['片段', 'Clip', '클립', 'クリップ'],
  sticker: ['貼紙', 'Sticker', '스티커', 'ステッカー'],
};
export const tx = (lang, key, vars = {}) => {
  const row = S[key] || REASONS[key] || KIND_LABEL[key];
  let s = row ? row[lang] || row[0] : key;
  for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  return s;
};
export const fmt = (sec) => {
  const s = Math.max(0, Number(sec) || 0);
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`;
};
