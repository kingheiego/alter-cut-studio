// Left-rail page "Screen recording": import, camera bubble, frame & background.
// Zoom / clicks / speed / annotations / audio tabs live in ScreenKitPanelB.jsx.
import React, { useMemo, useState } from 'react';
import { say } from './CardTools.jsx';
import { Icons, Select } from './icons.jsx';
import { SkIcons } from './ScreenKitIcons.jsx';
import { SkSlider, SkSeg, SkToggle, SkColor, SkGroup, SkFileButton, SkBtn, SkTime, useSkSelection, skSelection } from './ScreenKitControls.jsx';
import { ZoomTab, ClicksTab, SpeedTab, NotesTab, AudioTab } from './ScreenKitPanelB.jsx';
import { applySkUpdate, defaultScreenKit, normalizeScreenKit, recordingPieces, SK_WALLPAPERS } from '../screen-kit.mjs';
import { WALLPAPERS } from '../screen-kit-runtime.mjs';

export async function skPost(route, data) {
  const r = await fetch('/api/screen-kit/' + route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(j.error || 'failed');
  return j;
}
async function skUpload(file, role) {
  const r = await fetch('/api/screen-kit/import', { method: 'POST', headers: { 'x-file-name': encodeURIComponent(file.name), 'x-sk-role': role }, body: file });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(j.error || 'failed');
  return j;
}
export async function skUploadImage(file) {
  const r = await fetch('/api/screen-kit/file', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(j.error || 'failed');
  return j.url;
}

export function ScreenKitPanel({ lang = 0, p, media = [], curTime = 0, commit, onNotice, onSeek, onSplit, isMobile, onCollapse }) {
  const L = (...a) => say(lang, ...a);
  const ui = useSkSelection();
  const [busy, setBusy] = useState('');
  const sk = useMemo(() => normalizeScreenKit(p.screenKit || defaultScreenKit()), [p.screenKit]);
  const hasRec = !!sk.recordingId && p.clips.some((c) => c.id === sk.recordingId);
  const pieces = useMemo(() => recordingPieces({ ...p, screenKit: sk }), [p, sk]);
  const update = (data, push = true) => commit(applySkUpdate(p, data), push);
  const patch = (section, obj, push = true) => update({ section, patch: obj }, push);
  const run = async (label, fn) => {
    setBusy(label);
    try { await fn(); } catch (e) { onNotice?.(L('未能完成：', 'Could not finish: ', '완료하지 못함: ', '完了できません：') + e.message); } finally { setBusy(''); }
  };
  const recName = media.find((m) => m.id === sk.recordingId)?.name || '';
  const camName = media.find((m) => m.id === sk.camera.mediaId)?.name || '';
  const videoMedia = media.filter((m) => m.width && m.height && !String(m.id).startsWith('pack-'));

  const importRecording = (file) => run('rec', async () => {
    const up = await skUpload(file, 'recording');
    const r = await skPost('setup', { p, recordingId: up.media.id, replace: hasRec, micAudio: up.extraAudio?.[0], size: p.clips.length ? undefined : 'wide' });
    commit(r.p, true);
    onNotice?.(up.extraAudio?.length
      ? L(`已匯入錄影，並分出 ${up.extraAudio.length} 條麥克風音軌`, `Recording imported with ${up.extraAudio.length} separate mic track(s)`, `녹화를 가져오고 마이크 트랙 ${up.extraAudio.length}개를 분리했습니다`, `録画を読み込み、マイク音声を ${up.extraAudio.length} 本分離しました`)
      : L('已匯入螢幕錄影', 'Screen recording imported', '화면 녹화를 가져왔습니다', '画面録画を読み込みました'));
  });
  const useExisting = (id, role) => run(role, async () => {
    const r = await skPost('setup', role === 'rec' ? { p, recordingId: id, replace: hasRec, size: p.clips.length ? undefined : 'wide' } : { p, webcamId: id });
    commit(r.p, true);
  });
  const importWebcam = (file) => run('cam', async () => {
    const up = await skUpload(file, 'webcam');
    const r = await skPost('setup', { p, webcamId: up.media.id });
    commit(r.p, true);
    onNotice?.(L('已加入人像鏡頭', 'Webcam clip added', '웹캠 클립을 추가했습니다', 'カメラ映像を追加しました'));
  });
  const importCursor = (file) => run('cursor', async () => {
    const r = await skPost('cursor', { p, text: await file.text(), autoZoom: !sk.zooms.length });
    commit(r.p, true);
    onNotice?.(L(`已讀取 ${r.samples} 個游標點、${r.clicks} 次點擊`, `Read ${r.samples} cursor samples and ${r.clicks} clicks`, `커서 ${r.samples}개, 클릭 ${r.clicks}개를 읽었습니다`, `カーソル ${r.samples} 点、クリック ${r.clicks} 回を読み込みました`));
  });

  const tabs = [
    ['source', L('素材', 'Source', '소스', '素材'), <SkIcons.Screen size={15} />],
    ['camera', L('人像', 'Camera', '카메라', 'カメラ'), <SkIcons.Bubble size={15} />],
    ['zoom', L('放大', 'Zoom', '줌', 'ズーム'), <SkIcons.ZoomRegion size={15} />],
    ['clicks', L('點擊', 'Clicks', '클릭', 'クリック'), <SkIcons.Click size={15} />],
    ['frame', L('背景', 'Frame', '프레임', '背景'), <SkIcons.Frame size={15} />],
    ['speed', L('速度', 'Speed', '속도', '速度'), <SkIcons.Speed size={15} />],
    ['notes', L('標示', 'Notes', '주석', '注釈'), <SkIcons.Note size={15} />],
    ['audio', L('聲音', 'Audio', '오디오', '音声'), <SkIcons.Audio size={15} />],
  ];
  const tab = hasRec ? ui.tab : 'source';
  const shared = { lang, L, p, sk, pieces, curTime, update, patch, commit, run, busy, onNotice, onSeek, onSplit, media: videoMedia, isMobile };

  return (
    <div className={`ac-drawer-pane sk-panel ${isMobile ? 'is-mobile' : ''}`}>
      <div className="ac-drawer-head">
        <h2>{L('螢幕錄影', 'Screen recording', '화면 녹화', '画面録画')}</h2>
        {onCollapse && (
          <button type="button" className="ac-icon-btn xs" aria-label={L('收起側欄', 'Collapse', '접기', '折りたたむ')} onClick={onCollapse}>
            <Icons.ChevronLeft size={14} />
          </button>
        )}
      </div>
      <nav className="sk-tabs" role="tablist" aria-label={L('螢幕錄影工具', 'Screen recording tools', '화면 녹화 도구', '画面録画ツール')}>
        {tabs.map(([id, label, icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            disabled={!hasRec && id !== 'source'}
            className={`sk-tab ${tab === id ? 'is-on' : ''}`}
            onClick={() => skSelection.set({ tab: id })}
          >
            {icon}
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {tab === 'source' && (
        <>
          <SkGroup title={L('螢幕錄影', 'Screen recording', '화면 녹화', '画面録画')}>
            {hasRec ? (
              <div className="sk-file-chip">
                <SkIcons.Screen size={16} />
                <span title={recName}>{recName || sk.recordingId}</span>
                <small>{sk.recW}×{sk.recH}</small>
              </div>
            ) : (
              <p className="sk-hint">{L('匯入已錄好的螢幕畫面，再加入人像鏡頭、放大鏡頭與點擊效果。', 'Import an existing screen recording, then add a webcam bubble, zooms and click effects.', '녹화된 화면을 가져온 뒤 웹캠, 줌, 클릭 효과를 추가하세요.', '録画済みの画面を読み込み、カメラ・ズーム・クリック効果を追加します。')}</p>
            )}
            <div className="sk-row">
              <SkFileButton primary icon={<Icons.Upload size={14} />} label={busy === 'rec' ? L('匯入中…', 'Importing…', '가져오는 중…', '読み込み中…') : hasRec ? L('更換錄影', 'Replace recording', '녹화 교체', '録画を差し替え') : L('匯入螢幕錄影', 'Import recording', '녹화 가져오기', '録画を読み込む')} accept="video/*,.mov,.mkv,.webm" disabled={!!busy} onFile={importRecording} />
            </div>
            <MediaSelect L={L} media={videoMedia} value={sk.recordingId} exclude={sk.camera.mediaId} label={L('或使用素材庫影片', 'Or use a library clip', '또는 라이브러리 클립', 'ライブラリから選ぶ')} onPick={(id) => useExisting(id, 'rec')} />
          </SkGroup>

          <SkGroup title={L('人像鏡頭', 'Webcam / face clip', '웹캠 / 얼굴 클립', 'カメラ映像')}>
            {sk.camera.mediaId && (
              <div className="sk-file-chip">
                <SkIcons.Bubble size={16} />
                <span title={camName}>{camName || sk.camera.mediaId}</span>
              </div>
            )}
            <div className="sk-row">
              <SkFileButton icon={<Icons.Upload size={14} />} label={sk.camera.mediaId ? L('更換人像鏡頭', 'Swap webcam clip', '웹캠 교체', 'カメラ映像を差し替え') : L('匯入人像鏡頭', 'Import webcam clip', '웹캠 가져오기', 'カメラ映像を読み込む')} accept="video/*,.mov,.webm" disabled={!!busy || !hasRec} onFile={importWebcam} />
            </div>
            <MediaSelect L={L} media={videoMedia} value={sk.camera.mediaId} exclude={sk.recordingId} disabled={!hasRec} label={L('或使用素材庫影片', 'Or use a library clip', '또는 라이브러리 클립', 'ライブラリから選ぶ')} onPick={(id) => useExisting(id, 'cam')} />
          </SkGroup>

          <SkGroup title={L('游標紀錄（選用）', 'Cursor log (optional)', '커서 기록 (선택)', 'カーソル記録（任意）')}>
            <div className="sk-row">
              <SkFileButton icon={<SkIcons.Cursor size={14} />} label={sk.cursor.log.length ? L(`已載入 ${sk.cursor.log.length} 點 · 更換`, `${sk.cursor.log.length} samples · replace`, `${sk.cursor.log.length}개 · 교체`, `${sk.cursor.log.length} 点・差し替え`) : L('匯入游標紀錄', 'Import cursor log', '커서 기록 가져오기', 'カーソル記録を読み込む')} accept=".json,.csv,.txt,application/json,text/csv" disabled={!!busy || !hasRec} onFile={importCursor} />
            </div>
            <details className="sk-howto">
              <summary>{L('支援格式說明', 'Supported format', '지원 형식', '対応形式')}</summary>
              <p className="sk-hint">{L('JSON 或 CSV（欄位 t、x、y、click）；可依點擊建議放大並繪製平滑游標。', 'JSON or CSV (t, x, y, click); suggests click zooms and draws a smooth cursor.', 't, x, y, click 열의 JSON/CSV. 클릭 기반 줌과 부드러운 커서를 지원합니다.', 't, x, y, click の JSON/CSV。クリック位置からズーム提案・滑らかなカーソルを描画。')}</p>
            </details>
          </SkGroup>

          {hasRec && (
            <SkGroup title={L('輸出比例', 'Output ratio', '출력 비율', '出力比率')}>
              <AspectSeg L={L} p={p} commit={commit} />
            </SkGroup>
          )}
        </>
      )}

      {tab === 'camera' && <CameraTab {...shared} />}
      {tab === 'frame' && <FrameTab {...shared} />}
      {tab === 'zoom' && <ZoomTab {...shared} />}
      {tab === 'clicks' && <ClicksTab {...shared} />}
      {tab === 'speed' && <SpeedTab {...shared} />}
      {tab === 'notes' && <NotesTab {...shared} />}
      {tab === 'audio' && <AudioTab {...shared} />}
    </div>
  );
}

function MediaSelect({ L, media, value, exclude, onPick, label, disabled }) {
  return (
    <label className="sk-select">
      <span>{label}</span>
      <Select ariaLabel={label} value="" disabled={disabled} onChange={(e) => e.target.value && onPick(e.target.value)}>
        <option value="">{L('選擇影片…', 'Choose a clip…', '클립 선택…', 'クリップを選択…')}</option>
        {media.filter((m) => m.id !== exclude).map((m) => (
          <option key={m.id} value={m.id} disabled={m.id === value}>{m.name} · {m.width}×{m.height} · {Number(m.duration || 0).toFixed(1)}s</option>
        ))}
      </Select>
    </label>
  );
}

function AspectSeg({ L, p, commit }) {
  return (
    <SkSeg
      value={p.customCanvas ? 'custom' : p.size}
      options={[['wide', '16:9'], ['tall', '9:16'], ['square', '1:1']]}
      onChange={(size) => { const { customCanvas, ...rest } = p; commit({ ...rest, size }, true); }}
    />
  );
}

function CameraTab({ L, sk, patch, run, commit, p, media, busy }) {
  const c = sk.camera;
  if (!c.mediaId) {
    return (
      <SkGroup title={L('人像鏡頭', 'Camera bubble', '카메라 버블', 'カメラバブル')}>
        <p className="sk-hint">{L('先在「素材」分頁加入人像鏡頭。', 'Add a webcam clip in the Source tab first.', '먼저 소스 탭에서 웹캠 클립을 추가하세요.', '先に「素材」タブでカメラ映像を追加してください。')}</p>
        <SkBtn onClick={() => skSelection.set({ tab: 'source' })}>{L('前往素材', 'Go to Source', '소스로 이동', '素材へ')}</SkBtn>
      </SkGroup>
    );
  }
  const set = (o, push) => patch('camera', o, push);
  return (
    <>
      <SkGroup title={L('外形', 'Shape', '모양', '形')} aside={<SkToggle label={L('顯示', 'Show', '표시', '表示')} checked={c.enabled} onChange={(v) => set({ enabled: v })} />}>
        <SkSeg value={c.shape} cols={3} onChange={(v) => set({ shape: v })} options={[
          ['circle', L('圓形', 'Circle', '원형', '円'), <SkIcons.Circle size={14} />],
          ['rounded', L('圓角', 'Rounded', '둥근', '角丸'), <SkIcons.Rounded size={14} />],
          ['square', L('方形', 'Square', '사각', '四角'), <SkIcons.Square size={14} />],
        ]} />
        {c.shape === 'rounded' && <SkSeg label={L('長寬比', 'Aspect', '비율', '縦横比')} value={c.aspect} cols={4} onChange={(v) => set({ aspect: v })} options={[['1:1', '1:1'], ['4:3', '4:3'], ['3:4', '3:4'], ['16:9', '16:9']]} />}
        <SkSlider label={L('大小', 'Size', '크기', 'サイズ')} value={c.size} min={8} max={60} unit="%" onChange={(v, push) => set({ size: v }, push)} />
      </SkGroup>
      <SkGroup title={L('位置', 'Position', '위치', '位置')}>
        <div className="sk-corners" role="radiogroup" aria-label={L('角落', 'Corner', '모서리', '角')}>
          {[['tl', L('左上', 'Top left', '왼쪽 위', '左上')], ['tr', L('右上', 'Top right', '오른쪽 위', '右上')], ['bl', L('左下', 'Bottom left', '왼쪽 아래', '左下')], ['br', L('右下', 'Bottom right', '오른쪽 아래', '右下')]].map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={c.corner === v} aria-label={label} title={label} className={`sk-corner is-${v} ${c.corner === v ? 'is-on' : ''}`} onClick={() => set({ corner: v })}><i /></button>
          ))}
        </div>
        <SkSlider label={L('邊距', 'Margin', '여백', '余白')} value={c.margin} min={0} max={20} step={0.5} unit="%" onChange={(v, push) => set({ margin: v }, push)} title={L('可直接於預覽畫面拖曳人像', 'Drag the bubble on the preview', '미리보기에서 직접 드래그 가능', 'プレビュー上で直接ドラッグ可能')} />
        <SkSeg label={L('放大鏡頭時', 'During zoom', '줌 중', 'ズーム中')} value={c.zoomBehavior} cols={3} onChange={(v) => set({ zoomBehavior: v })} options={[['keep', L('不變', 'Keep', '유지', 'そのまま')], ['shrink', L('縮小', 'Shrink', '축소', '縮小')], ['hide', L('隱藏', 'Hide', '숨김', '隠す')]]} />
      </SkGroup>
      <SkGroup title={L('外觀', 'Look', '스타일', '見た目')}>
        <SkSlider label={L('陰影', 'Shadow', '그림자', '影')} value={c.shadow} min={0} max={100} onChange={(v, push) => set({ shadow: v }, push)} />
        <SkSlider label={L('邊框', 'Border', '테두리', '枠線')} value={c.border} min={0} max={16} step={0.5} onChange={(v, push) => set({ border: v }, push)} />
        <div className="sk-row">
          <SkColor label={L('邊框顏色', 'Border colour', '테두리 색', '枠線の色')} value={c.borderColor} onChange={(v) => set({ borderColor: v }, false)} />
          <SkToggle label={L('左右鏡像', 'Mirror', '좌우 반전', '左右反転')} checked={c.mirror} onChange={(v) => set({ mirror: v })} />
        </div>
      </SkGroup>
      <SkGroup title={L('框內取景', 'Crop inside bubble', '버블 안 자르기', 'バブル内の切り抜き')}>
        <SkSlider label={L('放大', 'Zoom', '확대', '拡大')} value={c.cropZoom} min={1} max={3} step={0.05} unit="×" onChange={(v, push) => set({ cropZoom: v }, push)} />
        <SkSlider label={L('水平', 'Horizontal', '가로', '横')} value={c.cropX} min={0} max={100} unit="%" onChange={(v, push) => set({ cropX: v }, push)} />
        <SkSlider label={L('垂直', 'Vertical', '세로', '縦')} value={c.cropY} min={0} max={100} unit="%" onChange={(v, push) => set({ cropY: v }, push)} />
      </SkGroup>
      <SkGroup title={L('時間與聲音', 'Timing & sound', '타이밍·소리', 'タイミングと音')}>
        <div className="sk-row">
          <SkTime label={L('出現時間', 'Starts at', '시작', '開始')} value={c.at} onChange={(v) => set({ at: v })} />
          <SkTime label={L('鏡頭起點', 'Clip offset', '클립 오프셋', 'クリップ位置')} value={c.offset} onChange={(v) => set({ offset: v })} />
        </div>
        <SkToggle label={L('使用人像鏡頭聲音', 'Use webcam audio', '웹캠 소리 사용', 'カメラの音声を使う')} checked={c.audio} onChange={(v) => set({ audio: v })} />
        <SkBtn danger disabled={!!busy} onClick={() => run('cam', async () => commit((await skPost('setup', { p, webcamId: '' })).p, true))}>
          <Icons.Trash size={13} />
          <span>{L('移除人像鏡頭', 'Remove webcam', '웹캠 제거', 'カメラを外す')}</span>
        </SkBtn>
      </SkGroup>
    </>
  );
}

function FrameTab({ L, sk, patch, p, commit, media, run, busy }) {
  const f = sk.frame;
  const set = (o, push) => patch('frame', o, push);
  const [linked, setLinked] = useState(() => new Set(Object.values(f.pad)).size === 1);
  return (
    <>
      <SkGroup title={L('背景來源', 'Background', '배경', '背景')}>
        <SkSeg value={f.source} cols={3} onChange={(v) => set({ source: v })} options={[
          ['wallpaper', L('桌布', 'Wallpaper', '배경화면', '壁紙')], ['gradient', L('漸層', 'Gradient', '그라데이션', 'グラデーション')], ['solid', L('純色', 'Solid', '단색', '単色')],
          ['image', L('圖片', 'Image', '이미지', '画像')], ['video', L('影片', 'Video', '영상', '動画')], ['none', L('無', 'None', '없음', 'なし')],
        ]} />
        {f.source === 'wallpaper' && (
          <div className="sk-swatches" role="radiogroup" aria-label={L('桌布', 'Wallpaper', '배경화면', '壁紙')}>
            {SK_WALLPAPERS.map((w) => (
              <button key={w} type="button" role="radio" aria-checked={f.wallpaper === w} aria-label={w} title={w} className={`sk-swatch ${f.wallpaper === w ? 'is-on' : ''}`} style={{ background: WALLPAPERS[w] }} onClick={() => set({ wallpaper: w })} />
            ))}
          </div>
        )}
        {f.source === 'gradient' && (
          <>
            <div className="sk-row">
              <SkColor label={L('起始色', 'From', '시작 색', '開始色')} value={f.from} onChange={(v) => set({ from: v }, false)} />
              <SkColor label={L('結束色', 'To', '끝 색', '終了色')} value={f.to} onChange={(v) => set({ to: v }, false)} />
            </div>
            <SkSlider label={L('角度', 'Angle', '각도', '角度')} value={f.angle} min={0} max={360} unit="°" onChange={(v, push) => set({ angle: v }, push)} />
          </>
        )}
        {f.source === 'solid' && <SkColor label={L('背景色', 'Colour', '배경색', '背景色')} value={f.color} onChange={(v) => set({ color: v }, false)} />}
        {f.source === 'image' && (
          <div className="sk-row">
            <SkFileButton icon={<SkIcons.Image size={14} />} label={f.imageUrl ? L('更換圖片', 'Replace image', '이미지 교체', '画像を差し替え') : L('上載背景圖片', 'Upload image', '이미지 업로드', '画像をアップロード')} accept="image/png,image/jpeg,image/webp" disabled={!!busy} onFile={(file) => run('img', async () => set({ imageUrl: await skUploadImage(file) }))} />
          </div>
        )}
        {f.source === 'video' && (
          <label className="sk-select">
            <span>{L('背景影片', 'Background video', '배경 영상', '背景動画')}</span>
            <Select ariaLabel={L('背景影片', 'Background video', '배경 영상', '背景動画')} value={f.videoId} onChange={(e) => set({ videoId: e.target.value })}>
              <option value="">{L('選擇影片…', 'Choose a clip…', '클립 선택…', 'クリップを選択…')}</option>
              {media.filter((m) => m.id !== sk.recordingId).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </Select>
          </label>
        )}
        {['image', 'video', 'wallpaper', 'gradient'].includes(f.source) && <SkSlider label={L('背景模糊', 'Background blur', '배경 흐림', '背景ぼかし')} value={f.bgBlur} min={0} max={40} unit="px" onChange={(v, push) => set({ bgBlur: v }, push)} />}
      </SkGroup>
      <SkGroup title={L('畫面外框', 'Screen frame', '화면 프레임', '画面フレーム')} aside={<SkToggle label={L('四邊一致', 'Link sides', '네 변 연결', '四辺を連動')} checked={linked} onChange={setLinked} />}>
        {linked ? (
          <SkSlider label={L('留白', 'Padding', '여백', '余白')} value={f.pad.t} min={0} max={30} step={0.5} unit="%" onChange={(v, push) => set({ pad: { t: v, r: v, b: v, l: v } }, push)} />
        ) : (
          [['t', L('上', 'Top', '위', '上')], ['r', L('右', 'Right', '오른쪽', '右')], ['b', L('下', 'Bottom', '아래', '下')], ['l', L('左', 'Left', '왼쪽', '左')]].map(([k, label]) => (
            <SkSlider key={k} label={`${L('留白', 'Padding', '여백', '余白')} · ${label}`} value={f.pad[k]} min={0} max={30} step={0.5} unit="%" onChange={(v, push) => set({ pad: { [k]: v } }, push)} />
          ))
        )}
        <SkSlider label={L('圓角', 'Corner radius', '모서리', '角丸')} value={f.radius} min={0} max={12} step={0.2} unit="%" onChange={(v, push) => set({ radius: v }, push)} />
        <SkSlider label={L('陰影', 'Shadow', '그림자', '影')} value={f.shadow} min={0} max={100} onChange={(v, push) => set({ shadow: v }, push)} />
      </SkGroup>
      <SkGroup title={L('比例與取景', 'Ratio & framing', '비율·구도', '比率と構図')}>
        <AspectSeg L={L} p={p} commit={commit} />
        <SkSeg value={f.fit} cols={2} onChange={(v) => set({ fit: v })} options={[['contain', L('完整顯示', 'Fit whole screen', '전체 표시', '全体を表示')], ['crop', L('裁切填滿', 'Crop to fill', '잘라서 채우기', '切り抜いて埋める')]]} />
        {f.fit === 'crop' && (
          <>
            <SkSlider label={L('焦點水平', 'Focus X', '초점 X', '焦点 X')} value={f.focusX} min={0} max={100} unit="%" onChange={(v, push) => set({ focusX: v }, push)} />
            <SkSlider label={L('焦點垂直', 'Focus Y', '초점 Y', '焦点 Y')} value={f.focusY} min={0} max={100} unit="%" onChange={(v, push) => set({ focusY: v }, push)} />
            {sk.cursor.log.length > 1 && <SkToggle label={L('跟隨游標移動', 'Follow the cursor', '커서 따라가기', 'カーソルに追従')} checked={f.followCursor} onChange={(v) => set({ followCursor: v })} />}
          </>
        )}
      </SkGroup>
    </>
  );
}
