# Browser checks

Run from the repository root with the project dependencies installed, Node 20+ and desktop Google Chrome. Rebuild after editing the scene. All checks open local files. The Playwright driver is a development dependency and contributes zero bytes to the world.

## Matched screenshots

```sh
node concepts/river/build.mjs
node concepts/river/checks/capture.mjs
```

This command refreshes the 12 updated images in `comparison/frames` and leaves the six baseline images alone. Install the WebP command-line tool `cwebp` for lossless conversion. Chrome opens the standalone file twice at 1920 × 1080 with device scale 1, reduced motion on and the controls hidden. It sends the usual view and lighting shortcuts. It checks the position, rotation and vertical field of view read from WebGL against `views.js` before taking each screenshot.

The optional arguments specify the output directory, current HTML path and source for the six baseline images. Use a separate output directory when checking a fresh baseline build. For example, if the local reference library is available, run

```sh
node concepts/river/checks/capture.mjs concepts/river/checks/results/review concepts/river/index.html references/river/baseline
```

The last argument also accepts a standalone copy of the scene built from `d215a50`. This additionally checks its rendered cameras against the preserved original presets. Temporary PNG files and camera measurements are in `checks/results/capture`. GPU rounding can vary slightly between rerenders. The comparison uses the supplied baseline pixels.

## Comparison viewer

```sh
node concepts/river/checks/viewer.mjs
```

Chrome checks all 18 images and opens all 12 Explore links in the standalone build. Five layouts exercise the matched and reframed pages, thumbnail links, mouse and touch drags, keyboard comparison, 1:1 panning, independent divider movement and crop bounds. At 390 px the test also rotates the zoomed viewer through a landscape phone layout with simulated cutouts, then checks that the inspection point survived the round trip. The first argument controls where screenshots go. Pass `quick` as the second argument to skip opening the 12 live views.

## Design journal

```sh
node concepts/river/checks/journal.mjs
```

This checks the four questions, timestamps, numbering, fragment links and image dimensions in the journal. It pages through the chapter names, scrolls to each section at six widths from 320 to 1456 CSS px and exercises the screenshot viewer.

## Motion and frame rate

```sh
node concepts/river/checks/desktop.mjs
node concepts/river/checks/performance.mjs path/to/old/index.html
```

The desktop check opens the local file with network access disabled and verifies live motion, reduced motion, the controls, camera resets and nonzero movement with each of the four keys. It reads the actual rendered pose at both framing choices. It also tries a direct link, rotation and a viewport larger than the three-megapixel drawing budget.

For a full timing comparison, supply an independent build of `d215a50` as the first argument. Omit it or use `-` to time just the updated world. Both commands accept a path to the current build, first for the desktop check and second for performance. The third performance argument changes the results directory. Run one performance test at a time, with no other GPU tests running.

Performance uses headless Google Chrome at 1920 × 1080, device scale 1, controls visible and animation enabled. After two seconds of warm-up per view and light it records four seconds stationary, then two seconds holding A and two holding D. Each render clears the default draw buffer once. The counter ignores intermediate framebuffers, including reflections and bloom. It measures frame submissions, so a high rate cannot guarantee smooth physical display or the absence of shimmer.

The JSON summaries give the browser, GPU, HTML size, SHA-256, local time to the first frame submission, drawing resolution, FPS and frame intervals in milliseconds. FPS uses the number of intervals divided by the elapsed time between the first and last submissions. `minOneSecond` counts draws in the slowest complete second starting just after a draw. `above33ms` counts gaps over 1/30 s. Separate files ending in `-frames.json` preserve timestamps. The command flags an updated view averaging below 30 FPS.

## WebGL recovery

```sh
node concepts/river/checks/recovery.mjs
```

Chrome uses `WEBGL_lose_context` to interrupt an offline launch during texture loading, then compares the result with a clean launch. It also interrupts each camera twice after a drag and zoom. In reduced motion the screenshots must match exactly, including after switching to the other light and back. A live River run checks that animation resumes. All four runs check the rendered camera and hidden controls. The optional argument selects a different standalone HTML file.

## Touch and rotation

```sh
node concepts/river/build.mjs
node concepts/river/checks/mobile.mjs
```

The optional argument is a path to a standalone build. Chrome sends touch input on a 390 × 844 viewport at device scale 3. The test reads the matrices passed to WebGL, projects a point through an off-center pinch, then checks that a 2.5× zoom keeps it within 0.1 CSS px of the new midpoint. It also checks handoff to one finger, cancellation, two-finger movement, hiding controls and resetting each view.

The same page rotates through ten layouts. Checks cover viewport overflow, cutouts, 44 × 44 CSS px button targets, center hits and stable button positions across camera changes. This uses Chrome emulation on the development machine. It cannot measure a physical phone's GPU, touch latency or Safari behavior.

## Flicker while panning

```sh
node concepts/river/build.mjs
checks=concepts/river/checks
node "$checks/flicker.mjs"
STEPS=9 node "$checks/flicker.mjs" "$checks/results/control" 2night still,flash,steady
PATCH=848,336,18 MAX_RMS=9 node "$checks/flicker.mjs" "$checks/results/tower" 2night both
PATCH=240,656,11 MAX_RMS=10 node "$checks/flicker.mjs" "$checks/results/flats" 1night both
PATCH=1008,752,11 MAX_RMS=10 node "$checks/flicker.mjs" "$checks/results/lamp" 2night both
PATCH=816,656,3 MAX_RMS=12 node "$checks/flicker.mjs" "$checks/results/stairs" 3night both
PATCH=976,496,17 MAX_RMS=6 node "$checks/flicker.mjs" "$checks/results/branches" 2night both
PATCH=1392,176,20 MAX_RMS=7 node "$checks/flicker.mjs" "$checks/results/slot" 3night both
```

The default scans all three reframed views in afternoon and night. It sends small diagonal pointer movements to the standalone page at 1920 × 1080, device scale 1, and steps through 27 real draws at 1/60 s of simulated time. `pan` freezes the environment. `live` repeats the path with animation running. `both` runs those two passes. The test deliberately stalls on pixel readback, so measure performance separately.

Each view produces a heat map and a strip of three successive raw crops around the most variable patch. Read from left to right. The brighter pixels in the heat map mark larger excursions. Look for missing pieces of a lamp or window, a wire that drops out, or a reflection that switches on for just one frame. Check the same feature across passes. Some changes come from real motion or sampling along a high-contrast edge.

The detector tracks fixed rays through a pure rotation. For each ray, it samples display luma on a 0–255 scale with a cubic B-spline to reduce bias between integer and fractional pixel offsets. It records how far the middle sample falls outside the interval formed by the previous and next samples. Steady and monotonic changes score zero. `flicker.json` contains the root mean square (RMS) of that excursion, the percentage over 16 levels, the worst 32 × 32 tile and counts by frame. A horizontal split roughly separates water from buildings in River and Underneath. Close has foliage on both sides of the split.

Use a still control to verify repeatability and a flash control to verify sensitivity. The latter injects one bright or dark square into a copy of one frame **after** readback. `steady` holds the camera still with animation running. Change the output directory, view selector, modes and HTML path with positional arguments. For example, `123original` selects the original camera set and `3day` selects Underneath in afternoon. Set `STEPS`, `STEP` and `TILT` to change the count and horizontal and vertical pointer increments in pixels. Defaults are 27, 0.64 and 0.16.

For a known defect, set `PATCH=x,y,frame` using top-left pixel coordinates and a zero-based frame. The test saves an extra strip there and checks the maximum tile RMS across all interior frames against the optional `MAX_RMS`. These examples target the high-rise crown, the flats, two reflected path lights, a streetlamp behind branches and a cable light visible through a gap in the deck. Recheck coordinates after changing a camera. The limits allow headroom for driver differences and are specific to those patches. A general scan finds candidates for visual review. It cannot prove stability on every path, catch every multi-frame change or compensate for parallax during a walk.
