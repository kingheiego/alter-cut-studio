// 揀部機用得嘅人像分離工具：Apple 晶片 Mac 用系統內置嗰個（快），其他全部用隨程式附上嘅模型。
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apple = path.join(root, 'bin', 'alter-vision-mask'), shared = path.join(root, 'bin', 'person-mask.mjs'), model = path.join(root, 'engine', 'cutout', 'model.onnx');
export function maskTools() {
  const own = process.env.ALTER_MASK_TOOL, list = [];
  if (own && fs.existsSync(own)) list.push({ name: 'custom', cmd: own, args: [] });
  if (process.platform === 'darwin' && process.arch === 'arm64' && fs.existsSync(apple)) list.push({ name: 'apple-vision', cmd: apple, args: [] });
  if (fs.existsSync(shared) && fs.existsSync(model)) list.push({ name: 'built-in', cmd: process.execPath, args: [shared] });
  return list;
}
export async function maskPeople(frames, masks, timeout = 3600000, signal = undefined) {
  const tools = maskTools(); if (!tools.length) throw Error('mask');
  let last;
  for (const t of tools) try { await run(t.cmd, [...t.args, frames, masks], { timeout, maxBuffer: 4000000, ...(signal ? { signal, killSignal: 'SIGKILL' } : {}) }); return t.name; } catch (e) { last = e; if (e.code === 3 || signal?.aborted) break; fs.rmSync(masks, { recursive: true, force: true }); }
  throw /^spawn/.test(last?.syscall || '') ? Error('mask') : last;
}
