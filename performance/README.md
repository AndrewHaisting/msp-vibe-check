# Scenery and performance

Run `npm run viewer`. Press **T** to visit Graco Park or Tyler Street. Press **I** and tap a plant, wall or fitting to find its builder, model, material and texture source. Picking uses triangles and can hit a transparent opening. Reload after edits.

## Adding scenery

Open the [Graco recipe](../scene/places/graco/recipe.mjs). Register a named builder under its file path so the inspector can find it.

```js
function border({ make }) {
  make.plant('susan', [1, .7, -2], .66, 14)
  make.place('shrub', [2, .7, -3], 1.5, 22)
}

export default function garden(group) {
  group('foliage', 'scene/places/garden/recipe.mjs', border)
}
```

- [Species](../scene/library/species.mjs) can share a [model](../scene/library/models.mjs). Both calls take an ID, local position, height in metres and seed. Use a generic model when unsure. Pass `{ observation: { credit, url } }` to `plant` for a local record. Otherwise it’s an artistic choice.
- Draw a shared model once. Group small features with `make.detail(size, draw)` using their size in metres. [Cage lights](../scene/library/bulkhead.mjs) include mounts and spill.
- Use [mason](../scene/library/mason.js) and [walls](../scene/library/wall.js) for unique shapes. Group solids as `skin`, markings as `paint` and two-sided plants as `foliage`. See [materials](../scene/library/fabric.glsl), [surface noise](../scene/library/noise.js) and the [taproom’s](../scene/places/tyler/taproom.js) steel reflections and floor shadows.

### Adding a district

Copy the Graco folder. Register its `site` in [places](../scene/places/index.mjs). Give it a unique lowercase ID, [River](../scene/SURVEY.md) origin [x, z], heading around +Y in radians, typical ground elevation `floor` and local `extent` [left, top, width, depth] with whole metre dimensions. Local Y stays at River elevation. Try a world pose with `?view=x,y,z,yaw,pitch,fov&sun=june`. Only field of view uses degrees.

### Tyler Street

[Tyler](../scene/places/tyler/recipe.mjs) replaces city buildings within `coverage` [left, top, right, bottom]. Its `ground(x, z)` supplies walking elevations. The optional `surround` extends the survey and blends the edge. Match neighboring grades. The [compiler](../scene/engine/compile.mjs) derives cheaper views. [Streaming](../scene/engine/stream.js) loads whole foundations, selects refinements by projected size and releases unused pages.

## Benchmarking

Follow the [run workflow](../runs/PROJECT.md#performance-record) and run `npm run viewer:test`. Use hardware Chrome on the same machine. The compact profile uses the host GPU. Calibrate on a phone when available.

### Focus route

Append `--focus performance/tyler-street.json` to both benchmarks or adapt [the route](tyler-street.json). Each segment interpolates 180 frames between world poses [x, y, z, yaw, pitch]. Zero yaw faces −Z. `districts` checks mount or release at the end.

### Reading a report

[Targets](targets.mjs) cover initial movement at 5 Mbps and 100 ms latency, cold arrival and a 60 Hz frame with room for input. Inspect both attempts after a miss. Draw and triangle growth is advisory. Preserve resolution and visibility.

Run `node performance/<script>.mjs .overnight-viewer/<new-folder>` in isolation.

| Script | Measures |
| --- | --- |
| [journey](journey.mjs) and [transit](transit.mjs) | First arrival, flight and return |
| [interaction](interaction.mjs) | Turn latency. Supply a fresh JSON filename instead of a folder. |
| [residency](residency.mjs) | WebGL storage requests through release |
| [scale](scale.mjs) | 1, 10 and 100 distributed copies |
| [headroom](headroom.mjs) | Detail per block. Append lamp counts per bay, e.g. `--capture --garden 120 240`. Use `--adjacent` for four blocks. |
