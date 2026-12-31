#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p output
blender --background --factory-startup --python-exit-code 1 --python source/build.py -- blend
node source/pack.mjs output/raw.glb output/master.glb
