# 011 — One architecture

Give Minneapolis one way to build scenery. Authors write places. The compiler turns them into tiles. The engine only sees tiles.

Today a place is both something an author names and the unit the engine loads, lights, shadows and rebuilds. Only four can be active at once, and most of the city sits outside that system in `scene/trails`, `scene/parkway`, `scene/avenue`, `scene/river` and loose files. Separate those two jobs, then move the rest of the city across and delete the old code.

Start from the archived 010 commit (`22e72c5`). This assignment calls for replacing the streaming architecture. Keep the look, the authoring tools and the shared library.

The city may look bare on this branch while you work. It must not end that way.

## Design

Treat these as the intended direction. Change one if evidence shows a better answer, and record why.

- **Place:** a real, nameable location with a folder, an origin, a rotation and builders. The compiler measures its bounds. Benches and lamps are shared models, not places. Size is a judgment about what is easy to name, edit and rebuild. It must not decide rendering cost.
- **Tile:** a fixed square of the city chosen by the compiler. It is the unit for loading, lighting, shadows and budgets. Start near 128 m and measure alternatives. Changing the size must not require scenery edits.
- **Budget:** memory, draw calls and shadow cost decide what is active. There is no limit on the number of places.
- **Ground:** the outdoor terrain, with one height at each point. A place that reshapes it declares the area it owns. Two places cannot own the same ground.
- **Floors:** walkable surfaces at any height, declared by places. Several can stack above one point, such as the storeys of a building or a bridge over a path. A floor below ground also declares an opening in the terrain.
- **Environment:** terrain, water, sky and shared light span the whole city. They live in `scene/environment` and are not cut into places.

## 1. Record what exists

Finish this before deleting any scenery.

- [ ] List every landmark, bridge, path, sign and distinctive material or lighting effect. This inventory is the contract for the migration.
- [ ] Save matched reference views of each one, near and far, by day and night.
- [ ] Record the walkable routes and their elevations.
- [ ] Run the standard benchmark and the existing focus routes on desktop and compact.

## 2. Build the tile engine

- [ ] Compile places into tiles. Cut large surfaces at tile edges and keep each model instance whole.
- [ ] Cache places and tiles separately. Editing one lamp should rebuild one place and only the tiles it touches.
- [ ] Replace the four-place limit and the four ground replacement slots.
- [ ] Share materials across tiles instead of creating a set for each place.
- [ ] Carry lamps, shadows and ground across tile edges without cracks, seams or missing light.
- [ ] Let places declare floors, and let visitors walk from the street through a door, up stairs and back out. Extend the existing bridge deck lookup if it fits. Test the Tyler Street taproom and one building with two storeys. A small fixture is enough for the second.
- [ ] Keep a room's floor, light and shadows continuous when a tile edge crosses it.
- [ ] Generate merged distant versions that keep silhouettes, color and night glow.
- [ ] Keep source tracing, local refresh and the author guide working.

Move the five existing places first and match their 010 views.

## 3. Control how scenery appears

Loading belongs to the engine. Appearance belongs to the author.

- [ ] Keep `make.detail` for small features.
- [ ] Let a place hold its detail from farther away when people recognize it at a distance.
- [ ] Let an author supply a distant version by hand for something like the Gold Medal Flour sign.
- [ ] Blend late arrivals so nothing jumps into view. Measure the cost when many tiles change at once.

## 4. Prove it on the Mill District

Convert the mills, Mill Ruins and the Guthrie as separate places. View them together from across the river, then fly in by day and at night while recording every frame.

- [ ] They match the reference views.
- [ ] No change is noticeable at normal flying speed.
- [ ] Desktop and compact hold the frame target.

If this falls short, fix the engine before converting anything else.

Then write guidelines for the size of a place. Compare the five existing places and the Mill District on rebuild time, ease of editing and how clearly each one can be named. Give a typical range in metres, signs that a place should be split or merged, and real examples, including a long bridge and a large building. Put them in the author guide and use them for the rest of the migration. Revise them when a place proves them wrong. Exceptions are fine with a reason.

## 5. Move the city

- [ ] Move shared ground heights, walkable decks, sun shadows and path layouts out of the older folders. Bridges, terrain, water and navigation depend on them.
- [ ] Convert one neighborhood at a time. Delete the old version in the same commit.
- [ ] Convert the bridges. Leave the Hennepin Avenue Bridge and the Grain Belt sign until last.
- [ ] Move terrain, water, sky and shared light into `scene/environment`.

Preserve first. Save new detail and redesigns for a later run, so comparisons stay meaningful. Keep the viewer running at every commit. Never drop an inventory item silently.

## Done when

- [ ] `scene/trails`, `scene/parkway`, `scene/avenue` and `scene/river` are gone, along with any temporary adapters.
- [ ] No scenery remains loose in `scene/`.
- [ ] Every inventory item matches its reference or has a recorded exception with before and after views.
- [ ] Every walkable route still works, and the taproom can be entered on foot.
- [ ] The inspector names the place and source line of any placed object you click, and identifies terrain, water and sky.
- [ ] Startup, frame time and memory on desktop and compact are no worse than 010.
- [ ] The author guide describes one way to add scenery, including how large a place should be, and following it produces a working place.

If the budget runs out first, leave the viewer working and list what has not moved. Report the run as incomplete.
