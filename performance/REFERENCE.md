# Checking scenery against run 010

Use a checkout of the [archived city](https://github.com/AndrewHaisting/msp-vibe-check/tree/22e72c53eaa2fd5c987784bc4126977e3580adfd) with its own dependencies. Run the following in the candidate checkout with Chrome installed. Each command creates a **new** folder. A full flight baseline can take several gigabytes.

```sh
mkdir -p .overnight-viewer
original=../river-010
RIVER_BASE="$original" node performance/reference.mjs .overnight-viewer/original
RIVER_TRAIL_DECKS=1 node performance/reference.mjs .overnight-viewer/current .overnight-viewer/original
RIVER_BASE="$original" node performance/mill.mjs .overnight-viewer/flight-010
node performance/mill.mjs .overnight-viewer/flight-current both .overnight-viewer/flight-010
```

The [cameras](views.mjs) include the viewer stops plus approaches, skyline, deck, trail and detail views. Each camera gets an afternoon and a night frame at 1600 × 900 by default. Set `RIVER_CAPTURE_PROFILE=compact` or `RIVER_CAPTURE_PROFILE=desktop` on both reference commands to capture the benchmark viewport and pixel density. For a smaller comparison, append a regular expression matching camera names to the second reference command, for example `'guthrie|mill|ruins|gold-medal'`. The opening mesh inventory includes hidden and instanced geometry.

For lossless comparison, set `RIVER_LOSSLESS=1` on **both** reference commands. For retained views this keeps the journal WebPs and adds PNGs from the same draw, with `diff` for the lossless pixels and `encoded` for the WebPs. A change on a few edges can alter the WebP encoder’s settings for the rest of a frame. Compare the two results before attributing a change to the shader. Use the same map state on both sides. By default both passes load the flight maps before each capture. Set `RIVER_MAPS=auto` to exercise the normal timed release.

The normal flight camera moves its near plane farther away at altitude. For diagnostics at a rooftop or antenna, set `RIVER_CAPTURE_NEAR=.085` for both builds. This caps the near plane at 85 mm in the reference and stride tools. The standard routes and normal comparisons use the viewer setting. Record the cap alongside any detail views taken this way.

To step sideways at walking speed across a particular view, use the same camera name in both checkouts. [Stride](stride.mjs) renders 64 consecutive poses per lighting condition at 960 × 540, spaced 25 mm apart, equivalent to 1.5 m/s at 60 Hz. It follows the camera right vector at fixed elevation. The PNG sheets hold the frames reduced to 320 × 180. Use the flight benchmark to measure timing. For the moving Green Line, select `'^train-'`. These eight views start at fixed times in [the camera list](views.mjs) so the center car passes each observer halfway through the sequence. Other walks start at zero.

```sh
RIVER_BASE="$original" node performance/stride.mjs .overnight-viewer/stride-010 '' 'memorial-cascade|owamni-entry'
node performance/stride.mjs .overnight-viewer/stride .overnight-viewer/stride-010 'memorial-cascade|owamni-entry'
```

The [walk sampler](walk.mjs) also replays both banks, crossing decks and their approaches from the path network. It takes the middle of equal subsegments no longer than a metre. A digest records the route coordinates and nominal elevation. Each height is the constrained camera Y in millimetres when descending from normal eye height toward the route. The [recorded heights](010-routes.json) came from 010 on Chrome. Use `node scene/tools/trails.mjs --check` to test mesh support separately. In 010 the east bank had a 2.7 m gap near Nicollet and 12.2 m of obstructions in that check.

The [deck survey](trail-grades.json) records 490 corrected camera heights on nine elevated trails and 26 at the ends of the Hennepin Avenue Bridge. Each stretch gives the first sample index on a route followed by its new heights in millimetres. The island sidewalk had five metres without support on each side. At the other affected samples the pavement was about 45 mm higher than the old collision surface. Use `RIVER_TRAIL_DECKS=1` when checking the current scene. The report still prints every group of changes against the supplied reference, then checks all 57,957 heights against the corrected survey to the millimetre. Leave the variable unset to require the original heights. The [trail](../viewer/trail-deck.test.mjs) and [Hennepin](../viewer/suspension.test.mjs) tests check the survey against the compiled surfaces and walk the crossings in both directions.

[Mill District](mill.mjs) replays a continuous 1,624-frame approach at 60 Hz in the compact and desktop benchmark profiles. The path looks down into Mill Ruins Park, tracks past the mills at about 12 m/s and climbs toward the Guthrie before turning back. The `timing` pass checks full-resolution frame intervals and submission cost without readback. The separate `frames` pass draws each pose at the profile resolution and saves reduced PNGs, four frames per row, up to 16 per sheet. The filename gives the first frame, starting at zero. Use `both` for the full check.

The image pass advances the browser clock by one 60 Hz step per pose. Writing PNGs and decoding comparison frames can otherwise move the map release timer to a different view. Each report includes the near plane, texture count and streaming status at each pose. Use matching clocks on both sides of a comparison. A fourth argument of `wall` after the reference folder selects wall time for diagnostic images. The full-speed timing pass always runs on the real clock.

Compare matching RGB values with the maximum absolute channel difference. Review a view or frame if the mean exceeds 1 level or more than 0.5% of pixels differ by over 20 levels. These thresholds flag changes for inspection. Check their location, continuity in motion and close views before deciding what is acceptable. A simulated handset viewport does not measure sustained phone performance.

## Capture retention

Without a reference folder, reference, stride and mill save all requested images
as a reusable baseline. With a reference folder they still report every comparison
in JSON, but save only stills or sheets that cross the review thresholds. One
flagged frame keeps its entire sheet. In lossless mode the PNG comparison decides
whether to save both formats.

Set `RIVER_KEEP_ALL=1` on a comparison to save every image for a journal or
a new baseline. Otherwise a passing view has no image file. Narrow the camera
selector when you only need a few views. After saving the evidence you need,
delete the scratch folders you created, including the baseline when done.
