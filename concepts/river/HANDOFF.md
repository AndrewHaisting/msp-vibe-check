# Hennepin Avenue

Start with [River](index.html), then switch to Night with **N**. **1**, **2**, **3** change views instantly. **F** switches between original and new cameras. Tap the selected view to reset it. The [matched comparisons](comparison/index.html) and [new compositions](comparison/index.html?set=reframed) are separate. Select **Compare**, then **1:1** to inspect the sign.

## What changed

- Fitted the island, bridge profile, cable curves and skyline to map and elevation data. Built the fluted towers, railing curls, lamps, girders and bracing in 3D.
- Fitted the cap folds, panel seams, crest and editable lettering to day and night photos. The 1,044 frosted bulbs and raised tubes cast shadows by day and light the enamel at night.
- Grew 57 trees through the measured canopy, with individual leaves near the walk. The sky, filtered shadows, moving branches and sign share a light direction. Four scales of ripples break up the reflections. Small flecks in the sunlight show the current.
- Added two-finger travel, off-center pinch zoom and phone framing that follows the sign. The original Close eye now looks through the higher rail and clips the top of the sign. The new Close clears both.

## Chrome measurements

Headless Chrome 159.0.8154.59 on an Apple M1 Max using Metal. Actual buffer 1920 × 1080 at 1×, controls visible, motion enabled. Each cell gives **stationary / moving FPS** after two seconds of warm-up. Each sample lasts four seconds. Movement holds A for two seconds, then D for two.

| View | Original | Matched | New view |
| --- | ---: | ---: | ---: |
| Close afternoon | 30.01 / 60.08 | 60.05 / 60.02 | 59.93 / 60.10 |
| Close night | 29.98 / 60.00 | 60.01 / 59.98 | 59.94 / 59.94 |
| River afternoon | 30.01 / 59.91 | 60.07 / 60.05 | 60.00 / 60.01 |
| River night | 30.01 / 60.00 | 60.08 / 60.05 | 60.08 / 60.06 |
| Underneath afternoon | 29.99 / 60.04 | 60.04 / 59.98 | 59.95 / 59.95 |
| Underneath night | 30.00 / 59.98 | 60.00 / 60.01 | 60.01 / 60.02 |

The original throttles animation at rest. The updated build aims for 60 FPS throughout. Its slowest sample averaged 59.93 FPS (Close afternoon, idle). The slowest full second contained 59 draws. The worst 95th-percentile interval was 24.4 ms. The longest gap was 30.0 ms. No updated interval exceeded 1/30 s.

Standalone HTML grew from 6,492,222 to 7,572,492 bytes. The original took 0.738 s to submit its first frame locally. The updated world took 1.385 s with the original cameras and 1.331 s with the new ones.

See the [36 samples](checks/measurements.csv) and [method](checks/README.md#motion-and-frame-rate). These measure local draw submissions. Browser tests also covered offline startup, navigation, reduced motion and ten emulated touch layouts. Physical phone performance and Safari remain unmeasured.

## Remaining weaknesses

Distant facades have simplified interiors. Foliage deeper in the canopy can still look flat at full zoom. Calmer stretches can still look smooth under the deck. Thin metal and reflected lamps can still shimmer in motion. The [pan check](checks/README.md#flicker-while-panning) measures short rotations and has separate live and frozen passes. It cannot rule out artifacts during every walk.

[Build and controls](README.md) · [Design journal](journal/index.html) · [Survey](SURVEY.md) · [Sources](SOURCES.md)
