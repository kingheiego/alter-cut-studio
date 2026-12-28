import React, { useState, useEffect, useRef } from 'react';
import { useNudge } from './useNudge.mjs';
import { ModalDialog } from './Modals.jsx';
import { T, uiLang } from './tr.mjs';
import { say } from './CardTools.jsx';
import pkg from '../../package.json';

const STATUS_MSG = {
  current: ['已是發行站的最新版本。', 'Up to date with release channel.', '릴리스 채널의 최신 버전입니다.', 'リリースチャンネルの最新バージョンです。'],
  ahead: ['本機版本比發行站新，不會降級。', 'Local build is ahead of release channel.', '로컬 버전이 릴리스 채널보다 높습니다.', 'ローカル版がリリース版より新しいためダウングレードしません。'],
  local: ['本機獨立離線模式（隨時可透過 .acpack 素材包擴充新效果）。', 'Standalone local build (expandable anytime via .acpack packs).', '로컬 독립 실행 모드(.acpack 팩으로 언제든 효과 확장 가능).', 'ローカル独立モード（.acpack パックでいつでも効果を追加可能）。'],
  unavailable: ['目前處於離線狀態或暫未連上 GitHub，本機剪輯與匯出不受影響。', 'Offline or GitHub unreachable right now; local editing and export work normally.', '현재 오프라인 상태이거나 GitHub에 연결되지 않았습니다. 로컬 편집·내보내기는 정상 작동합니다.', 'オフラインまたは GitHub 未接続ですが、ローカル編集と書き出しは通常通り動作します。'],
  conflict: ['兩個來源的同版檔案不一致，已暫停提供更新。', 'Release checksum mismatch; update paused.', '릴리스 파일 불일치로 업데이트가 일시 중지되었습니다.', '整合性不一致のため更新を一時停止しました。'],
};

function PortField() {
  const [now, setNow] = useState(0), [value, setValue] = useState(''), [note, setNote] = useState(''), l = uiLang();
  useEffect(() => { fetch('/api/connect-info').then((r) => r.json()).then((d) => { if (d.edition !== 'owner') { setNow(d.port); setValue(String(d.port)); } }).catch(() => {}); }, []);
  if (!now) return null;
  const save = async () => {
    const r = await fetch('/api/studio-port', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ port: value }) }).catch(() => null), d = await r?.json().catch(() => null);
    setNote(d?.ok ? say(l, `已記住。下次開啟會用 http://127.0.0.1:${d.port}`, `Saved. Next time it opens at http://127.0.0.1:${d.port}`, `저장했습니다. 다음부터 http://127.0.0.1:${d.port} 에서 열립니다.`, `保存しました。次回から http://127.0.0.1:${d.port} で開きます。`)
      : d?.error === 'busy' ? say(l, '這個連接埠已被其他程式使用。', 'Another program is using this port.', '다른 프로그램이 사용 중인 포트입니다.', 'このポートは他のソフトが使用中です。')
        : say(l, '請輸入 10000 至 59999。', 'Enter a number from 10000 to 59999.', '10000~59999 사이의 숫자를 입력하세요.', '10000〜59999 の数字を入力してください。'));
  };
  return (
    <div className="ac-row gap8" data-port-field>
      <label className="ac-field"><span>{say(l, '連接埠', 'Port', '포트', 'ポート')}</span><input className="ac-text-input" type="number" min={10000} max={59999} value={value} onChange={(e) => { setValue(e.target.value); setNote(''); }} /></label>
      <button type="button" className="ac-secondary-btn sm" disabled={!value} onClick={() => void save()}>{say(l, '儲存', 'Save', '저장', '保存')}</button>
      <span role="status" className="ac-muted">{note}</span>
    </div>
  );
}

export function UpdateNotice({ onOpenModal = null, modalOnly = false, externalOpen = false, onExternalClose = null, buttonOnly = false, freshOnly = false, currentVersion = pkg?.version || '' }) {
  const [state, set] = useState(() => (currentVersion ? { current: currentVersion } : {}));
  const [innerOpen, setInnerOpen] = useState(false);
  const open = modalOnly ? externalOpen : innerOpen;
  const show = (v) => {
    if (modalOnly) { if (!v) onExternalClose?.(); }
    else setInnerOpen(v);
  };
  const [tab, setTab] = useState('update');
  const [doctor, setDoctor] = useState(null);
  const [licenses, setLicenses] = useState(null);
  const [message, setMessage] = useState('');
  const box = useRef(null);
  const ask = useRef(null);

  useEffect(() => {
    let alive = true;
    let working = false;
    const check = async (force) => {
      if (working || document.hidden) return;
      working = true;
      try {
        const r = await fetch(force === true ? '/api/update?force=1' : '/api/update', { cache: 'no-store' });
        if (!r.ok) throw Error();
        const s = await r.json();
        if (alive) set(s);
      } catch {
        if (alive) set((v) => ({ current: v.current || currentVersion, status: 'unavailable' }));
      } finally {
        working = false;
      }
    };
    ask.current = check;
    check();
    const t = setInterval(check, 30000);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      alive = false;
      clearInterval(t);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  const loadDoctor = async () => {
    try {
      const r = await fetch('/api/doctor', { cache: 'no-store' });
      if (r.ok) setDoctor(await r.json());
    } catch {}
  };

  const loadLicenses = async () => {
    try {
      const r = await fetch('/api/licenses', { cache: 'no-store' });
      if (r.ok) setLicenses(await r.json());
    } catch {}
  };

  useEffect(() => {
    if (!open) return;
    if (tab === 'doctor' && !doctor) void loadDoctor();
    if (tab === 'licenses' && !licenses) void loadLicenses();
  }, [open, tab]);

  const l = uiLang();
  const fresh = state.status === 'newer';
  const updNudge = useNudge(fresh);
  const btnText = fresh
    ? say(l, `有新版 ${state.latest}`, `Update ${state.latest}`, `새 버전 ${state.latest}`, `新バージョン ${state.latest}`)
    : `${say(l, '版本', 'v', '버전 ', 'v')}${state.current ? ` ${state.current}` : ''}`;

  const statusText = state.status === 'newer'
    ? T(`可以更新至 ${state.latest}。`)
    : (STATUS_MSG[state.status] ? say(l, ...STATUS_MSG[state.status]) : say(l, '正在核對發行版本…', 'Checking release version…', '릴리스 버전 확인 중…', 'リリースバージョンを確認中…'));

  const prompt = state.prompts?.[l] || state.prompt || '';
  if (freshOnly && !fresh) return null;

  return (
    <>
      {!modalOnly && (
        <button
          className={'ac-secondary-btn sm ac-update' + (fresh ? ' available' : '') + (updNudge ? ' ' + updNudge : '')}
          type="button"
          title={T('查看工具版本與更新')}
          onClick={() => {
            setMessage('');
            if (buttonOnly && onOpenModal) { onOpenModal(); return; }
            onOpenModal?.();
            show(true);
            ask.current?.();
          }}
        >
          {btnText}
        </button>
      )}
      {!buttonOnly && open && (
        <ModalDialog title={T('工具版本與更新')} wide close={() => show(false)}>
          <div className="ac-modal-tabs" role="tablist">
            {[
              ['update', T('版本更新')],
              ['doctor', T('系統環境健檢')],
              ['licenses', T('授權清單')],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={`ac-tab-btn sm ${tab === id ? 'active' : ''}`}
                onClick={() => {
                  setMessage('');
                  setTab(id);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'update' && (
            <div className="ac-sys-panel">
              <p>{T(`目前使用：${state.current || say(l, '檢查中', 'Checking…', '확인 중…', '確認中…')}`)}</p>
              <p role="status">{statusText}</p>
              {fresh && <p className="ac-muted">
                {say(
                  l,
                  '匯出完成後，把下面這句貼給你的 AI 就會更新。工程和素材不會改動。',
                  'When exports are finished, paste this sentence to your AI to update. Projects and media stay as they are.',
                  '내보내기가 끝나면 아래 문장을 AI에 붙여 넣어 업데이트하세요. 프로젝트와 미디어는 그대로예요.',
                  '書き出しが終わったら、下の文を AI に貼ると更新できます。プロジェクトと素材はそのままです。',
                )}
              </p>}
              {fresh && (
                <>
                  <textarea ref={box} className="ac-prompt-text" readOnly aria-label={say(l, '安全更新提示詞', 'Update prompt', '업데이트 프롬프트', '更新プロンプト')} value={prompt} />
                  <button
                    type="button"
                    className="ac-primary-btn sm"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(prompt);
                        setMessage(T('已複製更新提示詞'));
                      } catch {
                        box.current?.focus();
                        box.current?.select();
                        setMessage(say(l, '已選取，請按 ⌘C 或 Ctrl+C', 'Selected; press Cmd/Ctrl+C', '선택됨. Cmd/Ctrl+C로 복사', '選択済み。Cmd/Ctrl+Cでコピー'));
                      }
                    }}
                  >
                    {T('複製更新提示詞')}
                  </button>
                </>
              )}
              <div className="ac-row gap8">
                <button type="button" className="ac-secondary-btn sm" onClick={() => ask.current?.(true)}>
                  {T('再檢查')}
                </button>
                <span role="status" className="ac-muted">{message}</span>
              </div>
            </div>
          )}

          {tab === 'doctor' && (
            <div className="ac-sys-panel">
              {!doctor ? (
                <p className="ac-muted">{T('正在檢查本機環境…')}</p>
              ) : (
                <>
                  <p className={doctor.healthy ? 'ac-health-ok' : 'ac-health-warn'}>
                    {doctor.healthy ? T('系統依賴正常') : T('缺少部分媒體依賴（可能無法轉檔匯出）')} · {doctor.platform}/{doctor.arch}
                  </p>
                  <div className="ac-doctor-list">
                    {(doctor.checks || []).map((c) => (
                      <div key={c.id} className={`ac-doctor-row ${c.ok ? 'ok' : 'warn'}`}>
                        <div className="ac-doctor-main">
                          <strong>{c.label}</strong>
                          <span className="ac-muted">{c.detail}</span>
                        </div>
                        <div className="ac-doctor-right">
                          <span className={`ac-kc-badge ${c.ok ? 'is-ok' : 'is-warn'}`}>
                            {c.ok ? 'OK' : 'MISSING'}
                          </span>
                          {c.fixCmd && (
                            <button
                              type="button"
                              className="ac-secondary-btn xs"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(c.fixCmd);
                                  setMessage(T('已複製修復指令'));
                                } catch {}
                              }}
                            >
                              {T('複製修復指令')}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <PortField />
                  <div className="ac-row gap8">
                    <button type="button" className="ac-secondary-btn sm" onClick={() => void loadDoctor()}>
                      {T('立即重新檢測')}
                    </button>
                    <span role="status" className="ac-muted">{message}</span>
                  </div>
                </>
              )}
            </div>
          )}

          {tab === 'licenses' && (
            <div className="ac-sys-panel">
              {!licenses ? (
                <p className="ac-muted">{T('正在載入授權紀錄…')}</p>
              ) : (
                <div className="ac-license-list">
                  <p className="ac-muted">
                    Fonts: {licenses.counts?.woff2Fonts || 0} WOFF2 + {licenses.counts?.ttfFonts || 0} TTF ·
                    SFX: {licenses.counts?.sfxKitCount || 0} + {licenses.counts?.bundledAudio || 0} ·
                    Packages: {licenses.counts?.packages || 0}
                  </p>
                  <div className="ac-license-group">
                    <strong>{say(l, '音訊與音效授權', 'Audio & SFX', '오디오·효과음', '音声・効果音')}</strong>
                    {(licenses.audio || []).map((a) => (
                      <div key={a.name} className="ac-license-row">
                        <span>{a.name}</span>
                        <span className="ac-muted">{a.license}</span>
                      </div>
                    ))}
                  </div>
                  <div className="ac-license-group">
                    <strong>{say(l, '字體授權', 'Fonts', '폰트', 'フォント')}</strong>
                    {(licenses.fonts || []).map((f) => (
                      <div key={f.name} className="ac-license-row">
                        <span>{f.name}</span>
                        <span className="ac-muted">{f.license}</span>
                      </div>
                    ))}
                  </div>
                  <div className="ac-license-group">
                    <strong>{say(l, '執行環境套件', 'Runtime Packages', '런타임 패키지', 'ランタイムパッケージ')}</strong>
                    {(licenses.packages || []).map((p) => (
                      <div key={p.name} className="ac-license-row">
                        <span>{p.name} ({p.version})</span>
                        <span className="ac-muted">{p.license}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </ModalDialog>
      )}
    </>
  );
}
