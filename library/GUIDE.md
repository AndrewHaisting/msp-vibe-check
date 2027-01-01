# Library

The library builds full-detail GLBs from editable model sources and records
where each model appears in the world.

## Quick start

```sh
./msp-vibe-check library list --json
./msp-vibe-check library build grain-belt-three
./msp-vibe-check viewer asset grain-belt-three
```

Open the printed URL to inspect the model. The library writes each original
to `library/out/originals/<id>.glb`.

## Build models

Run `./msp-vibe-check library build` to build all placed models. Pass one or
more IDs to build specific models, including unplaced ones, or use `--all`
to build every model.

Models whose `build.sh` uses Blender need Blender 5.3.1 on PATH. The Blender sign
also needs the macOS app and `uv`. To change the version, update `requiredBlender`
in `masters.mjs`.

Each `library/assets/<id>/` directory contains a `source/` directory and a
`build.sh` script that writes `output/master.glb`. Use meters and a local
origin. The directory name becomes the asset ID and the exported filename
stem. Keep generated GLBs out of Git.

A model rebuilds when its source, `build.sh`, the Node version or a dependency in
`package.json` changes. Models build in parallel in `library/.cache/<id>/`, which
also holds `build.log`. Only `.deps/` there survives between builds.

## Compare edits

To compare an edit, copy the current GLB elsewhere under `library/out/`, rebuild and
run `./msp-vibe-check viewer asset <id> <copy.glb>`. Tab switches models.

## Place models

To place a model, add its ID, label, WGS84 latitude and longitude and clockwise
heading in degrees to `library/placements.json`. Leave reusable models unplaced until
needed.

The Three.js landmark positions are provisional. Each Blender model stands
beside its Three.js twin for comparison.
