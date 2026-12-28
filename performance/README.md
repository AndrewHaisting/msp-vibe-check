# Scenery and performance

Run `npm run viewer` and open `/?view=-644,17,-2068,.54,.26,54` on the printed origin. Switch to Night. Change `x = -18` to `x = -16` in [lotLight](../scene/places/tyler/yard.js). Press **R** to rebuild changed places and their affected tiles in place. Check the light pool and base together, then undo the edit. Reload the page for shaders or viewer code. A local reload restores the camera, light switch and animation clock.

Press **I** and tap scenery. The panel shows the placing line, model users and active page. The map shows the tile grid, enabled triangles and resource use. Picking sees triangles through shader cutouts. It also follows the active grass buffer, including blade bend and seasonal flowers. On the local viewer, `window.riverInspect.pick(x, y)` takes normalized screen coordinates (center 0,0, up positive). Use `window.riverInspect.snapshot()` for nearby sites and pool totals and `await window.riverReload()` for changed district IDs. A changed site layout requires a full reload, which **R** starts automatically. See [browser checks](../viewer/viewer.test.mjs).

The controls become available as soon as the camera can move. For a still in the local viewer, wait for `canvas[data-settled]` after the next rendered frame. This includes the final light and reflection update. A failed request leaves the view interactive and offers Retry.

## Adding scenery

A place groups the work a person wants to edit. A tile groups what the engine can load, draw and light together. Use the [size guide](#choosing-the-size-of-a-place) to name the place. Let the compiler find the tiles. Put shared models, profiles and finishes in [the library](../scene/library). Keep common surveys and dimensions in [geography](../scene/geography) so a path, a bridge and navigation can use the same coordinates.

Add a named builder to an existing recipe or create `scene/places/<name>/recipe.mjs`. The [file list](../scene/places/files.mjs) discovers it automatically. To try it, save this example as `scene/places/garden/recipe.mjs`. It adds two plants on the [Graco](../scene/places/graco/recipe.mjs) island.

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

Reload the local viewer after adding a folder. Open `/?view=-1135,2.9,60,0,-.4196,56` on its printed origin. Press **I** and pick the shrub in the center. Look for `garden`, `shrub`, `border` and line 5. Change its height from 1.5 to 1.49 and save. The compiler should rebuild only this place and tile `-9,0`. The [guide test](../viewer/cache.test.mjs) checks both the edit and reuse of the original when you undo it. Remove the example folder when finished.

- [Species](../scene/library/species.mjs) can share a [model](../scene/library/models.mjs). Both calls take an ID, local position, height in metres and seed. Use a generic model when unsure. Pass `{ observation: { credit, url } }` to `plant` for a local record. Otherwise it’s an artistic choice.
- Draw a shared model once. The viewer reserves room for nearby details and compares their distance across tiles when draw calls run short. Group small features with `make.detail(size, draw)` using their size in metres. [Cage lights](../scene/library/bulkhead.mjs) include mounts and spill.
- Use `hold: 2` to request full tiles and recognizable details from twice the usual distance. This also spends the tile’s normal memory, draw and shadow budget sooner. Neighbors in a shared tile still fade at their own distance. The [Main Post Office](../scene/places/main-post-office/recipe.mjs) uses 1.8 so its recessed windows remain distinct across the river. Supply `distant: drawProfile` with a named builder for a hand-drawn skyline. Use surfaces and lamps there. Reuse the same window, parapet and sign builders as the [mills](../scene/places/mills/recipe.mjs). Without a hand-drawn version the compiler keeps broad faces, crowns and lights.
- Where detailed ground replaces the city survey, roofs blend over 80 m outside the detailed area. A narrower field of view brings back the detail. Set `hold` to keep important fittings visible, as at [Tyler Street](../scene/places/tyler/recipe.mjs). A held area uses a 55 m transition. On departure the engine keeps the detail for 90 m farther. Turning around midway keeps the two roof layers in balance until the camera crosses the other threshold.
- Use [mason](../scene/library/mason.js) and [walls](../scene/library/wall.js) for unique shapes. Group solids as `skin`, markings as `paint` and two-sided plants as `foliage`. See [materials](../scene/library/fabric.glsl), [surface noise](../scene/library/noise.js) and the [taproom’s](../scene/places/tyler/taproom.js) steel reflections and floor shadows.

- For beams, glazing and folded faces like the [mills](../scene/places/mills/recipe.mjs), use `const frame = make.sections()`. Supply a local center and dimensions to `frame.box(tint, x, y, z, width, height, depth)`, endpoints to `frame.beam(tint, a, b, width, height)` or four corners to `frame.panel(tint, corners)`. A box or beam stays whole. Use panels or `frame.loft(tint, rings)` for long continuous surfaces that should be cut at tile edges. Ring order determines which edges connect. `make.sections({ range: 160 })` gives small fittings a viewing distance in metres adjusted for zoom. The compiler keeps whole models together, clips profiles and records the builder line in both cases. For survey coordinates use `make.sections({ survey: [x, z, dx, dz] })` with the origin and forward direction of that survey. For city coordinates supply `[0, 0]`. The frame conversion rotates the face normals and preserves the water level of that survey.
- Use `make.sections({ motion: track(point, options) })` for vehicles on a fixed route like the [Green Line](../scene/places/washington-avenue-bridge/green-line.mjs). Import [track](../scene/library/track.mjs) and supply a station function returning local [x, y, z] in metres. Set `start`, `period`, `phase` and the car `offsets` in metres and `speed` in metres per second. Set `base` to half the distance between trucks. Give the local Z range of visible track in `clip`, the vehicle overhang from its center in `margin` and the stations of any sharp changes in slope in `breaks`. Build one car around the origin with positive Z forward. The compiler shares that geometry among cars. Check both ends of the track with the inspector.
- For a bridge that shades the channel, call `frame.shadow(width, elevation)` once with the full deck width and the deck elevation above datum. The tile containing the survey origin keeps the span axis, even when the detailed metalwork is out of range. For connected steelwork keep a common survey origin wherever two members have coincident faces. Both [Nicollet rail bridges](../scene/places/nicollet-railroad-bridge/recipe.mjs) use `make.sections({ riveted: true })` to draw the backing and rivet plates together. See [Lowry Avenue](../scene/places/lowry-avenue-bridge/recipe.mjs) for a single span declaration across a curved promenade.
- For maps, menus and storefront signs, ask for `signs` beside `make`. Call `const place = signs.stamp(key, width, height, draw)` with a unique design key inside the place and a pixel size. After placement, the compiler records `draw(ctx, width, height)` using the [supported drawing commands](../scene/library/ink.js). Use `lettering` for fitted text. For a custom font, set `ctx.font` and use `fitText` as at the [Nicollet Island Inn](../scene/places/nicollet-inn/recipe.mjs). The browser measures the font when painting. Call `place(center, right, up, glow)` with a center in River coordinates, two full span vectors in metres, and optional night emission. The [cinema posters](../scene/places/st-anthony-main/cinema.js) share a drawing in each tile. The browser paints the sheet when requested and releases it with the tile. For large collections like the [Washington Avenue paintings](../scene/places/washington-avenue-bridge/recipe.mjs) or sets where every design repeats in multiple tiles, the compiler packs the designs before cutting tiles. The [Stone Arch entrances](../scene/places/stone-arch/signs.mjs) use the same plaque, date tablet and path stencils. Reuse the key when placing a second copy. The engine loads one copy of each shared sheet and keeps the ordinary print range even when the structure is held farther away.
- On a concrete or steel section, pass a negative glow for blue uplighting. The [St. Anthony Falls Bridge](../scene/places/st-anthony-falls-bridge/recipe.mjs) varies it along each stem. Check the color at the pier and from the opposite bank. The distant model keeps that accent. A thin rail can show up in the skyline even when its shadow comes only from the detailed rail.
- Builders can take `landscape` alongside `make`. Give `landscape.pool(x, z, scale)` or `landscape.shade(x, z, radius, strength)` coordinates in the **River frame**. The compiler clips the marks to the receiving tiles. Their catalog records paint the shared ground map once, so a light on the pavement stays in view after its pole leaves the draw budget.

- Use `landscape.grass(x, z, height, angle)` for a fixed tuft with an angle in radians. Use `landscape.garden(x, z, height, width)` for a shrub rooted in terrain and `landscape.tree(x, y, z, height, width, shrub)` for a planted tree or shrub on a raised bed. Supply River coordinates. The width factor scales the crown. Existing survey beds have a `plantingOrder` to reproduce the original seed sequence. New beds can omit it. Keep their builders deterministic.
- If two surveyed strips overlap at the same height, use `pave(context, id, { paintOrder })` to draw the lower number first. [Dinkytown](../scene/places/dinkytown-greenway/recipe.mjs) identifies the approach by its first survey point so the stripes meet in the same order when a tile boundary moves. This only orders strips of the same place and surface.
- Calling `pave(context, id)` also registers the [mapped margins](../scene/geography/margins.js) belonging to the walk. Each tile keeps ranges into the common line survey. The [meadow](../scene/library/meadow.js) grows from that tile list near the viewer and reuses a single draw. Preserve `vergeCut` for paved replacement areas. The 010 river walks use a parking and sand mask for growing grass. The wider street and bridge clearances apply to trees and bank stones.

The path builder also assigns the [infill crowns](../scene/geography/crowns.json). For a site with existing paving such as [Water Power Park](../scene/places/water-power-park/recipe.mjs), call `plantWalk` directly. The [island survey](../scene/geography/nicollet-groves.mjs) preserves the growth order of trees shared by the foreground banks, including the measured branches. The [shared renderer](../scene/engine/island-trees.js) grows branches once per root and keeps the source on each shuffled branch and leaf. Its two shade maps cover the river. A new planted street tree generally needs just a `landscape.tree` call.

For a lamp or bench on a mapped street, take the builder context and call `const path = streetFurniture(context)` from the [shared library](../scene/library/street-furniture.mjs). Each placement in [Boom Island’s promenade](../scene/places/boom-promenade/recipe.mjs) has one editable line. Use River X and Z in metres. The builder samples the terrain and converts the result to the place frame. `path.lamp(x, z)` makes a path light with its pool. Pass `true` as the third argument for a taller road lamp. `path.fixture('bench', x, z, angle)` aligns the slats with (cos angle, sin angle) in XZ, with angle in radians. `path.fence(x, z, endX, endZ)` and `path.wall(x, z, endX, endZ)` follow the intervening grade. Moving one light across a grid line transfers the post and repaints the affected pools. Nearby lights keep their positions.

Mapped [street reaches](../scene/geography/walks.mjs) join the survey before it is divided among places. [Pave](../scene/library/pave.mjs) follows the measured triangles. It carries the width, surface and distance along the original path through a tile cut. A click on the shared draw still resolves to the contributing builder. Neighboring tiles share a fading distance measured from the paving. Roof heights affect the buildings independently. In a high view the engine makes extra room in the viewing distance for roofs and façades while small fittings still use their projected size.

The [West River promenade](../scene/places/west-river-promenade/recipe.mjs) spans 694 m along one grade, from the upper park to the Water Works junction. The curb, lawn, bike lane and seat use the same stations and crossing cuts. Keep them together so that a bend cannot separate the edges. Use [pavingStrips](../scene/library/strips.mjs) with surveyed rows of positions, distances along and across the path, and margins. The compiler interpolates the original normals and distances at each cut. Set `survey: true` for the aerial overlay.

If the river terrain already accounts for the grade, call `make.reserveGround([left, front, right, back])` in local coordinates for the occupied area. A winding strip can reserve several rectangles. They may meet a neighboring survey edge. An overlap with another place’s ground or underground opening fails compilation. This reserves the area without changing the river’s elevations.

### Shared sunlight

The compiler measures the surfaces, fittings and models that need detailed light. Tiles with overlapping footprints in the sun’s view use a common shadow map. An adjacent tile can cast a shadow across the edge, including through a doorway. The near projection stays centered on the visitor. The broad projections stay fixed while the camera moves. Only occupied groups allocate maps. They share up to 16 MiB on desktop and 4 MiB on compact.

For an arm’s length view beside a landmark, the engine normally uses its measured size to set the camera’s near plane. [Stone Arch](../scene/places/stone-arch/recipe.mjs) extends that area past its masonry to the adjoining lock wall with `closeArea: [left, top, right, bottom]` in local metres. This changes depth precision and near clipping. The compiler still measures the actual scenery for tile assignment and lighting.

For a large foreground survey surrounded by distant streets, set `shadowArea: [left, top, right, bottom]` in the place’s local frame. This gives the broad projection its center and diagonal and limits the area sampled for sky lighting. The [Tyler survey](../scene/places/tyler/recipe.mjs) uses its original 384 × 296 m lighting rectangle inside a much larger area of trees and housing. Tile assignment and measured bounds still include those streets. Leave the option out for ordinary places.

### Roofs and towers

For a simple extruded building, use `make.block(path, base, top, floors, tint, kind = 0, raised = false)`. Supply an array of local [x, z] pairs, two elevations in metres, the storey count, a hex color and an optional [wall finish](../scene/library/wall-finishes.js). Use `raised` for a setback that begins above the street. Freestanding walls extend to meet the land. A roof line visible across the city goes into a shared draw with an entry for each tile. The engine charges its geometry and shadows even when all the nearby fittings have unloaded.

The [North Loop](../scene/places/north-loop-roofs/recipe.mjs) reads footprints from the [roof survey](../scene/geography/roof-survey.mjs). The nearest named origin groups plans for editing. These are approximate work areas. Use [surveyBlocks](../scene/library/high-rise.mjs) for plans already in city coordinates. A custom building can keep a surveyed outline for shadow casting alone, as at the [post office](../scene/places/main-post-office/roof.mjs). A recognizable profile like [Wells Fargo Center](../scene/places/wells-fargo-center/recipe.mjs) belongs in its own place. Keep setbacks, fins and upper lights in the same frame.

### Choosing the size of a place

Start with a name someone could use to arrange a meeting. A garden, a theater and a bridge can each have one recipe. **About 30–230 m on the long side** covers six of the first eight places. Use that range as a starting point. The compiler owns the grid. Moving a joint or changing the tile width should never change the list of places.

Keep separate builders in one folder when they use the same survey line, repeat at the same stations or need to meet at a precise joint. One bridge can cross many tiles. At Stone Arch every bay follows one curve, so the rail and standards use the same stationing. Keep the large Guthrie building together too. Its theater, cantilever, lobby glass and plaza have separate builders and one frame. Move a reusable lamp, truss section or bench into the shared library.

Split a recipe when two destinations have separate entrances, reference drawings or ground surveys and a change to one repeatedly makes the other slow to edit. Start by moving independent builders. Keep a shared street grade in geography. Merge two small folders if their only names are grid numbers or if moving a door always means editing the same threshold in both. A long road or path can follow one named reach between real junctions. Use a separate recipe for a landmark beside it.

The [I-35W crossing](../scene/places/st-anthony-falls-bridge/recipe.mjs) spans 1,712 m in its survey frame and touches 27 tiles at 128 m. Both decks share the same curve, crossfall and lamp stations. [University Avenue](../scene/places/university-avenue-overpass/recipe.mjs) above it and [Bluff Street](../scene/places/bluff-street-tunnel/recipe.mjs) underneath have their own station lines and floors. Each can change independently of the freeway.

On [Third Avenue](../scene/places/third-avenue-bridge/recipe.mjs), the roadway and six overlooks follow one surveyed reverse curve. The [alignment](../scene/places/third-avenue-bridge/alignment.mjs) lives with the crossing. The [footways](../scene/places/third-avenue-bridge/walks.mjs) use the same curve to place the paired aluminum panels and aim the shadows on the pavement. Keep them together. The [Main Street stairs](../scene/places/main-stairs/recipe.mjs) follow a separate street survey.

The two continuations of Hennepin use the same [pavement helper](../scene/library/carriageway.mjs). [East Hennepin and First Avenue](../scene/places/east-hennepin-and-first/recipe.mjs) follow one pair of island profiles for about 346 m. The stops, lamp positions, piers and lane lines all refer to those profiles. [Hennepin at First Street](../scene/places/hennepin-at-first-street/recipe.mjs) has its own survey and crosswalks on the other bank. A change to one approach can leave the other in the cache.

The [Friendship Bell](../scene/places/friendship-bell/recipe.mjs) and [Hall’s Island lighthouse](../scene/places/halls-lighthouse/recipe.mjs) are smaller exceptions. The compiler measures roughly 7 m and 13 m across in plan. Each has its own approach, survey and close details. The four [Boom Island shelters and comfort station](../scene/places/boom-shelters/recipe.mjs) share a plan and a builder. At the long end, keep both [Island Avenue crossings](../scene/places/island-crossings/recipe.mjs) and the painted cut in one recipe. They span about 262 m in Z and share the track height, crossbuck design and crossing stations.

The mapped walks follow the same rule. At the furniture pass the 63 local stretches from Plymouth Avenue to Washington Avenue measured 208 m at the median. The longest measured 292 m. A bend in the route or a parallel side street can push a place beyond 230 m. Keep it together if it still reads as one destination and an edit changes just the nearby tiles.

On the outer river, [East Bank Trail](../scene/places/east-bank-trail/recipe.mjs) and [North Second Street](../scene/places/north-second-street/recipe.mjs) each cover a longer stretch of survey between junctions. The named origins group the closest segments. They are editing boundaries, with no effect on the spacing of the paint or the size of a tile. Keep the playing surface with [DeLaSalle Stadium](../scene/places/delasalle-stadium/recipe.mjs) even where another street is closer.

These measurements are from the eight-place Mill District check on an Apple M1 Max. Each of three trials changed the first color in the selected builder in a disposable copy, then ran a new Node process with a warm compiler cache and one worker. Times include the compiler and repacking affected tiles. They exclude disk export to the viewer, browser reload and first draw. An unchanged build took 68 ms at the median. Extents are measured in local axes and rounded outward to a 4 m grid.

| Place at this check | Extent in m | Tiles changed / occupied | Median | Editing boundary |
| --- | ---: | ---: | ---: | --- |
| Bluff Park | 32 × 36 | 1 / 1 | 95 ms | The plaza and ramp meet at one landing. |
| Graco Park | 44 × 48 | 1 / 2 | 121 ms | Two planting groups. Editing the bed soil leaves the western tree alone. |
| Miller Textile | 56 × 84 | 4 / 4 | 297 ms | Window bays repeat around one building. The street and terrace have their own files. |
| Guthrie | 116 × 168 | 2 / 5 | 210 ms | One building with several distinct volumes. |
| Mill Ruins Park | 200 × 84 | 3 / 4 | 704 ms | The wall, grating and lower walk depend on the same raceway. |
| Mills | 228 × 84 | 2 / 4 | 382 ms | The mill fronts share a survey and skyline. Keep the park and theater independent. |
| Stone Arch Bridge rail and standards | 300 × 560 | 7 / 7 | 168 ms | One rail color runs the length of the bridge. |
| Tyler Street | 912 × 792 | 4 / 59 | 1,681 ms | The taproom and streets share a graded survey. The surrounding houses and trees make this a costly editing unit. |

The Mill Ruins recipe took four times as long to rebuild as the Stone Arch railings. Dense repeated work can dominate compilation. Tyler is a useful warning. Its outer streets and planting remain part of a common terrain survey, and the builder still runs on every edit to Livefront. When starting a similar area, give the adjoining blocks their own names and keep terrain ownership clear before detailing individual doors.

To repeat the test on any selection of places, give [the edit benchmark](places.mjs) a fresh report path and a list of folders or builder files relative to `scene/places`. Choose files with an active six-digit color. Review the compiled IDs and the changed URLs alongside the time.

```sh
node performance/places.mjs .overnight-viewer/places.json graco bluff-park miller stone-arch tyler/front.js mills mill-ruins guthrie
```

### Checking tile cost

Run `node performance/grid.mjs .overnight-viewer/grid.json` with a fresh filename. Optional numbers after the filename select widths in metres. The command times each recipe with its real origin and heading. It compares the surface cuts, verifies that instances survive, compiles the whole city at each width and checks a second build for cache misses. Compare individual cuts separately from whole-city build times, which depend on the existing cache.

| Width | Occupied tiles | Extra surface triangles | Candidate tiles p95 | Candidate bodies p95 | Base draws p95 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 64 m | 3,789 | 178,862 | 201 | 3.43 MB | 850 |
| **128 m** | **1,653** | **85,357** | **71** | **2.97 MB** | **433** |
| 192 m | 940 | 58,918 | 40 | 3.40 MB | 390 |
| 256 m | 616 | 39,276 | 28 | 3.31 MB | 350 |

These are the 245 places in 011. All four widths preserve 251,408 placements. The last three columns use 7,200 poses, counting the standard ride once and each of the three focus extensions once. They describe demand before the engine selects tiles. A body is a compressed tile packet. Shared assets, pavement and later details have separate costs. Each percentile is independent. At 128 m the camera asks for the fewest bytes at p95. A larger tile can bring a whole block along for one corner. A smaller tile splits more surfaces and costs more draws.

For a long span follow the [Hennepin survey](../scene/places/hennepin-avenue-bridge/recipe.mjs) across tile edges. Keep an assembly together if it projects a single light or shadow map, like the [Grain Belt sign](../scene/places/grain-belt-sign/recipe.mjs). Its anchor keeps the folded sheet, tubes, trestle and distant model in one tile even when the grid moves. Its cost still counts. Use a separate [focus route](#focus-route) for close views, the [paired walks and flights](REFERENCE.md) for appearance, and [phone measurements](MOBILE.md) before promotion.

### Placing a location

Choose a new location. Give the site a unique lowercase ID, [River](../scene/SURVEY.md) origin [x, z], heading around +Y in radians, and typical ground elevation `floor`. The compiler measures the footprint and cuts the surfaces at tile edges. Local Y stays at River elevation. Try a world pose with `?view=x,y,z,yaw,pitch,fov&sun=june`. Only field of view uses degrees.

Use [geography](../scene/geography/) for survey data shared by more than one location or needed to shape terrain. Take heights from the [survey triangles](../scene/geography/heights.mjs) in a builder. Crossings share [floor lookup](../scene/geography/floors.js) with walking. The [path layout](../scene/geography/lines.js) supplies measured centerlines and widths. Keep buildings, fixtures and planting in their own places. [Sky, sunlight and the city maps](../scene/environment/) span the city.

Use `local([x, y, z])` inside a builder to convert survey coordinates. [Stone Arch](../scene/places/stone-arch/recipe.mjs) shares its station line with the permanent bridge and its [paint coating](../scene/library/painted-steel.glsl) with Hennepin. [Placement tests](../viewer/author.test.mjs) check the transforms.

Keep recipes deterministic with static local imports. The [compiler cache](../scene/engine/cache.mjs) checks imported files, compiler inputs and the models each district actually used. Files accumulate in `node_modules/.cache/river` until removed or a fresh `npm ci`. Use `RIVER_WORKERS=2 npm run viewer` to split cold misses. Test shared edits with [cache tests](../viewer/cache.test.mjs).

Set Minneapolis time in Help or append `&when=2026-10-10T16:00` to a view. The first repeated hour wins. Spring gaps are invalid. [Environment](../scene/environment/calendar.js) supplies true solar angles, a render light (minimum daylight 3°, fixed night direction), month and approximate canopy state. Use it at load time like [woodland](../scene/library/woodland.js). Species flower windows affect streamed placements. Weather, water and turf stay summery.

### Walkable floors

Use `make.floor([left, top, right, bottom], elevation)` for the walking surface of a slab or tread. Draw the actual slab as well. For a ramp pass four elevations in the order top left, top right, bottom left, bottom right. Use `{ opening: true }` as the third argument wherever the outdoor grade could protrude through the floor. Leave the opening clear of any paving you draw yourself. Separate places cannot claim overlapping ground or cut into each other’s surveys.

For curved walks or bridges, call `make.deck(rows)` with pairs of left and right edge points [x, y, z] in River coordinates, in walking order. Each pair connects to the next. The elevation lookup sees the strip before its mesh arrives. The [Main Street stairs](../scene/places/main-stairs/recipe.mjs) use separate strips for four flights, three turns and the upper exit. Use `make.floor` for indoor levels and ground openings.

Use `make.deck(rows, { walkOnly: true })` for a trail that carries walkers across a cut but keeps the normal trail camera. This registers the walking surface without changing the near clipping plane as the visitor steps onto it. The [island trusses](../scene/library/island-trusses.mjs) use this setting on the planks, adjoining sidewalks and concrete approaches.

Use the drawn edges of a pavement to carry visitors over open water. At the [east channel](../scene/places/east-hennepin-and-first/recipe.mjs) the two narrow inside walks continue across the abutment. The terrain already supports the outside walks on land. Clip their decks to the water crossing and check both directions from before the first joint.

Where a cut passes under a street, keep the path below open. The [Nicollet Street overpass](../scene/places/nicollet-street-bridge/recipe.mjs) uses `make.deck(rows, { above: 11.85 })` so the street supports visitors only once their eye elevation reaches 11.85 m. The [rail embankments](../scene/library/island-rail.mjs) use `{ solid: true }` to support visitors all the way down to the terrain. The [west river wall](../scene/places/west-river-wall/recipe.mjs) ends at a lower sidewalk. Use `clip: [west, north, east, south]` in River coordinates when one side owns the joint. The two lower coordinate limits are included and the upper limits are excluded. Use ordinary decks elsewhere. They allow passage underneath and accept a step up to a nearby surface.

End a wall at the underside of its roof. Coincident top faces can show alternating materials when the compiler splits triangles. Levels can stack. Keep individual risers below 36 cm. A level camera follows the surface down again. Vertical flight stays available. The [stairwell](../viewer/fixtures/stairwell.mjs) crosses two grid lines and includes a basement. [Walking checks](../viewer/walk.test.mjs) also replay the path from Tyler Street under the Crown sign and through the patio door to the bar.

### Tyler Street

[Tyler](../scene/places/tyler/recipe.mjs) replaces city buildings within `coverage` [left, top, right, bottom]. Its `ground(x, z)` supplies walking elevations. The optional `surround` extends the survey and blends the edge. Setting it equal to coverage as at [Miller Textile](../scene/places/miller/recipe.mjs) keeps a two-meter material transition and joins the street grade to the terrain. Match neighboring grades. Use a local rectangle `vergeCut` in the same format as `coverage` to keep trail grass out of paving, as at [Bluff Park](../scene/places/bluff-park/recipe.mjs). The [compiler](../scene/engine/compile.mjs) derives cheaper views. [Streaming](../scene/engine/stream.js) loads whole foundations, selects refinements by projected size and releases unused pages.

## Benchmarking

Follow the [run workflow](../runs/PROJECT.md#performance-record) and run `npm run viewer:test`. Use hardware Chrome on the same machine. The compact profile uses the host GPU. Verify sustained performance, first movement and touch on a [connected phone](MOBILE.md) before promotion.

For an edit comparison, install dependencies in a baseline checkout. From the candidate run `node performance/compare.mjs BASELINE_PATH .overnight-viewer/pair compact` with a fresh output folder. Use `desktop` for the larger profile. Inspect paired WebPs and `report.json`. A nonzero exit flags views with over 0.5% of pixels changing by more than 20 channel levels or mean maximum channel change above 1. Review intentional changes too.

The [comparison](compare.mjs) alternates builds twice in one browser. First arrivals include loading and district shader cache misses. Synchronized batches estimate total rendering time and spare milliseconds against 60 Hz. Check CPU and repeat drift warnings before trusting deltas. This cannot isolate GPU time, detect all interference or predict phone thermals, memory limits and driver behavior.

### Focus route

Append `--focus performance/tyler-street.json` to both benchmarks or use [the crossing](crossing.json) or [East Hennepin](miller.json) in place of [Tyler Street](tyler-street.json). Each segment interpolates 180 frames between world poses [x, y, z, yaw, pitch]. Zero yaw faces −Z. `districts` checks mount or release at the end.

### Comparing the same detail across builds

Use [reference.mjs](reference.mjs) for stills and route elevations. Set `RIVER_SUN=june`, `august` or `september` on both captures to test the same deck with a different sun angle. [stride.mjs](stride.mjs) walks sideways at 1.5 m/s for 64 frames per pose by day and night. Set `RIVER_CAPTURE_PROFILE=compact` on both commands in a comparison for portrait captures. The walk keeps the canvas aspect ratio at 180 pixels wide for a portrait and 320 pixels wide for a landscape. Add an eye position, yaw and pitch to [views.mjs](views.mjs). Use fresh output folders and the same selector on both sides. Set `RIVER_TRAIL_DECKS=1` for the candidate to check the [surveyed trail deck heights](REFERENCE.md) as well as reporting any changes from 010. The baseline working tree needs its dependencies installed.

```sh
RIVER_BASE=../baseline node performance/reference.mjs .overnight-viewer/old '' '^queen-'
node performance/reference.mjs .overnight-viewer/new .overnight-viewer/old '^queen-'
RIVER_BASE=../baseline node performance/stride.mjs .overnight-viewer/old-walk '' '^queen-wheel$'
node performance/stride.mjs .overnight-viewer/new-walk .overnight-viewer/old-walk '^queen-wheel$'
```

The two comparisons preload the flight maps before each pose. This keeps the same ground imagery after both high and low approaches. With `RIVER_MAPS=auto` the viewer can release those maps after 4.5 seconds near the ground. Use automatic selection to check the actual transition and record the approach order. Startup, movement and memory benchmarks use the normal viewer policy.

### Reading a report

[Targets](targets.mjs) cover initial movement at 5 Mbps and 100 ms latency, cold arrival and a 60 Hz frame with room for input. Inspect both attempts after a miss. Draw and triangle growth is advisory. Preserve resolution and visibility.

Run `node performance/<script>.mjs .overnight-viewer/<new-folder>` in isolation.

| Script | Measures |
| --- | --- |
| [journey](journey.mjs) and [transit](transit.mjs) | First arrival, flight and return |
| [interaction](interaction.mjs) | Turn latency. Supply a fresh JSON filename instead of a folder. |
| [residency](residency.mjs) | WebGL storage requests through release |
| [scale](scale.mjs) | 1, 10 and 100 distributed copies. Pan through the occupied home view twice and hold each time until idle pages expire. Face away from the city after each visit. Verify that the pool returns to resident assets, retained maps and material handles, and that WebGL storage does not grow on the second release. |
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
