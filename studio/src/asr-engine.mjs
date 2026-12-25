import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';

const execFile = promisify(execFileCb);

const MODEL_REPOS = {
  'large-v3-turbo': ['models--mobiuslabsgmbh--faster-whisper-large-v3-turbo', 'models--Systran--faster-whisper-large-v3'],
  small: ['models--Systran--faster-whisper-small'],
  tiny: ['models--Systran--faster-whisper-tiny'],
};

export function resolveAsrDir(stateDir) {
  if (process.env.ALTER_ASR_DIR) return path.resolve(process.env.ALTER_ASR_DIR);
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'Alter Cut', 'asr-runtime');
  }
  return path.join(stateDir || path.join(os.tmpdir(), 'alter-cut-asr'), 'asr-runtime');
}

function findUvBinary() {
  const candidates = [
    process.env.ALTER_UV_BIN,
    path.join(os.homedir(), '.local', 'bin', 'uv'),
    '/opt/homebrew/bin/uv',
    '/usr/local/bin/uv',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || '';
}

function findBasePython() {
  const candidates = [
    '/opt/homebrew/bin/python3',
    '/usr/local/bin/python3',
    '/usr/bin/python3',
    'python3',
  ];
  return candidates.find((p) => p === 'python3' || fs.existsSync(p)) || 'python3';
}

export function findCachedModelSnapshot(modelName = 'large-v3-turbo', asrDir = '') {
  const roots = [
    asrDir ? path.join(asrDir, 'models') : '',
    path.join(os.homedir(), '.cache', 'huggingface', 'hub'),
  ].filter((d) => d && fs.existsSync(d));

  const tryNames = [modelName, 'large-v3-turbo', 'small', 'tiny'];
  for (const name of tryNames) {
    const repoDirs = MODEL_REPOS[name] || [];
    for (const rootDir of roots) {
      for (const rd of repoDirs) {
        const snapDir = path.join(rootDir, rd, 'snapshots');
        if (!fs.existsSync(snapDir)) continue;
        try {
          const entries = fs.readdirSync(snapDir);
          for (const e of entries) {
            const cand = path.join(snapDir, e);
            if (fs.existsSync(path.join(cand, 'model.bin')) && fs.existsSync(path.join(cand, 'config.json'))) {
              return { model: name, path: cand };
            }
          }
        } catch {}
      }
    }
  }
  return null;
}

export async function getAsrStatus(stateDir, preferredModel = 'large-v3-turbo') {
  const asrDir = resolveAsrDir(stateDir);
  const customPy = process.env.ALTER_ASR_PYTHON || '';
  const venvPy = path.join(asrDir, 'venv', 'bin', 'python3');
  const pythonBin = customPy && fs.existsSync(customPy) ? customPy : (fs.existsSync(venvPy) ? venvPy : '');

  let packageInstalled = false;
  let version = '';
  if (pythonBin) {
    try {
      const { stdout } = await execFile(
        pythonBin,
        ['-c', 'import faster_whisper; print(getattr(faster_whisper, "__version__", "ok"))'],
        { timeout: 12000 }
      );
      packageInstalled = true;
      version = stdout.trim();
    } catch {
      packageInstalled = false;
    }
  }

  const cachedModels = [];
  for (const m of ['large-v3-turbo', 'small', 'tiny']) {
    const found = findCachedModelSnapshot(m, asrDir);
    if (found && found.model === m) cachedModels.push(found);
  }
  const activeModel = findCachedModelSnapshot(preferredModel, asrDir);

  return {
    ready: Boolean(packageInstalled && activeModel),
    packageInstalled,
    version,
    pythonBin: packageInstalled ? pythonBin : '',
    asrDir,
    uvAvailable: Boolean(findUvBinary()),
    activeModel: activeModel?.model || '',
    activeModelPath: activeModel?.path || '',
    cachedModels: cachedModels.map((c) => ({ model: c.model, path: c.path })),
    message: packageInstalled && activeModel
      ? `本機離線對白辨識已就緒（faster-whisper ${version} · ${activeModel.model}）`
      : cachedModels.length
        ? `偵測到本機已有 ${cachedModels.map((c) => c.model).join(' / ')} 模型快取，可一鍵建立隔離環境立即啟用`
        : '尚未準備本機對白辨識環境（faster-whisper），可一鍵自動安裝並下載離線語音模型',
  };
}

export async function setupAsrRuntime({ stateDir, model = 'large-v3-turbo', onStep }) {
  const asrDir = resolveAsrDir(stateDir);
  const venvDir = path.join(asrDir, 'venv');
  const venvPy = path.join(venvDir, 'bin', 'python3');
  await fsp.mkdir(asrDir, { recursive: true });

  onStep?.(1, 3, '正在檢查隔離 Python 環境並安裝 faster-whisper…');
  const uv = findUvBinary();
  if (!fs.existsSync(venvPy)) {
    if (uv) {
      await execFile(uv, ['venv', venvDir, '--python', '3.12'], { timeout: 120000 }).catch(async () => {
        await execFile(uv, ['venv', venvDir], { timeout: 120000 });
      });
    } else {
      await execFile(findBasePython(), ['-m', 'venv', venvDir], { timeout: 120000 });
    }
  }

  let hasPkg = false;
  try {
    await execFile(venvPy, ['-c', 'import faster_whisper'], { timeout: 10000 });
    hasPkg = true;
  } catch {}

  if (!hasPkg) {
    if (uv) {
      await execFile(uv, ['pip', 'install', '--python', venvPy, 'faster-whisper'], { timeout: 300000, maxBuffer: 8 * 1024 * 1024 });
    } else {
      await execFile(venvPy, ['-m', 'pip', 'install', '--upgrade', 'pip', 'faster-whisper'], { timeout: 300000, maxBuffer: 8 * 1024 * 1024 });
    }
  }

  onStep?.(2, 3, `正在核對及載入離線語音模型（${model}）…`);
  let snap = findCachedModelSnapshot(model, asrDir);
  if (!snap) {
    const repoId = model === 'small'
      ? 'Systran/faster-whisper-small'
      : model === 'tiny'
        ? 'Systran/faster-whisper-tiny'
        : 'mobiuslabsgmbh/faster-whisper-large-v3-turbo';
    const dlDir = path.join(asrDir, 'models', `models--${repoId.replace('/', '--')}`, 'snapshots', 'local');
    await fsp.mkdir(dlDir, { recursive: true });
    await execFile(
      venvPy,
      ['-c', 'import sys; from faster_whisper import WhisperModel; WhisperModel(sys.argv[1], device="cpu", compute_type="int8", download_root=sys.argv[2])', repoId, path.join(asrDir, 'models')],
      { timeout: 600000, maxBuffer: 8 * 1024 * 1024 }
    );
    snap = findCachedModelSnapshot(model, asrDir);
  }

  // Real load smoke check
  if (snap?.path) {
    await execFile(
      venvPy,
      ['-c', 'import sys; from faster_whisper import WhisperModel; m = WhisperModel(sys.argv[1], device="cpu", compute_type="int8", local_files_only=True); print("LOAD_OK")', snap.path],
      { timeout: 90000 }
    );
  }

  onStep?.(3, 3, `本機離線對白模型（${snap?.model || model}）已準備好！`);
  return getAsrStatus(stateDir, model);
}
