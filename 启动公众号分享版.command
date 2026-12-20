#!/bin/zsh
set -e
cd "${0:a:h}"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  echo '请使用 Node.js 22.13 或更新版本。'
  exit 1
fi
[[ -d node_modules ]] || npm ci
[[ -f dist/index.html ]] || npm run build
echo '这台电脑上的体验地址仅用于本机。接入公众号请看「docs/sharing.md」。'
node scripts/share-server.mjs
