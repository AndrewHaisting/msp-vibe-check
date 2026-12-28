# Scenery and performance

Run `npm run viewer` and open `/?view=-644,17,-2068,.54,.26,54` on the printed origin. Switch to Night. Change `x = -18` to `x = -16` in [lotLight](../scene/places/tyler/yard.js). Press **R** to rebuild changed places and their affected tiles in place. Check the light pool and base together, then undo the edit. Reload the page for shaders or viewer code. A local reload restores the camera, light switch and animation clock.

Press **I** and tap streamed scenery. The panel shows the placing line, model users and active page. The map shows the tile grid, enabled triangles and resource use. Picking sees triangles through shader cutouts and ignores the permanent city. On the local viewer, `window.riverInspect.pick(x, y)` takes normalized screen coordinates (center 0,0, up positive). Use `window.riverInspect.snapshot()` for nearby sites and pool totals and `await window.riverReload()` for changed district IDs. A changed site layout requires a full reload, which **R** starts automatically. See [browser checks](../viewer/viewer.test.mjs).

## Adding scenery

Add a named builder to an existing recipe or create `scene/places/<name>/recipe.mjs`. The [file list](../scene/places/files.mjs) discovers it automatically. This is the shape of the [Graco recipe](../scene/places/graco/recipe.mjs).

```js
import { definePlace } from '../define.mjs'

function border({ make }) {
  make.plant('susan', [1, .7, -2], .66, 14)
  make.place('shrub', [2, .7, -3], 1.5, 22)
}

export const site = definePlace({
  id: 'garden', origin: [-1137, 60], floor: 1,
}, { foliage: [border] })
```

- [Species](../scene/library/species.mjs) can share a [model](../scene/library/models.mjs). Both calls take an ID, local position, height in metres and seed. Use a generic model when unsure. Pass `{ observation: { credit, url } }` to `plant` for a local record. Otherwise it’s an artistic choice.
- Draw a shared model once. Group small features with `make.detail(size, draw)` using their size in metres. [Cage lights](../scene/library/bulkhead.mjs) include mounts and spill.
- Supply `hold: 2` on the place to keep recognizable details at twice the usual distance within the loaded area. Supply `distant: drawProfile` with a named builder for a hand-drawn skyline. Use surfaces and lamps there. Otherwise the compiler keeps broad faces, crowns and lights.
- Use [mason](../scene/library/mason.js) and [walls](../scene/library/wall.js) for unique shapes. Group solids as `skin`, markings as `paint` and two-sided plants as `foliage`. See [materials](../scene/library/fabric.glsl), [surface noise](../scene/library/noise.js) and the [taproom’s](../scene/places/tyler/taproom.js) steel reflections and floor shadows.

### Placing a location

Choose a new location. Give the site a unique lowercase ID, [River](../scene/SURVEY.md) origin [x, z], heading around +Y in radians, and typical ground elevation `floor`. The compiler measures the footprint and cuts the surfaces at tile edges. Local Y stays at River elevation. Try a world pose with `?view=x,y,z,yaw,pitch,fov&sun=june`. Only field of view uses degrees.

Use `local([x, y, z])` inside a builder to convert survey coordinates. [Stone Arch](../scene/places/stone-arch/recipe.mjs) shares its station line with the permanent bridge and its [paint coating](../scene/library/painted-steel.glsl) with Hennepin. [Placement tests](../viewer/author.test.mjs) check the transforms.

Keep recipes deterministic with static local imports. The [compiler cache](../scene/engine/cache.mjs) checks imported files, compiler inputs and the models each district actually used. Files accumulate in `node_modules/.cache/river` until removed or a fresh `npm ci`. Use `RIVER_WORKERS=2 npm run viewer` to split cold misses. Test shared edits with [cache tests](../viewer/cache.test.mjs).

Set Minneapolis time in Help or append `&when=2026-10-10T16:00` to a view. The first repeated hour wins. Spring gaps are invalid. [Environment](../scene/engine/sun.js) supplies true solar angles, a render light (minimum daylight 3°, fixed night direction), month and approximate canopy state. Use it at load time like [woodland](../scene/river/woodland.js). Species flower windows affect streamed placements. Weather, water and turf stay summery.

### Walkable floors

Use `make.floor([left, top, right, bottom], elevation)` for the walking surface of a slab or tread. Draw the actual slab as well. For a ramp pass four elevations in the order top left, top right, bottom left, bottom right. Use `{ opening: true }` as the third argument wherever the outdoor grade could protrude through the floor. Leave the opening clear of any paving you draw yourself. Separate places cannot claim overlapping ground or cut into each other’s surveys.

Levels can stack. Keep individual risers below 36 cm. A level camera follows the surface down again. Vertical flight stays available. The [stairwell](../viewer/fixtures/stairwell.mjs) crosses two grid lines and includes a basement. [Walking checks](../viewer/walk.test.mjs) also replay the path from Tyler Street under the Crown sign and through the patio door to the bar.

### Tyler Street

[Tyler](../scene/places/tyler/recipe.mjs) replaces city buildings within `coverage` [left, top, right, bottom]. Its `ground(x, z)` supplies walking elevations. The optional `surround` extends the survey and blends the edge. Setting it equal to coverage as at [Miller Textile](../scene/places/miller/recipe.mjs) keeps a two-meter material transition and joins the street grade to the terrain. Match neighboring grades. Use a local rectangle `vergeCut` in the same format as `coverage` to keep trail grass out of paving, as at [Bluff Park](../scene/places/bluff-park/recipe.mjs). The [compiler](../scene/engine/compile.mjs) derives cheaper views. [Streaming](../scene/engine/stream.js) loads whole foundations, selects refinements by projected size and releases unused pages.

## Benchmarking

Follow the [run workflow](../runs/PROJECT.md#performance-record) and run `npm run viewer:test`. Use hardware Chrome on the same machine. The compact profile uses the host GPU. Verify sustained performance, first movement and touch on a [connected phone](MOBILE.md) before promotion.

For an edit comparison, install dependencies in a baseline checkout. From the candidate run `node performance/compare.mjs BASELINE_PATH .overnight-viewer/pair compact` with a fresh output folder. Use `desktop` for the larger profile. Inspect paired WebPs and `report.json`. A nonzero exit flags views with over 0.5% of pixels changing by more than 20 channel levels or mean maximum channel change above 1. Review intentional changes too.

The [comparison](compare.mjs) alternates builds twice in one browser. First arrivals include loading and district shader cache misses. Synchronized batches estimate total rendering time and spare milliseconds against 60 Hz. Check CPU and repeat drift warnings before trusting deltas. This cannot isolate GPU time, detect all interference or predict phone thermals, memory limits and driver behavior.

### Focus route

Append `--focus performance/tyler-street.json` to both benchmarks or use [the crossing](crossing.json) or [East Hennepin](miller.json) in place of [Tyler Street](tyler-street.json). Each segment interpolates 180 frames between world poses [x, y, z, yaw, pitch]. Zero yaw faces −Z. `districts` checks mount or release at the end.

### Reading a report

[Targets](targets.mjs) cover initial movement at 5 Mbps and 100 ms latency, cold arrival and a 60 Hz frame with room for input. Inspect both attempts after a miss. Draw and triangle growth is advisory. Preserve resolution and visibility.

Run `node performance/<script>.mjs .overnight-viewer/<new-folder>` in isolation.

| Script | Measures |
| --- | --- |
| [journey](journey.mjs) and [transit](transit.mjs) | First arrival, flight and return |
| [interaction](interaction.mjs) | Turn latency. Supply a fresh JSON filename instead of a folder. |
| [residency](residency.mjs) | WebGL storage requests through release |
| [scale](scale.mjs) | 1, 10 and 100 distributed copies. Two return pans check the cost of visible distant geometry. Come to rest after each to check eviction. |
| [burst](burst.mjs) | Eight arrivals of 25 cached tiles by day and night. Separate passes time frames and check the color handoff. |
| [headroom](headroom.mjs) | Detail per block. Append lamp counts per bay, e.g. `--capture --garden 120 240`. Use `--adjacent` for four blocks. |
| [edit](edit.mjs) | Save to visible night frame at three scales. Omit the folder. An optional argument selects a checkout. |
| [competition](competition.mjs) | Six contenders under different admission and memory limits |
| [night](night.mjs) | Dense planting and lights during the Tyler turn |
| [commute](commute.mjs) | Cold crossing, park arrival, Five Watt, Livefront and a night return with resource release. Append the profile name. |
| [uploads](uploads.mjs) | Large texture transfers by frame. Supply a fresh JSON file and optionally a checkout and profile. |

### Late arrivals

The burst fixture puts a red distant roof and a blue near roof on the same plane. It returns to all 25 buildings at once, with their packets still in memory, and reports submission time and frames until settled. Construction can use up to 18 steps a frame. Captures made with the journal API wait for the final state.

The separate image pass samples a 96 × 96 square every frame. Count red and blue on the linear color attachment before glare mixes adjacent colors. The final image must also change gradually. Read `tone` as the largest step in the displayed mean blue minus red, divided by its change from start to finish. A single-frame replacement scores 1. Readback and WebP encoding stay out of the timing pass. The fixture tests arrival under pressure. Check visible changes in the real city with the [Mill District flight](REFERENCE.md) and the local focus routes.
