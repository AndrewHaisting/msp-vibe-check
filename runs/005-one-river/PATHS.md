# Camden to Ford at rider height

There are two continuous bank itineraries. **The loop across every
bridge is unfinished.** The graph connects both ends of 22 mapped
paths on 13 main crossings. Several lines hit a curb, railing or
girder when projected onto the scene. Others are above or below the
rendered deck. Use [the next run brief](EVERY-BRIDGE-LOOP.md) to
plan the work before building a rider controller.

| First look | After fitting the trail |
| --- | --- |
| [BNSF underpass](frames/trail0-w3660.jpg) | [The two paths meet](frames/trail3-w3653.jpg) |
| [Above the gorge](frames/trail0-w12770.jpg) | [West parkway](frames/trail1-w12770.jpg) |
| [Marshall Street](frames/trail0-e3168.jpg) | [Road and sidewalks](frames/trail1-e3168.jpg) |
| [Camden Place fill](frames/trail3-peek500.jpg) | [Under the tracks](frames/trail4-peek500.jpg) |
| [Washington girder](frames/trail3-peek10051.jpg) | [Campus bypass](frames/trail4-peek10051.jpg) |
| [Franklin barrier](frames/trail3-peek11810.jpg) | [Open crossing](frames/trail4-peek11810.jpg) |
| [Camden west gap](frames/trail2-c0w.jpg) | [New western curve](frames/trail4-c0w.jpg) |
| [Lowry west gap](frames/trail2-c3w.jpg) | [Sidewalk to the arch](frames/trail4-c3w.jpg) |

## Follow the data

See [the survey notes](../../scene/SURVEY.md#paths-on-both-banks)
and [the network](../../scene/trails/network.json). The network is
kept out of the viewer bundle. The same compilation exports the strips
used by the renderer. The graph preserves the mapped X and Z, estimated
Y, section widths, individual tags and OSM node IDs. Each main deck
also has a `profile` of horizontal distance and model height in metres
at intervals of at most 5 m, west to east. Use this to follow a crowned
bridge even when its mapped way contains only two nodes.

In the browser use **Free flight** to explore. **Walk** follows the
471.94 m detailed path between Hennepin and Water Works. It stays on
the river side of the bike path through First Bridge Park. This run
adds pavement and survey data for a future rider. It does not implement
a bicycle, traffic controls or an automatic tour of the bike paths.

## Bank progress

Distances are kilometres from the northern end of each itinerary.
The start and finish are on the through routes near Camden and Ford.
The dam itself does not serve as a crossing.

| Side and km | What is in the scene | What still needs work |
| --- | --- | --- |
| West 0–3.11 | Soo, Washington and 2nd, including painted bike lanes where mapped | On-street sections, sparse industrial frontage and an unfinished waterfront route |
| West 3.11–5.28 | Greenway, two ribbons north of Ole Olson, shared railway opening, lamps, parkway trail | Sharp forks, simplified verges and limited lighting |
| West 5.28–7.22 | Rail underpass, parkway, the finer Hennepin walk and the fork beyond Third | A few canopy intrusions, width and material changes at the detailed mesh boundary |
| West 7.22–17.58 | Trail past the falls, campus, gorge and west side of Ford | Coarse shore and side streets, ramps intersecting the approaches, estimated grades |
| East 0–3.57 | St Anthony Parkway to Marshall, including the new rail underpass | On-street routing, sparse frontage and crossings |
| East 3.57–6.42 | East Bank Trail, timber crossing, East Island Avenue panels and Merriam span | Footway permissions, curb edges, some abrupt changes at the rail crossing |
| East 6.42–10.16 | Main, 6th, 5th, 14th, East River Road and parkway under Washington | Inland detour, simplified buildings and no verified campus reopening |
| East 10.16–18.96 | Shared trail, Franklin crossing, gorge and Ford approaches | Estimated short decks, partial parallel paths and little street furniture |

The compiled west chain has 14.62 km of cycle or shared paths. The
east has 11.26 km plus 1.08 km classified as walking paths. The balance
runs on streets. Some streets have marked lanes. Only nearby parts of
cross streets and secondary sidewalks are included. Neither length
implies a protected or permitted cycle route. Check closures and traffic
directions independently. In particular, the east route bypasses OSM ways
704086795 and 704086796, tagged as under construction in the extract.

## What the checks cover

Run `node scene/tools/trails.mjs --check` from the repository root.
Set `DETAIL=bank` or `DETAIL=194159477` for locations. This samples
each segment at intervals of 1 m or less. A bank sample uses rendered
ground, the detailed walk or a short deck. The centre ray must find
support within 18 cm. The tool checks for fixed structures between
that tolerance and 1.9 m above the surface. Both bank chains passed.
Approximately 40.9 m west and 48.8 m east had sampled grades over 10%.
Curbs, abrupt changes between surfaces and narrower features between
samples can still be a problem. The test omits foliage, moving objects,
wheel contact, handlebar width and turning space.

For the main crossing paths and their two spurs the reference is the
stored estimated route height. Here a gap means no support within
45 cm above or below that height. An obstruction means a fixed face
or higher ground in the centre ray. A gap can be caused by a grade
mismatch even when there is visible pavement. These are diagnostics,
not measurements of usable riding distance. Numbers in the last three
columns are **gap / obstruction in metres** along each individual line.
A dash means both were zero at the sample points. Faults may overlap.

| Crossing | Deck way | Deck | West spur | East spur |
| --- | ---: | ---: | ---: | ---: |
| Camden | 194159477 | — | 250.9 / 0.0 | 58.5 / 1.7 |
| Camden | 220666636 | — | 31.4 / 0.0 | 49.2 / 5.6 |
| Lowry | 187984870 | — | 68.9 / 0.0 | 61.9 / 31.2 |
| Lowry | 187984869 | — | 73.5 / 0.0 | 63.7 / 21.8 |
| Broadway | 194058324 | 58.9 / 0.0 | 123.0 / 23.7 | 229.5 / 138.6 |
| Broadway | 194058320 | 63.0 / 0.0 | 80.2 / 3.7 | 128.3 / 33.8 |
| Plymouth | 1191509488 | 9.0 / 0.0 | 90.8 / 32.4 | 93.3 / 0.0 |
| Plymouth | 1191509485 | 9.0 / 0.0 | 89.4 / 62.1 | 93.5 / 4.0 |
| Hennepin | 151368641 | 0.0 / 25.2 | 111.3 / 21.9 | 87.8 / 0.0 |
| Hennepin | 151368610 | — | 59.8 / 2.7 | 80.5 / 0.0 |
| Third Avenue | 151368620 | 0.9 / 0.0 | 331.0 / 22.9 | 88.3 / 3.0 |
| Third Avenue | 151368621 | 3.0 / 2.0 | 294.1 / 22.9 | 89.9 / 3.0 |
| Stone Arch | 23115958 | — | — | 63.1 / 0.0 |
| Tenth Avenue | 133885644 | 217.6 / 20.7 | 300.3 / 75.8 | 80.5 / 31.0 |
| Bridge No. 9 | 107701356 | — | 222.3 / 8.2 | 123.4 / 0.0 |
| Washington Avenue | 23158774 | 18.4 / 2.0 | 253.4 / 8.7 | 137.5 / 49.8 |
| Franklin | 720899826 | 36.4 / 47.0 | 125.6 / 0.0 | 3.6 / 2.7 |
| Franklin | 720899823 | 0.0 / 10.8 | 90.3 / 0.0 | 0.0 / 2.0 |
| Lake Street | 147720919 | 44.0 / 9.9 | 106.5 / 36.2 | 108.6 / 102.6 |
| Lake Street | 147720888 | 1.6 / 9.8 | 77.7 / 36.2 | 62.7 / 59.6 |
| Ford Parkway | 161610198 | 101.0 / 116.6 | 104.7 / 2.0 | — |
| Ford Parkway | 118615441 | 0.0 / 73.9 | — | — |

The strongest deck matches are Camden, Lowry, Stone Arch and No. 9.
Stone Arch also passes on the west spur. Hennepin has one clear deck
path in this test. Ford has two clear east spurs and one short west spur,
but the deck lines run into the model railings. The largest unsupported
deck length is at Tenth. Both Broadway routes take a long detour on the
east side. Even the best deck does not yet supply a tested crossing
from one through itinerary to the other.

No crossing was added for the rail bridges at Camden Place, BNSF North,
Nicollet or Short Line, the freeway bridges at I-35W and Dartmouth,
or the locks and dams. The route uses two short East Channel crossings.
Other island links, informal paths and branches along the lower shore
remain incomplete. Widths, lane paint, profiles and structures are
model estimates. They should not be used for real-world navigation.
