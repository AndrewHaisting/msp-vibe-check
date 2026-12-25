# Minneapolis, from Camden to Ford and out to Earth

Run `npm ci` and `npm run viewer` at the repository root. Reload after edits.
For an offline copy, run `npm run scene` and open `scene/index.html`.
See the [viewer guide](../viewer/README.md) for flight and lighting controls.

Open in afternoon light, 1.85 m above the Mississippi. Select **River** to
cruise upstream or downstream, **Walk** to land on West River Parkway or
**Lift off** to climb out of the valley. Choose **Free flight** to stop the
guide and look around. The moon switches on the sign, bridge, moving
headlights and city lights without moving the camera.

The [historical journal](../runs/astra-overnighter-conversion/inputs/evidence.md)
covers [Astra’s original river study](https://github.com/AndrewHaisting/landing-site/tree/5bc9c073dcd49e8a5df677b2382a4e7b9350cc07/concepts/river).
The [One River journal](../runs/005-one-river/README.md) describes the
integration of the river, walk and flight. See [survey notes](SURVEY.md) for fitted dimensions, estimates
and data preparation, and [sources](SOURCES.md) for assets and licenses.

## Scene structure

| Files | Responsibility |
| --- | --- |
| `bridge.js`, `alignment.js`, `deck.js` | Suspension bridge, curved grade, skew and shared construction geometry |
| `sign.js`, `lettering.js`, `bulbs.js` | Folded cap, enamel, custom outlines, 1,044 lamps and illuminated tubes |
| `landscape.js`, `bank.js`, `grove.js`, `city.js` | Island terrain, shoreline, tree shapes, buildings and crossings |
| `atmosphere.js`, `sky.js`, `water.js`, `reflection.js` | Light, wind-driven sky, moving water and mirrored scene |
| `river/`, `reach.js` | Terrain, crossings, stepped pools, rapids, islands and river course |
| `parkway/` | Footway, grading, trees, First Bridge Park, post office and lighting |
| `avenue/` | Both road approaches, six lanes of traffic, projected shadows and lamps |
| `ascent.js`, `globe.js`, `planet.glsl`, `atlas.js` | Climb, transported world coordinates, geographic sampling and image readiness |
| `quality.js`, `detail.js` | View and reflection culling, detail selection and fixed geometry |
| `film.js` | Exposure, highlight diffusion and glow, with a direct rendering fallback |

## Navigation

`createWorld(renderer)` in `main.js` assembles the local models. The viewer
warms the night pass, then awaits `world.ready()` before revealing the
first frame. Both the development server and the standalone export stream
the asset packets within a single HTML response.

- `update(seconds, night)` animates the world. Reduced motion holds the clock
  still. `render(camera)` sets the clipping planes, selects visible detail,
  reflects the local scene in the relevant pool and applies the film pass.
- `metersPerUnit` is one. Y points up from the upper pool, X roughly
  downstream and positive Z toward downtown. The horizontal origin is near
  the sign. The opening eye is at (13.2, 1.85, 141).
- `camera.frame(aspect, eye)` supplies the opening target or the yaw and pitch
  during ascent, plus the vertical field of view. `camera.climb` maps between
  height and travel time. The 18,000 km stop is a pause in guided flight.
- `path` exposes the 471.94 m footway. Use `nearest` for a landing station,
  `place` to stay on the pavement and `bearing` to follow the bends.
- `constrain(position, previous)` moves the proposed eye in place. In low
  flight the viewer checks steps of at most 0.96 m against the water, terrain,
  Hennepin deck and lower tower shafts. Smaller objects, other bridges,
  buildings and traffic are passable. River guidance also uses a precomputed
  clearance field. After changing fixed structures run the following in order.

```sh
node scene/tools/headroom.mjs
node scene/tools/clearance.mjs
node scene/tools/launches.mjs
npm run viewer:test
```

Free flight eases from travel along the lens to level travel between 36 and
168 m. The detailed city has a local ground surface. Beyond 12.5 km from
the opening the minimum eye height is 1.64 m above the ideal sphere.
`travelGlobe` carries the camera axes along great circles beyond the local
20 km chart. It can cross either pole and the far side of Earth. At low
altitudes outside Minneapolis the imagery is coarse and there is no
street-level reconstruction. The river and walk guides route back to the
survey. Lift off can start on the far side of the globe.
