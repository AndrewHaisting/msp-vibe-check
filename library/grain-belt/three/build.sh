#!/bin/sh
set -eu
cd "$(dirname "$0")"
test "$(node -p process.versions.node)" = "24.21.0"
if [ ! -d node_modules/@napi-rs/canvas ] || [ ! -d node_modules/sharp ] || [ ! -d node_modules/clipper-lib ]; then
  npm ci --no-audit --no-fund
fi
node source/main.mjs
