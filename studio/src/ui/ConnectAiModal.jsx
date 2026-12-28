import React, { useEffect, useState } from 'react';
import { ModalDialog } from './Modals.jsx';
import { Icons } from './icons.jsx';
import { say } from './CardTools.jsx';

const CLIENTS = [
  { id: 'codex', name: 'Codex', file: '~/.codex/config.toml', fmt: 'toml' },
  { id: 'claude-code', name: 'Claude Code', file: 'Terminal', fmt: 'cli' },
  { id: 'antigravity', name: 'Antigravity', file: 'mcp_config.json', fmt: 'json' },
  { id: 'cursor', name: 'Cursor', file: '~/.cursor/mcp.json', fmt: 'json' },
  { id: 'claude-desktop', name: 'Claude Desktop', file: 'claude_desktop_config.json', fmt: 'json' },
];

export function ConnectAiModal({ lang = 0, close, onNotice }) {
  const [info, setInfo] = useState(null);
  const [tab, setTab] = useState('codex');
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    fetch('/api/connect-info').then((r) => r.json()).then(setInfo).catch(() => setInfo(null));
  }, []);

  const L = (...a) => say(lang, ...a);
  const copy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((k) => (k === key ? '' : k)), 1600);
      onNotice?.(L('已複製', 'Copied', '복사됨', 'コピーしました'));
    } catch {
      onNotice?.(L('複製失敗，請手動選取', 'Copy failed', '복사 실패', 'コピー失敗'));
    }
  };

  if (!info) {
    return (
      <ModalDialog title={L('連接 AI 工具', 'Connect AI', 'AI 연결', 'AI 接続')} close={close}>
        <p>{L('載入中…', 'Loading…', '로딩 중…', '読み込み中…')}</p>
      </ModalDialog>
    );
  }

  // 公開版唔寫死連接埠：AI 連接會自己讀返安裝資料夾記住嗰個
  const fixed = info.edition === 'owner', env = fixed ? { ALTER_PORT: String(info.port) } : undefined;
  const json = JSON.stringify({ mcpServers: { altercut: { command: 'node', args: [info.mcp], env } } }, null, 2);
  const snippet = {
    cli: `claude mcp add altercut ${fixed ? `-e ALTER_PORT=${info.port} ` : ''}-- node "${info.mcp}"`,
    toml: `[mcp_servers.altercut]\ncommand = "node"\nargs = ["${info.mcp}"]${fixed ? `\nenv = { ALTER_PORT = "${info.port}" }` : ''}`,
    json,
  };
  const skillUrl = `http://127.0.0.1:${info.port}/mcp/install/SKILL.md`;
  const oneSentencePrompt = say(
    lang,
    `請下載並閱讀 ${skillUrl} ，按步驟自動安裝並接駁 Alter Cut Studio 剪片插件與兩套官方技能，完成後回覆我準備好剪片。`,
    `Download and read ${skillUrl}, then follow it to install and connect the Alter Cut Studio MCP plugin and official skills.`,
    `${skillUrl} 을 다운로드해 읽고 지침대로 Alter Cut Studio MCP 플러그인과 공식 스킬을 설치·연결해 주세요.`,
    `${skillUrl} をダウンロードして読み、手順通りに Alter Cut Studio MCP プラグインと公式スキルをインストール・接続してください。`
  );
  const c = CLIENTS.find((x) => x.id === tab) || CLIENTS[0];
  const code = snippet[c.fmt];

  return (
    <ModalDialog title={L('連接 AI 工具', 'Connect AI', 'AI 연결', 'AI 接続')} close={close} wide>
      <div className="ac-connect is-minimal" data-connect-minimal="1">
        <div className="ac-connect-auto-card">
          <div className="ac-connect-auto-copy">
            <strong>{L('一鍵自動接駁（推薦）', '1-Click Auto Setup', '원클릭 자동 연결', 'ワンクリック自動接続')}</strong>
            <span>{L('複製指令貼入 AI 聊天室，即自動裝好 MCP 與雙技能', 'Paste into your AI chat to install MCP and both skills', 'AI 채팅에 붙여넣으면 MCP와 스킬이 자동 설치됩니다', 'AI チャットに貼るだけで MCP と両スキルを自動設定')}</span>
          </div>
          <button type="button" className="ac-primary-btn" data-copy-auto-ai="1" onClick={() => copy('auto', oneSentencePrompt)}>
            {copiedKey === 'auto' ? <Icons.Check size={14} /> : <Icons.Copy size={14} />}
            <span>{copiedKey === 'auto' ? L('已複製', 'Copied', '복사됨', 'コピー済み') : L('複製安裝指令', 'Copy prompt', '설치 명령 복사', '指示をコピー')}</span>
          </button>
        </div>

        <div className="ac-connect-manual">
          <div className="ac-connect-bar">
            <div className="ac-connect-tabs" role="tablist">
              {CLIENTS.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === x.id}
                  className={tab === x.id ? 'active' : ''}
                  onClick={() => setTab(x.id)}
                >
                  {x.name}
                </button>
              ))}
            </div>
            {tab === 'codex' && (
              <span className="ac-connect-tag" data-codex-tag="1">
                <Icons.Sparkles size={11} />
                <span>{L('支援 OpenAI Sound 自動音效庫', 'OpenAI Sound auto-SFX', 'OpenAI Sound 지원', 'OpenAI Sound 対応')}</span>
              </span>
            )}
          </div>

          <div className="ac-connect-codebox">
            <div className="ac-connect-codehead">
              <code>{c.file}</code>
              <button type="button" className="ac-ghost-btn xs" onClick={() => copy('cfg', code)}>
                {copiedKey === 'cfg' ? <Icons.Check size={12} /> : <Icons.Copy size={12} />}
                <span>{copiedKey === 'cfg' ? L('已複製', 'Copied', '복사됨', 'コピー済み') : L('複製設定', 'Copy', '복사', 'コピー')}</span>
              </button>
            </div>
            <pre><code>{code}</code></pre>
          </div>
        </div>

        <div className="ac-connect-chips" aria-label={L('快速複製路徑', 'Quick copy paths', '경로 빠른 복사', 'パスをコピー')}>
          <button
            type="button"
            className="ac-connect-chip"
            title={info.skill}
            onClick={() => copy('sk1', info.skill)}
          >
            <Icons.Folder size={13} />
            <span>{L('altercut 剪片技能', 'altercut skill', 'altercut 스킬', 'altercut スキル')}</span>
            {copiedKey === 'sk1' ? <Icons.Check size={12} /> : <Icons.Copy size={12} />}
          </button>
          {info.creatorSkill && (
            <button
              type="button"
              className="ac-connect-chip"
              title={info.creatorSkill}
              onClick={() => copy('sk2', info.creatorSkill)}
            >
              <Icons.Folder size={13} />
              <span>{L('alter-creator 解構技能', 'alter-creator skill', 'alter-creator 스킬', 'alter-creator スキル')}</span>
              {copiedKey === 'sk2' ? <Icons.Check size={12} /> : <Icons.Copy size={12} />}
            </button>
          )}
          <button
            type="button"
            className="ac-connect-chip"
            title={`node "${info.cli}" --help`}
            onClick={() => copy('cli', `node "${info.cli}" --help`)}
          >
            <Icons.Terminal size={13} />
            <span>{L('CLI 命令列', 'CLI command', 'CLI 명령줄', 'CLI コマンド')}</span>
            {copiedKey === 'cli' ? <Icons.Check size={12} /> : <Icons.Copy size={12} />}
          </button>
          <a
            href={`http://127.0.0.1:${info.port}/mcp`}
            target="_blank"
            rel="noreferrer"
            className="ac-connect-chip is-link"
          >
            <Icons.Globe size={13} />
            <span>{L('/mcp 網頁指引', '/mcp guide', '/mcp 가이드', '/mcp ガイド')}</span>
          </a>
        </div>

        <p className="ac-connect-foot">v{info.version} · 127.0.0.1:{info.port} · {L('本機直連免金鑰', 'Local · No API keys', '로컬 연결 · 키 불필요', 'ローカル接続・キー不要')}</p>
      </div>
    </ModalDialog>
  );
}
