# Authoring toolchain check

Tested on Apple Silicon with Node 24.21.0, npm 11.19.0, Three.js 0.187.0 and Blender 5.3.1. The worktree root lockfile pins Three.js. This directory's lockfile pins the Khronos glTF validator. Install Blender through Homebrew if missing. Verify the version before use because the cask can change. For an alternate Blender 5.3.1 installation, set `BLENDER` to its executable.

From the worktree root run these commands before starting the viewer.

```sh
npm ci
cd experiments/grain-belt/toolchains
npm ci --ignore-scripts
npm test
```

Each run exports fixtures in a new directory with isolated Blender preferences. Only passing GLBs replace the files under `out/`. A1 produces two rows of square blocks and A2 produces round disks in the same positions. Both span 14 × 6 × 0.5 meters. The check validates each file, reloads it through Three.js and checks dimensions, five emissive colors and shared geometry for each pair. These simple fixtures test interchange. They do not exercise textured assets, baked effects or large-scene performance.

To inspect both from here, run the following command.

```sh
node ../viewer/server.mjs --a1 out/A1.glb --a2 out/A2.glb
```

To validate an author's self-contained GLB without rebuilding either sample, run `npm run validate -- /absolute/path/to/master.glb`. Warnings are printed for review. Errors and external resources fail validation. The fixture-specific shape and color checks apply only to the samples.

The Three.js example uses a minimal FileReader adapter for binary export in Node. Textured exports may require canvas support or browser execution. Blender's exporter converts its Z-up scene to glTF Y-up. Use a clean background process and pass `--python-exit-code 1` before the script so Python failures reach the caller.
