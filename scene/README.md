# Hennepin Avenue river scene

Run `npm ci` and `npm run viewer` at the repository root. Reload after edits.
For an offline copy, run `npm run scene` and open `scene/index.html`.
See the [viewer guide](../viewer/README.md) for flight and lighting controls.

The scene comes from [Astra’s final river study at `5bc9c07`](https://github.com/AndrewHaisting/landing-site/tree/5bc9c073dcd49e8a5df677b2382a4e7b9350cc07/concepts/river).
It opens in afternoon light, 1.85 m above the Mississippi. Fly right to
pass under the bridge, or rise above the railing before crossing onto the
walk. Use the moon to see the illuminated sign from the same position.

The [historical journal](../runs/astra-overnighter-conversion/inputs/evidence.md)
covers the original work through that revision. The port into this viewer
came later. See [survey notes](SURVEY.md) for fitted dimensions, estimates
and data preparation, and [sources](SOURCES.md) for assets and licenses.

## Scene structure

| Files | Responsibility |
| --- | --- |
| `bridge.js`, `alignment.js`, `deck.js` | Suspension bridge, curved grade, skew and shared construction geometry |
| `sign.js`, `lettering.js`, `bulbs.js` | Folded cap, enamel, custom outlines, 1,044 lamps and illuminated tubes |
| `landscape.js`, `bank.js`, `grove.js`, `city.js` | Island terrain, shoreline, tree shapes, buildings and crossings |
| `atmosphere.js`, `sky.js`, `water.js`, `reflection.js` | Light, wind-driven sky, moving water and mirrored scene |
| `film.js` | Exposure, highlight diffusion and glow, with a direct rendering fallback |

## Navigation

`createWorld(renderer)` in `main.js` builds the world. The viewer owns input,
the camera and the render loop. The world supplies these fields.

- `scene` and `update(seconds, night)` supply and animate the world.
- Optional `ready()` finishes loading the flight after an invisible first
  render. The parser delivers the larger images from the same document
  during scene construction. `atlas.js` starts uploads as they arrive.
  The river stays hidden until all images and day lighting are ready.
- Optional `render(camera)` draws the current frame. Astra uses it to set
  the near plane and apply the film pass. The viewer calls
  `renderer.render(scene, camera)` for worlds that omit it.
- `metersPerUnit` gives the physical scale. Here one unit is one meter.
  Y points up from the water, X runs roughly downstream and positive Z
  follows the bridge toward downtown. The horizontal origin is near the sign.
- `camera.position` and `camera.up` are Three.js vectors in scene coordinates.
  `camera.frame(aspect)` returns a world-space target and vertical field of
  view in degrees. The opening follows the sign on narrow screens. The
  optional second argument gives the current eye. Above the water the
  guided frame returns yaw, pitch and field of view directly.
- Optional `camera.climb` maps elevation to travel time and back. The
  viewer follows this reversible curve on vertical input. Press again to
  dip below the opening height after returning to the starting point.
  The menu uses `camera.views` pairs of metres and names. The final
  entry is the first guided destination. After lateral movement,
  `camera.returnPath(eye)` gives a series of safe approach points to
  reach the vertical above the opening before the next guided trip.
- `constrain(position, previous)` adjusts each proposed flight step of at
  most 0.96 m in place around the structure. Above `climb.clearAbove`
  a single step may traverse a much larger vertical distance. The previous position is read-only. Both vectors
  are reused.

In `navigation.js` the island boundary slopes toward the bridge to reach
the end of the walk while keeping the camera clear of the bank. The deck
collision limits follow the modeled skew and grade, with clearance for
the rails and girders. Smaller objects such as cables and lamps remain
passable. The near plane ranges from 0.18 m near the structure to 0.64 m
over open water. Above the towers the near plane grows with altitude.
The far plane reaches at least 18 km and follows the geometric horizon.
