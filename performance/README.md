# Benchmark reference

See [Performance record](../runs/PROJECT.md#performance-record) for the run workflow.
Use installed Chrome with hardware graphics on the same computer throughout.

## Focus route

Append `--focus path.json` to include additional scenery. Each entry adds 180 frames
between two camera poses in River coordinates (x, y, z in metres, yaw and pitch
in radians). Zero looks toward negative Z. The camera ignores collisions.

```json
[
  {"from":[13.2,1.85,141,0.09,0.05],"to":[32,1.85,105,0.6,0.1],"night":false}
]
```

## Reading a report

The production preview loads with empty cache at 5 Mbps and 100 ms latency.
First movement is approximated by an altitude change after pressing E plus one
animation frame. Limits are 5 MB gzip and 10 seconds to movement.

The instrumented viewer warms up for 60 frames, then renders 1,080 fixed steps
across the river, walk, bridge, flight, turn and return segments. The flight
covers 329 m at about 110 m/s, turns 180° in half a second and returns at
night. Each pose checks the scene fog density and far plane against the
original visibility at that altitude and lighting. Custom shader effects
and missing silhouettes still need visual inspection. Counts include reflections and postprocessing. The report
pairs the slowest frame with its own counts and records independent peaks.

| Profile | Drawing buffer | Peak draws | Peak triangles |
| --- | --- | --- | --- |
| Compact proxy | 560 × 1113 | 450 | 2,350,000 |
| Desktop | 2190 × 1369 | 590 | 5,000,000 |

These provisional ceilings allow roughly 10% above measured M1 Max workloads.
The host GPU cannot predict phone heat, bandwidth or sustained frame rate.

A slow load or replay gets one retry on the affected profile. Two slow loads,
two replays with p99 above 17 ms, or a frame over 25 ms recurring within two
frames of the same pose fail the check. The report retains both attempts.
Growth over 10% in segment peak draws or triangles, or total peak resource
counts, is advisory. Incompatible references skip relative comparisons.
