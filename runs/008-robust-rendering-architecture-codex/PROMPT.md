# Robust rendering architecture

Build a production-quality browser engine for Minneapolis. Make it effortless to explore and easy for agents to extend over hundreds of runs. Stream assets as needed so distant neighborhoods cost little. A single HTML file is optional.

## Design from first principles

If you were starting Minneapolis today with everything you learned from the first seven runs, what would you build? Design that engine.

For this run, you can replace any part of the rendering code, scenery helpers, district architecture and streaming systems. Reuse existing code where it earns its place. Treat the project brief’s performance targets and implementation guidance as historical context. Measure the current viewer as a baseline, set your own targets and justify them.

Imagine every block in Minneapolis receiving the attention ordinarily reserved for a game’s most important locations. An agent perfecting a single tree species, material or architectural component should be able to improve thousands of places across the city.

Assume future agents will build environments far richer than anything we can produce today. Seek architectural breakthroughs that unlock orders of magnitude more detail. Leave substantial room in the performance budgets for richer geometry, materials, vegetation and lighting even when several neighborhoods are visible at once.

Draw on proven patterns from shipping games and large Three.js applications. Favor the simplest approach that holds up under real workloads.

## One city at every height

Walking and flying deserve equal care. Judge the city at 1.65, 40, 150 and 400 meters above local ground or water, day and night. Climb through the canopy, turn, fly fast and descend into another neighborhood. Inspect selected details from 25–50 cm away.

Keep the city three-dimensional. Preserve as much distant detail as the view and hardware allow. Ground the scene in real geography while leaving room for photographic and stylized realism. Refinement at rest should feel natural when movement resumes.

Author each place once. Derive cheaper views from the same source. Keep the world coherent during slow or failed downloads. A cold teleport can take 3–5 seconds with clear feedback and recovery.

Demonstrate coherent lighting and accurate sun angles for real Minneapolis dates and times. A small demonstration is enough.

If the river constrains performance or complicates the architecture, simplify or replace its rendering. Preserve the course, banks and water levels. We can restore or improve surface detail and reflections in a later run.

## A shared library that grows with the city

Make models, materials and textures easy to find, reuse and extend across neighborhoods. Let an author trace a tree or building back to its source with the same tool.

Use plants to prove the library works. A species can have a scientific name, sourced growth habits and typical local bloom times. Let several species share a model or texture and one species vary across locations. Keep generic vegetation easy to use when identification is uncertain. Distinguish observed species from artistic choices.

Demonstrate both traits on a tree and a flowering plant.

## Make landmark craftsmanship routine across a neighborhood

Use run 001’s Grain Belt sign and Hennepin Avenue Bridge as the standard for individual objects. Study how the sign’s tubes clear 1,044 bulb sockets and how the fittings cast shadows on enamel. Look at how the bridge’s cable clamps attach, where the paint wears on the railing and how light from the river moves across the steel.

Use run 007’s Tyler Street as a reference for neighborhood coverage, authoring effort and workload. Aim to make that level of craftsmanship practical across a whole block, then across Minneapolis. These examples leave you free to choose the implementation. Rebuilding the landmarks is optional.

Study run 007’s implementation, journal and performance findings. Decide which techniques belong in the engine and which belong to the neighborhood. Test first visits with cold shader caches separately from repeat visits, and travel between detailed areas.

Include fine 3D fittings and their lighting in the headroom tests. Inspect them from 25–50 cm, pull back through the flight heights and return. Show what survives at each distance and what it costs to repeat that detail across a block.

## Definition of done

- Deliver a working rendering architecture that powers the browser viewer. Show an existing Minneapolis neighborhood running on it. Follow the same scenery from the sidewalk to the skyline, fly away and return. Demonstrate how the engine loads, renders, shares and releases its resources.
- Reconsider every existing performance target, including startup time, download size, frame rate and rendering budgets. Use current numbers as baselines. Justify new targets against startup speed, input latency, smooth movement and visual quality as Minneapolis grows.
- Compare the same journeys and views before and after on desktop and mobile profiles. Show the tradeoffs behind each target. Keep routine tests independent of a phone and use a real one for occasional calibration when available.
- Test city size and visible detail separately. Try 1×, 10× and 100× distributed test content. Track startup, stalls and memory across repeated visits.
- Measure headroom on desktop and mobile profiles. Increase visible detail in the same block until the new targets break. Show what extra detail fits at street level and in flight, what gives out first and how much capacity remains for future runs.
- Give future authors one short, readable Markdown starting point. Link to working examples. Keep each fact in one place and experiments in the journal.

## Beyond the first delivery

Your first milestone is a complete, tested architecture that meets the requirements above and is ready for promotion to the showcase world. Reach that milestone before expanding the scope. Then keep going.

Use the architecture as the next scenery author would. Pick real places in Minneapolis and push beyond Tyler Street. When the engine forces a workaround, costs too much to run or limits what you can build, improve it. Try the same task again and verify the result on foot and in flight.

This assignment has no predetermined endpoint. Keep testing the limits of scale, hardening the engine and removing unnecessary complexity. Work in independently useful increments with natural stopping points. Be ready to pause and explain what’s ready to promote, what remains unfinished and what you’d pursue next.
