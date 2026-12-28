# What is measured, fitted or estimated

[Asset credits](SOURCES.md)

The coordinates are local meters. X increases roughly downstream. Positive Z follows the bridge toward downtown, and Y is up. Horizontal zero is at 44.9861386° N, 93.2634441° W near the sign. The modeled water surface is Y = 0. The scan's water returns put it near elevation 244.53 m. This is a fixed datum for a single scene. Water levels vary.

## Inputs and alignment

- [OpenStreetMap](https://www.openstreetmap.org/copyright) provides the horizontal layout. `data-tools/map.py` linearizes longitude and latitude near the sign, then rotates them into the bridge axes. To review a refresh, download the [plan extract](https://api.openstreetmap.org/api/0.6/map?bbox=-93.271,44.983,-93.254,44.993) as XML. Run `python3 scene/data-tools/map.py path/to/extract.osm > new-plan.json` and compare way IDs with `geography/plan.json`. IDs, outlines and the corresponding roof fits can change.
- The [USGS 3DEP public point cloud](https://registry.opendata.aws/usgs-lidar/) is project [MN_CentralMissRiver_4_B22](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MN_CentralMissRiver_4_B22/ept.json). The horizontal coordinates were translated in Web Mercator, scaled by the cosine of the reference latitude and rotated using the same axes. A local selection of 83 point tiles retained 1,992,684 points. A wider selection of 121 tiles retained 3,184,266. The selections overlap. They sample the dataset at different resolutions.
- The geometry combines fitted curves, manually selected cross sections and photo interpretation. The last decimal in a fit keeps adjoining parts aligned. It does not specify measurement accuracy.

## The landmark

The [National Register nomination, section 7](https://npgallery.nps.gov/GetAsset/b59fc916-e2f0-44a5-ab2f-c111aae75e8d) cites the county's 2015 laser scan. It gives a 63 × 52 ft frame, a 47 ft 5 in × 48 ft bottle cap, a 60 ft 9 in × 31 ft 5 in diamond and an 11 ft 6 in support depth.

The modeled frame center is (0.36, 25.46, 2.78). The 0.32 rad yaw follows the plane of the high returns. Rectifying a front photograph against the rectangular frame gave a second tilt of roughly 6° within the face. The lower pleats extend beyond the light rim in both survey and restoration photos. Fold profiles, offsets, enamel relief, fasteners and wiring use visual estimates.

To estimate panel sizes, the same perspective correction put the diamond horizontal. Subtracting the red channel from a blurred copy isolated dark joints. Peaks averaged along rows and columns gave five vertical lines 3.0 m apart and eleven horizontal lines about 1.165 m apart. Several continue across the rim into the folds. The model places one intersection 2 cm left and 35 cm below the diamond center. The dark marks beside and below BEER suggest old fasteners. Their spacing and the runoff are estimates.

For the letters, the four extended sides of the green frame define a rectangle of known size. A projective transform removes the camera angle. Rotating into the diamond's axes aligns the rows. Dark sockets in the Register photograph and local brightness peaks in [Carol M. Highsmith's night photograph](https://www.loc.gov/pictures/item/2020723473/) give about 12.8 cm between upper rows and 10.2 cm between lower rows. The model uses 17 staggered rows on the large letters and 15 on the small ones. It fits 1,044 sockets to editable outlines. The [2017 relighting report](https://www.startribune.com/article/467331393) counts 1,100 replaced lamps. Dark lamps, obstructions and irregular spacing limit the fit.

The [supplier’s installation report](https://tmbarchitectural.com/news/tmbs-ims-illuminates-iconic-minneapolis-grain-belt-beer-sign-landmark) identifies RGBW LEDs and a request for an S14 look. The [Mk2 drawing](https://tmb.com/docs/ims/cad/IMS-Mk2-bulb-2D-drawing.pdf) gives a 45.21 mm diameter and a 26 mm neck. The [RGBW data sheet](https://tmb.com/docs/ims/pdf/IMS-LTR-web.pdf#page=2) shows a 45 × 40 mm frosted polycarbonate globe. That profile guides the model. The exact installed revision and the sockets’ exposed depth are uncertain.

Sampling 9 × 9 pixels around the brightness peaks in the [night photo](https://www.loc.gov/pictures/item/2020723473/) showed a few cool and pink lamps among warm ones. The reconstruction varies color and output with a fixed seed. Exposure, visibility and lamp programming limit what can be inferred from one frame. The model does not track individual lamp faults.

Using the four corners of the diamond in the Register photograph gave a width of 18.59 m and height of 9.93 m. Repeating the fit in [Highsmith’s night view](https://www.loc.gov/pictures/item/2020723473/) gave 18.46 m and 9.92 m. The modeled diamond measures 18.52 × 9.92 m in its own plane. The height exceeds the nomination’s 9.58 m by about 34 cm. The photo fit keeps the lines crossing the same parts of G, R, L and T. Lens distortion, edges at different depths and manual corner selection affect both estimates.

The four red edges each show two runs. Separating red pixels and fitting parallel lines on the rectified image put them about 13–14 cm apart, measured across the tubing. The model uses about 14 cm and a 21 cm gap between the two green runs. The two pale rings widen toward the sides. Each uses separate curves above and below the diamond. The stand heights and spacing are estimates. The model adjusts the supports to miss the sockets.

## Bridge and island

| Feature | Basis for the model |
| --- | --- |
| Main span | [Engineering paper, printed pp. 41–42](https://www.bscesjournal.org/wp-content/uploads/CEP-Vol-8-No-1.pdf#page=43) and [MnDOT record](https://www.dot.state.mn.us/historicbridges/27636.html). The model uses 190.5 m between towers, 25 bays of 7.62 m and two suspended decks. |
| Alignment | Tower stations at Z = −21 and 169.5. The fitted median starts at X = 60.73 with 0.00455 rad of skew. Near sidewalk height follows 12.744 − 0.000131 × (Z − 74.25)² m. |
| Towers | Upper returns near 42 m. Arch apex about 35.4 m. Widths and tapers follow slices through the returns. The slots, jewels, shoe housings and light patterns are estimated from photos. |
| Cables | Four fitted runs with midpoint height about 15.74 m and curvature coefficient 0.002564 m⁻¹. Estimated wrapped diameter 0.402 m. See [MnDOT bridge details](https://www.dot.state.mn.us/bridge/pdf/chapter-b.pdf#page=136). The clamps, suspender pairs and lamp mounts are simplified. |
| Railing | Returns along the sidewalk show a repeated post interval near 8.93 m. The modeled handrail center is 20.21 m from the median. Curled iron, seams, post lights and abrasion follow photographs. |
| Approach | [West Island Avenue](https://www.openstreetmap.org/way/908585608) crosses at Z ≈ −32 m, about 2.35 m above water. The [west](https://www.openstreetmap.org/way/157652961) and [east](https://www.openstreetmap.org/way/157652959) stair alignments are mapped. Step sizes, lighting and hidden surfaces are inferred. |
| East channel | The [island road extract](https://api.openstreetmap.org/api/0.6/map?bbox=-93.2641,44.9850,-93.2581,44.9886) supplies centerlines and stops. The two road profiles in `geography/hennepin-approaches.js` combine these with nearby deck returns. |
| Hennepin downtown | The streets follow the [mapped bend](https://www.openstreetmap.org/way/139633886) on a grade estimated from USGS ground returns. At Z 261, 353 and 475 the medians near the centre of the road reached approximately Y 10.2, 10.4 and 11.0 m. The through lanes continue beyond 1st Street with simplified junctions and turns. |
| At the railing | [Two](https://commons.wikimedia.org/wiki/File:Crossing_Hennepin_Avenue_Bridge_1.jpg) [views](https://commons.wikimedia.org/wiki/File:Crossing_Hennepin_Avenue_Bridge_2.jpg) by Innotata guided the eye height, expansion joint and median placement. |
| Bank | `bank.js` uses 28 cross sections. Columns give the waterline, six inland elevations and a canopy envelope. Ground and water classes separate the rock line from overhanging foliage. Individual rocks and driftwood are placed procedurally. The closest trees use a separate fit below. |
| Island interior | `geography/island.json` stores a 79 × 45 elevation grid at 5 m spacing. Each sample uses the median of nine nearby ground returns, with edge corrections at the channel. The 230 crown positions sample higher, irregular returns on a jittered grid with exclusions for roads and buildings. They are estimates of canopy cover. |
| Buildings | Of 292 mapped plans, 259 yielded a ground and roof pair in `geography/roofs.json`. Perimeter ground returns set the base. A smoothed 0.5 m height histogram chooses a roof peak with at least 27% support within 1.1 m. Other heights use levels or estimates. Stepped towers, facades and rooftops are simplified individually or by building type. |
| Far crossings | The [rail bridge](https://johnmarvigbridges.org/new/bridge.php?id=46) and [Third Avenue Bridge](https://www.dot.state.mn.us/historicbridges/2440.html) initially used approximate span rhythms. The flight build replaces both models. |

## Riverbank crowns

The July 2024 bridge photo has a dip in the canopy at the school and a taller, narrow crown just left of the sign. To locate them, ten points on the frame, diamond and school were matched to the scene. A least-squares fit estimated an eye at (42.14, 14.31, 40.20) and a 972 px focal length in the 1,000 × 750 photo. Mean absolute error per coordinate was 3.25 px. A projected sightline to the tall crown falls near X = −18 m, Z = 4 m, where the scan reaches 21.6 m above water. Several low crowns reach well past the waterline.

A denser 3DEP selection of 78 tiles retained 1,460,648 returns. The two strips at X = −131 to 38 m and 87 to 111 m exclude the trestle, bridge and nearby roofs with approximate masks. Class 1 means unclassified. Treating 431,156 of these samples higher than 1.22 m over local ground or water as potential vegetation leaves some uncertainty around wires, walls and parked vehicles.

`data-tools/grove.py` groups returns in 0.78 m cells, dropping cells with fewer than five points. The 25,727 centers guide growth from 57 estimated trunks. Each target pulls on the nearest branch within 4 m until a branch reaches within 1.11 m of it. The branch directions, root positions, leaf density and two pale crowns are interpretations. The scan alone cannot establish individual tree counts, species or branch paths.

The stored tree shapes in `geography/grove.json` include three adjustments for the view. Reduce the crown below the sign by 10.5% above 6 m to clear the green tubes. Lift the pale forks by 2.6% above 5 m and lower the adjacent foliage by 5% above 4 m. The browser adds the smallest twigs, leaf sprays and wind. The low scrub and more distant trees still use estimated spacing.

At the island end of the bridge, three estimated eye positions at X = 41 m, Y = 14 m and Z = 6, 15 and 26 m identify the shoots visible from the walk. At startup, each nearby shoot traces to these points through the 0.75 m canopy grid. A clear sightline up to 16.65 m qualifies for individual leaves, and intervening foliage reduces that range. Other shoots retain curved sprays. These thresholds control rendering detail. The scan cannot resolve the leaf shapes or growth pattern.

## Conditions and cameras

- The [NOAA equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) give about 268° azimuth and 25.5° elevation for August 7 at 18:00 CDT in Minneapolis. The direct light, foliage, bridge and water use this direction. Clouds, exposure, haze and the blue night illumination are artistic choices.
- [Historic July flow at Anoka](https://water.usgs.gov/nwc/NWC/sw/stats/S05288500.html) supplies regional context. The mid-channel velocity near (+0.45, −0.067) m/s in X and Z is an estimate. Depth, color, near-bank shear, ripple speed and the distribution of floating flecks are visual approximations.
- Astra’s final River view opens 1.85 m above the water. The historical Close and Underneath frames used eyes about 1.76 m above the walk and 1.55 m above water, respectively. The [live viewer](../viewer/main.js) reaches all three locations by free flight.

Data derived from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) are shared under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Elevations derive from USGS 3DEP public domain data.

## Rebuild the elevation tables

The viewer uses the committed JSON files directly. The optional `data-tools/survey.py` rebuilds the interior canopy, ground grid and roof table. `data-tools/grove.py` rebuilds the near-bank branch records. Both write review copies and compare them with the committed files. The fitted bridge and shoreline curves are in source.

Run from the repository root with Python, curl and the listed scientific packages. The first pass fetches a subset of public Entwine tiles. Add `--offline` to require a populated cache. Use `--cache path/to/cache` to share tiles between output folders.

```sh
work=$(mktemp -d)
python3 -m venv "$work/env"
"$work/env/bin/python" -m pip install numpy scipy pyproj 'laspy[lazrs]'
"$work/env/bin/python" scene/data-tools/survey.py "$work/survey"
"$work/env/bin/python" scene/data-tools/grove.py "$work/survey"
```

The original extraction used NumPy 2.5.5, SciPy 1.18.1, pyproj 3.8.0, laspy 2.7.0 and lazrs 0.8.2. Changes in the upstream tiles, the plan or numerical libraries may affect the comparison.

## Camden to Ford

The corridor uses the same tangent plane as the original opening. The
[Geofabrik Minnesota extract](https://download.geofabrik.de/north-america/us/minnesota.html)
of OpenStreetMap, dated 2026-12-17, supplies water relations 20617924,
20617788, 21481972 and 104592, and crossing alignments.
The upper apron is connected by hand between the Horseshoe Dam and spillway.
Small pier cutouts below 180 m² are suppressed. The mapped data and derived
terrain are © OpenStreetMap contributors, distributed under ODbL 1.0.

The regional 3DEP selection uses the project above through depth 7. Of 5,707,393
returns in the retained window, 1,678,435 were class 2 ground and 76,506
were class 9 water. Ground is a six-neighbour median. Bands sampled around
the waterline thin toward the plateau. Narrow slopes, retaining walls and
shore fill are estimates. The local hand-fit takes precedence at Nicollet.
The terrain encoding uses 0.25 m horizontal and 0.2 m vertical steps, unrelated
to the underlying survey accuracy.

Water follows a smoothed fit in metres relative to the 244.53 m opening.
At Camden the river is roughly 1.5 m higher. The upper apron and spillway
take it down to −15.93 m, Lower St. Anthony to −21.03 m, and the gentle
pool gradient reaches −22.03 m at Ford. Tailwater is near −30.53 m.
These are visual fits to the scan, with a local horizontal approximation
for mirror reflections. They differ from design levels in the
[Upper Falls study, figure 1-2](https://www.mvp.usace.army.mil/Portals/57/docs/Civil%20Works/Projects/MplsLocksDisposition/2020_DraftTSP_PublicNotice/UpperStAnthonyFalls_Draft_DispositionStudyReport_January2021.pdf#page=17)
and [Lock 1 manual](https://water.usace.army.mil/cda/documents/wc/2303/LD1_WC_Manual_PIIRemoved.pdf#page=11).
No historic vertical datum conversion or flow simulation is implied.

For an optional rebuild, put the Minnesota .osm.pbf in
`.overnight-viewer/mn.osm.pbf`. Install the survey packages above plus
osmium, shapely and triangle in a Python environment. From the root run
`python scene/data-tools/river-map.py` and `python scene/data-tools/river-scan.py`.
For the upland samples, run the [flight survey](data-tools/README.md#rebuild)
through `features.py` using the same map extract. Create
`.overnight-viewer/flight/` and copy its `city.npy` there.
Then `python scene/data-tools/terrain.py` regenerates `scene/river/terrain.json`.
Review the diff before using newer data. Relation IDs and banks can change.

`data-tools/upland.py` inserts selected ground samples into the river triangulation
and fits the heights to a nine-neighbour median beyond the shoreline.
The weight rises from 44 to 106 m inland and falls off near the edge of the
city survey. The distant plateau blends into the spherical ground. Low
pools keep their own levels all the way to Ford. The parkway and Hennepin
approaches grade the terrain locally when the scene is assembled.

### Cliffs and sand flats

The relief mesh samples both sides of 36 mapped cliff lines and the edges
of seven sand and beach outlines. One additional line follows the visible
cut beside the Ford powerhouse. The shader applies the same bedding detail
to the ground and projecting shelves. Stones in the waterline band and
the shelf geometry are procedural. The [gorge geology overview](https://fmr.org/geology-and-natural-history-mississippi-river-gorge)
and its sand flats photo informed the palette.

Class 2 returns are missing on the bar below Ford. The viewer uses the
mapped low-water outline with a top roughly a metre above the tail,
and approximates a grove around high class 1 returns about 240–350 m
downstream. Small thickets fill the edges of the survey exclusions
at Ford and upper St. Anthony. [Summer conditions](https://www.mprnews.org/story/2018/07/16/future-of-mississippi-dams-in-the-twin-cities-under-review)
vary considerably. The exposed area and exact tree positions are estimates.

### Forest along the corridor

Run `python scene/data-tools/woodland.py` after the terrain export to rebuild
`scene/river/wood.json`. In each 4 m cell the highest unclassified
return is compared with nearby ground and the heights of its neighbours.
Buildings, roads, bridges and areas with their own tree models are masked
before selecting local peaks. Wider spacing inland keeps the river-facing
edge more detailed. These 34,199 candidates estimate canopy cover. Even
after filtering, some may represent structures. The file stores half-metre
root coordinates, metre heights, afternoon light exposure estimated from
nearby high returns, and a flag for the first 29 m from shore.

The renderer plants roots on the triangulated ground. The branching,
wind response and layer of low shrubs are interpretations informed by
[the park board’s gorge inventory](https://www.minneapolisparks.org/wp-content/uploads/2019/06/mgrp_2_park_conditions_analysis_and_opportunities.pdf)
and the [North Mississippi plan](https://www.minneapolisparks.org/wp-content/uploads/2025/03/NorthMississppi_CAC-Meeting-01-Accessible.pdf#page=10).
It projects broad crowns onto a horizontal plane for ground darkening
and river shadows. Steep slopes can move those shadows out of register.

### Third Avenue above the falls

[Bridge 2440, pp. 5–7 and 21](https://mn.gov/admin/assets/CLG%20%26%20SRB_Bridge%202440%20%28Third%20Avenue%20Bridge%29_nomination_tcm36-619721.pdf#page=5)
gives the arrangement of the five ribbed arches, two barrel arches and
three wider piers with projecting overlooks. The centreline follows
the two mapped road segments and the flares on OSM way 424132920.
Intermediate pier positions and the 13–16 m road grade are estimates
from the span lengths and the 3DEP profile during rehabilitation.
Pier cavities, suspended utilities, column reinforcement, the east
stairs and small openings under the approaches are omitted. Railing
panels and the paired lanterns are simplified from
[the reopened deck](https://www.mprnews.org/story/2023/10/27/third-avenue-bridge-reopens-after-two-years)
and [the designer’s dusk view](https://www.hntb.com/projects/3rd-avenue-bridge/).

### Paths on both banks

The route and pavement extracts in [geography](geography/) contain data from
[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
Run `python scene/data-tools/loop.py --extract` after the street and terrain
surveys with the same Minnesota PBF used for `river-map.py`. Run
`python scene/data-tools/terrain.py` again to cut the shoulders. Omit
`--extract` to reuse the local way and bicycle relation cache.

`network.json` gives two north to south itineraries, anchored to relations
2175906 and 3365974. The east itinerary leaves the marked construction
at the University for the parkway. The western route uses Washington
and 2nd north of 26th. Each crossing record has a west to east deck
and two approaches, both **from deck to bank**. For a west to east
crossing reverse the west approach, including its individual node lists.
Join by node ID. Never connect two ways by proximity alone.

Each node holds the OSM ID followed by local X, Y and Z in metres. Use
the change in Y over horizontal distance for grade. Ground estimates use
the 3DEP class 2 points with smoothing by distance. Short overpasses
interpolate between landings, main decks use the model profiles, and
the bank itineraries limit steep changes to about 8%. Approaches can
be much steeper. The `width` field is metres across the tagged facility,
which can include pedestrian space. `widthSource` distinguishes tagged
values from inferred widths. Direction tags follow OSM order. Check
`reversed` before interpreting them. The search uses either direction to
find physical connections, including sidewalks. It makes no determination
about present conditions, riding rights, traffic or wheelchair access.

`paving.json` carries just the geometry and appearance classes for the
viewer. Nearby walks, cross streets and parallel roads are drawn for
context. The coarser models already supply the principal bridge decks,
and the detailed Hennepin walk retains its own surfaces. Where both
models meet, a connected OSM line can still cross curbs, abutments or
an abrupt change of grade. Stripe patterns, slab joints, lane divisions
and the treatment of unmarked crossings are illustrative.

### Boom Island and trail canopy

For the infill in `geography/crowns.json`, a second [USGS 3DEP](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MN_CentralMissRiver_4_B22/ept.json) selection covered the central river at EPT depth 8, with depth 9 at Boom Island and near the mills. The 160 tiles yielded 4,428,536 samples after cropping. Candidate tops use high class 1 returns in 3 m cells, the median of five nearby ground samples and the vertical spread among 22 nearby unclassified returns. Mapped buildings, bridges, existing crown positions, pavement and mismatches with the rendered ground restrict the fit. The file holds 1,124 candidate X, Z and height triples. Crown shape, species and individual stem positions remain approximate.

The [MWMO photograph](https://commons.wikimedia.org/wiki/File:Boom_Island_Lighthouse_(49788091628).jpg) guided the taper, gallery, terrace and stone base. The highest unclassified return within 3.4 m of the mapped tower center was Y 14.62 m. The blue belt and circular motif use estimated proportions. The highest returns near shelters A, B and C reached Y 9.72, 9.53 and 9.49 m. Roof pitches, rafters, slides, dock fittings and shadows are interpretations. The two mapped pier ways locate the outer dock. The inner fingers and ramp are estimates based on the gallery and the available water in the modeled basin.

### Island crossings and houses

The [Boom Island record](https://www.dot.state.mn.us/historicbridges/93835.html) sets the span at 172 ft. The [Merriam Street record](https://www.dot.state.mn.us/historicbridges/27664.html) separates the ornamental ironwork from the three-span girder bridge. The two deck centerlines move 0.59 and 0.32 m sideways from mapped ways to fit the scanned chords. The grade adjustments at Boom and Merriam are 0.11 and 0.18 m respectively, enough to meet the modeled trail surfaces. Eight panels at Boom, the 55.1 m length of the decorative truss at Merriam and the concrete transitions are estimates. The sun projects each member onto a flat deck for shading.

The houses adapt plan outlines and surveyed bases into a rectangular model with gables. The National Register district photographs guide the pickets and turret either side of Maple Place. Orientation, colors, porches, landscaping and the treatment of additions are approximate. The original outlines still cast shadows.

### Mill Ruins Park

The origin of the local section is at X 802.6, Z 1.9 on OSM way 222837205. Station increases downstream and offset increases toward the river. The modeled ground follows a stepped interpretation of 3DEP sections at the upper parkway, Portland Avenue, walls, drains and lower footpath. Long triangles split at shared edge midpoints near the cut. Both trail surfaces and flight use the same revised ground. The buried pool transition runs inland of the excavation and the race shares the lower pool at Y −15.93 m. The downstream end is simplified.

The paths and walls follow OSM ways 900530968, 900530982, 1499891611 and 1394055007. The [park board gallery](https://www.minneapolisparks.org/parks-destinations/parks-lakes/mill_ruins_park/) guides the arched outlet, timber curbs, machinery, silver mesh and fragmented stonework. The measured upper and lower walks are about 12.5 m apart vertically. The wall profiles, plants, ironwork, canal width and summer flow are interpretations.
