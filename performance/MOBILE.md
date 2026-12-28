# River on Android

Use the compact browser profile for repeatable local checks. Verify the result on a phone before promoting a run. The profile sets the screen size and touch input but keeps the host CPU, GPU and driver.

## Run a pair

Connect one authorized, unlocked Android device with USB debugging and Chrome. Keep it on the same power source in portrait orientation. Leave Chrome visible. Start with both checkouts built from their own lockfiles and the same benchmark code driving both servers.

```sh
mkdir -p .overnight-viewer
old=../river-010
node performance/mobile.mjs .overnight-viewer/phone --against "$old"
node performance/mobile.mjs .overnight-viewer/reversed --against "$old" --reverse
node performance/mobile.mjs .overnight-viewer/turn --against "$old" --touch
node performance/mobile.mjs .overnight-viewer/start --against "$old" --startup --cold
node performance/mobile.mjs .overnight-viewer/trace --against "$old" --profile --storage --routes standard,tyler-street --seconds 0
```

Each command needs a fresh output folder. Supply `--root` to test a separate candidate checkout. Omit `--against` for one build. Find adb via `ADB`, `ANDROID_HOME`, the macOS Android SDK directory or PATH. The test opens one loopback tab, requests a screen wake lock for the visit and removes its own port mappings on exit. It leaves device settings alone. If the screen locks or the tab goes into the background during measurement, discard that trial. A severe Android thermal status stops the test. Let the device cool before comparing again.

The default visit uses a new loopback origin with HTTP caching disabled and a 5 Mbps link with 100 ms latency simulated by Chrome. The viewer has the capture API enabled. First movement measures from navigation through an altitude change after a synthetic movement key, plus the next animation callback. The desktop bench separately checks the production gzip size. A different origin cannot guarantee an empty driver cache.

Each visit replays the standard ride, all three focus routes including their standard lead-ins, then the [Mill District flight](REFERENCE.md) by day and night. The compact flight uses a 78° vertical field of view. Other routes use the viewer’s opening lens. Every ride gets 60 lead frames. The test runs all requested routes and repeats them in order until at least 300 seconds of measured frame intervals per build. Use `--seconds 0` for one circuit. A nonzero exit can mean that one or both builds exceeded a target. Review the issues for each build separately.

## Read the evidence

- **Motion** uses actual animation frame intervals. Report the 99th percentile, worst interval, count over 25 ms and CPU submission p95 together. Compare first encounters with repeats at the same camera. Check the drawing buffer, visibility checks and mount expectations. A good percentile can hide a bad first arrival.
- **Thermal drift** appears in repeated segments and the thermal samples in `report.json`. Battery temperature is a separate system reading. It does not give GPU temperature. Compare both visit orders, inspect absolute values and repeat after cooling when needed.
- **Touch** turns the camera through trusted touch moves on arrival at Livefront and after loading. Read the event queue, processing through render submission and time to the following animation callback. These include browser scheduling and exclude display scanout. Check the time to settle as well.
- **Startup** with `--cold` gives each visit a unique fragment shader variant with an unreachable branch. The report records how many shaders were marked. This probes cache sensitivity without clearing any Chrome data. Use unmodified shaders for rides and visual review.
- **Profiling** records long tasks, slow WebGL calls and per-frame update, tile and render costs. Nested times overlap. A blocking upload can include older queued GPU work. The first route sample has frame number 0 after the lead frames. Keep profile results separate from uninstrumented timings.
- **Memory** with `--storage` measures requested WebGL texture, buffer and renderbuffer storage through the visit. Compare against the same instrumentation on the reference. Driver overhead, page memory and Chrome’s own surfaces are outside this count. The JavaScript heap sample can be rounded. Use the [residency test](residency.mjs) to check release in a repeatable camera sequence.

## Mobile performance strategy

Keep the same route, resolution, field of view, haze and far plane. The visitor should be moving within ten seconds and have a new frame every 16.7 ms. Apply the [performance targets](targets.mjs) for input, frame outliers and CPU submission to the physical results as well as the compact browser. Keep measured failures visible in the journal.

1. Limit the opening transfer and work before first motion. Track the HTML and sky separately. Prefer preparing geometry and lighting once in the compiler. Measure a cold program variant before attributing a gain to the code.
   The browser starts compiling shaders while the survey rows arrive. The compiler packs held scenery in the opening camera into one indexed file. If it fails to arrive, the normal tile queue takes over. A standalone export reads the same resources from its embedded packets. Include the opening file, HTML, sky and requests that start before movement when comparing transfer size.

   The server embeds lossless copies of the second or third mip level for eight surface textures. The other levels arrive through the tile queue. When the full leaf image arrives, refresh the canopy light and redraw the sun map with its active tile casters. A journal shot waits for full detail. After changing a source, regenerate the [opening levels](../scene/data-tools/material-mips.mjs) with Chrome and cwebp. Without a matching level, or in a standalone export, the build embeds the full source.
2. Use one tile catalog. Choose work by distance, screen error and remaining costs, including the shadow passes. Keep the same limits in partial test worlds.

   | Allowance | Compact | Desktop |
   | --- | ---: | ---: |
   | Resident and streamed data | 132 MiB | 175 MiB |
   | Draws | 662 | 846 |
   | Shadow triangles | 2,050,000 | 3,750,000 |
   | Share used to calculate streaming priorities | 40 MiB | 80 MiB |
   | Extra space for reusable print textures | 20 MiB | 20 MiB |

   These totals include the bridges and the sign. The latter alone accounts for about 42 MiB, 35 draws and 313,184 shadow triangles in two passes. Until 011 these resources were outside the queue. A tile with costly baked lighting can keep its maps during an absence. It remains charged and can be evicted under pressure. Release those maps on context loss. Check a return after more than five seconds away as well as one after eviction.

   Charge resident costs first. The compact total includes 9 MiB for the surveyed promenade canopy. Subtract the actual size of its tile buffers and light field before admitting pages. The tree tiles also count against the draw and shadow budgets, including reflections and both passes of a blend. Printed sheets reused across tiles can use extra space only for the mipmapped textures in use. Other pages cannot spend unused print space.

   On compact keep one sixteenth of the streaming share available to details requested after tile admission. At Third Avenue, base meshes from farther blocks could otherwise fill the pool before the nearest lamp fittings and tactile strips loaded. Admit the nearest complete base first. Within 64 m at unit projection scale, protect optional draws from farther bases, up to one eighth of the streamed draw budget. When every tile is distant the entire draw budget is available to bases again.

   Only reserve shadows for details that can reach the camera even at the release distance. Share models, programs, projections and survey data across receivers. Check the real high water mark alongside the pool.

   The compiler reserves the larger of the packed and decoded sizes for each required mesh inside a tile. The browser separates the payloads, spends a frame budget on decoding and gives up the packed bytes as each mesh becomes drawable. Evicting the tile releases its meshes. Small optional details keep a copy of their bytes inside the tile so they can return after a turn. Their decoded geometry has a separate charge. Shared models stay in the cache until their last user leaves. The pool tracks retained resources. Check transient decoding costs in heap samples and GPU allocations with `--storage`.
   Use `node performance/competition.mjs .overnight-viewer/six compact` to check six adjacent blocks with the device budget and under memory pressure. The smaller limit applies to streamed data after subtracting resident costs. Read `skipped` alongside `skippedRequired`. A shared page is required if any live user needs it for its base. Under pressure, count both deferred tiles and skipped details. Every admitted tile still needs a complete base when the camera settles.

3. At a cold arrival, count construction, uploads and shadow work across all tiles in that frame. Prioritize nearby coverage. Spread refinements across frames. Keep distant versions visible until their replacements are ready. Test a fast turn and a return after eviction.
4. Hold a settled tile selection for up to six more frames while motion stays within 2 m and roughly 2° of its starting point. A lens change, a new arrival or an explicit capture requests a fresh selection. Recompute visibility, contact lighting and distance fades every frame. Check both the straight run and the turns on the Mill District approach when tuning these limits.
5. Measure the cost of the first visible use of each shader and large transfer. Check camera motion during loading. Run the sustained test again without instrumentation after each major architecture change. Treat a repeated stall at one location as actionable even if aggregate timing passes.
