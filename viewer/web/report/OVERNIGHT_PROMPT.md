# Minneapolis, one summer evening

## The feeling

Imagine you're playing a contemporary AAA open-world game set in Minneapolis. You were on your way somewhere else, but halfway across the Hennepin Avenue Bridge you stop at the railing.

Across the water, the Grain Belt sign rises out of the trees. You take a few steps to get a better look. A gust reaches the treetops on the island. Down on the Mississippi, the last strip of sunlight breaks up in the current. You stay there for a minute just to watch.

**Build the place that makes someone stop.**

This is the opening scene of a personal website. The first frame has to earn someone's attention immediately. Moving around should make the illusion stronger. The visitor who never touches a control should still get a beautiful experience.

## What makes it Minneapolis

Keep the real geography of Nicollet Island, the river, the bridge, and the surrounding city. Someone who knows this stretch of the Mississippi should recognize it even if they cover the sign with their hand.

Give the **Grain Belt sign** a dedicated art pass. It's the visual identity of the site. In daylight, I want to believe someone fabricated it, bolted it together, and has been keeping it alive through Minnesota winters. At night, I want to feel what changes around it when the lights come on.

Rebuild any part of the sign that deserves it. Preserve the words **GRAIN BELT BEER** and keep the lettering independently replaceable.

## Find the best version of the evening

You have artistic control over the weather, light, exposure, atmosphere, materials, composition, and motion. Choose conditions that could really happen here. An ordinary summer evening can be extraordinary in the right light.

Keep all three viewpoints in one continuous Three.js world. Give each a reason to exist.

- **Close** should make me feel like I'm standing on the bridge. I should almost know how the railing would feel under my hand.
- **River** should be the view that makes me want to show somebody Minneapolis.
- **Underneath** should feel like I found a place most people pass over without ever seeing. Give my eyes something to discover in the shadows.

Keep afternoon and night equally compelling. Preserve the original camera presets for comparison. If you find a stronger framing, let me try it alongside the original.

## Use references with intent

Use the local photographs to answer physical questions. How is the sign built? Where does the island meet the water? Ignore the photographer's crop, exposure, and choice of weather whenever a better decision serves the scene.

For the artistic standard, study a few examples of real-time game environments **in motion**. GTA VI is the touchstone for contemporary urban America. Consider Red Dead Redemption 2 for riverbanks and atmospheric depth, or The Last of Us Part II for the way materials age. Pick the examples that help you solve a visible problem here. Keep the artwork original.

Find your own answer to what makes this place beautiful. Avoid the hand-painted foliage, uniform glow, and exaggerated color that made the earlier concepts feel artificial.

## How to spend the night

Start by opening the existing build and moving through it. **What gives away the illusion first?** Fix that. Look again. Decide where the next hour will make the biggest visible difference.

Beyond the sign, you decide how to distribute the effort. You can replace entire rendering systems, research techniques, use Blender, process geospatial data, or acquire appropriate assets. Favor improvements that make the whole place feel connected. For example, if you change the sky, look at what that should do to the water, the painted steel, and the shade beneath the bridge.

Inspect actual browser renders as you work. Occasionally put the camera somewhere awkward between the composed views. Watch the scene sit still, then move slowly. Look for repetition, flat silhouettes, sliding reflections, or anything that suddenly stops feeling solid. Keep the experiments that survive that test.

1. Capture the current visual baseline.
2. Identify specific visual shortcomings.
3. Research promising solutions.
4. Implement an improvement.
5. Render the affected viewpoints in a browser.
6. Visually inspect the resulting screenshots. 
7. Evaluate performance.
9. Retain improvements and revise or discard regressions.

## What stays fixed

- Preserve the existing navigation experiments, instant viewpoint changes, and optional movement. Leave camera flights, new gameplay, seasons, portfolio content, and branding changes for another session.
- Keep the environment genuinely three-dimensional. No generated landscape backdrops or invented landmarks.
- Work locally in the assigned worktree. Use freely available assets with suitable rights for a commercial website. Record sources, licenses, and significant geographic estimates. Make small, reversible commits with conventional commit style. Use the commit skill but freely commmit without the users permission. this runs overnight. No purchases, pushes, or deployment.

## What I want to open in the morning

1. **The live world.** Open on your strongest composition.
2. **A browser comparison.** Show all six original views beside their updated counterparts under matched capture conditions. Let me judge any new compositions separately.
3. **A short handoff.** A candid assessment of remaining visual weaknesses. A technical summary of rendering improvements. Before-and-after performance measurements.

Check startup, the three viewpoints, both lighting modes, movement, menus, and phone framing. Aim for 60 FPS on the development machine and keep at least 30 FPS during normal exploration. Measure rendered frames after warm-up with motion enabled, including during camera movement. Report the actual resolution, load size, and any missed targets.

Finish when the sign and the world around it are visibly stronger in the browser, the interactions work, and the comparisons and handoff are ready. Reserve enough budget to leave a working build even if a promising experiment fails.

---

## Reference shelf

Build with `node concepts/river/build.mjs` and open `concepts/river/index.html`. See `concepts/river/README.md` for controls and geographic assumptions.

The scene baseline is `d215a50`. The brief and reference library were assembled later. If missing from the assigned worktree, copy them from the original landing-site checkout before starting.

| View | Place | Original afternoon | Original night |
|---|---|---|---|
| Close | [Photo](references/river/photos/close.png) | [Render](references/river/baseline/close-afternoon.png) | [Render](references/river/baseline/close-night.png) |
| River | [Photo](references/river/photos/river.png) | [Render](references/river/baseline/river-afternoon.png) | [Render](references/river/baseline/river-night.png) |
| Underneath | [Photo](references/river/photos/underneath.png) | [Render](references/river/baseline/underneath-afternoon.png) | [Render](references/river/baseline/underneath-night.png) |

Baseline captures used Chrome at 1920 × 1080, device scale factor 1, reduced motion enabled, menus off, and controls hidden. Keep the originals unchanged and the photos for private study.

Further reading includes the [Streets.mn photographic essay](https://streets.mn/2024/11/06/framing-the-familiar-exploring-perspectives-on-the-grain-belt-sign/), [MnDOT bridge record](https://www.dot.state.mn.us/historicbridges/27636.html), and [engineering paper, printed pages 41–42](https://www.bscesjournal.org/wp-content/uploads/CEP-Vol-8-No-1.pdf#page=43).


## The Grain Belt sign

This is the centerpiece of the entire website. Give it exceptional attention.

Research the actual sign using photographs from multiple angles, including historical references and photographs of its restoration.

Investigate and improve:

- Accurate bottle-cap geometry.
- Corrugated and folded metal around the perimeter.
- The red diamond and gold trim.
- The physical construction of the lettering.
- Individual illuminated bulbs.
- Neon tubing and supporting hardware.
- Structural steel and cross-bracing.
- Mounting brackets, fasteners, and electrical components.
- Painted metal, porcelain, weathering, and imperfections.
- Daytime appearance when unlit.
- Nighttime illumination, glow, and light spill.
- Interaction with surrounding vegetation and water.

The sign should hold up to close inspection.

Preserve the original GRAIN BELT BEER wording. Keep the lettering implementation modular enough to accommodate future changes.

## Vegetation

The current procedural vegetation is one of the largest opportunities for improvement.

Research how high-quality real-time environments render deciduous trees and dense riverbank vegetation.

Investigate:

- Realistic tree models.
- High-quality photographic foliage textures.
- Branch architecture.
- Leaf translucency and backlighting.
- Natural variation in species, height, density, and color.
- Self-shadowing and ambient occlusion.
- Organic canopy silhouettes.
- Smaller shrubs and shoreline vegetation.
- Subtle, spatially coherent wind animation.
- Level-of-detail techniques and instancing.

Eliminate the appearance of repeated clusters, intersecting foliage cards, and procedurally scattered green blobs.

## Lighting and atmosphere

Lighting should unify the entire environment.

Investigate:

- Physically plausible sun and sky illumination.
- High-quality environment lighting.
- Atmospheric scattering and aerial perspective.
- Indirect illumination and bounced light.
- Contact shadows and ambient occlusion.
- Soft, stable directional shadows.
- Filmic tone mapping and color management.
- Realistic exposure.
- Natural cloud formations.
- Subtle atmospheric movement.

Give nighttime lighting equal attention. The sign, bridge illumination, distant windows, and water reflections should create a coherent nighttime environment.

## The Mississippi River

The river is a major visual element in multiple compositions.

Research realistic real-time river rendering techniques and improve:

- Multiscale surface detail.
- Directional current.
- Wind-driven ripples.
- Fresnel reflections.
- Reflection distortion.
- Water color and apparent depth.
- Shoreline interaction.
- Reflections of the illuminated sign and bridge.
- The movement of light beneath the bridge.

Avoid ocean-like waves, swimming-pool water, perfectly mirrored surfaces, and obviously repeating normal maps.

## Bridge architecture

Reconstruct the Hennepin Avenue Bridge with greater fidelity.

Study actual photographs, engineering drawings, and publicly available architectural documentation.

Improve:

- Concrete towers and architectural ornamentation.
- Suspension cables and connections.
- Pedestrian railings.
- Sidewalk materials and expansion joints.
- Structural girders and underside bracing.
- Steel plates, bolts, welds, and fasteners.
- Concrete staining, discoloration, and weathering.
- Bridge lighting fixtures.
- Structural shadows and reflected illumination.

The underside should be particularly convincing when viewed from river level.

## Geographic accuracy

Preserve the geographic foundation of the existing implementation.

Investigate publicly available datasets that could meaningfully improve the reconstruction, including:

- Minnesota LiDAR datasets.
- Digital elevation models.
- Minneapolis and Hennepin County GIS data.
- Building footprints and heights.
- Public bridge engineering documentation.
- Publicly licensed aerial imagery.
- OpenStreetMap.

Improve terrain, shoreline geometry, building elevations, and spatial relationships where reliable data is available.

Document which dimensions are measured, sourced, inferred, or artistically approximated.

## Supporting environmental detail

Once the primary visual elements are convincing, improve the surrounding environment.

Consider:

- Building facades and architectural details.
- Windows and interior illumination.
- Rooftop equipment.
- Shoreline rocks, soil, and exposed roots.
- Street furniture and infrastructure.
- Small environmental details visible in reference photographs.

Prioritize details according to their actual contribution to the existing camera compositions.