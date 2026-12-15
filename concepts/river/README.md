# Hennepin Avenue Bridge

A local Three.js scene of the Mississippi and Nicollet Island in Minneapolis. It opens on River in late afternoon.

| Open | Contents |
| --- | --- |
| [Live world](index.html) | One offline HTML file. WebGL 2 required. |
| [Matched cameras](comparison/index.html) | Six pairs with the original camera positions, angles and lenses. |
| [New compositions](comparison/index.html?set=reframed) | The three alternative views in both lighting conditions. |
| [Design decisions](journal/index.html) | Chronological experiments, evidence and screenshot comparisons. |
| [Handoff](HANDOFF.md) | Measurements, limitations and technical summary. |

## Build

Use the installed dependencies or run `npm ci` from the repository root with Node 20.6+ and npm. Run `node concepts/river/build.mjs`, then open `concepts/river/index.html` in Chrome. The generated HTML is ignored by Git. It embeds the scene, shaders, styles, map data and textures. The journal and comparison use their own local folders and open without a server.

Edit `template.html` and `controls.css` for the interface. The two rows in `lettering.js` control the sign copy, proportions and tracking. The mesh and bulb layout use the same block alphabet. Rebuild after changes. See the [browser checks](checks/README.md) to refresh comparisons and test a build.

## Controls

- Select **Close**, **River** or **Underneath** with **1**, **2** or **3**. Select the current view again to reset it.
- **N** switches afternoon and night. **F** switches between the original and new camera sets.
- Drag to look. Scroll to zoom. **WASD** moves along the sidewalk in Close or over a bounded section of water in the other views.
- On touchscreens, drag with one finger to look, pinch to zoom, or slide two fingers together to move.
- **H** hides or restores controls. Tap the scene or press **Tab** to restore them. **Escape** restores the controls and the current camera preset.
- The system's reduced motion preference freezes the environment. All controls still work.

A link can set the initial view, light, camera set and visibility, as in [original Close at night](index.html?view=close&light=night&camera=original&hud=off). The comparison's **Explore** links open the corresponding updated scene. They keep the controls visible and respect the system's motion preference.

## Sources

See [measurements, estimates and asset credits](SOURCES.md). The geographic data in `plan.json`, `roofs.json` and `island.json` are shared under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The scene also uses USGS 3DEP elevation data and CC0 textures from Poly Haven. The build includes the Three.js license.
