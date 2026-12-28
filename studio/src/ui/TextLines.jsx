// 文字時間表：改字、加字、定幾秒出幾秒收、逐行揀位，或者一次過貼入成段。全部口播效果共用
import React, { useEffect, useRef, useState } from 'react';
import { Icons, Select } from './icons.jsx';
import { cleanLines, addLine, parseLines, linesFromCues, linesEnd } from '../v7/lines.mjs';
import { linesPrompt } from '../lines-prompt.mjs';
import { copyPlain } from './copy-plain.mjs';
import { lineMoment } from '../v7/follow.mjs';
import { PLACES, PLACE_NAMES } from '../v7/looks.mjs';

const TX = {
  title: ['文字與時間', 'Text and timing', '글자와 시간', '文字と時間'],
  auto: ['跟著字幕', 'Follow captions', '자막 따라가기', '字幕に合わせる'], mine: ['自己排', 'Set my own', '직접 정하기', '自分で決める'],
  hasCues: ['字會跟著旁白自動出。改字或改時間，請按「自己排」。', 'Words follow your voice. Choose "Set my own" to change words or times.', '내레이션에 맞춰 글자가 나옵니다. 바꾸려면 "직접 정하기"를 누르세요.', '声に合わせて文字が出ます。変えるときは「自分で決める」へ。'],
  noCues: ['這段片未有字幕，現在顯示的是示範句。', 'This video has no captions yet. A sample line is showing.', '아직 자막이 없어 예시 문장이 보입니다.', 'まだ字幕がないため、見本の文を表示しています。'],
  listen: ['聽旁白自動出字', 'Make captions from my voice', '음성으로 자막 만들기', '声から字幕を作る'], listening: ['辨識中', 'Listening', '듣는 중', '認識中'],
  text: ['文字', 'Text', '글자', '文字'], from: ['出現', 'In', '시작', '開始'], to: ['消失', 'Out', '끝', '終了'], sec: ['秒', 's', '초', '秒'], place: ['位置', 'Place', '위치', '位置'],
  key: ['重點字', 'Key word', '강조할 말', '強調する語'], keyHint: ['自動', 'Auto', '자동', '自動'],
  same: ['跟整體', 'Same as effect', '전체와 같게', '全体と同じ'], top: ['上方', 'Top', '위', '上'], middle: ['中間', 'Middle', '가운데', '中央'], bottom: ['下方', 'Bottom', '아래', '下'],
  add: ['在 {t} 秒加一句', 'Add a line at {t}s', '{t}초에 한 줄 추가', '{t}秒に一行追加'], remove: ['刪除這句', 'Delete this line', '이 줄 삭제', 'この行を削除'], go: ['跳到這句', 'Go to this line', '이 줄로 이동', 'この行へ移動'],
  paste: ['貼上整段', 'Paste many lines', '여러 줄 붙여넣기', 'まとめて貼り付け'], pasteHint: ['一行一句。想指定時間，就在前面寫秒數。', 'One line each. Start a line with seconds to set its time.', '한 줄에 한 문장. 시간을 정하려면 앞에 초를 적으세요.', '一行に一文。時間を決めるときは先頭に秒数を書きます。'], sample: ['0 大家好\n2.5 今天講三件事\n5-8 第一，先開始', '0 Hello everyone\n2.5 Three things today\n5-8 First, just start', '0 안녕하세요\n2.5 오늘은 세 가지\n5-8 첫째, 일단 시작', '0 こんにちは\n2.5 今日は三つ話します\n5-8 まず、始めること'], use: ['套用', 'Apply', '적용', '適用'], cancel: ['取消', 'Cancel', '취소', 'キャンセル'],
  ask: ['複製給 AI 的提示', 'Copy a prompt for AI', 'AI용 프롬프트 복사', 'AI用プロンプトをコピー'], copied: ['已複製，貼給你的 AI 就會直接改這個效果', 'Copied. Paste it to your AI and it will edit this effect', '복사했습니다. AI에 붙여넣으면 바로 수정합니다', 'コピーしました。AI に貼ると直接編集します'], failed: ['未能複製，請手動選取以下文字', 'Could not copy. Select the text below', '복사하지 못했습니다. 아래 글을 선택하세요', 'コピーできません。下の文を選択してください'],
};
const r1 = (n) => Math.round(n * 10) / 10;

// 打緊字唔會逐下寫入工程（逐下寫會搞亂復原步驟）：停手 0.4 秒或者離開先寫，畫布就即時見到
function Draft({ value, onLive, onSave, area = false, ...rest }) {
  const [text, setText] = useState(value), editing = useRef(false), timer = useRef(0), save = useRef(onSave), latest = useRef(value); save.current = onSave;
  useEffect(() => { if (!editing.current) { setText(value); latest.current = value; } }, [value]);
  const flush = () => { clearTimeout(timer.current); timer.current = 0; if (latest.current !== value) save.current(latest.current); };
  const flushRef = useRef(flush); flushRef.current = flush; useEffect(() => () => { if (timer.current) flushRef.current(); }, []);
  const Tag = area ? 'textarea' : 'input';
  return <Tag {...rest} value={text} onFocus={() => { editing.current = true; }} onBlur={() => { editing.current = false; flush(); }} onKeyDown={(e) => { if (e.key === 'Enter' && !area) e.currentTarget.blur(); }}
    onChange={(e) => { setText(e.target.value); latest.current = e.target.value; onLive?.(e.target.value); clearTimeout(timer.current); timer.current = setTimeout(() => flushRef.current(), 400); }} />;
}

export function TextLines({ layer, cues, v, lang, Section, saveLines, live, playSec, onSeek, onListen, sample, pid }) {
  const x = (k) => TX[k][lang] || TX[k][1], start = Number(layer.start) || 0, dur = Number(layer.duration) || 0, now = r1(Math.max(0, Math.min(dur, playSec - start))), lines = v.lines || [], own = lines.length > 0, mine = linesFromCues(layer, cues);
  const [paste, setPaste] = useState(null), [busy, setBusy] = useState(false), [note, setNote] = useState(''), [raw, setRaw] = useState(''), box = useRef(null), focusAt = useRef(null);
  useEffect(() => { setPaste(null); setNote(''); setRaw(''); }, [layer.id]);
  useEffect(() => { if (focusAt.current === null) return; const i = lines.findIndex((q) => Math.abs(q.a - focusAt.current) < 0.011 && !q.t); focusAt.current = null; box.current?.querySelectorAll('[data-line-text]')[i]?.focus(); }, [lines]);
  const change = (i, patch) => cleanLines(lines.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const toOwn = () => saveLines(mine.length ? mine : cleanLines([{ t: sample, a: 0, b: Math.max(1, dur - 0.2) }]));
  const add = () => { const base = own ? lines : mine, next = addLine(base, now), fresh = next.find((q) => !q.t); focusAt.current = fresh?.a ?? null; saveLines(next); if (fresh) onSeek(start + fresh.a + 0.05); };
  const usePaste = () => { const next = parseLines(paste); if (next.length) { saveLines(next, linesEnd(next)); onSeek(start + lineMoment({ ...layer, props: { v7: { lines: next } } }, 0)); } setPaste(null); };
  const listen = async () => { setBusy(true); try { await onListen(); } finally { setBusy(false); } };
  const ask = async () => { const text = linesPrompt({ pid, layer, lines: own ? lines : mine, lang }); if (await copyPlain(text)) { setNote(x('copied')); setRaw(''); } else { setNote(x('failed')); setRaw(text); } };
  return (
    <Section tab={x('text')} rank={0.5} title={x('title')} defaultOpen>
      <div className="ac-lines" ref={box}>
        <div className="ac-lines-mode" role="group" aria-label={x('title')}>
          <button type="button" aria-pressed={!own} onClick={() => own && saveLines([])}>{x('auto')}</button>
          <button type="button" aria-pressed={own} onClick={() => !own && toOwn()}>{x('mine')}</button>
        </div>
        {!own && <p className="ac-lines-hint">{x(mine.length ? 'hasCues' : 'noCues')}</p>}
        {!own && !mine.length && <button type="button" className="ac-secondary-btn sm" disabled={busy} onClick={listen}><Icons.Captions size={14} /><span>{x(busy ? 'listening' : 'listen')}</span></button>}
        {own && <ol className="ac-lines-list">{lines.map((q, i) => {
          const on = now >= q.a - 0.01 && now < q.b;
          return (
            <li key={i} className={on ? 'is-now' : ''}>
              <div className="ac-line-top">
                <button type="button" className="ac-line-go" title={x('go')} aria-label={`${x('go')} ${i + 1}`} onClick={() => onSeek(start + lineMoment(layer, lines.slice(0, i + 1).filter((o) => o.t.trim()).length - 1))}>{i + 1}</button>
                <Draft data-line-text={i} className="ac-text-input" maxLength={240} aria-label={`${x('text')} ${i + 1}`} value={q.t} onLive={(t) => live(change(i, { t }))} onSave={(t) => saveLines(change(i, { t }))} />
                <button type="button" className="ac-line-del" title={x('remove')} aria-label={`${x('remove')} ${i + 1}`} onClick={() => saveLines(lines.filter((_, j) => j !== i))}><Icons.Trash size={14} /></button>
              </div>
              <div className="ac-line-set">
                <label><span>{x('from')}</span><Draft type="number" inputMode="decimal" step="0.1" min="0" aria-label={`${x('from')} ${i + 1}`} value={String(q.a)} onSave={(n) => { const a = Math.max(0, Number(n) || 0); saveLines(change(i, { a, b: Math.max(a + 0.3, a + (q.b - q.a)) }), a + (q.b - q.a)); }} /><i>{x('sec')}</i></label>
                <label><span>{x('to')}</span><Draft type="number" inputMode="decimal" step="0.1" min="0" aria-label={`${x('to')} ${i + 1}`} value={String(q.b)} onSave={(n) => { const b = Math.max(q.a + 0.3, Number(n) || 0); saveLines(change(i, { b }), b); }} /><i>{x('sec')}</i></label>
                <label><span>{x('place')}</span><Select ariaLabel={`${x('place')} ${i + 1}`} value={q.place || ''} onChange={(e) => saveLines(change(i, { place: e.target.value }))}>{['', ...PLACES].map((k) => <option key={k} value={k}>{k ? PLACE_NAMES[k][lang] : x('same')}</option>)}</Select></label>
                <label><span>{x('key')}</span><Draft className="ac-text-input" maxLength={40} placeholder={x('keyHint')} aria-label={`${x('key')} ${i + 1}`} value={q.key || ''} onSave={(key) => saveLines(change(i, { key }))} /></label>
              </div>
            </li>);
        })}</ol>}
        <div className="ac-lines-acts">
          <button type="button" className="ac-primary-btn sm" data-line-add onClick={add}><Icons.Plus size={14} /><span>{x('add').replace('{t}', now.toFixed(1))}</span></button>
          <button type="button" className="ac-secondary-btn sm" aria-expanded={paste !== null} onClick={() => setPaste(paste === null ? '' : null)}><span>{x('paste')}</span></button>
        </div>
        {paste !== null && <div className="ac-lines-paste"><textarea className="ac-text-input" rows={5} autoFocus aria-label={x('paste')} placeholder={x('sample')} value={paste} onChange={(e) => setPaste(e.target.value)} /><p className="ac-lines-hint">{x('pasteHint')}</p><div className="ac-lines-acts"><button type="button" className="ac-primary-btn sm" disabled={!paste.trim()} onClick={usePaste}>{x('use')}</button><button type="button" className="ac-secondary-btn sm" onClick={() => setPaste(null)}>{x('cancel')}</button></div></div>}
        <button type="button" className="ac-ghost-btn sm ac-lines-ask" data-lines-ask onClick={ask}><Icons.Copy size={13} /><span>{x('ask')}</span></button>
        {note && <p className="ac-lines-hint" role="status">{note}</p>}
        {raw && <textarea className="ac-text-input" rows={6} readOnly value={raw} onFocus={(e) => e.target.select()} />}
      </div>
    </Section>
  );
}
