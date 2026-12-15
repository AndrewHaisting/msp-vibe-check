# What is measured, fitted or estimated

[Scene guide](README.md) · [Asset credits](SOURCES.md)

The coordinates are local meters. X increases roughly downstream. Positive Z follows the bridge toward downtown, and Y is up. Horizontal zero is at 44.9861386° N, 93.2634441° W near the sign. The modeled water surface is Y = 0. The scan's water returns put it near elevation 244.53 m. This is a fixed datum for a single scene. Water levels vary.

## Inputs and alignment

- [OpenStreetMap](https://www.openstreetmap.org/copyright) provides the horizontal layout. `map.py` linearizes longitude and latitude near the sign, then rotates them into the bridge axes. To review a refresh, download the [plan extract](https://api.openstreetmap.org/api/0.6/map?bbox=-93.271,44.983,-93.254,44.993) as XML. Run `python3 concepts/river/map.py path/to/extract.osm > new-plan.json` and compare way IDs with `plan.json`. IDs, outlines and the corresponding roof fits can change.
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
| East channel | The [island road extract](https://api.openstreetmap.org/api/0.6/map?bbox=-93.2641,44.9850,-93.2581,44.9886) supplies centerlines and stops. The two road profiles in `east-approach.js` combine these with nearby deck returns. |
| Bank | `bank.js` uses 28 cross sections. Columns give the waterline, six inland elevations and a canopy envelope. Ground and water classes separate the rock line from overhanging foliage. Individual rocks and driftwood are placed procedurally. The closest trees use a separate fit below. |
| Island interior | `island.json` stores a 79 × 45 elevation grid at 5 m spacing. Each sample uses the median of nine nearby ground returns, with edge corrections at the channel. The 230 crown positions sample higher, irregular returns on a jittered grid with exclusions for roads and buildings. They are estimates of canopy cover. |
| Buildings | Of 292 mapped plans, 259 yielded a ground and roof pair in `roofs.json`. Perimeter ground returns set the base. A smoothed 0.5 m height histogram chooses a roof peak with at least 27% support within 1.1 m. Other heights use levels or estimates. Stepped towers, facades and rooftops are simplified individually or by building type. |
| Far crossings | The [rail bridge](https://johnmarvigbridges.org/new/bridge.php?id=46) and [Third Avenue Bridge](https://www.dot.state.mn.us/historicbridges/2440.html) use approximate span rhythms and elevations for distant views. |

## Riverbank crowns

The July 2024 bridge photo has a dip in the canopy at the school and a taller, narrow crown just left of the sign. To locate them, ten points on the frame, diamond and school were matched to the scene. A least-squares fit estimated an eye at (42.14, 14.31, 40.20) and a 972 px focal length in the 1,000 × 750 photo. Mean absolute error per coordinate was 3.25 px. A projected sightline to the tall crown falls near X = −18 m, Z = 4 m, where the scan reaches 21.6 m above water. Several low crowns reach well past the waterline.

A denser 3DEP selection of 78 tiles retained 1,460,648 returns. The two strips at X = −131 to 38 m and 87 to 111 m exclude the trestle, bridge and nearby roofs with approximate masks. Class 1 means unclassified. Treating 431,156 of these samples higher than 1.22 m over local ground or water as potential vegetation leaves some uncertainty around wires, walls and parked vehicles.

`tools/grove.py` groups returns in 0.78 m cells, dropping cells with fewer than five points. The 25,727 centers guide growth from 57 estimated trunks. Each target pulls on the nearest branch within 4 m until a branch reaches within 1.11 m of it. The branch directions, root positions, leaf density and two pale crowns are interpretations. The scan alone cannot establish individual tree counts, species or branch paths.

The stored tree shapes include three adjustments for the view. Reduce the crown below the sign by 10.5% above 6 m to clear the green tubes. Lift the pale forks by 2.6% above 5 m and lower the adjacent foliage by 5% above 4 m. The browser adds the smallest twigs, leaf sprays and wind. The low scrub and more distant trees still use estimated spacing.

At the island end of the bridge, three estimated eye positions at X = 41 m, Y = 14 m and Z = 6, 15 and 26 m identify the shoots visible from the walk. At startup, each nearby shoot traces to these points through the 0.75 m canopy grid. A clear sightline up to 16.65 m qualifies for individual leaves, and intervening foliage reduces that range. Other shoots retain curved sprays. These thresholds control rendering detail. The scan cannot resolve the leaf shapes or growth pattern.

## Conditions and cameras

- The [NOAA equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) give about 268° azimuth and 25.5° elevation for August 7 at 18:00 CDT in Minneapolis. The direct light, foliage, bridge and water use this direction. Clouds, exposure, haze and the blue night illumination are artistic choices.
- [Historic July flow at Anoka](https://water.usgs.gov/nwc/NWC/sw/stats/S05288500.html) supplies regional context. The mid-channel velocity near (+0.45, −0.067) m/s in X and Z is an estimate. Depth, color, near-bank shear, ripple speed and the distribution of floating flecks are visual approximations.
- `views.js` preserves all three original camera presets separately. New Close has its eye about 1.76 m above the modeled walk. River and Underneath use virtual viewpoints 1.85 m and 1.55 m above water. Movement limits serve composition and exploration. There is no routing or collision simulation.

Data derived from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) are shared under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Elevations derive from USGS 3DEP public domain data.

## Rebuild the elevation tables

The browser needs only the committed JSON files. The optional `tools/survey.py` rebuilds the interior canopy, ground grid and roof table. `tools/grove.py` rebuilds the near-bank branch records. Both write review copies and compare them with the committed files. The fitted bridge and shoreline curves are in source.

Run from the repository root with Python, curl and the listed scientific packages. The first pass fetches a subset of public Entwine tiles. Add `--offline` to require a populated cache. Use `--cache path/to/cache` to share tiles between output folders.

```sh
python3 -m venv concepts/river/checks/results/env
concepts/river/checks/results/env/bin/python -m pip install numpy scipy pyproj 'laspy[lazrs]'
concepts/river/checks/results/env/bin/python concepts/river/tools/survey.py concepts/river/checks/results/survey
concepts/river/checks/results/env/bin/python concepts/river/tools/grove.py concepts/river/checks/results/survey
```

The original extraction used NumPy 2.5.5, SciPy 1.18.1, pyproj 3.8.0, laspy 2.7.0 and lazrs 0.8.2. Changes in the upstream tiles, the plan or numerical libraries may affect the comparison.
