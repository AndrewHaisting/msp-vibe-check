# Hennepin Avenue river scene

Run `npm run viewer` from the repository root after `npm ci`. Reload to see
edits. For an offline copy, run `npm run scene` and open `scene/index.html`.
See the [viewer guide](../viewer/README.md) for controls.

`main.js` builds the Three.js world and updates it for elapsed time and lighting.
The viewer operates the camera and owns input, page and render loop.

## Navigation

Choose the origin, axes and scale for this scene. Match the [opening composition](../runs/PROJECT.md)
on wide and narrow screens. Return these fields from `createWorld(renderer)`.

- `scene` and `update(seconds, night)` supply and animate the world.
- `metersPerUnit` is the positive number of meters per scene unit.
- `camera.position` and `camera.up` are Three.js vectors in scene coordinates.
  `camera.frame(aspect)` returns a world-space `target` vector and vertical
  `fov` in degrees. Resizing adapts the opening view until the visitor looks
  around or zooms. It never resets their position.
- `constrain(position, previous)` runs after each movement step of at most
  0.96 m. Adjust the proposed position in scene units in place. Treat the
  previous position as read-only. Both vectors are reused.

Edit `navigation.js` for flight limits and collision rules. The current deck
spans the entire flight area along Z. Its collision envelope uses the same
center, width and elevation as the mesh, defined in `deck.js`, with room for rails
and girders.

## Geography and assumptions

Units are meters. The sign is at the horizontal origin, with positive Y up from the water and positive Z following the bridge toward downtown. The plan is projected from OpenStreetMap using a local linear approximation at 44.9861386° N, 93.2634441° W. The 190.5 m span, paired cable layout and approach proportions come from the [1993 engineering paper, pp. 41–42](https://www.bscesjournal.org/wp-content/uploads/CEP-Vol-8-No-1.pdf#page=43). See also [MnDOT's bridge record](https://www.dot.state.mn.us/historicbridges/27636.html).

The bridge is a procedural model aligned to mapped tower stations. The island outline, opposite shore and nearby building plans use map coordinates. The [sign dimensions](https://mspmag.com/arts-and-culture/what-did-the-grain-belt-beer-sign-look-like-back-w/) are approximate. Camera positions, deck elevation, tower heights, sign angle and elevation, lights, vegetation, facade details and missing building heights are visual estimates. The camera starts above water. The sky is photographic, and the night variant regrades the same sky. Tree crowns use instanced cutout branches. The sign artwork is a temporary canvas texture on a modeled support. The water uses a [Three.js mirrored camera](https://threejs.org/docs/pages/Water.html) with custom ripple shading. No generative concept images are used by this scene.

## Data and credits

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived `plan.json` is shared under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). To refresh it, download the [OSM XML extract](https://api.openstreetmap.org/api/0.6/map?bbox=-93.271,44.983,-93.254,44.993) to a local file, then run `python3 map.py path/to/extract.osm > plan.json` from this directory. The script reads specific OSM way IDs, so check for map changes when refreshing.

[Poly Haven CC0 assets](https://polyhaven.com/license) include [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) converted to 6144 × 3072 WebP and 1K diffuse and OpenGL normal textures for [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007), [Red Brick 03](https://polyhaven.com/a/red_brick_03) and [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02).
