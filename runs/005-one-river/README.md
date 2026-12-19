# One river

Open `npm run viewer` and start just above the upper pool. The sign, trail
and orbital view share one camera. Use the travel bar at the bottom. The
small height button at the top left lists stops along the climb.

| Try this | What to look for |
| --- | --- |
| River → Ford Dam | Slide under Hennepin, step down the falls and reach the gorge. Use River → Camden to travel upstream. |
| Free flight | Stop at the current pose. Fly with WASD or the stick. Drag to look. Use Space and Shift or the arrow buttons to climb and descend. |
| Walk | Land on the nearest part of West River Parkway. Walk downstream from Hennepin and turn back at the brick paving for First Bridge Park. |
| Lift off → Back | Climb to 18,000 km. Press Back to return to the launch view. Try starting partway across the footway or below a bridge. |
| Free flight above the city | Look down and fly level. The arrow points north. Cross an ocean, then pick Lift off for a local climb or River for a flight back to Minneapolis. |

Set a landmark from River to jump directly there. For a full run, visit Camden
Bridge first, choose Fast, then Ford Dam. Append `#home`, `#walk`, `#ford`
or `#earth` to open at a particular stop. See [all controls](../../viewer/README.md).

[![Hennepin at dusk from the first lift](frames/avenue4-d45.png)](frames/avenue4-d45.png)

## What came together

| Starting tag | What carries through |
| --- | --- |
| `runs/002-ford-dam` · `07be062` | The 16.744 km course, fitted channel, changing pools, trusses and piers, stepped falls, gorge, landmarks, two cruise directions and pilot clearance checks. |
| `runs/003-parkway-walk` · `42e97db` | The 471.94 m graded walk, First Bridge Park, anchor plates and stairs, canopy and moving shade, detailed post office and park lights. |
| `runs/004-fly-up` · `e1c9ce2` | City blocks, streets and survey, summer and night maps, atmosphere, vertical speed curve, guided camera, pause, free look and reversible ascent. |

I used the river as the common ground and imported the other scenes in
parts. The bridge deck, water and west bank have one grade system. Keeping
the separate terrain surfaces would have put roads through one another and
covered parts of the walk. The flight survey now supplies the plateau above
the river and the detailed post office replaces the simple street model in
the visible scene. The simpler footprint still helps cast shadows.

The old distance and height limits would have stopped a visitor in
Minneapolis. The camera now carries its orientation around a sphere. The
same travel bar works on the river, on foot and over another continent.
Pick a destination while away and the camera flies back to join the river.
From beyond the survey, **Lift off** climbs above the visitor’s location.

I kept the detailed banks and surface reflections. The mirror pass runs
before the main render, fixed objects keep their transforms and shared
vertices cut temporary storage. One hidden frame prepares the materials
as the remaining textures arrive. The viewer still exports to a single
HTML file. Run `npm run scene` to write `scene/index.html`.

The first 45 m lift exposed a conspicuously empty bridge. The new approach
profiles carry 52 vehicles in six lanes. Watch for a downtown bus, reflections in its
windows and the headlamp pools after dark. The traffic costs
12,094 extra gzip bytes including the approach changes. The models and
timing are estimates. See [survey notes](../../scene/SURVEY.md) and
[scene structure](../../scene/README.md).

| Eye level | Above the city |
| --- | --- |
| [First Bridge Park](frames/park2-return.jpg) | [The two approaches](frames/avenue4-next.png) |
| [From the curb](frames/avenue4-look.png) | [Over the river](frames/avenue4-h45.png) |
| [Passing bus](frames/detail4-bus.png) | [Across the globe](frames/globe1-oz18000000.jpg) |
| [Headlights on the deck](frames/avenue4-lights.png) | [Free flight abroad on touch](frames/switch2-phone-switch-away.jpg) |

## The Every Bridge Loop

The scene now follows 17.58 km of trail and street on the west bank
and 18.96 km on the east. A separate [network](../../scene/trails/network.json)
keeps the two itineraries and the approaches to 22 crossing paths on
13 main bridges. Each side now has a continuous line of pavement or
deck support at the sample points. The graph also preserves one-way
tags and explicitly marks estimated widths. The loop is a foundation
for a bicycle simulator. Many bridge landings need work before a rider
could use them.

Start with [the stretch and bridge register](PATHS.md), including
before and after frames and the measured gaps, and the
[200-word brief for a five million token run](EVERY-BRIDGE-LOOP.md).
Try these views in Free flight.

| Along the bank | Toward the opposite bank |
| --- | --- |
| [Bike path beside the walk](frames/trail3-w3580.jpg) | [West approach at Camden](frames/trail4-c0w.jpg) |
| [Under the tracks](frames/trail3-w3653.jpg) | [West approach at Lowry](frames/trail4-c3w.jpg) |
| [Parkway in the gorge](frames/trail1-w12770.jpg) | [East Channel on foot](frames/trail3-e5497.jpg) |

The detailed walk now splits around Third Avenue and the quay wall
returns inland at the fork. I kept the graded paths, street and wall.
Expanding the planting inland would have done less for riders than
repairing the crossings. The main decks retain their individual
models. Replacing them with strips at surveyed ground level would
erase the height difference between a bridge and a path under it.

## Switching routes

I used actual keyboard, mouse and touch events on the M1 Max and Pixel 8
Pro to leave both guides. From about 1,240 km up I flew roughly 709 km on
desktop and 469 km on the phone. Another lift reached 18,000 km. I changed
the lighting and pressed Back. Both cameras restored the saved position,
yaw, pitch and field of view exactly. I picked Camden from abroad, joined
the upstream route at Ford, interrupted a flight to the walk, turned around
on the trail and took off to rejoin the river. See
[the controls decision](decisions.json) and the `switch2` frames.

Free flight has no geographic fence. It eases into level travel from 36 to
168 m. The 18,000 km stop can be passed. Beyond the survey the minimum
eye height is 1.64 m above a smooth sphere. Imagery softens markedly near
the surface. The buildings and street-level detail are local to Minneapolis.
The sun and sky follow the chosen light setting independently of
longitude.

The terrain, water, main Hennepin deck and lower shafts constrain low
flight. A visitor can pass through detail, other bridges and buildings.
The clearance tool found no obstacles in 33,489 route samples. All 3,876
launches with an open ray cleared the fixed geometry. Of 3,904 tested
starts, 26 intersected steel from enclosed positions. Guidance cannot
guarantee an escape from inside a truss. Detail thins toward Water Works,
the East Channel and outlying blocks. The traffic follows a loop and
does not simulate junction priorities.

## Verification

The final prebuilt viewer weighed 8,108,331 bytes raw and 4,949,717 bytes
gzip. Chrome 159 ran at 1280 × 720 on the M1 Max, DPR 1, and 448 × 891
on the Pixel 8 Pro, DPR 2.25 with a 560 × 1113 drawing buffer.
With an empty cache at 5 Mbps and 100 ms latency, the first visible
movement after E took **8.142 s on desktop and 8.491 s on the Pixel**.

Warm animation frame intervals are in milliseconds. The last column
counts intervals over 20 ms. The opening turn climbs from 1.85 to 100 m
and returns while turning. On the Pixel I used the touch stick at
5.8 m/s to cover all 471.94 m from X 61 to 523.8, turned and came all
the way back to the exact start. Of 9,819 intervals, the worst came
90.619 s in, near X 477.44 on the return. Both this walk and the Fast
river trip missed the zero-drop goal.

| Route | Device | Seconds | p50 | p95 | p99 | Max | >20 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Opening turn | M1 Max | 12.02 | 16.7 | 16.7 | 16.8 | 16.8 | 0 |
| Opening turn | Pixel | 12.00 | 16.7 | 16.8 | 16.8 | 16.8 | 0 |
| Walk, controls | Pixel | 163.82 | 16.7 | 16.8 | 16.8 | 83.3 | 11 |
| Camden to Ford | Pixel | 102.54 | 16.7 | 16.8 | 16.8 | 50.0 | 3 |

`npm run viewer:test` passed **94 of 94** in 71.04 s with zero failures,
skips, cancellations or todos. An earlier run failed the exact screenshot
comparison after WebGL context restoration. Six of eight isolated repeats
matched. The other two differed by one channel level in one or two water
pixels. The cause remains open. The full suite passed without changing
the test or scene.

`npm run scene` and the trail, clearance and launch checks passed.
The launch probe found no intersections among 3,876 open rays. Of
3,904 total starts, 26 hit geometry from enclosed positions.

The final build timings above cover the opening on both devices and
the full walk and river on the Pixel. Desktop full routes, separate
under-bridge and deck passes, guided ascent and descent, route switches
and global flight were not all timed again after the last trail edits.
Earlier observations in the journal apply to their respective builds.
