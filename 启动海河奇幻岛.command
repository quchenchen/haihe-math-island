#!/bin/zsh
set -e
cd "${0:a:h}"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  echo '这台电脑还没有可用的 Node.js。请使用 Node.js 22.13 或更新版本。'
  exit 1
fi
[[ -d node_modules ]] || npm ci
[[ -f dist/index.html ]] || npm run build
node scripts/serve.mjs --open
