#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
PORT="${ALTER_PORT:-48173}"
DO_OPEN=1
DO_GLOBAL=1
DO_START=1

while [[ $# -gt 0 ]]; do
  case "$1" in
    --port) PORT="${2:-48173}"; shift 2 ;;
    --no-open) DO_OPEN=0; shift ;;
    --no-global) DO_GLOBAL=0; shift ;;
    --no-start) DO_START=0; shift ;;
    *) echo "Unknown flag: $1" >&2; exit 1 ;;
  esac
done

echo "==> Checking prerequisites (Node.js, ffmpeg, ffprobe)..."
for tool in node npm ffmpeg ffprobe; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "Missing required tool: $tool" >&2
    if [[ "$(uname -s)" == "Darwin" ]]; then
      echo "Install on macOS via Homebrew: brew install node ffmpeg" >&2
    fi
    exit 1
  fi
done

NODE_MAJOR="$(node -p "Number(process.versions.node.split('.')[0])")"
if [[ "$NODE_MAJOR" -lt 18 ]]; then
  echo "Node.js >= 18 is required (found v$(node -v))." >&2
  exit 1
fi

cd "$ROOT"

echo "==> Installing dependencies & building Alter Cut v5 Studio..."
npm install --no-audit --no-fund
npm run build

if [[ "$(uname -s)" == "Darwin" && ! -x "$ROOT/bin/alter-vision-mask" && -f "$ROOT/bin/alter-vision-mask.swift" ]]; then
  if command -v swiftc >/dev/null 2>&1; then
    echo "==> Compiling macOS Vision person cutout helper..."
    swiftc -O "$ROOT/bin/alter-vision-mask.swift" -o "$ROOT/bin/alter-vision-mask"
    chmod +x "$ROOT/bin/alter-vision-mask"
  fi
fi

chmod +x "$ROOT/bin/altercut.mjs" "$ROOT/install.sh"

if [[ "$DO_GLOBAL" -eq 1 ]]; then
  mkdir -p "$HOME/.local/bin"
  ln -sf "$ROOT/bin/altercut.mjs" "$HOME/.local/bin/altercut"
  echo "==> Linked CLI: $HOME/.local/bin/altercut"

  node "$ROOT/bin/altercut.mjs" skills install
  echo "==> 技能已安裝。請在目前使用的本機工具叫用 altercut 登記剪片 Project。"
  echo "    宿主登記完成後，下次直接從 Project 清單進入；只安裝 CLI 不會建立宿主 Project。"
fi

if [[ "$DO_START" -eq 1 ]]; then
  echo "==> Starting Alter Cut Studio on http://127.0.0.1:$PORT ..."
  node "$ROOT/bin/altercut.mjs" preview --port "$PORT" --background
  if command -v curl >/dev/null 2>&1; then
    curl -fsS "http://127.0.0.1:$PORT/api/status" >/dev/null
  fi
  echo "==> Alter Cut Studio is live: http://127.0.0.1:$PORT"
  if [[ "$DO_OPEN" -eq 1 ]]; then
    if [[ "$(uname -s)" == "Darwin" ]]; then
      open "http://127.0.0.1:$PORT"
    elif command -v xdg-open >/dev/null 2>&1; then
      xdg-open "http://127.0.0.1:$PORT" >/dev/null 2>&1 || true
    fi
  fi
fi

echo "==> Done! Try: node bin/altercut.mjs doctor --port $PORT --json"
