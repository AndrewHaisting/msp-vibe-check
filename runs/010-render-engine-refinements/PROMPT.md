# 010 — Render engine refinements

Make Codex’s 008 engine easier for the next hundred authors to extend. Preserve the atmosphere, lighting, material detail and smooth flight that make this Minneapolis worth exploring.

Start from Codex 008 (`1ce4f24`). Study Claude 008 (`4b46243`) for ideas. Use real Minneapolis scenery to expose problems, try improvements and repeat the same tasks.

If a test needs new scenery, follow the bike commute along the west bank of the Mississippi. Ride downstream past the Hennepin Avenue and Third Avenue bridges, cross the Stone Arch Bridge toward St. Anthony Main, then head up 6th Avenue SE toward Five Watt Coffee on East Hennepin. Continue north to Livefront on Tyler Street NE. Prioritize the crossing and the ride from the bridge to Livefront.

## Priorities

| Refinement | Priority |
|---|---|
| Incremental compilation | Essential |
| Object inspection and source tracing | Essential |
| Authoring ergonomics | Essential |
| Architecture documentation | Essential |
| Comparative performance measurement | Essential |
| Adjacent neighborhood scalability | Essential |
| Shared environmental systems | High |
| Automated visual regression testing | High |
| Adaptive detail selection | Investigate |
| Spatial hierarchy changes | Evidence-dependent |
| Replacing the rendering architecture | Out of scope unless compelling evidence emerges |

Start with the essentials. Treat each checkbox as a question to resolve. Evidence that the existing design works well can close an item. Record decisions and remaining gaps in the journal.

## 1. Development and iteration speed

- [ ] Move one lamp. Measure time from saving the edit to seeing it at 1×, 10× and 100× city scale.
- [ ] Compile only the scenery affected by an edit, including every place that uses a changed shared asset.
- [ ] Reuse compiled assets across restarts and verify that edits invalidate stale results.
- [ ] Test whether parallel compilation improves build times.
- [ ] Reload quickly while preserving camera position, orientation, lighting and time.

## 2. Inspection and debugging

- [ ] Trace a visible object to the source file and line that placed it.
- [ ] Inspect its model, instance, materials and textures.
- [ ] Find every place that uses a shared asset.
- [ ] Show the active level of detail, triangle count and memory cost. Distinguish shared costs from per-instance costs.
- [ ] Visualize streaming boundaries, loaded resources and performance hotspots.
- [ ] Give agents programmatic access to the same information.

## 3. Authoring and reuse

- [ ] Build a real place using the author guide. Identify repetitive setup and workarounds.
- [ ] Make shared models, materials and construction techniques easy to discover.
- [ ] Simplify registering a place and positioning scenery within it.
- [ ] Reuse a landmark’s distinctive lighting or material effect at another real location.
- [ ] Remove unnecessary differences between how authors extend existing scenery and how they build new places.
- [ ] Fix any gaps the task exposed in the author guide.

## 4. Rendering scalability

- [ ] Fly across adjacent, independently authored neighborhoods. Increase visible detail separately from total city size.
- [ ] Test what happens when more than four places compete for admission. Measure the tradeoffs of raising the limit.
- [ ] Evaluate automatic detail selection under memory pressure and when frames run long.
- [ ] Check which silhouettes, fittings and lights survive simplification.
- [ ] Watch detail arrive at rest, resume movement, turn and descend. Look for stalls, gaps and abrupt changes.
- [ ] Measure how spatial indexes, metadata and distant scenery affect startup and memory as the city grows.
- [ ] Verify that neighboring places share resources and that unloading one leaves the others intact.

## 5. Performance engineering

As the engine evolves, keep it easy for scenery authors to check what an edit costs and how much room they have for more detail.

- [ ] Alternate baseline and candidate builds in the same browser on identical journeys.
- [ ] Measure rendering cost without waiting for display refresh and estimate remaining GPU capacity.
- [ ] Detect interference from other applications and flag unreliable comparisons.
- [ ] Separate cold shader compilation from repeat visits.
- [ ] Measure the delay between input and the frame that reflects it.
- [ ] Track memory over long journeys, repeated visits and idle periods.
- [ ] Reproduce 008’s nighttime turn with dense planting and illuminated fittings. Identify the cause of any remaining stalls.
- [ ] Check mobile estimates against real hardware when available. Document what the desktop simulation can predict.

## 6. Environmental systems

- [ ] Explore arbitrary Minneapolis dates and local times.
- [ ] Verify sun angles and shadow directions at representative dates and times.
- [ ] Check that landmarks, streamed scenery and terrain respond consistently to the same light.
- [ ] Test seasonal foliage and flowering against local observations.
- [ ] Make environmental parameters available to future materials and models.

## 7. Durability and maintainability

- [ ] Remove duplication and complexity uncovered during real authoring tasks.
- [ ] Identify accidental dependencies between scenery and engine code.
- [ ] Automate comparisons of matched views up close and in flight, by day and night.
- [ ] Protect distinctive landmark effects, including the Grain Belt sign’s spill light and the bridge’s painted steel.
- [ ] Make performance regressions easy to trace to individual changes.

## 8. Architecture documentation

Keep only what future authors need to make changes safely. Prefer editing or deleting existing docs over adding new ones.

- [ ] Remove stale or repeated guidance. Give each fact one home.
- [ ] Start at the README and try a real edit. Fill only the gaps that forced guesswork about where to make the change or what could break.
- [ ] Link to working examples and tests. Keep experiments and future ideas in the journal.

## Once every checkbox is resolved

Spend the remaining budget making the bike commute extraordinary. Start with the river crossing toward Livefront, then work outward along the route.

Aim for the kind of detail that makes someone who rides this route every morning stop and look twice. Capture the rhythm of shadows across the deck, the wear on a railing where hands rest, the tiny changes in pavement that tell a rider exactly where they are. Make it stunning at cycling speed and reward anyone who stops to look from inches away.

## Final checks

Before wrapping up, repeat the authoring tasks and check 008’s desktop and mobile performance targets. Show what improved, what stayed the same and where tradeoffs remain.
