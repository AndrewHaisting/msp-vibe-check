# Scenery and performance

## Adding scenery

Keep recognizable silhouettes, ground, collision and lighting in the base
scene. Add fine detail on approach. For example, the Grain Belt sign keeps
its frame and lettering while [its cables](../scene/trestle.js) appear up close.

- Use [batch](../scene/model.js) to draw repeated shapes together.
- Use [nearDetail](../scene/detail.js) to swap between detailed and distant
  geometry. Both stay in memory.
- Use [nearby](../scene/nearby.js) for small optional accents. Register a
  cluster on a static parent during scene construction. Supply a bounding
  box in parent coordinates and a base range in metres. Zoom scales the range.

```js
nearby(parent, bounds, 45, group => {
  const { box, finish } = batch(group)
  for (const [x, y, z] of joints) box(materials.dark, x, y, z, .08, .04, .08)
  finish()
})
```

Build geometry inside the callback. The cluster releases its geometry and
instance buffers on eviction. Reuse world materials and textures. For a shape
used across clusters, call `sharedGeometry(shape)` once when creating it.
Its owner disposes it after the last use. Accents skip reflections and shadow casting.

The viewer indexes clusters at startup and when a district arrives. It keeps up to 32 and builds at
most two per interactive frame. Small builds matter because a single callback
can stall a frame. Visible candidates come first. Among similarly placed
clusters the viewer favors those already loaded. Spare slots keep recently
departed details hidden for quick returns.

### Adding a district

Give each district a stable name in the [catalog](../scene/districts/catalog.js).
Add a box in River coordinates around its scenery and import its entry
module with the `?district` suffix. The viewer fetches it within 250 m of
the box. Beyond 400 m it unregisters the clusters and releases their geometry.
Overlapping districts share the same 32 slots and two builds per frame.
The browser keeps imported code for repeat visits. Standalone HTML embeds it.

Use the supplied `batch`, `materials`, `surface`, `canvasMap`, `V`, `seedRandom`,
`sharedGeometry` and `night` uniform. Importing the whole scene or another
copy of Three.js adds weight to every affected download. Return a cleanup
function for district-owned materials and textures. Reuse them across builds
because cluster eviction only releases geometry and instance buffers.

Keep the module small enough to arrive before its fixtures come into view.
Local imports are bundled together, including images. Measure the first
approach and a direct teleport. A mounted district can still have clusters
waiting to build. Inspect the view during arrival and after a quick turn.

### Tyler Street

Start in [tyler.js](../scene/districts/tyler.js). Add a `detail(min, max, range, build)`
per small group of fixtures. The first two arguments are opposite corners
of a box in River coordinates. Keep expensive work inside `build`. The
example adds approximate metal caps along two roof edges from the city mesh.
Replace them if the surveyed buildings change.

Add `--focus performance/tyler-street.json` to both benchmark commands.
The route approaches Livefront, turns at night, leaves and teleports back.
Include poses for the densest new views in both runs.

## Benchmarking

See [Performance record](../runs/PROJECT.md#performance-record) for the run workflow.
Use installed Chrome with hardware graphics on the same computer throughout.

### Focus route

Append `--focus path.json` to include additional scenery. Each entry adds 180 frames
between two camera poses in River coordinates (x, y, z in metres, yaw and pitch
in radians). Zero looks toward negative Z. The camera ignores collisions.
An optional `"districts":{"tyler":true}` checks that Tyler is mounted at the
last pose of a segment. Use `false` to check release. You can check several
names at once when crossing a boundary.

```json
[
  {"from":[13.2,1.85,141,0.09,0.05],"to":[32,1.85,105,0.6,0.1],"night":false}
]
```

### Reading a report

The production preview loads with empty cache at 5 Mbps and 100 ms latency.
First movement is approximated by an altitude change after pressing E plus one
animation frame. Limits are 5 MB of startup downloads and 10 seconds to movement.
In v3, `startupBytes` counts the encoded response bodies of all HTTP requests
started by that frame, including pending and repeated downloads. The preview
must send Content-Length. A retry keeps the larger byte total. The bundle
fields describe the HTML alone. Use a fresh v3 baseline.

The instrumented viewer applies the same network limits to in-flight downloads,
warms up for 60 frames, then renders 1,080 fixed steps
across the river, walk, bridge, flight, turn and return segments. The flight
covers 329 m at about 110 m/s, turns 180° in half a second and returns at
night. Each pose checks the scene fog density and far plane against the
original visibility at that altitude and lighting. Custom shader effects
and missing silhouettes still need visual inspection. Counts include
reflections and postprocessing. The report pairs the slowest frame with its
own counts and records independent peaks.

| Profile | Drawing buffer | Peak draws | Peak triangles |
| --- | --- | --- | --- |
| Compact proxy | 560 × 1113 | 450 | 2,350,000 |
| Desktop | 2190 × 1369 | 590 | 5,000,000 |

These provisional ceilings allow roughly 10% above measured M1 Max workloads.
The host GPU cannot predict phone heat, bandwidth or sustained frame rate.

A slow load or replay gets one retry on the affected profile. Each replay
starts on a fresh page so the district must load again. Two slow loads,
two replays with p99 above 17 ms, or a frame over 25 ms recurring within two
frames of the same pose fail the check. The report retains both attempts.
Growth over 10% in segment peak draws or triangles, or total peak resource
counts, is advisory. Incompatible references skip relative comparisons.
