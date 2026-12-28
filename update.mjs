#!/usr/bin/env node
// 更新 Alter Cut Studio：npm run update
// 只換程式。studio/local-data（工程、媒體、素材包、設定）完全唔掂；中途失敗就還原返舊版。
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_PORT, savedPort } from './studio/src/studio-port.mjs';
import { compare, installId, publicRepo, updateState, version } from './studio/src/update-channel.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), STUDIO = path.join(HERE, 'studio'), DATA = process.env.ALTER_DATA_DIR || path.join(STUDIO, 'local-data');
const PORT = Number(process.env.ALTER_PORT) || savedPort() || DEFAULT_PORT, URL_ = `http://127.0.0.1:${PORT}`, WORK = path.join(HERE, '.update-tmp');
const say = (zh, en) => console.log(`${zh}\n${en}`);
const stop = (zh, en) => { console.error(`${zh}\n${en}`); process.exit(1); };
const git = (...a) => execFileSync('git', ['-C', HERE, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const lock = () => createHash('sha256').update(readFileSync(path.join(STUDIO, 'package-lock.json'))).digest('hex');
const installed = () => JSON.parse(readFileSync(path.join(STUDIO, 'package.json'), 'utf8')).version;
const count = async () => (existsSync(DATA) ? (await fs.readdir(DATA, { recursive: true })).length : 0);
const editor = () => fetch(`${URL_}/api/identity`, { signal: AbortSignal.timeout(1500) }).then((r) => r.json()).then((j) => (j?.app === 'alter.cut/1' ? j : null)).catch(() => null);
const mine = installId;

const found = await updateState({ force: true });
if (!found.latest) stop('而家連唔到 GitHub，未有更新任何嘢。請稍後再試。', 'GitHub could not be reached. Nothing was changed; please try again later.');
if (compare(found.latest, version) <= 0) { say(`已經係最新版本 ${version}。`, `Already up to date (${version}).`); process.exit(0); }

// 同一個連接埠上面係另一份 Alter Cut，就唔關呢份事
const seen = await editor(), live = seen?.install && seen.install !== mine ? null : seen;
if (live && (live.rendering || live.ingesting)) stop('剪輯器仲匯出緊或者匯入緊影片，等佢完成再更新。', 'The editor is still exporting or importing. Update again when it has finished.');
if (live && !live.install) stop(`${URL_} 而家開住舊版 Alter Cut。請先關閉佢，再執行 npm run update。`, `An older Alter Cut is running at ${URL_}. Close it, then run npm run update again.`);
if (live) {
  process.kill(live.pid);
  for (let i = 0; i < 40 && await editor(); i++) await new Promise((r) => setTimeout(r, 250));
  if (await editor()) stop('關唔到剪輯器，未有更新。', 'The editor could not be closed. Nothing was changed.');
}

const before = { files: await count(), lock: lock() };
say(`由 ${version} 更新至 ${found.latest}。你嘅工程同素材唔會改動。`, `Updating ${version} to ${found.latest}. Your projects and media are not touched.`);
let undo = async () => {};
await fs.rm(WORK, { recursive: true, force: true });
try {
  if (existsSync(path.join(HERE, '.git'))) {
    const edited = git('status', '--porcelain', '--untracked-files=no');
    if (edited) throw new Error(`呢啲程式檔俾人改過，為免冚走，未有更新 / These program files were edited, so nothing was changed:\n${edited}`);
    const REF = 'refs/remotes/origin/main', attempt = (...a) => { try { return git(...a) || true; } catch { return ''; } }, inside = (a, b) => attempt('merge-base', '--is-ancestor', a, b);
    const old = git('rev-parse', 'HEAD'), known = attempt('rev-parse', '--verify', '--quiet', REF), untouched = known && inside(old, known);
    undo = async () => { git('reset', '--hard', '--quiet', old); if (known) git('update-ref', REF, known); };
    git('fetch', '--quiet', 'origin', 'main');
    // 公開紀錄重新整理過都更新到；但用戶自己有提交就唔會冚走
    if (untouched && !inside(old, 'FETCH_HEAD')) git('reset', '--hard', '--quiet', 'FETCH_HEAD'); else git('merge', '--ff-only', '--quiet', 'FETCH_HEAD');
  } else {
    // 用 ZIP 安裝：下載同一份公開版，逐項換入；舊檔先搬去暫存夾，失敗就搬返
    await fs.mkdir(path.join(WORK, 'new'), { recursive: true });
    const r = await fetch(`https://codeload.github.com/${publicRepo()}/tar.gz/refs/heads/main`, { signal: AbortSignal.timeout(600000) });
    if (!r.ok) throw new Error(`下載失敗 / Download failed (${r.status})`);
    await fs.writeFile(path.join(WORK, 'new.tgz'), Buffer.from(await r.arrayBuffer()));
    execFileSync('tar', ['-xzf', 'new.tgz', '-C', 'new', '--strip-components=1'], { cwd: WORK, stdio: 'ignore' });
    const fresh = JSON.parse(await fs.readFile(path.join(WORK, 'new/studio/package.json'), 'utf8'));
    if (fresh.name !== 'alter-cut-studio' || compare(fresh.version, version) <= 0) throw new Error('下載返嚟嘅檔案唔啱 / The download is not a newer Alter Cut');
    const moved = [];
    undo = async () => { for (const [to, bak] of moved.reverse()) { await fs.rm(to, { recursive: true, force: true }); if (bak) await fs.rename(bak, to); } };
    const swap = async (rel) => {
      const to = path.join(HERE, rel), bak = path.join(WORK, 'old', rel); await fs.mkdir(path.dirname(bak), { recursive: true });
      const had = existsSync(to); if (had) await fs.rename(to, bak);
      moved.push([to, had ? bak : '']); await fs.rename(path.join(WORK, 'new', rel), to);
    };
    for (const n of await fs.readdir(path.join(WORK, 'new'))) if (n !== 'studio') await swap(n);
    for (const n of await fs.readdir(path.join(WORK, 'new/studio'))) if (!['local-data', 'node_modules', 'studio-port'].includes(n)) await swap(path.join('studio', n));
  }
  execFileSync(process.execPath, ['setup.mjs'], { cwd: HERE, stdio: 'inherit' });
  if (installed() !== found.latest) throw new Error(`版本唔啱 / Unexpected version ${installed()}`);
} catch (e) {
  await undo();
  if (lock() !== before.lock || !existsSync(path.join(STUDIO, 'node_modules'))) execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: STUDIO, stdio: 'inherit', shell: process.platform === 'win32' });
  await fs.rm(WORK, { recursive: true, force: true });
  stop(`更新未完成，已經還原做 ${installed()}。\n${e.message}`, `The update did not finish. Restored ${installed()}.`);
}
await fs.rm(WORK, { recursive: true, force: true });
if (await count() < before.files) stop('程式已更新，但資料夾入面嘅檔案少咗，請唔好再改動並檢查 studio/local-data。', 'Updated, but some files in studio/local-data are missing. Please check that folder before editing.');
say(`更新完成：${version} → ${installed()}。工程同素材原封不動。`, `Updated ${version} to ${installed()}. Projects and media are unchanged.`);
if (live) { spawn(process.execPath, ['start.mjs'], { cwd: HERE, detached: true, stdio: 'ignore' }).unref(); say('剪輯器正在重新開啟。', 'The editor is reopening.'); }
else say('執行 npm start 就可以打開。', 'Run npm start to open it.');
