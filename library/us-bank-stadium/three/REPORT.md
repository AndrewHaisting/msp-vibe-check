# U.S. Bank Stadium master · report

**Library checkout.** Use the [current build and inspection instructions](../../../README.md). The original handoff below describes the author workspace and references local evidence that is not included.


`output/master.glb` is a static, self-contained glTF 2.0 stadium authored in Three.js 0.187.0. It uses meters, Y up, +X plan east and −Z plan north, with the field center at turf height at the origin. `source/` generates all geometry, textures and lettering.

The final pass started from checkpoint 29 and worked on two priorities: the north roof lettering and the interior. The delivered build is checkpoint 40, SHA-256 `b0646a23d5562d9de83a07de6e0bcb444bf029d41318faea7782553b61bbe021`. `baseline.glb`, `milestone/24` and `milestone/29` are unchanged.

## Rebuild

Node 24.21.0 and the versions pinned in `package-lock.json`.

```sh
npm ci
node source/build.mjs
node source/audit.mjs
npm run validate -- output/master.glb
npm run capture -- --a1 output/master.glb --poses poses.json --out evidence
npm run viewer -- --a1 output/master.glb
```

Two consecutive builds were byte identical. A build takes a few seconds and needs no network or fonts.

| Source | Contents |
| --- | --- |
| `survey.mjs`, `plan.mjs` | Key coordinates, levels, bowl curve and deck lines. Start here to change the massing |
| `kit.mjs` | Polygon, slab, curtain wall, glazing and instancing helpers |
| `mark.mjs`, `letters.mjs` | Roof and facade wordmark outlines. Original stroke lettering for everything else |
| `textures.mjs`, `materials.mjs` | Generated maps and the material library |
| `envelope.mjs`, `west.mjs`, `entries.mjs` | Zinc, glazing, clerestory, Legacy Gate, doors and hardware |
| `roof.mjs`, `bowl.mjs`, `tiers.mjs` | Roof and trusses. Bowl assembly, decks, field and boards. Seating tiers with openings, stairs and landings |
| `boxes.mjs`, `suite.mjs`, `lounge.mjs` | Suites, press rooms and terraces. The Loft suite. Suite hall, prints and club terrace |
| `upperclub.mjs`, `amberclub.mjs` | North and south upper clubs, with their bars, arrival doors and passages to the seats |
| `skyclub.mjs` | North lower club behind the lower seating |
| `southclub.mjs` | Two-floor south club and executive corridor |
| `halls.mjs` | Gold and Purple lobbies, escalators, suite corridors and main-level blocks |
| `concourse.mjs`, `stands.mjs`, `wayfinding.mjs`, `lobby.mjs` | Concessions, kiosks, services, signs and street lobbies |
| `traditions.mjs`, `site.mjs`, `legacy.mjs` | Horn, drum and flags. Plaza, planting and grounds. Legacy Ship and ribbon sculpture |
| `audit.mjs` | Reads the exported GLB and checks materials, instances, scales, extensions and winding |

## What changed since checkpoint 29

| Area | Change |
| --- | --- |
| North roof lettering | Redrawn as original outlines and placed by registering the January 2018 aerial. It is now longer, further west and closer to the ridge, with the shield's point below the baseline |
| Facade signs | Stacked and single-line variants kept separate, with positions back-projected from the same photograph |
| Bowl | Tier depths, seating entrances, upper deck, east board and club seats re-dimensioned from the HKS sheets. Seating entrances now have real stairs |
| Upper clubs | New, north and south. The Gold and Purple Lobby escalators each lead to a furnished club with its own bars and finishes, and passages open onto the club seats |
| South club | New. Two floors with an open stair, bar, servery, hearth piers and open V8 and V9 seating entrances |
| Lobbies and suites | New Gold and Purple lobbies and suite corridors. Norseman, executive, upper and Loft suites have distinct finishes and open to the field |
| North lower club | New. Three bar bays, plaid carpet, zigzag light ribbons, burst pendants and a wave ceiling, with a glass wall to the field |
| Press rooms, terraces | New |
| Concessions | Stands refitted from a photograph: menu screens, kitchen pass, heat lamps, racks, fountains, terminals and condiments |
| Construction | Surfaces that were missing from one side closed in tiers, decks, fascias, kiosks and escalator wells |

## North roof wordmark

I registered the public-domain ICE aerial (January 2018, 6480 × 4320) to the modeled roof corners and solved for the camera. The remaining error is about 12 pixels, or 1 to 1.5 m on the roof.

| Item | Value |
| --- | --- |
| Along the ridge, from its east end | 52.4 to 192.6 m |
| Below the ridge, down the roof slope | Top of letters 11.5 m, baseline 25.6 m, shield point 30.3 m |

- `evidence/roof/matched-aerial.jpg` shows checkpoint 29, the photograph and this build from the same solved camera.
- `evidence/roof/close-crop.jpg` is the same comparison cropped to the lettering.
- `evidence/roof/perpendicular.jpg` looks straight down on the roof plane, before and after.

The outlines are my own drawing traced against the rectified photograph, so expect letter edges to be within about a meter. The photograph shows the 2018 condition. I did not find evidence that the lettering has changed since.

## Interior routes

Each route was walked in the exported GLB every 10 cm, checking for floor, steps over 27 cm, headroom below 1.95 m, side clearance below 28 cm and surfaces crossing the path. All ten passed.

| Route | Length | Lowest headroom | Tightest side |
| --- | --- | --- | --- |
| Legacy Gate to concession | 138.6 m | 2.35 m | 0.60 m |
| Concession to corner club seat | 44.9 m | 2.30 m | 0.33 m |
| Seat back to concession | 44.9 m | 2.30 m | 0.33 m |
| Concession to Gold Lobby and suite corridor | 73.3 m | 2.38 m | 0.29 m |
| Through the south gate | 9.4 m | 2.35 m | 0.60 m |
| South concourse to Purple Lobby and suite corridor | 34.5 m | 2.38 m | 0.49 m |
| South club, both floors, to seat | 114.9 m | 2.14 m | 0.33 m |
| Gold Lobby to north upper club and seat | 64.6 m | 2.26 m | 0.33 m |
| South concourse to south upper club and seat | 82.9 m | 2.26 m | 0.47 m |
| North lower club, end to end | 107.6 m | 3.06 m | 0.28 m |

Side clearance is measured from the middle of the path to the nearest surface. The first route continues into the second, so Legacy Gate to a field view is one unbroken walk, and the third is its reverse. `evidence/route/paths.json` holds every position. The strips beside it show the views in order, with camera coordinates.

Both pairs of lobby escalators rise 6.1 m to an upper club, where a passage comes out in the club seats. The north lower club is walked end to end only. Its doors are closed, because I found no source for how it connects to the concourse.

## Result

| Measure | Baseline | Checkpoint 29 | Current |
| --- | --- | --- | --- |
| File size, bytes | 13,612,008 | 51,535,020 | 67,874,660 |
| Unique triangles in the GLB | 177,019 | 730,304 | 985,893 |
| Placed triangles | 2,557,319 | 12,339,018 | 15,914,762 |
| Instancing batches | 160 | 517 | 844 |
| Instances | 72,899 | 175,962 | 191,184 |
| Seats | 48,374 | 56,834 | 56,362 |
| Nodes, meshes, materials, images | 230, 104, 43, 12 | 680, 441, 105, 40 | 1044, 792, 150, 55 |
| Viewer, fit | 225 draws, 2,591,033 triangles | 676 draws, 12,375,349 triangles | 1068 draws, 15,974,053 triangles |
| Viewer, plaza | 221 draws, 2,588,053 triangles | 668 draws, 12,349,545 triangles | 1048 draws, 15,901,671 triangles |

The asset has no levels of detail. Frame rate was not measured. The same 17 section toggles remain. In this build I showed each one alone, and hid the zinc envelope, opaque roof and ETFE cushions in turn. All worked.

## Validation

- Khronos validator: **0 errors, 56 warnings**. `output/validation.txt` prints the first ten messages, which concern runtime tangents and an extension the validator cannot check.
- `audit.mjs` decodes the instance batches and agrees with the viewer's instance count. It found no bad transforms, non-finite values, external files or disallowed extensions. It lists 157 small triangles in a potted plant and a food tray whose smoothed normals disagree with their winding. They show no visible fault.
- Every pose was compared with a render in which all surfaces are double-sided. This finds places where the back of a surface is missing. The faults it exposed were fixed. What remains is foliage, coincident surfaces and thin trim edges.

## Evidence

- `evidence/roof/`: the three lettering comparisons above.
- `evidence/route/`: ordered strips for each walk, day and night for the main ones.
- `evidence/compare/`: ten sheets against the baseline and 18 against checkpoint 29, named `29-…`. Each has day above night and the current build on the right.
- `evidence/*.jpg`: day and night singles from `poses.json`. The numbered walking poses appear only in the strips.

## Documented, estimated and unverified

**Documented**

| Subject | Source |
| --- | --- |
| Roof outline and heights | FA-101, FA-201, FA-202 |
| Tier depths, levels, suite and club floors | HKS AV3.02, read at 16.67 px/m |
| Level layouts | HKS AV2.02 executive, AV2.04 main concourse, AV2.05 upper club. Scale is 7.4 px/m at a 3,000 px render. The earlier report's 5.1 px/m was wrong |
| Both upper clubs: bars, screens, kitchen, restrooms, entrances, seat passages | AV2.05, dated May 2014 with a December 2014 revision |
| Section numbers and stand names | Official maps and concessions list, read 2026-12-31 |
| Club, suite and lobby finishes | Vikings photo galleries, viewed for comparison only |

Drawing positions are good to about 1 m, and the official maps to 2 or 3 m. The drawings predate the 2016 opening, so built conditions may differ.

**Estimated**

- **North upper club finishes.** The bar front, slat canopy, dark ceiling, carpet and raked windows follow gallery photographs. The plan labels the room "Ice Club" and draws the same island bar, but the gallery does not name the level. The photographs also show glazed overhead doors that the plan does not, so I left them out.
- **South upper club finishes.** The amber floor, faceted bar fronts, lit canopies and mountain-shaped mosaic follow gallery photographs. I matched them to this room because the plan has the same central bar with three screens and end bars with two, and one photograph shows a passage signed C9 and C8. The other passage numbers continue that sequence and are my inference.
- **Upper club positions.** The north bar sits about 1 m south of the plan, and the south kitchen bar about 2 m east and a little narrower, to clear the modeled columns. The two television alcoves in the south plan are flat walls of screens. Both escalator pairs stay at their AV2.04 positions. The north pair differs from AV2.05 by about 2 m. Furniture layouts and the north window lean are mine.
- **Lower clubs.** Their sheet, AV2.03, was not in the set. The south club's floor, mezzanine edge and stair direction come from the level below, the section and photographs. The north club's finishes follow photographs of a club with a Delta sign and one with a wave ceiling. I combined them in one room by inference. The real club looks much deeper than the 8 m modeled, and its stairs up to the seats are missing.
- **Suites.** Furniture layouts, prints and some floor finishes, and the Loft suite's bay.
- **Gates.** Five equal pivot leaves of about 16 m. Published material gives a widest leaf of about 15 m.
- **Structure.** Truss sizes, twelve transverse truss lines against the eleven reported, 57 film cushions, ducts and catwalks.
- **Site and traditions.** Plaza furniture, planting, street trees, ship, sculpture, horn and drum.

**Unverified or missing**

- The model has 56,362 seats. Published capacity is above 66,000.
- The restaurant shell, offices, kitchens, locker rooms and most restrooms are not modeled inside. Some doors are closed for that reason.
- Player tunnel positions, how the north lower club is reached, and stairs behind the four outer openings in the executive-level tier.
- Vendor names change by season. Those shown are from the current list, and I could not confirm every location.

**Height conflict.** The plaza sits at the main concourse level, 16.6 m above the field. The elevations then put the prow 81.7 m above the plaza and 98.3 m above turf. The venue book gives about 82 m above ground but 95 m above field. Both cannot hold, so I kept the drawings.

## Compromises

- Curtain glass is 0.50 alpha and film 0.74, both above the contract's starting points. Lower values let the trusses speckle through in aerials.
- There are no baked lights. At night, fixtures, signs and screens glow but large interior surfaces stay darker than in photographs. The Gold and Purple lobby letters are unlit metal.
- The viewer's studio environment cannot show the skyline reflections seen in daytime photographs.
- Fine mullions and zinc courses shimmer at long distance.
- The skyway link and pedestrian bridge are omitted as surrounding city.
- The stadium is in football configuration. Screens, menus, prices, prints and the midfield mark are original placeholders.
- Gates and clubs use neutral names, except Legacy Gate. Sponsor marks seen in the galleries are left out.

## Sources and rights

- **Drawings, MSFA:** [facade access drawings](https://msfa.com/df-data/files/RFP%20Facade%20Access%20Equipment/Facade%20Access%20Equipment%20RFP%20Drawings.pdf) and [HKS audiovisual set, CCD-060, May 2, 2014](https://msfa.com/df-data/files/RFP%20LED/ADD3%20AV%20Drawings.pdf). They remain their owners' property.
- **Roof photograph:** [ICE, January 2018](https://commons.wikimedia.org/wiki/File:Aerial_Photos_of_US_Bank_Stadium_and_Minneapolis,_Minnesota_%2839275709004%29.jpg), public domain in the US. Crops appear in `evidence/roof/`. No other photograph is stored in the evidence, and none is in the asset.
- **Venue:** [concessions list](https://www.usbankstadium.com/guest-experience/concessions), [stadium maps](https://www.usbankstadium.com/stadium-maps) and [public tour map](https://www.usbankstadium.com/assets/doc/Public-Tour-Route-Map-76c1877ab4.pdf).
- **Vikings:** [stadium photo tour](https://www.vikings.com/photos/photo-tour-of-the-complete-u-s-bank-stadium-17346818), [interior signage](https://www.vikings.com/photos/photos-completed-interior-signage-at-u-s-bank-stadium-16780068), [suites and clubs](https://www.vikings.com/photos/u-s-bank-stadium-suites-and-clubs-17526018), [Loft](https://www.vikings.com/tickets/premium-seating/annual-suites/loft) and [Norseman](https://www.vikings.com/tickets/premium-seating/annual-suites/norseman).
- **Wikimedia Commons**, viewed for comparison under their own licenses:
  - CC0: Windows open to downtown Minneapolis, Food stand, Jumbotron, Level set back and wall, Looking South, Panorama Interior, Polaris Club entrance, Skol drum
  - CC BY 2.0: Interior of the U.S. Bank Stadium, US Bank Stadium Marquee (40069212161), Viking Ship (40069212191), US Bank Stadium, Minneapolis (50463445462), US Bank Stadium (26210663307), Super Bowl Sidewalk Closures (39034819845)
  - CC BY 4.0: U.S. Bank Stadium 2021-09-23
  - CC BY-SA 2.0: U.S. Bank Stadium, Minneapolis (26060829448), U.S. Bank Stadium (53164481575), US Bank Stadium - 49138374513
  - CC BY-SA 4.0: US Bank Stadium - West Facade, U.S. Bank Stadium open doors, U.S. Bank Stadium (cropped), U.S. Bank Stadium southeast view of September 5, 2015, US Bank Stadium interior - Minnesota Vikings orientation

The Thornton Tomasetti photographs could not be opened because the site returned a bot challenge, which I did not work around.

No photograph, drawing, font or third-party model is embedded in the asset. The U.S. Bank name and shield are redrawn to depict the building's signage and remain trademarks of their owner, as do the Vikings name, SKOL usage and concession names. Clear them before any commercial use.

## Process notes

- One rule slip: I ran a single read-only `diff` against the former `us-bank-stadium/s1/viewer` folder, outside my directory. I discarded its output and changed nothing there.
- The first pass used 401,761 tokens excluding cache reads, as reported by the coordinating agent, 1,761 over its ceiling. The authoring agent has no meter, so later usage is not recorded here.
