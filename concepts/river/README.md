# Hennepin Avenue camera study

An independent Three.js scene for comparing three views of the Grain Belt sign. Use the root project's installed dependencies. From the repository root, run `node concepts/river/build.mjs`, then open `concepts/river/index.html` in a WebGL 2 browser. The build inlines the scripts, styles and textures in one standalone HTML file. No server or external API is needed. Edit `template.html` for markup. Rebuild after changing the template, styles, scripts, textures or geometry data.

## Controls

- **1 / 2 / 3** switch between Close, River and Underneath. Clicking an active viewpoint restores its framing.
- **N** toggles afternoon and night. **M** cycles plain type, cloud, companion marquee and no menu. These are screen-space design previews. Buttons acknowledge selections without navigating.
- **Drag** looks around. **Wheel** adjusts the field of view. **WASD** moves along the sidewalk in Close or over a limited section of water in the other views.
- **H** hides or restores controls. The selected sample menu stays visible. Tap the image to restore the controls. **Escape** restores the preset and controls.
- Reduced motion freezes the environment. Camera and menu controls remain available.

## Geography and assumptions

Units are meters. The sign is at the horizontal origin, with positive Y up from the water and positive Z following the bridge toward downtown. The plan is projected from OpenStreetMap using a local linear approximation at 44.9861386° N, 93.2634441° W. The 190.5 m span, paired cable layout and approach proportions come from the [1993 engineering paper, pp. 41–42](https://www.bscesjournal.org/wp-content/uploads/CEP-Vol-8-No-1.pdf#page=43). See also [MnDOT's bridge record](https://www.dot.state.mn.us/historicbridges/27636.html).

The bridge is a procedural model aligned to mapped tower stations. The island outline, opposite shore and nearby building plans use map coordinates. The [sign dimensions](https://mspmag.com/arts-and-culture/what-did-the-grain-belt-beer-sign-look-like-back-w/) are approximate. Camera positions, deck elevation, tower heights, sign angle and elevation, lights, vegetation, facade details and missing building heights are visual estimates. River and Underneath are virtual cameras above water. Movement is bounded for preview and has no physics or pedestrian routing. The sky is photographic, and the night variant regrades the same sky. Tree crowns use instanced cutout branches. The sign artwork is a temporary canvas texture on a modeled support. The water uses a [Three.js mirrored camera](https://threejs.org/docs/pages/Water.html) with custom ripple shading. No generative concept images are used by this scene.

## Data and credits

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived `plan.json` is shared under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). To refresh it, download the [OSM XML extract](https://api.openstreetmap.org/api/0.6/map?bbox=-93.271,44.983,-93.254,44.993) to a local file, then run `python3 map.py path/to/extract.osm > plan.json` from this directory. The script reads specific OSM way IDs, so check for map changes when refreshing.

[Poly Haven CC0 assets](https://polyhaven.com/license) include [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) converted to 6144 × 3072 WebP and 1K diffuse and OpenGL normal textures for [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007), [Red Brick 03](https://polyhaven.com/a/red_brick_03) and [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02).
