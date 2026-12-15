#!/bin/zsh -l
set -e
cd "${0:A:h}"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ ! -d node_modules/esbuild || ! -d node_modules/three ]]; then
  npm ci
fi
exec node viewer/server.mjs
