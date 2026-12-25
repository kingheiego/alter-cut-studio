// 執行時期版本與預設路徑解析。正式正本為 owner；student/public 建置時會重寫 EDITION 為 'student'。
import os from 'node:os';
import path from 'node:path';

export const EDITION = 'free';
export const isOwnerEdition = () => EDITION === 'owner';

export function defaultUpdateChannel() {
  if (!isOwnerEdition()) return { repo: '', feed: '' };
  return {
    repo: process.env.ALTER_UPDATE_REPO || '',
    feed: process.env.ALTER_UPDATE_FEED || '',
  };
}

export function defaultOptionalMediaRoot(envVar, subDir) {
  const explicit = process.env[envVar];
  if (explicit) return explicit;
  if (!isOwnerEdition()) return path.join(os.homedir(), '.altercut', 'optional-media', subDir);
  return path.join(os.homedir(), '.altercut', 'optional-media', subDir);
}
