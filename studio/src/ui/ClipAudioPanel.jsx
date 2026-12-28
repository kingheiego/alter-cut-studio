// 原聲：所選片段本身的聲音。靜音、音量、降噪、剪走停頓、音樂讓開人聲，全部一頁做完。
import React from 'react';
import { say } from './CardTools.jsx';
import { Icons } from './icons.jsx';
import { ValueField } from './ValueField.jsx';

export function ClipAudioPanel({ lang = 0, p, media = [], curClip, analyzing = false, onAnalyzeClip, onPatchClip, onPatchProject, onDuckMusic }) {
  const L = (...a) => say(lang, ...a);
  const asset = media.find((m) => m.id === curClip?.id), clips = p.clips || [];
  const off = (c) => Boolean(c.muted ?? p.muted), muted = Boolean(curClip && off(curClip)), all = clips.length > 0 && clips.every(off);
  const music = (p.layers || []).filter((l) => l.kind === 'sfx' && Number(l.duration) >= 5);
  const speak = Boolean(curClip && asset?.audio && !curClip.detached);
  return (
    <div className="ac-drawer-pane ac-clip-audio">
      {!curClip ? <p className="ac-muted-note">{L('先在時間軸選一段影片。', 'Select a clip on the timeline first.', '먼저 타임라인에서 클립을 선택하세요.', '先にタイムラインでクリップを選んでください。')}</p> : (
        <>
          <button type="button" className={`ac-mute-card ${muted ? 'is-muted' : ''}`} aria-pressed={muted} onClick={() => onPatchClip({ muted: !muted })}>
            {muted ? <Icons.VolumeMute size={20} /> : <Icons.Volume size={20} />}
            <span>
              <b>{muted ? L('已靜音', 'Muted', '음소거됨', 'ミュート中') : L('原聲已開啟', 'Sound is on', '소리 켜짐', '音声オン')}</b>
              <small>{asset?.name || ''}</small>
            </span>
            <em>{muted ? L('開聲', 'Unmute', '소리 켜기', '音を戻す') : L('靜音', 'Mute', '음소거', 'ミュート')}</em>
          </button>
          {speak ? (
            <>
              <ValueField label={L('音量', 'Volume', '음량', '音量')} unit="dB" min={-24} max={6} step={0.25} reset={0} withSlider value={curClip.gainDb ?? 0} onCommit={(v) => onPatchClip({ gainDb: v })} />
              <label className="ac-toggle-row">
                <span>{L('減少背景雜音', 'Reduce background noise', '배경 소음 줄이기', '背景ノイズを減らす')}</span>
                <input type="checkbox" role="switch" checked={Boolean(curClip.audioDenoise)} onChange={(e) => onPatchClip({ audioDenoise: e.target.checked })} />
              </label>
            </>
          ) : <p className="ac-muted-note">{curClip.detached ? L('原聲已分離到音軌，請在時間軸選取該音軌調整。', 'This sound was detached. Select its audio track to adjust it.', '소리가 분리되었습니다. 해당 오디오 트랙을 선택해 조절하세요.', '音声は分離済みです。タイムラインの音声トラックを選んで調整してください。') : L('這段影片本身沒有聲音。', 'This clip has no sound of its own.', '이 클립에는 소리가 없습니다.', 'このクリップには音声がありません。')}</p>}
        </>
      )}
      <div className="ac-sound-jobs">
        <button type="button" className="ac-more-row" disabled={!speak || analyzing} onClick={onAnalyzeClip}>
          <Icons.Scissors size={18} />
          <span><b>{analyzing ? L('正在分析…', 'Analysing…', '분석 중…', '分析中…') : L('剪走停頓', 'Cut pauses', '무음 제거', '無音カット')}</b><small>{L('找出沒有說話的位置，確認後才會剪走', 'Finds silent gaps; nothing is cut until you confirm', '말이 없는 구간을 찾고 확인 후 자릅니다', '話していない部分を探し、確認後にカット')}</small></span>
          <Icons.ChevronRight size={14} />
        </button>
        <button type="button" className="ac-more-row" disabled={!music.length} onClick={onDuckMusic}>
          <Icons.Music size={18} />
          <span><b>{L('說話時自動調低音樂', 'Lower music under speech', '말할 때 음악 낮추기', '話すときに音楽を下げる')}</b><small>{music.length ? L(`會處理 ${music.length} 條音樂`, `Applies to ${music.length} music track${music.length > 1 ? 's' : ''}`, `음악 ${music.length}개에 적용`, `音楽 ${music.length} 件に適用`) : L('時間軸上還沒有音樂', 'No music on the timeline yet', '타임라인에 아직 음악이 없습니다', 'タイムラインに音楽がありません')}</small></span>
          <Icons.ChevronRight size={14} />
        </button>
      </div>
      {clips.length > 1 && (
        <label className="ac-toggle-row">
          <span>{L('全部片段靜音', 'Mute every clip', '모든 클립 음소거', 'すべてのクリップをミュート')}</span>
          <input type="checkbox" role="switch" checked={all} onChange={(e) => onPatchProject({ clips: clips.map((c) => ({ ...c, muted: e.target.checked })) })} />
        </label>
      )}
    </div>
  );
}
