# Oven

The oven combines full-detail GLBs from `library/out/originals/` with
`library/placements.json` to bake a 3D Tiles world.

## Quick start

```sh
./msp-vibe-check library build
./msp-vibe-check oven world
./msp-vibe-check viewer world
```

Open the printed URL to inspect the result. Each world build replaces
the previous world in `oven/out/world/`.

## Bake the world

Each level of detail starts from the original model. The default distances
are 10, 200 and 1,000 meters. To change them, pass increasing positive values
in meters, for example `./msp-vibe-check oven world --distances 20 100 500`.

Below about 100 m, large parts keep their seams and open edges. From there the
oven collapses them while protecting shading and texture alignment.

From about 1,000 m, the oven simplifies harder. It drops that protection, merges groups of eight or more repeated parts such as seats, and drops
occlusion maps. Closer levels keep that detail.

Run `./msp-vibe-check oven world --subdivide us-bank-stadium-three` to split
the stadium into regions during the bake.

Finished levels use `KHR_meshopt_compression`. The oven snaps positions to about
1/16 of a pixel, half a millimeter at 10 m, and merges identical vertices.
Reading them requires a Meshopt decoder, which the renderer includes.

## Bake and validate one model

```sh
./msp-vibe-check oven asset grain-belt-three --distances 200
./msp-vibe-check oven validate oven/out/assets/grain-belt-three/200m.glb
```

The oven writes a GLB and JSON metrics for each distance under
`oven/out/assets/<id>/`. Passing a GLB path instead of an ID sends the
results to `oven/out/assets/trial/`. Validation reports warnings and fails
on errors or external resources.
