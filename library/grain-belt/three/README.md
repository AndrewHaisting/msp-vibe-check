# Grain Belt Beer · Nicollet Island

**Library checkout.** Use the [current build and inspection instructions](../../../README.md). The original handoff below describes the author workspace and references local evidence that is not included.


Phase 1 master for the shared Three.js viewer. The daylight target is the sign in August 2026. The lit state uses the classic palette. The only exported model is [dist/master.glb](dist/master.glb). See [references.md](references.md) for measurements, interpretation, attribution and uncertainties, and [the inspection notes](evidence/README.md) for views and limitations.

## Rebuild

From the assigned repository root, use Node.js 24.21.0 and npm. The root lockfile supplies Three.js 0.187.0, including GLTFExporter and the viewer's GLTFLoader, esbuild 0.28.2, playwright-core 1.66.0 and gltf-validator 2.0.0-dev.3.10. The submission lockfile supplies @napi-rs/canvas 0.1.80, sharp 0.34.5 and clipper-lib 6.4.2. Canvas and sharp need the native packages for the host. Keep npm's optional packages enabled.

```sh
npm ci
npm ci --prefix submission --no-audit --no-fund
sh submission/build.sh
npm run validate -- "$PWD/submission/dist/master.glb"
shasum -a 256 submission/dist/master.glb
```

Use the two installs for a clean checkout. With the root dependencies present, `sh submission/build.sh` also installs missing submission dependencies. It regenerates the master in place. Preserve the supplied file before experimenting. No source photos, network services, browser or local fonts are inputs to geometry generation. The sign lettering is drawn as paths. The build writes the physical and emissive maps into the GLB. The asset uses core glTF metallic-roughness shading, embedded PNG and JPEG, required EXT_mesh_gpu_instancing and KHR_materials_emissive_strength. No lights, external decoders or scene environment are packaged.

## Inspect

```sh
npm run viewer -- --a1 submission/dist/master.glb
```

Open the loopback URL it prints. Press F for the frontal direction and select a distance. N switches lighting. Orbit around the rear, then double-click a visible surface to use the 1 m and 10 cm controls. The precise poses used here are in [studies.json](studies.json). To reproduce the stills in a separate folder, use Google Chrome or set CHROME_PATH to a compatible Chromium executable.

```sh
npm run capture -- --a1 submission/dist/master.glb --poses submission/studies.json --out submission/recapture
node submission/source/inspect.mjs
```

The last command audits the master and the **supplied** evidence folder. Its saved output is [inspection.json](evidence/inspection.json). Compare that file with fresh output to check the master and original evidence. Pixel hashes of new captures can change with browser and graphics hardware.

## Local coordinates and construction

Meters, Y up, face toward +Z. The origin is the rounded frame center. The tower extends below it. There is no world transform, terrain, sky or back sign box. The frame is 19.2024 × 15.8496 m. The 2D drawing uses 90 units per meter with Y down. In `source/layout.mjs`, P maps the diamond center (900, 540) to (0.02, 1.62, 0) and rotates the drawing about +Z by approximately 6.43°. The plate joints, lettering, lamp coordinates and tubes follow that transform. The rectangular border and tower stay upright.

| Edit | Where to start under source/ |
|---|---|
| Assembly order and export | main.mjs, front.mjs, structure.mjs and export.mjs |
| Silhouette, letter outlines, panel pitch and rim | layout.mjs, polygons.mjs, sheets.mjs and paint.mjs |
| Color, contact marks, surface relief and wear | weather.mjs, marks.mjs, reverse.mjs, patina.mjs, finishes.mjs and steel-finish.mjs |
| Lamp positions, globe profile, seals and rear wiring | lamp-points.json, layout.mjs, lamps.mjs and loom.mjs |
| Lit contours, tube elevation, feeds and clips | traces.mjs, stations.mjs, conduit.mjs, brackets.mjs and border.mjs |
| Columns, splices, carriers, access and cabinet | tower.mjs, steel.mjs, carrier.mjs, access.mjs and electrics.mjs |
| Maker's plate, common parts and placement | plaque.mjs, fabrication.mjs and shop.mjs |

Change contours and their painted artwork together. After moving a glyph, update its lamp coordinates and check clearances against seams, socket wiring and tube runs. The wear fields use seeded generators. The face uses real panel boundaries, returns and fittings with the illustrated folds drawn on the enamel. A change to the panel silhouette may also require a change to the return, support rails and light paths. Workshop.place shares a geometry for placements with the same group and part name. Give a new profile its own part name. Workshop.add batches individually shaped runs by assembly and material.

## Lighting

The circuit object in `source/paint.mjs` sets these linear RGB factors and exported night strengths. Each named material controls both its emitters and the corresponding mask for local light on the adjoining surface. The five controls are independent. Daylight paint lives in base color and physical maps. To recolor a loaded model, edit the corresponding material's emissive RGB. Keep the original strength for night and set intensity to zero for day, as the shared viewer does. The viewer supplies sun, environment, exposure and bloom.

| Material | Linear RGB | Strength |
|---|---|---:|
| Light · Frame | 0.009, 1, 0.092 | 1.61 |
| Light · Diamond | 1, 0.008, 0.002 | 3.20 |
| Light · Letters | 1, 0.46, 0.095 | 2.35 |
| Light · Cap | 1, 0.76, 0.30 | 1.52 |
| Light · Emblem | 0.056, 1, 0.22 | 1.69 |

The master is frozen for review. No automatic, assisted or phone variants were produced.
