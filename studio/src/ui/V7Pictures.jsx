// v7 效果嘅圖片位：換圖、焦點、放大。上載行返現有嘅圖片入口，冇另開一條路。
import React, { useState } from 'react';
import { ValueField } from './ValueField.jsx';
import { Icons } from './icons.jsx';

const TX = {
  title: ['圖片', 'Pictures', '이미지', '画像'], choose: ['更換圖片', 'Change picture', '이미지 바꾸기', '画像を変更'], sample: ['用回示範圖', 'Use the sample', '예시 이미지로', 'サンプルに戻す'], busy: ['上載中', 'Uploading', '올리는 중', 'アップロード中'],
  x: ['焦點（左右）', 'Focus (left to right)', '초점(좌우)', '焦点（左右）'], y: ['焦點（上下）', 'Focus (top to bottom)', '초점(상하)', '焦点（上下）'], z: ['放大', 'Zoom', '확대', '拡大'],
  fail: ['圖片未能加入。請選 PNG、JPG 或 WebP，20 MB 以內。', 'The picture could not be added. Choose a PNG, JPG or WebP under 20 MB.', '이미지를 추가하지 못했습니다. 20MB 이하의 PNG, JPG, WebP를 선택하세요.', '画像を追加できませんでした。20MB 以内の PNG、JPG、WebP を選んでください。'],
};
export function V7Pictures({ sc, v, lang, save, live, put, fit, Section }) {
  const [busy, setBusy] = useState(-1), [bad, setBad] = useState(-1), x = (k) => TX[k][lang] || TX[k][1];
  const set = (i, url, a) => save({ pics: sc.pics.map((_, j) => (j === i ? url : v.pics?.[j] || '')), fit: sc.pics.map((_, j) => (j === i ? { a } : v.fit?.[j] || {})) });
  const upload = async (i, file) => {
    if (!file) return;
    setBusy(i); setBad(-1);
    try {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 20 * 1024 * 1024) throw Error('type');
      const r = await fetch('/api/screen-kit/file', { method: 'POST', headers: { 'Content-Type': file.type }, body: file }), d = await r.json();
      if (!r.ok || !d.url) throw Error('upload');
      const size = await createImageBitmap(file); set(i, d.url, size.width / size.height); size.close?.();
    } catch { setBad(i); } finally { setBusy(-1); }
  };
  return (
    <Section tab={['圖片', 'Picture', '이미지', '画像'][lang]} rank={2} title={x('title')} defaultOpen>
      {sc.pics.map((p, i) => {
        const q = v.fit?.[i] || {}, field = (k, val, lo, hi, reset) => <ValueField key={k} label={x(k)} unit="%" min={lo} max={hi} reset={reset} withSlider value={val} onPreview={live((n) => fit(i, { [k]: n }))} onCommit={(n) => put(fit(i, { [k]: n }))} />;
        return (
          <div key={i} className="ac-v7-pic">
            <div className="ac-v7-pic-row">
              <img src={v.pics?.[i] || p.d} alt="" />
              <span>
                <b>{p.label[lang] || p.label[1]}</b>
                <label className="ac-secondary-btn sm"><Icons.Upload size={12} /><span>{busy === i ? x('busy') : x('choose')}</span><input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={busy >= 0} onChange={(e) => { void upload(i, e.target.files?.[0]); e.target.value = ''; }} /></label>
                {v.pics?.[i] && <button type="button" className="ac-ghost-btn xs" onClick={() => set(i, '')}>{x('sample')}</button>}
              </span>
            </div>
            {bad === i && <p className="ac-v7-hint" role="alert">{x('fail')}</p>}
            {field('x', q.x ?? 50, 0, 100, 50)}{field('y', q.y ?? 50, 0, 100, 50)}{field('z', q.z ?? 100, 100, 400, 100)}
          </div>
        );
      })}
    </Section>
  );
}
