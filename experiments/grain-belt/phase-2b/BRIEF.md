# Automatic compilation · Phase 2B

Can an author deliver an extraordinarily detailed GLB and leave the work of making it affordable to a shared build pipeline? Build a reusable automatic compiler. Both inputs depict one place, so transfer to a different asset will be tested separately after freezing the compiler.

## Inputs and boundaries

Work independently in this repository only. Use inputs/A1.glb and inputs/A2.glb, the frozen high fidelity exports, and read RESULTS-01.md for the earlier simplification and seam findings. Check the SHA256SUMS in inputs. No author source, other repositories, other agents, author hints, or additional modeling. Keep inputs, viewer and validator unchanged. You may use established libraries, automation and headless tools of your choice. No source-specific branches, IDs, names, dimensions, handwritten substitutes or per-asset tuning. Run exactly the same algorithm and presets on both inputs. Any proxy must be produced by the compiler from the input alone. Outputs must work in the supplied unchanged GLB viewer without extra decoders.

## Targets

Prioritize the 200 m case. Aim below 10,000 rendered triangles and 10 model draw calls per sign at that distance. These are exploration targets. Deliver your best convincing result even if you miss. Then address 50 m and 10 m. These are test distances, not a required production LOD count. Reuse a representation across distances when appropriate. Think about projected pixel size at 1600 × 900 with a 50° vertical field of view. Preserve the coordinate frame, convincing silhouettes, parallax, grouped light and material behavior. Watch for panel gaps, thin lines disappearing, baked daylight and excessive texture memory. A visitor can fly around the entire asset. Avoid solutions that only work from the front.

## Handoff

- Provide a repeatable command taking a GLB path, target distance in meters and output path. Pin dependencies, document clean setup and make all six review files available as output/A1-200.glb, output/A1-50.glb, output/A1-10.glb and the corresponding A2 files.
- Run npm run validate -- output/NAME.glb. Use npm run viewer -- --a1 inputs/A1.glb --a2 output/A1-200.glb or npm run capture with those flags and --out evidence/NAME. See viewer/README.md for poses. Inspect day and night at matching distances, oblique views and in motion. Use your own evidence directory. Iterate on visible weaknesses.
- Report bytes, triangle counts including instances, model draws, estimated texture memory, compilation time and frame timings under documented conditions. Separate measured numbers from estimates. Record failures honestly. No performance claims from triangle counts alone.
- Write REPORT.md with commands, design choices, trials, limitations, destructive operations, reusable steps and measured usage or a clearly identified estimate. Leave code, captures and outputs locally. Do not publish or disclose your approach to the other researcher.

Budget is 150,000 tokens of uncached input plus output including reasoning once. Exclude cache reads. Track actual usage where available. Reserve about 10% for verification and handoff. Prioritize a working baseline early. No subagents. Stop at handoff.
