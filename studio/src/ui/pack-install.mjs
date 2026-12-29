// 素材包安裝流程：拖放、揀檔、素材包頁面同結果視窗共用同一個狀態
import { useSyncExternalStore } from 'react';
import { mofastIds } from '../model.mjs';

const LIMIT = 250 * 1024 * 1024, KEEP = 'alter.packResult';
export const isPackName = (name) => /\.(acpack|zip)$/i.test(name || '');
// 開頁時已經載入嘅版本；其後先裝嘅版本要重新整理先用到
let booted = null;
export const loaded = (p) => (!booted || booted.has(p.key)) && (p.effects || []).every((e) => mofastIds.includes(e.id));

// 拒絕原因：只講發生咩事同下一步做咩（繁中、英、韓、日）
export const REFUSALS = {
  notPack: ['這個檔案不是 Alter Cut 素材包。請選擇購買後下載的 .acpack 或 .zip 檔案。', 'This is not an Alter Cut pack. Choose the .acpack or .zip file you downloaded after buying.', 'Alter Cut 팩이 아닙니다. 구매 후 내려받은 .acpack 또는 .zip 파일을 선택하세요.', 'Alter Cut のパックではありません。購入後にダウンロードした .acpack か .zip を選んでください。'],
  damaged: ['檔案不完整。請重新下載，再加入一次。', 'The file is incomplete. Download it again, then add it.', '파일이 완전하지 않습니다. 다시 내려받은 뒤 추가하세요.', 'ファイルが不完全です。もう一度ダウンロードしてから追加してください。'],
  changed: ['檔案內容有問題，所以沒有加入。請從購買處重新下載。', 'Something is wrong inside this file, so it was not added. Download it again from where you bought it.', '파일 내용에 문제가 있어 추가하지 않았습니다. 구매한 곳에서 다시 내려받으세요.', 'ファイルの中身に問題があるため、追加しませんでした。購入元からもう一度ダウンロードしてください。'],
  tooBig: ['檔案太大。請確認選擇的是素材包檔案（上限 250 MB）。', 'The file is too large. Check that you chose the pack file (limit 250 MB).', '파일이 너무 큽니다. 팩 파일이 맞는지 확인하세요(최대 250 MB).', 'ファイルが大きすぎます。パックのファイルか確認してください（上限 250 MB）。'],
  update: ['目前的剪輯器未能開啟這個素材包。請先更新剪輯器，再試一次。', 'This editor cannot open the pack yet. Update the editor, then try again.', '지금 버전에서는 이 팩을 열 수 없습니다. 편집기를 업데이트한 뒤 다시 시도하세요.', 'このバージョンではパックを開けません。エディターを更新してから、もう一度お試しください。'],
  space: ['儲存空間不足。請清出空間後再試一次。', 'Not enough disk space. Free up some space, then try again.', '저장 공간이 부족합니다. 공간을 확보한 뒤 다시 시도하세요.', '空き容量が足りません。空きを増やしてから、もう一度お試しください。'],
  offline: ['未能連接剪輯器。請確認它仍在運行，再試一次。', 'Could not reach the editor. Check that it is still running, then try again.', '편집기에 연결할 수 없습니다. 실행 중인지 확인한 뒤 다시 시도하세요.', 'エディターに接続できません。起動しているか確認してから、もう一度お試しください。'],
  noPath: ['找不到這個資料夾。請檢查路徑，再試一次。', 'That folder was not found. Check the path, then try again.', '폴더를 찾을 수 없습니다. 경로를 확인한 뒤 다시 시도하세요.', 'フォルダが見つかりません。パスを確認して、もう一度お試しください。'],
  other: ['未能加入素材包。請重新下載，再試一次。', 'The pack could not be added. Download it again and retry.', '팩을 추가하지 못했습니다. 다시 내려받아 시도하세요.', 'パックを追加できませんでした。もう一度ダウンロードしてお試しください。'],
};
export function reasonOf(message) {
  const m = String(message || '');
  if (m === 'offline') return 'offline';
  if (/不是 Alter Cut 素材包|請提供 \.acpack|altercut-pack\.json/.test(m)) return 'notPack';
  if (/找不到這個檔案|ENOENT/.test(m)) return 'noPath';
  if (/損壞|未下載完整|是空的|缺少檔案/.test(m)) return 'damaged';
  if (/簽名無效|曾被改動|不安全路徑|不允許的檔案|檔案不符|校驗/.test(m)) return 'changed';
  if (/太大|超過 250MB/.test(m)) return 'tooBig';
  if (/尚未啟用|不是支援的/.test(m)) return 'update';
  if (/ENOSPC|空間不足/.test(m)) return 'space';
  return 'other';
}
export const refusalText = (message, lang) => REFUSALS[reasonOf(message)][lang] || REFUSALS.other[0];

const readKept = () => { try { return JSON.parse(sessionStorage.getItem(KEEP) || 'null'); } catch { return null; } };
const keep = (v) => { try { v ? sessionStorage.setItem(KEEP, JSON.stringify(v)) : sessionStorage.removeItem(KEEP); } catch {} };
const kept = typeof window === 'undefined' ? null : readKept();
// 重新整理之後直接返去啱啱嘅結果
let state = { phase: kept?.results?.length ? 'done' : 'idle', step: '', file: '', results: kept?.results || [], focus: '', stamp: 0 };
const subs = new Set();
export const getPack = () => state;
export const setPack = (patch) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };
export const usePack = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getPack, getPack);
// 編輯器交入嚟嘅動作：加效果到時間軸、打開素材包頁
export const hooks = { add: null, open: null };
export const closeResult = () => { keep(null); setPack({ phase: 'idle', results: [] }); };
export function showPack(r) {
  keep(null);
  setPack({ phase: 'idle', results: [], focus: r.sounds ? '' : r.key });
  // 淨係聲音嘅包喺音效面板，素材包架唔會列出
  hooks.open?.(r.sounds ? 'audio' : 'extra-packs');
}

export function saveAndReload() {
  keep({ results: state.results });
  document.activeElement?.blur?.();
  setPack({ phase: 'busy', step: 'reload' });
  setTimeout(() => window.dispatchEvent(new Event('alter-save-and-reload')), 700);
  // 仲喺度＝儲存唔到，編輯器冇重新整理
  setTimeout(() => { if (state.step === 'reload') setPack({ step: 'stuck' }); }, 9000);
}

// 讀唔到回 null，唔好當成「一個包都冇」
const list = (url) => fetch(url, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.packs || null).catch(() => null);
export const effectPacks = () => list('/api/effect-packs');
const num = (v) => String(v).split('.').map((n) => Number(n) || 0);
const compare = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
export function statusOf(before, id, version) {
  const old = before.filter((p) => p.id === id);
  if (!old.length) return 'added';
  if (old.some((p) => p.version === version)) return 'same';
  return compare(version, old.at(-1).version) > 0 ? 'updated' : 'older';
}

const send = (file, sent) => new Promise((resolve) => {
  const x = new XMLHttpRequest();
  x.open('POST', '/api/extra-packs/upload');
  x.setRequestHeader('x-file-name', encodeURIComponent(file.name));
  x.upload.onload = sent;
  x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch {} resolve(j.ok ? j : { ok: false, error: j.error || 'failed' }); };
  x.onerror = () => resolve({ ok: false, error: 'offline' });
  x.send(file);
});

// 本頁知道嘅效果包；其他途徑（AI 工具）裝嘅就係唔喺呢度
export const known = new Map();
export const remember = (packs) => { booted = new Set(packs.map((p) => p.key)); packs.forEach((p) => known.set(p.key, p)); };
const resultOf = (j, fx, media) => {
  const at = j.key.lastIndexOf('@'), id = j.key.slice(0, at), version = j.version || j.key.slice(at + 1), effects = j.effects || null;
  return { kind: effects ? 'effects' : 'media', key: j.key, id, version, name: j.name, names: j.names || null, count: j.count, effects, status: statusOf(effects ? fx : media, id, version) };
};
function finish(results) {
  results.forEach((r) => r.kind === 'effects' && known.set(r.key, r));
  setPack({ results, stamp: state.stamp + 1 });
  // 效果包要重新整理一次先用到；同版本而且畫面已經有就唔使
  if (results.some((r) => r.kind === 'effects' && (r.status !== 'same' || !loaded(r)))) saveAndReload();
  else setPack({ phase: 'done' });
}
const installed = () => Promise.all([effectPacks(), list('/api/extra-packs')]).then((all) => all.map((x) => x || []));
async function markSounds(r) {
  if (r.kind !== 'media') return r;
  const p = (await list('/api/extra-packs'))?.find((x) => `${x.id}@${x.version}` === r.key);
  return { ...r, sounds: Boolean(p?.items?.length) && p.items.every((x) => x.kind === 'sound') };
}

// AI 工具裝好效果包之後，畫面自己發現
export async function lookForNew() {
  if (state.phase === 'busy') return false;
  const packs = await effectPacks();
  if (!packs) return false;
  const fresh = packs.filter((p) => !known.has(p.key));
  if (!fresh.length || state.phase === 'busy') return false;
  const before = [...known.values()];
  // 一樣要儲存再重新整理：舊畫面唔識新效果，保存工程時會掉走設定
  finish(fresh.map((p) => ({ kind: 'effects', key: p.key, id: p.id, version: p.version, names: p.names, count: p.effects.length, effects: p.effects, status: statusOf(before, p.id, p.version) })));
  return true;
}

export async function installFolder(folder) {
  if (state.phase === 'busy') return;
  keep(null);
  setPack({ phase: 'busy', step: 'check', file: folder, results: [] });
  const [fx, media] = await installed();
  let j;
  try {
    const r = await fetch('/api/extra-packs/install', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path: folder }) });
    j = await r.json();
  } catch { j = { error: 'offline' }; }
  finish(j.ok ? await Promise.all((j.kind==='collection'?j.parts:[j]).map(part=>markSounds(resultOf(part,fx,media)))) : [{ kind:'error',file:folder,error:j.error }]);
}

export async function removeEffectPack(keyOrId) {
  if (!keyOrId || state.phase === 'busy') return false;
  const r = await fetch('/api/effect-packs/remove', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key: keyOrId }),
  }).then((x) => x.json()).catch(() => ({ ok: false }));
  if (!r?.ok) return false;
  for (const k of r.keys || [keyOrId]) known.delete(k);
  setPack({ stamp: state.stamp + 1 });
  saveAndReload();
  return true;
}

export async function installPacks(files) {
  const queue = Array.from(files || []);
  if (!queue.length || state.phase === 'busy') return;
  keep(null);
  setPack({ phase: 'busy', step: 'send', file: queue[0].name, results: [] });
  const results = [];
  for (const file of queue) {
    setPack({ step: 'send', file: file.name });
    const fail = (error) => results.push({ kind: 'error', file: file.name, error });
    if (!isPackName(file.name)) { fail('不是 Alter Cut 素材包'); continue; }
    if (file.size > LIMIT) { fail('超過 250MB'); continue; }
    if (!file.size) { fail('是空的'); continue; }
    const [fx, media] = await installed();
    const j = await send(file, () => setPack({ step: 'check' }));
    if (!j.ok) { fail(j.error); continue; }
    for(const part of j.kind==='collection'?j.parts:[j])results.push(await markSounds(resultOf(part, fx, media)));
  }
  finish(results);
}
