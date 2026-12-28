# Scene data tools

These Python scripts turn public maps, imagery and lidar into the data files
committed under `scene/`. Normal builds don't need Python or any of these
scripts. [build.mjs](../build.mjs) bundles the committed files into the HTML page.

Run the scripts by hand from the repository root. See [SURVEY.md](../SURVEY.md)
for the local plan, elevation, river and trail recipes. The [flight recipe](#rebuild)
below uses a separate scratch directory. Both recipes use the same Minnesota
OpenStreetMap (OSM) extract, named `mn.osm.pbf` in `.overnight-viewer/` and
`minnesota.osm.pbf` in the flight scratch directory (`$work`).

| Script | Purpose | Inputs | Outputs |
| --- | --- | --- | --- |
| `map.py` | Project the island, bank, bridge and buildings into local coordinates | OSM XML file | Plan JSON on stdout for comparison with `scene/geography/plan.json` |
| `survey.py` | Sample USGS 3DEP lidar and fit island ground, canopy and roofs | 3DEP tiles and `scene/geography/plan.json` | Review copies of `island.json` and `roofs.json` |
| `grove.py` | Fit near-bank trees | 3DEP tiles and `scene/bank.js` | Review copy of `geography/grove.json` |
| `parkway.py` | Fit trees along West River Parkway | 3DEP tiles, planting positions and `scene/geography/parkway.js` via Node | Review copy of `allee.json` |
| `features.py` | Select nearby ways and sample city lidar | Minnesota PBF and 3DEP tiles | `ways.json` and `city.npy` |
| `fetch.py` | Download flight imagery | Minnesota WMS, Landsat and NASA imagery | JPEGs, GeoTIFFs and neighboring scene arrays (`.npz`) |
| `metro.py` | Rasterize roads for night lighting | Minnesota PBF | `metro.npy` |
| `material-mips.mjs` | Generate the opening material levels using Chrome WebGL 2 and cwebp | Original gravel, grass, chips, aggregate and brick WebPs | Content-addressed WebPs in `scene/assets/opening/` |
| `mips.mjs` | Build the opening maps and sky lighting with FFmpeg and libsvtav1 after publishing the atlas | `meridian.avif`, `lamps.avif`, `sky.avif` | `meridian-overview.avif`, `lamps-overview.avif`, `skylight.avif` |
| `atlas.py` | Project and encode day, night and cloud textures | Imagery from `fetch.py`, `ways.json` and `metro.npy` | Cached `color.npy` and `glow.npy`, plus `meridian.avif`, `lamps.avif`, `earth.avif`, `night.avif` and `clouds.avif` |
| `buildings.py` | Fit building heights and footprints | `scene/geography/plan.json`, `ways.json` and `city.npy` | `city.bin` and `height-report.json` |
| `streets.py` | Join street and trail centerlines | `ways.json` | `streets.bin` |
| `river-map.py` | Extract river corridor geometry and tags | Minnesota PBF | `features.json` |
| `river-scan.py` | Sample the river corridor | 3DEP tiles | `survey.npy` |
| `loop.py` | Connect and grade paths and crossings | `survey.npy` and `loop.json` (extracted from the Minnesota PBF and `features.json`) | Cached `loop.json` and `scene/geography/network.json`, plus paving via `paving.py` |
| `paving.py` | Build pavement geometry for `loop.py` | Route network and mapped ways | `scene/geography/paving.json` |
| `terrain.py` | Triangulate the river and surrounding land | `features.json`, `survey.npy`, `flight/city.npy` and the trail network | `scene/river/terrain.json` and `pools.wkb` |
| `upland.py` | Fit higher ground for `terrain.py` | City lidar, river geometry and mesh points | Ground samples and blended elevations in memory |
| `shoulders.py` | Grade terrain along paths for `terrain.py` | `scene/geography/network.json` and land geometry | Shoulder points and a height adjustment function |
| `woodland.py` | Locate likely tree crowns | `features.json`, `survey.npy` and `pools.wkb` | `scene/river/wood.json` and `wood.npy` |
| `rivercodec.py` | Encode terrain, vegetation and pavement data | Numeric sequences | Differences or packed strings in memory |

## Rebuild

The following recipe rebuilds the flight data in a scratch directory from public
sources. Allow a few GB of free space and memory. Network access, upstream
catalogs and the precise imagery returned by the state service can change.

Run from the repository root with Python 3.12, curl and the dependencies below.
The map extract used here had a replication time of 2026-12-17 21:20:51 UTC
and SHA-256 `c052ef0f8081b022023069bc324e3be5a91ee4667544741a592769b95ab1e203`.
Today's extract can differ. Keep the original if reproducing a fit.

```sh
work=$(mktemp -d)
python3 -m venv "$work/env"
py="$work/env/bin/python"
"$py" -m pip install numpy scipy pyproj rasterio pillow requests osmium 'laspy[lazrs]' shapely
curl -fsSL https://download.geofabrik.de/north-america/us/minnesota-latest.osm.pbf -o "$work/minnesota.osm.pbf"
"$py" -B scene/data-tools/features.py "$work"
"$py" -B scene/data-tools/fetch.py "$work"
"$py" -B scene/data-tools/metro.py "$work"
"$py" -B scene/data-tools/atlas.py "$work" "$work/flight"
"$py" -B scene/data-tools/buildings.py "$work" "$work/flight/city.bin"
"$py" -B scene/data-tools/streets.py "$work" "$work/flight/streets.bin"
```

Compare the output with `scene/assets/flight/`. Pillow needs AVIF support.
Retain `$work/city.npy` from `features.py` for the
[combined terrain](../SURVEY.md#camden-to-ford).

The local build used NumPy 2.5.5, SciPy 1.18.1, PROJ via pyproj 3.8.0,
rasterio 1.5.2, osmium 4.4.0 and Pillow 13.0.0. The `atlas.py` script
can reuse the uncompressed working arrays with `--encode-only`.

## One projection along the flight

The camera starts at (13.2, 1.85, 141) in [survey coordinates](../SURVEY.md).
This puts the point below it near 44.985378° N, 93.264884° W. All the detail
is centered there. Horizontal texture coordinates sweep clockwise from south
through west, north, east and back to south. Vertical coordinates run from
20 m to 3,500 km in equal steps of **log distance**. This gives similar
sampling density per visual degree at many altitudes. The innermost circle
lies in the modeled river.

Near the city the sampler undoes the original local linearization. From 4
to 25 km it converges on a spherical direct geodesic with mean radius
6,371,008.8 m. At continental scale, the atlas and the equirectangular map
both use that sphere. Each image is sampled at pixel centers. North is up in
the global maps. The azimuth seam repeats. The radial coordinate clamps.

## What is measured

- The Minnesota WMS supplies natural color on 0.5, 2 and 8 m grids around
  the sign. These are request spacings, independent of the source resolution.
  Additional resampling and lossy compression reduce effective detail.
- `fetch.py` lists each Landsat Collection 2 identifier. The central
  scene is path 027 row 029 on August 19, 2023. Eleven neighboring summer
  or early September scenes supply 4× overview samples. `atlas.py` uses
  surface reflectance and near infrared to separate water and vegetation.
  Border and brightness weights soften scene edges. Haze, seasonal color
  differences and isolated clouds can remain.
- Blue Marble and Black Marble cover the rest of the hemisphere, with
  finer coverage from the northern A1 and B1 tiles. A separate grayscale
  cloud texture provides the large-scale weather pattern.
- `buildings.py` fits the district on both sides of the river to 3DEP.
  Perimeter ground samples set the base. Roof fits count both unclassified
  and high-noise returns inside the polygon, in half-metre bins. The latter
  include tall towers as well as outliers. Mapped building parts take
  precedence over their parent footprint. The report in the scratch
  directory lists the source of each fitted height. Several riverfront
  buildings have additional tiers in `district.js`. Parapets, materials
  and window layouts are estimated.
- `node scene/data-tools/furniture.mjs` prints candidate placements using
  the OpenStreetMap features, trail survey and terrain in this checkout.
  The output is an array of type, River X and Z, followed by an angle in
  radians for fixtures, a size for pools or an endpoint for walls and fences.
  Review the candidates against the bridge approaches before adding them to
  a path recipe. In 011 that review excluded 20 lamps and the drinking
  fountain at (2294.3, −1020.6). The editable placements live with each
  place. This command leaves hand edits intact.
- `streets.py` joins like sections of the street and trail network. The
  derived `streets.bin` carries the same ODbL license as the map extract.
  The renderer paints the centre lines, margins, markings and pools of
  light in one pass after load or context restoration. The ground shader
  reads the map on the same irregular mesh as the local photography.
  Widths, sidewalk coverage and markings are approximate. Bridges have
  their own surfaces.
- Local night light positions are estimates along mapped roads. Outside
  downtown, mapped roads on a 14 m grid provide finer spacing within
  satellite footprints. VIIRS supplies the regional distribution. No single lamp, weather system or property
  color represents a particular date.

See the [credits](../SOURCES.md) for provenance and licenses.

## Tyler Street

`tyler.py` fits the street-level ground around the Livefront block. `around.py` collects the buildings, roads, parking lots and tree crowns beyond it, along with a coarser ground grid. Both read 3DEP returns in the block frame of `scene/places/tyler/frame.js`. The returns sit about 2.2 m off the map and aerial there, so both scripts shift them onto the mapped walls.

```sh
python scene/data-tools/tyler.py LOCAL.npy scene/places/tyler/ground.json
python scene/data-tools/around.py LOCAL.npy AREA.osm scene/places/tyler/around.json scene/places/tyler/ring.json
```

Lidar gives each building its eave and ridge height. Wall colors, window positions and roof shapes in `scene/places/tyler/around.js` are inferred.
