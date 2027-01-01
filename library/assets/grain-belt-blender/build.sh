#!/bin/sh
set -eu
base=$(CDPATH='' cd "$(dirname "$0")" && pwd)
blender=/Applications/Blender.app/Contents/MacOS/Blender
python=/Applications/Blender.app/Contents/Resources/5.3/python/bin/python3.13
if ! test -e "$base/.deps/.ready" || test "$base/source/requirements.txt" -nt "$base/.deps/.ready"; then
  uv pip install --no-deps --only-binary :all: --python "$python" --target "$base/.deps" -r "$base/source/requirements.txt"
  touch "$base/.deps/.ready"
fi
mkdir -p "$base/.work" "$base/output"
exec "$blender" --background --factory-startup --disable-autoexec --python-exit-code 1 --python "$base/source/build.py"
