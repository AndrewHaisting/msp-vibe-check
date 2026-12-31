# How River builds Minneapolis

**The ultimate ambition is that agents spend their time creating an extraordinarily detailed Minneapolis, and a shared build pipeline figures out how to make that Minneapolis affordable to explore.**

This is a working model for the next experiments. The [repository guide](README.md#repository-structure) describes the implementation we have today.

A visitor flying 200 meters above the Mississippi should recognize the Grain Belt sign by its silhouette and light. They should be able to descend, circle behind it and get close enough to see how a globe seats in its socket. Adding detail to that socket should cost the visitor almost nothing during the flight.

## Five responsibilities

| Responsibility | Question | What it provides |
|---|---|---|
| **Master library** | What exists, and where? | Editable sources, high-fidelity assets, shared materials, geography and placement |
| **Asset compiler** | How can one thing look convincing at different scales? | Alternative meshes, baked textures, bounds and estimates of cost and visual error |
| **World compiler** | How can many things read as a place? | Spatial tiles, shared dependencies and combined representations of blocks, tree cover and skylines |
| **Runtime** | What should be loaded and drawn right now? | Streaming, selection, transitions, rendering and environmental effects within the device’s budget |
| **Viewer** | What does the visitor want to experience? | Navigation, camera movement, inspection tools and controls for time, weather and quality |

These responsibilities can share a codebase. Split them into packages or processes when an experiment demonstrates a benefit. Prefer existing tools and standards wherever they do the job.

## How the pieces fit

```text
Offline
  Master assets ──► Asset compiler ──► Compiled assets ──┐
                                                         ├──► World compiler ──► Compiled world
  Geography, placement and local variations ─────────────┘

During exploration
  Viewer ──► camera, motion, time and preferences ──► Runtime
                                                      │
                          Compiled world ◄── requests ─┤
                                                      └──► rendered view
```

The intended experience informs the build. A browser build for phones and desktops needs useful fallbacks while higher detail arrives. The live camera feeds the runtime. Moving the camera never requires recompiling the city.

The inspection viewer can also load a master directly. That gives authors a reference for judging what compilation changed.

## What belongs in the master library?

Keep two things together for each asset.

- **Editable source** lets a future agent change the object. Preserve the authoring files, original inputs, build instructions, references and important assumptions.
- **A high-fidelity export** lets other tools inspect and compile the result. The Grain Belt experiment uses self-contained glTF binaries (`.glb`). Effects that depend on an authoring tool need a portable representation or an explicit account of what was lost.

The source is authoritative for edits. The approved export is the visual reference for a particular revision. Rebuild delivery assets from that reference so yesterday’s compromises never become tomorrow’s source.

Keep a place’s arrangement separate from the objects it uses. A silver maple can have many placements with different heights, orientations and seeds. A neighborhood can combine a JavaScript-authored warehouse with a Blender-authored interior.

Start components inside the asset that needs them. If a theater marquee needs the same bulb and socket as the Grain Belt sign, consider promoting the assembly into a shared library entry. Repeating a bulb a thousand times within one sign already warrants sharing its mesh. A second place gives us a reason to design a reusable asset.

## Who decides what survives at a distance?

**Authors establish appearance. Compilers prepare choices. The runtime selects among them.**

Consider the sign at night. Both Phase 1 masters can lose thin horizontal green lines at 500 meters. A simplifier can preserve the tube’s shape exactly and still leave the problem unsolved. The visitor needs to see a continuous green outline.

| Decision | Grain Belt example |
|---|---|
| Author | Model the tube, clips and stand-offs. Identify the green frame as a separately controllable light group. |
| Asset compiler | Try a lower-detail frame with an emissive texture. Compare the brightness and continuity against the master in motion. |
| World compiler | Preserve the recognizable sign in a distant Nicollet Island view, including while its individual assets load. |
| Runtime | Use projected size, camera motion, available detail and device limits to prefetch and switch representations without a gap or a flash. |
| Viewer | Let the visitor fly toward the sign, switch to night and stop beside a clip. Let an author repeat that approach from the same camera. |

A master can include guidance or a hand-authored alternative when automatic processing loses something important. Keep these optional. Learn which controls recur before designing a configuration language. A fixed distance baked into the source would ignore zoom, screen resolution and the cost of everything else in view.

### Geometry, textures and weather

Use geometry for features whose silhouette, depth or openings matter as the camera moves. Use textures for painted artwork, stains and shallow surface variation. Either can be generated procedurally. Both sign authors independently modeled the scalloped edge and painted the illustrated folds inside it.

A compiler can bake the appearance of a detailed part into a cheaper surface for a particular scale. Preserve the material properties that still need to respond to the world. For example, an author can place a permanent rust streak beneath a fastener, the viewer can request rain, and the runtime can make exposed enamel look wet as the light changes.

## What we still need to prove

1. **One asset.** Compare automatic and author-assisted reductions of both frozen signs. Check readability, light continuity and close detail from the same camera. Record which fixes required knowledge of the object.
2. **One place.** Place the sign among trees, buildings and riverbank scenery. Test whether a more detailed socket changes aerial cost and whether a combined distant view can give way to individual assets without a visible jump.
3. **One continuous journey.** Fly in, turn back, approach and inspect on desktop and phone. Look for late loads, stalls, shimmer and missing scenery. Test what happens when the visitor arrives before the best representation is ready.

The first experiment showed that two authoring ecosystems can share an inspection viewer. The next tests will tell us how much work the shared pipeline can take off an author’s hands.
