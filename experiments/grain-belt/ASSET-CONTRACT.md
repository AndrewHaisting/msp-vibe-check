# Asset contract

Under `submission/`, provide editable inputs in `source/`, a clean command-line rebuild via `build.sh`, a source and license log in `references.md`, and a README with pinned dependencies, rebuild steps, assumptions and editing instructions.

Export self-contained glTF 2.0 files in meters with Y up, the front facing +Z and the origin at the rectangular frame center. Keep the diamond’s in-plane tilt. Verify readable lettering from +Z. Leave world placement to the viewer.

Use portable PBR materials and embedded PNG or JPEG textures. Omit embedded lights and extensions requiring external decoders. Bake unsupported procedural effects. Share meshes for repeated parts. Give the frame, diamond, letters, cap and M emblem five separately named emissive materials. Document their names and night strengths. Keep daylight color independent of emission. The viewer controls sun, emission, exposure and bloom. Avoid baked global lighting and a light per bulb.

Validate each exported GLB with `npm run validate -- /absolute/path/to/master.glb` from `toolchains/`. Review warnings and fix errors.

## Outputs

- `dist/master.glb` must load and move smoothly enough for inspection on the shared Mac. No triangle or file-size limit.

## Phase 2

The [compiler experiment](phase-two/README.md) accepts the frozen exports unchanged. No predetermined number of lighter copies or triangle ceilings. The author owes no further inputs for this round.
