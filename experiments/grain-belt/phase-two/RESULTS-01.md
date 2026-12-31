# Blind study 01 · Automatic simplification

Each trial paired one frozen master with its own automatic copy. One reviewer compared frontal day and night stills at each distance. No author assistance. Both masters passed their checksum checks. Both copies passed glTF validation.

| Trial | Distance | Source | Master side | Vote | Result |
|---|---:|---|---|---|---|
| 1 | 200 m | Three.js | B | B | Master |
| 2 | 200 m | Blender | A | Same | No visible difference |
| 3 | 50 m | Blender | B | Same | No visible difference |
| 4 | 50 m | Three.js | B | B | Master |
| 5 | 10 m | Three.js | A | A | Master |
| 6 | 10 m | Blender | B | Same | No visible difference |

The same glTF Transform weld and meshoptimizer simplification pass used ratio 0.1 and error 0.01. The ratio was a request, not an achieved triangle count. No deliberate texture reduction.

| Source | Master triangles | Reduced triangles | Master bytes | Reduced bytes |
|---|---:|---:|---:|---:|
| Three.js | 11,244,361 | 5,294,234 | 62,853,176 | 37,630,296 |
| Blender | 15,058,718 | 4,884,834 | 104,958,548 | 63,659,480 |

The Blender copy warrants a cheaper trial. For Three.js, locate the visible difference before adding levels. Test a less aggressive pass or a targeted fix using only the exports. Repeat blind with oblique views and motion. The stills do not establish a workflow winner, frame-time savings, transition distances or an optimal LOD count.

## Panel seam check

Follow-up on the Three.js export, using the same frontal daytime crops. Count a pixel if any RGB channel differs from the frozen reference by more than 40 on the 0–255 scale. This measures image differences, not perceptual acceptability.

| Pass after welding | 10 m | 200 m |
|---|---:|---:|
| No simplification | 0 | 0 |
| Original error 0.01 | 11,171 | 173 |
| Same error with lockBorder enabled | 459 | 65 |
| Error 0.001 without border locking | 143 | 84 |

The simplification passes used ratio 0.1. Large holes in adjacent panels were substantially reduced by preserving boundaries. The result supports a compiler-side remedy. It does not identify the exact cue behind each vote or establish how all Three.js assets behave. Repeat at oblique angles and in motion before adopting a default.
