# Camden Bridge to Ford Dam

Run `npm ci` and `npm run viewer` at the repository root. The afternoon
view opens on Grain Belt. Choose **Route**, then **↑ Camden** to leave the city
upstream, or **↓ Ford Dam** to follow the falls into the gorge. Choose a
landmark first to start there. Appending its fragment to the viewer URL
opens the same view.

For a complete flight, start at `#camden` and go downstream on **Cruise**
(about three minutes). The guide slows over the drops. At the end, press
**R** to look back at Ford, switch on the moon and choose **↑ Camden**
to fly home by night.

| Revisit | Fast pass | Where to look |
| --- | ---: | --- |
| [Camden](frames/finale-camden.jpg) · `#camden` | 0:02.5 | Start low. The road bridge and rail crossing follow each other on the bend. |
| [Lowry](frames/finale-lowry.jpg) · `#lowry` | 0:15.7 | Try the arch at night before the islands narrow the river. |
| [Nicollet](frames/finale-rail.jpg) · `#rail` | 0:34.1 | Pause at the truss and follow the tracks toward the island. |
| [Grain Belt](frames/finale-home.jpg) · `#home` | 0:36.0 | Hold **D** from the opening to slip [under Hennepin](frames/finale-hennepin.jpg). |
| [St. Anthony Falls](frames/finale-falls.jpg) · `#falls` | 0:40.1 | Fly upstream toward Third Avenue. Watch for [the two breaks in the horseshoe](frames/two-rolls.jpg) above the main spillway. |
| [Stone Arch](frames/finale-stone.jpg) · `#stone` | 0:42.4 | At night, follow the lit vaults to the steel span beside the lock. |
| [The gorge](frames/finale-gorge.jpg) · `#gorge` | 1:14.9 | Slow down between Short Line and Lake Street to skim the wooded bluff. |
| [Ford Dam](frames/finale-ford.jpg) · `#ford` | 1:40.3 | Look upstream from below the dam for the powerhouse and twin chambers. |

Drag to look. **Pause** or **P** stops the guide. Moving with WASD or the
touch stick takes over the flight. Hold **Z** for 2 m/s or **F** for
110 m/s. On a phone, nudge the stick for precision, use the arrows for
height and pinch to zoom. **R** turns the view. `[` and `]` start
upstream and downstream travel. **Home** returns to Grain Belt.

Times above mark the closest approach to each crossing, spillway or
gorge stop in the desktop log. The landmarks open at viewing positions,
often a little before or after the crossing.

## Flight log

The opening page transferred **2,579,325 bytes** with gzip (4,451,921
decoded). Both systems met the ten-second movement target.

| Chrome 159 | First movement | Under Hennepin, p50 / p95 / p99 / max (ms) |
| --- | ---: | --- |
| M1 Max · 1280 × 720 | 5.414 s | 16.7 / 16.8 / 16.8 / 16.8 |
| Pixel 8 Pro · 448 × 891 | 9.003 s | 16.7 / 16.8 / 16.8 / 16.8 |

| Afternoon, 170 m/s | Time | Frames | Over 18 ms | Worst interval | Elapsed at worst | Calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Desktop](desktop.csv) | 102.529 s | 6,153 | 0 | 16.8 ms | 102.196 s | 43 | 479,903 |
| [Pixel](pixel.csv) | 102.530 s | 6,150 | 3 | 41.7 ms | 28.412 s | 290 | 812,289 |

The largest phone delay came on the approach to Plymouth Avenue
(frame 1704, X −1186.687, Y 3.937, Z 256.266). Two shorter delays
occurred at 19.44 s and 22.34 s. Peak triangle count came later,
at 33.57 s near Nicollet Island. The phone missed the zero-drop goal.
On desktop, 281 intervals shared the rounded maximum of 16.8 ms.

The separate night check started at Grain Belt and ran Fast downstream
for 14.7 seconds through the upper and lower falls. Both devices recorded
a 16.8 ms maximum. The 33 ms desktop launch interval seen before the
upper pools changed did not recur in that pass.

The logs use the same Fast route in the live viewer from
`#camden` to the automatic stop below Ford. Elapsed time starts at the
first retained movement frame. Each row pairs a browser animation frame
with the interval to the next callback, the WebGL draw calls and submitted
triangles across all passes, and the eye position from the last scene
view matrix. XYZ are [local metres](../../scene/SURVEY.md) with Y up.
The worst row is the last maximum at full precision. These intervals
include browser scheduling and instrumentation. They do not measure
GPU execution time directly. Frames in the guide were captured separately.

The opening test loads the prebuilt gzip page with cache disabled, 5 Mbps
and 100 ms latency, then verifies a W movement in the rendered view.
The matching short movement test holds D for 5.9 seconds from the
opening in the warm live viewer. See the last [decision](decisions.json)
for device, browser, viewport, percentiles and counts at the worst frame.

## Scope

The channel, banks and canopy use [mapped and surveyed data](../../scene/SURVEY.md).
Individual trees, bridge details, flow and lighting are approximations.
The buildings away from the opening and the East Channel have less detail.
The upper approach guard cells and dry wall remain unfinished. Free flight
can enter structures, and resuming inside enclosed steelwork can clip.
See [sources](sources.json) and [research](research.json) for the reference
material and limits of each fit.
