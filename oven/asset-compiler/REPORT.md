# Phase 2B synthesis for blind review

Both 200 m builds meet the exploration targets in the unchanged viewer. A1 has 9,899 triangles and A2 has 9,896, each in six model calls. I kept open 3D supports and a separately rendered reverse. I changed how small bright details survive projection, especially at an angle. At 50 m and 10 m I kept real geometry and improved texture filtering, attribute storage and batching. These six files are candidates for comparison with their own masters. No blind verdict, transfer result, freeze, integration or publication.

## Reproduce from c3

I used Node 24.21.0, npm 11.19.0 and the supplied exact package versions and lockfile. Install Google Chrome or set CHROME_PATH to a compatible Chromium for the viewer. Captures need localhost and WebGL2. Compilation runs entirely in Node.

~~~sh
npm ci
npm run compile -- inputs/A1.glb 200 output/A1-200.glb
npm run validate -- output/A1-200.glb
npm run viewer -- --a1 inputs/A1.glb --a2 output/A1-200.glb
~~~

The CLI is `node compiler/compile.mjs INPUT.glb METERS OUTPUT.glb`. Supply a fresh destination, as the file will be replaced. To repeat the batch after closing the viewer, use the following commands. The study comparisons also require the original sibling output directories, read only. Neither sibling is needed for compilation.

~~~sh
npm run build
npm run review
node studies/compare.mjs references
node studies/compare.mjs c3
node studies/far.mjs
for variant in retain sharpen acuity adaptive isotropic
do
  node studies/compare.mjs "$variant" A1-200 A2-200
done
node studies/photometry.mjs retain sharpen acuity adaptive isotropic c3
node studies/crops.mjs experiments retain sharpen
node studies/crops.mjs final-angles c3
node studies/evidence.mjs
node studies/summary.mjs
node studies/reproduce.mjs
npm test
~~~

Build checks inputs/SHA256SUMS and runs each compile in a separate process followed by npm run validate. Output filenames under output are the six case names below with .glb appended. The build record in evidence/final/build.json contains hashes, per-image details, diagnostics and validator output. Review runs npm run capture for each master and output (slots A1 and A2 respectively regardless of input name), then measures frames and motion. To repeat one inspection use `npm run review -- A2-50`. Reproduce uses a fresh offline npm ci with the populated cache and install scripts disabled in evidence/setup, then compares bytes at different destination paths. These commands overwrite the corresponding local results.

## Approach and tradeoffs

I started from C2's reader, writer, dominant-plane projection, component fits, direct surface path and measurement scripts. The initial local build matched all six C2 hashes. C1 supplied the contrasting shell and lighting evidence. I kept one algorithm for both inputs. Filenames, camera records and visual crops occur only in evidence code. There is no classifier for either author.

At the pivot one pixel spans `2 × meters × tan(25°) / 900`, about 20.7, 5.18 and 1.04 cm. This ignores depth variation. At 0.1 m/pixel or coarser, opaque models get a vote for a dominant plane by triangle area, normal and offset. Test its footprint, strength and depth, assigning only whole instances within 1.25 pixels of it and inside expanded lateral bounds. Weak planes, transparency and emitters outside the layer use direct geometry. Both far inputs pass. The synthetic selection test checks a planar primitive, rotation and translation, finer scale, inadequate projected area, blending and a displaced light. The fallback has no far cost guarantee.

Rasterize both directions at four texels per pixel subject to a cap, with 4 × 4 visibility samples per texel. Interpolate UVs and colors and sample actual base, metal, roughness, occlusion and emissive maps. Preserve separate day reflectance and spatially colored emission, with scalar specularity. No illumination is baked. Trace overlap boundaries and sample depths for a limited 3D rim. Beyond the shallow layer, split components at coincident positions, fit regular members with sheets or prisms or simplify irregular patches, then rank by projected area, length and cost. Spend the balance of 9,900 triangles on these in up to four PBR groups. This avoids filling the lattice with an enclosing shell.

The new light filter uses mean peak-channel energy E and second moment Q in a 5 × 5 neighborhood. C2 attenuated sparse highlights by `f = (1 + 1.3 E) / (1 + 1.3 Q/E)`. Restore part of that loss by multiplying by `1 + 0.9 coverage² (1 − f)`, using mean geometric coverage. This favors lights over continuous surfaces and limits amplification around holes. Dilate edges and prefilter the radiance with a separable Gaussian of sigma 1.3 atlas texels. Use linear sampling without a mip chain for the emission only. This limits the broad isotropic blur of foreshortened lettering, at the expense of sampling noise at steep angles. Other maps keep mip filtering. There is no per-source choice of brightness or geometry.

For closer views, simplify in scale buckets with meshoptimizer in absolute units, requesting 0.20 pixel error on emitting parts and 0.38 elsewhere. Lock boundaries over 24 pixels, use permissive collapse below, and omit instances under 0.78 pixel diagonal. Keep all remaining materials and their UV sets. Estimate demand from the area-weighted 97th percentile of UV derivatives. Cap the long axis at 1024/768/512 texels for base/emission/data at 50 m and 3072/2048/1280 at 10 m. Resize colors through floating-point linear scRGB before returning to sRGB. Keep alpha-bearing PNGs and use quality 94 full-chroma JPEG for resized opaque PNG data maps. This is lossy even on normals. Preserve large shared instance groups. Bake smaller groups into world-space batches by material and layout if repeating would add at most 2,048 vertices, with a mirrored-transform fallback. Pack unit normals and tangents as normalized signed bytes via KHR_mesh_quantization, bounded UVs as normalized unsigned shorts and bounded vertex colors as normalized unsigned bytes. Positions stay float. The viewer needs no added decoder.

## Costs

| Build | GLB bytes | Triangles | Draws | Texture MiB est. | Compile s |
| --- | --- | --- | --- | --- | --- |
| A1 master | 62,853,176 | 11,244,361 | 235 | 546.31 | — |
| A1-200 | 1,398,932 | 9,899 | 6 | 3.71 | 2.25 |
| A1-50 | 7,151,416 | 328,852 | 53 | 28.80 | 1.17 |
| A1-10 | 15,858,488 | 1,005,022 | 80 | 107.85 | 1.56 |
| A2 master | 104,958,548 | 15,058,718 | 4,921 | 496.11 | — |
| A2-200 | 1,232,352 | 9,896 | 6 | 2.87 | 2.16 |
| A2-50 | 9,545,340 | 182,960 | 35 | 40.73 | 1.71 |
| A2-10 | 20,762,864 | 697,489 | 57 | 167.21 | 1.93 |

Bytes, expanded triangle and model call counts before frustum culling, and wall seconds including process startup, read, processing and write are measured. Validation and independent inventory are outside that clock. Texture MiB is estimated at four bytes per pixel including rounded-down mip chains where used, deduplicating image, sampler and color-space combinations. Excludes alignment, geometry, driver copies, decoded CPU images, shared lighting and postprocessing. No GPU allocations were measured.

| Pair | Master tri / calls | Output tri / calls | Day master | Day output | Night master | Night output |
| --- | --- | --- | --- | --- | --- | --- |
| A1-200 | 11,244,361 / 235 | 9,899 / 6 | 6.7 / 10.5 | 0.8 / 1.0 | 7.3 / 7.9 | 1.5 / 1.7 |
| A1-50 | 11,244,361 / 235 | 328,852 / 53 | 8.2 / 9.0 | 1.7 / 2.2 | 7.9 / 10.3 | 2.0 / 3.2 |
| A1-10 | 11,055,969 / 181 | 1,001,558 / 74 | 9.2 / 10.4 | 2.8 / 3.4 | 8.5 / 10.5 | 4.0 / 4.5 |
| A2-200 | 15,058,718 / 4,921 | 9,896 / 6 | 16.7 / 17.7 | 1.3 / 1.6 | 18.3 / 21.1 | 2.1 / 2.2 |
| A2-50 | 15,058,718 / 4,921 | 182,960 / 35 | 15.9 / 16.3 | 1.7 / 1.9 | 16.4 / 20.3 | 2.5 / 2.8 |
| A2-10 | 10,283,486 / 3,318 | 694,743 / 54 | 11.7 / 12.9 | 2.6 / 2.7 | 11.9 / 12.5 | 3.0 / 3.2 |

The count columns are WebGL hooks on a separate frontal day frame. At 10 m frustum culling changes them. Times are median / nearest-rank p90 milliseconds for 40 draws per light and variant. Both models stay loaded, one visible. Headless Chrome on Apple M1 Max, ANGLE Metal, 1600 × 900, 50° vertical field, day MSAA, viewer bloom at night. Ten warm-up views, then four alternating blocks per variant, each with a further untimed draw and ten timed views at 0° through 72° in 8° increments. Each time includes inspector.draw and a synchronous one-pixel readback, excluding pose setting, capture and load. Hooks are removed before timing. Night includes postprocessing. Short shared-machine measurements cannot predict game FPS.

## What the reviewer said and what might explain it

RESULTS-02 records C2 only for A1 at 200 m and C1 only for A2. Neither rejection has a recorded reason. Both were acceptable at 50 m, with C1 preferred for A2 at night and C2 for A1's green bars. Both were indistinguishable from one another at 10 m. These judgments compare the candidates to each other.

One plausible cue is lettering weight relative to the surrounding lights. C2 retained the green silhouette and open lattice, but its bright frontal text area was only 85% and 84% of the respective masters. C1 reached 116% and 120% while its reverse became visibly webbed. The same broad tendencies occur on both exports. In particular, choosing lower frontal error picks C2 twice and fails to reproduce the split. No evidence here establishes a reason for either vote or an authoring tool effect. C3 reaches 97% and 103% with one filter, keeping C2's day appearance. The penalty is increased frontal night contrast, especially on A2, and A1's night error rises from 11.6 to 13.1.

At the recorded A1 day view, the green bars stay filled without C1's pale patches. At the recorded A2 night view, C1's wide bloom is conspicuous. C3 keeps separate lit dots and tracks the master more closely, with contrast 1.02 versus C1's 2.05. Someone preferring C1's glow may still prefer that version. The 50 m texture estimates stay at C2 levels, 28.80 and 40.73 MiB versus about 256 MiB each for C1. At 10 m the C2 baselines were 18,781,616 and 26,722,060 bytes at 109 and 67 calls. C3 saves about 16% and 22% of bytes and 29 and 10 calls respectively.

Matched reference diagnostics follow. Each cell gives foreground mean absolute sRGB channel error in bytes and a contrast ratio to the master. Include pixels more than four in any channel from the viewer background in either image. Contrast sums maximum absolute channel distance from that background. Same poses and illumination, both recorded 1728 × 969 views on both inputs, otherwise 1600 × 900. Trial 3 is elevated and oblique, trial 4 frontal. Exact poses are in views.json and studies.

| Case | View | C1 day | C2 day | C3 day | C1 night | C2 night | C3 night |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A1-200 | front | 25.3 / 1.19 | 14.3 / 1.00 | 14.3 / 1.00 | 18.7 / 1.33 | 11.6 / 1.03 | 13.1 / 1.10 |
| A1-200 | quarter | 45.2 / 1.44 | 14.3 / 0.96 | 14.3 / 0.96 | 18.3 / 1.43 | 12.3 / 0.96 | 15.3 / 0.98 |
| A1-200 | back | 36.3 / 1.22 | 13.4 / 1.03 | 13.4 / 1.03 | 6.4 / 1.24 | 3.3 / 1.00 | 3.3 / 1.00 |
| A1-200 | edge | 51.3 / 1.44 | 15.9 / 1.04 | 15.9 / 1.04 | 11.5 / 1.44 | 10.7 / 0.77 | 11.9 / 0.78 |
| A1-200 | high | 33.1 / 1.15 | 15.7 / 0.93 | 15.7 / 0.93 | 21.9 / 1.42 | 14.3 / 0.93 | 19.1 / 0.93 |
| A1-50 | trial3 | 20.2 / 0.94 | 5.2 / 1.01 | 4.5 / 1.00 | 23.7 / 2.41 | 6.0 / 0.99 | 5.9 / 1.00 |
| A1-50 | trial4 | 16.1 / 0.99 | 4.6 / 1.01 | 4.1 / 1.00 | 24.1 / 2.58 | 5.7 / 1.03 | 5.5 / 1.04 |
| A1-10 | front | 2.4 / 0.99 | 3.2 / 1.02 | 1.8 / 1.00 | 3.4 / 0.97 | 3.9 / 0.96 | 2.8 / 0.97 |
| A1-10 | quarter | 2.2 / 1.00 | 3.1 / 1.02 | 1.9 / 1.00 | 3.6 / 0.96 | 3.5 / 0.96 | 2.7 / 0.97 |
| A2-200 | front | 30.6 / 1.10 | 14.4 / 0.96 | 14.4 / 0.96 | 19.7 / 1.36 | 14.6 / 1.04 | 14.5 / 1.16 |
| A2-200 | quarter | 46.7 / 1.38 | 14.0 / 0.95 | 14.0 / 0.95 | 18.3 / 1.48 | 13.4 / 1.04 | 17.1 / 1.09 |
| A2-200 | back | 38.8 / 1.28 | 12.1 / 1.00 | 12.2 / 1.00 | 6.0 / 1.28 | 3.0 / 0.96 | 3.1 / 0.96 |
| A2-200 | edge | 49.6 / 1.37 | 14.7 / 0.96 | 14.8 / 0.96 | 14.5 / 1.50 | 9.9 / 0.89 | 11.4 / 0.90 |
| A2-200 | high | 31.8 / 1.17 | 15.3 / 0.94 | 15.3 / 0.93 | 20.7 / 1.45 | 14.9 / 1.05 | 20.7 / 1.07 |
| A2-50 | trial3 | 22.2 / 0.91 | 5.5 / 1.02 | 3.8 / 1.00 | 22.0 / 2.05 | 4.6 / 1.01 | 4.4 / 1.02 |
| A2-50 | trial4 | 22.7 / 0.91 | 5.0 / 1.03 | 3.4 / 1.01 | 23.4 / 2.40 | 3.7 / 0.98 | 3.2 / 0.99 |
| A2-10 | front | 1.9 / 1.00 | 4.3 / 1.03 | 2.1 / 1.01 | 4.6 / 0.96 | 6.7 / 0.93 | 5.5 / 0.95 |
| A2-10 | quarter | 2.0 / 1.00 | 4.6 / 1.03 | 2.4 / 1.01 | 4.2 / 0.96 | 6.4 / 0.93 | 5.1 / 0.94 |

The next cells give C1 / C2 / C3 ratios to the master at night. In a centered, distance-scaled crop sum maximum channel values above 40 for light, similarly for green-dominant pixels with green above 42, and sum maximum absolute horizontal neighbor differences at lit pixels for detail. Bright text area counts pixels over 147 in a fixed inclined frontal lettering region. See studies/photometry.mjs for the exact masks. These diagnostics depend on crop, thresholds, alignment and bloom. They are never inputs to the compiler.

| Case | View | Lights | Green | Horizontal detail | Bright text area |
| --- | --- | --- | --- | --- | --- |
| A1-200 | front | 1.32 / 1.00 / 1.08 | 1.43 / 1.18 / 1.29 | 1.25 / 0.95 / 1.08 | 1.16 / 0.85 / 0.97 |
| A1-200 | quarter | 1.40 / 0.94 / 0.95 | 1.26 / 0.66 / 0.79 | 1.16 / 0.69 / 1.06 | — |
| A1-200 | high | 1.47 / 0.91 / 0.88 | 1.42 / 0.53 / 0.79 | 1.19 / 0.59 / 1.04 | — |
| A1-50 | trial3 | 2.58 / 0.98 / 1.00 | 3.39 / 0.93 / 0.95 | 1.08 / 0.93 / 0.94 | — |
| A1-50 | trial4 | 2.56 / 1.00 / 1.03 | 4.07 / 1.15 / 1.17 | 0.98 / 0.90 / 0.90 | — |
| A2-200 | front | 1.43 / 1.04 / 1.18 | 1.65 / 1.32 / 1.42 | 1.21 / 1.04 / 1.21 | 1.20 / 0.84 / 1.03 |
| A2-200 | quarter | 1.50 / 1.07 / 1.09 | 1.51 / 0.95 / 1.05 | 1.25 / 0.88 / 1.30 | — |
| A2-200 | high | 1.51 / 1.09 / 1.05 | 1.40 / 0.91 / 1.02 | 1.28 / 0.83 / 1.33 | — |
| A2-50 | trial3 | 2.18 / 0.99 / 1.02 | 1.84 / 1.01 / 1.02 | 1.29 / 1.00 / 1.01 | — |
| A2-50 | trial4 | 2.47 / 0.97 / 1.00 | 2.85 / 0.98 / 0.99 | 1.29 / 1.02 / 1.04 | — |

## Trials

- The C1 shell had large rear webs in the matched captures. The far C2 projection retained depth and smaller textures but produced overly soft oblique lighting. The variants under evidence/retain, sharpen and acuity test a partial restoration of suppressed light with mip filtering, then fixed prefilter widths of 1.15 and 0.8 texels with respective restoration coefficients 0.6 and 0.35. The narrower version lost too much A1 light. Adaptive and isotropic used stronger energy-dependent restoration (1.45) with and without a fixed prefilter. Adaptive pushed frontal A2 summed light to 1.30 times the master. I used the intermediate width and geometric coverage rule above. These are exploratory comparisons, with multiple factors changing.
- At 10 m, a 3,072-vertex threshold and 16-bit directions in evidence/packed reduced draws to 65 and 52 but grew A1 to 19,393,244 bytes. Evidence/compact used the final packing, threshold and data compression with the prior gamma resize. Evidence/linear changed only the color resize. Frontal day errors fell from 3.0 to 1.8 on A1 and 4.5 to 2.1 on A2. At night they fell from 3.8 to 2.8 and 6.8 to 5.5. The linear builds are the final closer settings. Historical near trials are saved builds and measurements. The far variants can also be regenerated from code.

## Motion and limitations

| Pair | Light | Front arc | Oblique | Grazing | Rear |
| --- | --- | --- | --- | --- | --- |
| A1-200 | day | 4.8 | 12.6 | 14.2 | 13.9 |
| A1-200 | night | 2.1 | 11.4 | 6.7 | 4.2 |
| A1-50 | day | 3.5 | 5.3 | 4.1 | 3.5 |
| A1-50 | night | 4.0 | 7.2 | 4.1 | 0.9 |
| A1-10 | day | 2.5 | 2.8 | 5.1 | 2.0 |
| A1-10 | night | 2.1 | 2.0 | 1.8 | 0.5 |
| A2-200 | day | 3.8 | 12.0 | 14.0 | 12.7 |
| A2-200 | night | 1.9 | 12.0 | 7.8 | 3.4 |
| A2-50 | day | 2.6 | 4.5 | 3.1 | 2.2 |
| A2-50 | night | 4.0 | 5.4 | 1.9 | 0.6 |
| A2-10 | day | 2.9 | 3.4 | 3.6 | 1.5 |
| A2-10 | night | 2.8 | 2.4 | 1.9 | 0.4 |

Median over adjacent pose pairs of mean absolute difference between master and compiled RGB frame changes. The mask includes the two times and both variants. There are 33 poses per light in short frontal, oblique, 88°–92° grazing and rear arcs. Pose files, paired PNGs, per-frame errors, still differences, renderer details and raw timings are under evidence/final by case. See tables.md for additional still metrics.

I inspected paired motion samples in evidence/final/orbit.png and details.png. Read each pair master then output, A1 above A2. At 200 m oblique night lettering stays legible but the glow is steadier and the master sparkles more. The tower stays open across the side crossing. Rear bracing moves relative to the backing, whose fine texture and small light leaks are subdued. In the closer day and night samples I saw intact central panel seams and bulb spacing, with softer halos and some reduced contrast on A2. This is sampled motion, not continuous playback. The recorded views in recorded.png and the far night crops in evidence/final-angles.png read master, C1, C2, C3. The latter groups front, quarter and high for each source.

The compiler destructively discards author hierarchy and most metadata. The far projection flattens local parallax, omits small components, loses normal maps and separate light controls, averages specularity and changes silhouettes. Front and reverse use blended rectangles which can intercept picking in clear areas. The rim approximates depth, rear openings can expose lights, and the structural fits change member widths. Closer results also lose tiny hardware, can change panel edges and soften highlights. No transition or arbitrary flight path guarantee. Scope is trusted static triangle GLBs with float positions, nonsparse common attributes, embedded JPEG/PNG and the supported material and instancing extensions. Avoid vertex alpha, skins, morphs, animated, sheared, compressed or custom material assets. The detector and gains need independent transfer testing. Both sources depict one place.

## Verification and usage

Both SHA-256 source checks passed. Six zero-error, zero-warning validations, six byte-identical clean rebuilds and 15 passing tests. Logs are under evidence/final. The 100,000-token goal meter showed 79,567 at the verification checkpoint before final edits, counting uncached input plus output including reasoning. The meter began after initial instructions and report reads. I estimate another 14,000–18,000 for that unmetered task context and closing work, with uncertainty about runtime instruction overhead. No subagents. Stopped for human review.
