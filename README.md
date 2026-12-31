# Minneapolis master library and Oven

Start here for the architecture experiments. The library contains two places, each authored independently in Three.js and Blender. The **Oven** is the offline asset compiler. Its first baseline is the unchanged [C3 implementation](oven/asset-compiler/compiler/compile.mjs). The spatial compiler and streaming runtime are still open questions in the [architecture](ARCHITECTURE.md).

## Repository structure

- [library](library/) holds editable sources and reviewed exports by landmark and authoring tool.
- [oven](oven/) restores, compiles and validates assets. [Spatial compilation](oven/spatial-compiler/) remains an open design question.
- [viewer](viewer/) contains the interactive stadium inspector and capture tools.
- [research](research/) holds reference material and attribution for each place.
- [experiments](experiments/) preserves briefs, results, the sign inspector and the stadium preflight fixture.

## Run from a clean checkout

Use Node 24.21.0 with npm and optional platform dependencies enabled. Start at the repository root.

```sh
npm ci
npm run oven -- all
npm run oven -- stadium-three 200
npm run viewer -- --a1 out/stadium-three/master.glb --a2 out/stadium-three/200m.glb
```

Open the loopback URL in a browser. A1 and A2 are viewer slots. The command above keeps the Three.js master in the first slot and the compiled candidate in the second. Use the [stadium controls](viewer/README.md) to examine sections, camera poses and lighting. For the signs use `node experiments/grain-belt/viewer/server.mjs --a1 out/grain-belt-three/master.glb --a2 out/grain-belt-blender/master.glb`.

`npm run oven -- all 200 50 10` verifies all four compressed snapshots against [SHA-256](library/SHA256SUMS), restores them into ignored `out/<name>/master.glb` files, then compiles and validates twelve candidates. Each output has a neighboring JSON measurement file. Run with a single name or omit distances to just restore masters. Outputs are replaceable. A distance is one global quality setting at 900 pixels high and 50° vertical FOV. It does not move the camera, partition the asset or switch levels in flight.

## Edit and rebuild

| Library name | Authoring entry point | Reviewed version | Rebuilt GLB in that folder |
| --- | --- | --- | --- |
| grain-belt-three | [main.mjs](library/grain-belt/three/source/main.mjs) | A1 | dist/master.glb |
| grain-belt-blender | [build.py](library/grain-belt/blender/source/build.py) | A2 | dist/master.glb |
| stadium-three | [build.mjs](library/us-bank-stadium/three/source/build.mjs) | S1 checkpoint 40 | output/master.glb |
| stadium-blender | [build.py](library/us-bank-stadium/blender/source/build.py) and [pack.mjs](library/us-bank-stadium/blender/source/pack.mjs) | S2 checkpoint 13 | output/master.glb |

Each folder contains the matching generation code and a lossless gzip of the reviewed GLB. Rebuild any one from this directory with `sh library/<place>/<tool>/build.sh` after npm ci. The Three.js sign installs its additional locked dependencies automatically. Blender builds use Blender 5.3.1 on macOS. Put blender on PATH for the stadium. The sign expects /Applications/Blender.app and uv for its pinned wheels. Both generators recreate the native Blender scene. Save manual edits elsewhere before rerunning.

Authoring writes to dist or output, separately from the Oven input snapshots. To try an edited master without changing the baseline, run this example from the repository root.

```sh
sh library/us-bank-stadium/three/build.sh
npm run validate -- library/us-bank-stadium/three/output/master.glb
mkdir -p out/trial
node oven/asset-compiler/compiler/compile.mjs library/us-bank-stadium/three/output/master.glb 200 out/trial/200m.glb
```

When promoting a reviewed replacement, update its source, master.glb.gz and uncompressed checksum together. Use `gzip -n -c` to avoid path and timestamp metadata. Keep the [frozen compiler checksums](oven/asset-compiler/SHA256SUMS) for comparison. Copy the compiler before modifying it.

## Where the experiments stand

- [Grain Belt votes](experiments/grain-belt/phase-2b/RESULTS-03.md) compare the synthesized outputs with the original signs. [First stadium transfer](experiments/us-bank-stadium/transfer/RESULTS.md) used earlier, smaller stadiums. [Current measurements](experiments/OVEN.md) use the detailed stadiums archived here.
- C3 uses its geometry path for the entire scene if any material is non-opaque. Both stadiums have glass. A useful next question is whether independent regions can reduce the cost of an approach while preserving continuity. No production LOD count or tiling policy has been chosen.
- Author reports, research links and briefs preserve historical context. Commands in them may assume the original author repositories, local reference downloads, review keys, earlier candidates or evidence directories. Use the instructions here for this checkout. The original sign research images, early compiler workspaces, temporary review services, generated frames and intermediate stadium checkpoints are outside this snapshot. Check attribution and rights before publishing.
