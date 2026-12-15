# Hennepin Avenue

Start with [River](index.html), then switch to Night with **N**. **1**, **2**, **3** change views instantly. **F** switches between original and new cameras. Tap the selected view to reset it. The [matched comparisons](comparison/index.html) and [new compositions](comparison/index.html?set=reframed) are separate. Select **Compare**, then **1:1** to inspect the sign.

## What changed

- Fitted the island, bridge profile, cable curves and skyline to map and elevation data. Built the fluted towers, railing curls, lamps, girders and bracing in 3D.
- Fitted the cap folds, panel seams, crest and editable lettering to day and night photos. The 1,044 frosted bulbs and raised tubes cast shadows by day and light the enamel at night.
- Grew 57 trees through the measured canopy, with individual leaves near the walk. The sky, filtered shadows, moving branches and sign share a light direction. Four scales of ripples break up the reflections. Flecks track the current. The two broadest wave patterns also move the light on the steel.
- Added two-finger travel, off-center pinch zoom and phone framing that follows the sign. The original Close eye now looks through the higher rail and clips the top of the sign. The new Close clears both.

## Chrome measurements

Headless Chrome 159.0.8154.59 on an Apple M1 Max using Metal. Actual buffer 1920 × 1080 at 1×, controls visible, motion enabled. Each cell gives **stationary / moving FPS** after two seconds of warm-up. Each sample lasts four seconds. Movement holds A for two seconds, then D for two.

| View | Original | Matched | New view |
| --- | ---: | ---: | ---: |
| Close afternoon | 30.00 / 60.01 | 60.00 / 60.01 | 60.05 / 60.07 |
| Close night | 29.97 / 60.03 | 60.01 / 59.99 | 60.01 / 59.94 |
| River afternoon | 30.03 / 60.02 | 60.02 / 60.01 | 60.05 / 60.02 |
| River night | 29.98 / 60.02 | 59.98 / 59.96 | 60.02 / 60.01 |
| Underneath afternoon | 30.00 / 60.02 | 60.01 / 60.00 | 59.92 / 60.00 |
| Underneath night | 30.01 / 59.98 | 59.97 / 59.96 | 60.01 / 60.07 |

The original throttles animation at rest. The updated build aims for 60 FPS throughout. Its slowest sample averaged 59.92 FPS (Underneath afternoon, idle). The slowest full second contained 59 draws. The worst 95th-percentile interval was 24.0 ms. The longest gap was 30.2 ms. No updated interval exceeded 1/30 s.

Standalone HTML grew from 6,492,222 to 7,574,673 bytes. The original took 0.723 s to submit its first frame locally. The updated world took 1.379 s with the original cameras and 1.354 s with the new ones.

See the [36 samples](checks/measurements.csv) and [method](checks/README.md#motion-and-frame-rate). These measure local draw submissions. Browser tests also covered offline startup, [WebGL recovery](checks/README.md#webgl-recovery), keyboard focus, movement, reduced motion and ten emulated touch layouts. Physical phone performance and Safari remain unmeasured.

## Remaining weaknesses

Distant facades have simplified interiors. Foliage deeper in the canopy can still look flat at full zoom. Calmer stretches can still look smooth under the deck. Thin metal and reflected lamps can still shimmer in motion. The [pan check](checks/README.md#flicker-while-panning) measures short rotations and has separate live and frozen passes. It cannot rule out artifacts during every walk.

[Build and controls](README.md) · [Design journal](journal/index.html) · [Survey](SURVEY.md) · [Sources](SOURCES.md)
