set -eu
mkdir -p fixture/out
node fixture/three.mjs
blender -b --factory-startup --python-exit-code 1 -P fixture/blender.py
compiler=../grain-belt/phase-2b/baseline-c3
(cd "$compiler" && shasum -a 256 -c SHA256SUMS)
for tool in three blender; do
  for distance in 10 50 200; do
    node "$compiler/compiler/compile.mjs" "fixture/out/$tool.glb" "$distance" "fixture/out/$tool-$distance.glb"
  done
done
node toolchains/validate.mjs fixture/out/*.glb
