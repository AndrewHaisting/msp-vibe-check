# Stadium spatial experiment

Run from the repository root with Node 24 and npm.

```sh
npm ci
npm run oven -- stadium-three 200 10
node experiments/stadium-tiles/build.mjs
node oven/validate.mjs out/stadium-tiles/*.glb
node experiments/stadium-tiles/serve.mjs
```

Open the printed loopback URL. The development server exposes the local out directory. Drag to orbit, right drag to pan and scroll to approach. Select a preset before changing modes to compare the same view. Switching modes resets manual camera edits to the last preset. Bounds tints the visible tiles and adds draw calls. Turn it off for measurements.

## What the experiment isolates

The reviewed Three.js master has 15,914,762 placed triangles. At void-tiler revision 13d76c7, calling the stock Python importer directly on that master produced 1,027 primitives with 1,042,702 faces before simplification. Its [node traversal](https://github.com/keiken-shin/void-tiler/blob/13d76c7/void_tiler/ingest.py#L172-L188) applies the node transform once, skipping EXT_mesh_gpu_instancing transforms. This disqualifies direct ingestion for this asset. Expanding instances first or adapting the importer remains untested.

The hybrid uses frozen C3 input, detail and output modules with a small partitioner. Each placed primitive goes into one 100 m horizontal cell by transformed bounds center. Pieces wider or deeper than 60 m stay intact in one always-fine group. Bounds cover whole pieces and can overlap. No triangles are cut. Each of the 16 populated cells has a 200 m C3 representation replaced by its 10 m child. The 0.2 m error is a provisional selection parameter based on C3's 200 m pixel size. It is not a measured error bound. The 3D Tiles 1.1 hierarchy uses local Z-up meters and 3d-tiles-renderer 0.5.5 with a 3 pixel target. No geography is involved.

## First observations

Chrome headless, 1600 × 900, 50° vertical field of view, bounds off. Each mode started on Overview, then visited West and East. Counts are Three.js renderer submissions including material passes. MB are cumulative encoded GLB response bodies for that route, excluding JS and JSON. The whole-asset modes each fetch one file.

| View | C3 200 m triangles / draws | Spatial triangles / draws | C3 10 m triangles / draws | Fine / coarse cells | Spatial MB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Overview | 2,998,047 / 314 | 3,111,218 / 1,070 | 14,730,587 / 478 | 0 / 16 | 61.28 |
| West | 2,990,671 / 312 | 4,872,273 / 1,122 | 14,720,909 / 476 | 4 / 9 | 85.28 |
| East | 2,998,047 / 314 | 3,842,256 / 1,105 | 14,730,587 / 478 | 1 / 15 | 92.20 |

The whole 200 m and 10 m files were 41.34 and 56.70 MB. The 33 spatial GLBs total 149.13 MB, including 31.78 MB for spanning pieces. Validation reported zero errors and 113 warnings across those GLBs. The validator cannot verify GPU instancing. The close Doors preset visibly retained plaza surface detail lost in the coarse whole model. Visual parity, transition quality and frame time remain unproven.

The experiment demonstrates independent selection but pays for separate batches and repeated resources. Compare shared textures and spatially grouped batches next, keeping these camera poses and tracking frame times as well as submissions and transferred bytes. Inspect the pink spanning group before cutting any large meshes.
