# Hennepin Avenue

Start with [River](index.html), then switch to Night with **N**. **1**, **2**, **3** change views instantly. **F** switches between original and new cameras. Tap the selected view to reset it. The [matched comparisons](comparison/index.html) and [new compositions](comparison/index.html?set=reframed) are separate. Select **Compare**, then **1:1** to inspect the sign.

## What changed

- Fitted the island, bridge profile, cable curves and skyline to map and elevation data. Built the fluted towers, railing curls, lamps, girders and bracing in 3D.
- Built the cap folds, steel frame, replaceable letters and individual lights. The same lamp paths drive the local glow.
- Used a shared sky and sun, filtered shadows, a canopy light grid, moving branches, HDR reflections and four scales of current-driven ripples. The camera and river share one world.
- Added two-finger travel, off-center pinch zoom and phone framing that follows the sign. The original Close eye now looks through the higher rail and clips the top of the sign. The new Close clears both.

## Chrome measurements

Headless Chrome 159.0.8154.59 on an Apple M1 Max using Metal. Actual buffer 1920 × 1080 at 1×, controls visible, motion enabled. Each cell gives **stationary / moving FPS** after two seconds of warm-up. Each sample lasts four seconds. Movement holds A for two seconds, then D for two.

| View | Original | Matched | New view |
| --- | ---: | ---: | ---: |
| Close afternoon | 30.00 / 59.93 | 59.98 / 60.03 | 59.98 / 60.04 |
| Close night | 30.00 / 59.77 | 60.00 / 60.04 | 60.00 / 59.99 |
| River afternoon | 29.89 / 59.98 | 59.95 / 60.02 | 59.97 / 59.97 |
| River night | 30.00 / 60.00 | 60.09 / 60.00 | 60.06 / 60.00 |
| Underneath afternoon | 29.99 / 60.00 | 60.02 / 60.01 | 60.01 / 60.02 |
| Underneath night | 30.01 / 60.04 | 59.97 / 60.01 | 60.09 / 60.06 |

The original throttles animation at rest. The updated build aims for 60 FPS throughout. Its slowest sample averaged 59.95 FPS (River afternoon, idle). The slowest full second contained 59 draws. The worst 95th-percentile interval was 23.9 ms. The longest gap was 36.8 ms. One interval exceeded 33.3 ms, at rest in the matched Underneath afternoon view.

Standalone HTML grew from 6,492,222 to 7,411,806 bytes. The original took 0.736 s to submit its first frame locally. The updated world took 1.159 s with the original cameras and 1.127 s with the new ones.

See the [36 samples](checks/measurements.csv) and [method](checks/README.md#motion-and-frame-rate). These measure local draw submissions. Browser tests also covered offline startup, navigation, reduced motion and ten emulated touch layouts. Physical phone performance and Safari remain unmeasured.

## Remaining weaknesses

Distant facades have simplified interiors. A few crowns still look alike along the bank. The strip of sunlit water under the bridge can look flat. Thin metal and reflected lamps can still shimmer in motion. The [pan check](checks/README.md#flicker-while-panning) measures short rotations and has separate live and frozen passes. It cannot rule out artifacts during every walk.

[Build and controls](README.md) · [Design journal](journal/index.html) · [Survey](SURVEY.md) · [Sources](SOURCES.md)
