# Phase 1 handoff

Use [dist/master.glb](dist/master.glb) for A2. The [packed scene](<source/Grain Belt.blend>) and generators in [source](source) are editable. See [build and emission controls](README.md) and [sources and inferred details](references.md).

## Verification

I moved the previous outputs, textures and installed wheels aside, ran [the rebuild](evidence/rebuild.log) and ran the [shared validator](evidence/validation.log) on the absolute path. Zero errors and zero warnings. The informational entries cover unused attributes or objects, tangents on materials without normal maps and non-power-of-two images. The Blender exporter warned about shared sampler selection. All 39 image nodes use identical linear filtering and repeat wrapping. [Reopening without the texture directory](evidence/packed.log) confirmed 27 packed images and no missing assets. All 47 [research checks](evidence/research-check.log) passed.

[Inspection data](evidence/inspection.json) records the frozen checksum, bounds, materials and ray hits. The GLB has 104,958,548 bytes, 152 meshes, 3,151 placements and 15,058,718 triangles counting instances. [Two builds](evidence/reproduction.log) differed in eight floating-point cable tangent components by at most 0.00011. Their positions, topology and images matched.

## Inspection

Run at repository root after building. Use a fresh capture destination to preserve the [48 originals](evidence/captures).

```sh
node submission/source/studies.mjs
npm run capture -- --a2 submission/dist/master.glb --poses submission/evidence/poses.json --out submission/evidence/recheck
```

[Poses](evidence/poses.json) use local meters. The script raycasts exported triangles and checks the first visible hit for each matched 10 cm and 1 m pair. Camera names lamp, bracket and joint give the close studies. Append 1 for the wider view. The targets are the socket collar, red contour clip and rear through-bolt. Use horizon, river, front and approach for 500, 200, 50 and 10 m from frame center. Try elevation, bridge, rim, beneath, rear and strings for the rest of the assembly.

I inspected both lighting modes at every pose and moved through 14 views with 84 redraws per mode in the local viewer. Motion was responsive. At 500 m the green horizontal runs can disappear between pixels. At 200 m the cap and letters resolve better, with some sparkle in motion. At 50 m the lettering and doubled outlines read clearly. Bloom obscures some socket detail up close and the unlit rear is very dark at night. Use day for construction. Upper connections are less detailed than the lower tower joints. Rear wiring, attachments and grade remain estimates. No lighter copies or phone checks were made.
