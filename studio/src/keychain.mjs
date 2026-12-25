import { execFile as execFileCb, spawn } from 'node:child_process';
import { promisify } from 'node:util';

const execFile = promisify(execFileCb);
const SERVICE = 'com.altercut.studio';
const SECURITY_BIN = '/usr/bin/security';

let cachedAvailable = null;

export async function isKeychainAvailable() {
  if (process.platform !== 'darwin') return false;
  if (cachedAvailable !== null) return cachedAvailable;
  try {
    await execFile(SECURITY_BIN, ['default-keychain'], { timeout: 3000 });
    cachedAvailable = true;
  } catch {
    cachedAvailable = false;
  }
  return cachedAvailable;
}

export async function keychainGet(account) {
  if (process.platform !== 'darwin' || !account) return '';
  try {
    const { stdout } = await execFile(
      SECURITY_BIN,
      ['find-generic-password', '-a', account, '-s', SERVICE, '-w'],
      { timeout: 4000 }
    );
    return String(stdout || '').replace(/\r?\n$/, '');
  } catch {
    return '';
  }
}

export async function keychainSet(account, secret) {
  if (process.platform !== 'darwin' || !account || !secret) return false;
  const clean = String(secret).replace(/[\r\n]/g, '');
  if (!clean) return false;
  // Pass via stdin (`security -i`) so the secret does not appear in process argv
  const ok = await new Promise((resolve) => {
    const child = spawn(SECURITY_BIN, ['-i'], { stdio: ['pipe', 'ignore', 'ignore'] });
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch {}
      resolve(false);
    }, 4500);
    child.on('error', () => { clearTimeout(timer); resolve(false); });
    child.on('close', (code) => { clearTimeout(timer); resolve(code === 0); });
    const q = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
    child.stdin.end(`add-generic-password -U -a ${q(account)} -s ${q(SERVICE)} -w ${q(clean)}\n`);
  });
  if (!ok) return false;
  const readBack = await keychainGet(account);
  return readBack === clean;
}

export async function keychainDelete(account) {
  if (process.platform !== 'darwin' || !account) return false;
  try {
    await execFile(SECURITY_BIN, ['delete-generic-password', '-a', account, '-s', SERVICE], { timeout: 4000 });
    return true;
  } catch {
    return false;
  }
}
