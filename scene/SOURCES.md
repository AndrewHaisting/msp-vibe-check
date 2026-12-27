# Materials, data and visual references

[Measurements and estimates](SURVEY.md) · [Astra’s illustrated journal index](../runs/001-astra-overnighter/inputs/evidence.md)

## What ships in the world

| Input | Use | Source and terms |
| --- | --- | --- |
| Three.js r187 | Renderer, math, geometry utilities and loaders | [Three.js](https://github.com/mrdoob/three.js/tree/r187), MIT. The build copies its license from the installed package into the HTML. |
| Map features | Island, roads, bridge alignment, building plans and IDs | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The local geographic datasets are shared under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). |
| Elevations | Local fits for grades, structure, terrain, roof heights and canopy | [USGS 3DEP LiDAR Point Clouds](https://registry.opendata.aws/usgs-lidar/), US government public domain. Accessed December 14–15, 2026. |
| Sky | Radiance-compressed upper hemisphere and smaller JPEG fallback | [Evening Road 01 Pure Sky](https://polyhaven.com/a/evening_road_01_puresky), [Poly Haven CC0](https://polyhaven.com/license). |
| Foliage | Diffuse and alpha samples for curved sprays and six individual leaf shapes, plus bark | [Island Tree 01](https://polyhaven.com/a/island_tree_01), [Trident Maple Bark](https://polyhaven.com/a/trident_maple_bark), [Poly Haven CC0](https://polyhaven.com/license). |
| Bank and buildings | Gravel color, concrete and brick color and normal maps | [Rocky Gravel](https://polyhaven.com/a/rocky_gravel), [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007), [Red Brick 03](https://polyhaven.com/a/red_brick_03), [Poly Haven CC0](https://polyhaven.com/license). |
| Bluff faces | Packed stone tone and surface normal, tinted to the gorge | [Cliff Side](https://polyhaven.com/a/cliff_side), Dario Barresi, James Ray Cock and Jenelle van Heerden, [Poly Haven CC0](https://polyhaven.com/license). |
| Promenade planting beds | Diffuse samples for fine turf, bare soil and the bed behind the seat | [Leafy Grass](https://polyhaven.com/a/leafy_grass) by Charlotte Baglioni and [Wood Chip Path](https://polyhaven.com/a/wood_chip_path) by Dimitrios Savva, [Poly Haven CC0](https://polyhaven.com/license). Both use the 1K diffuse JPEG encoded with `cwebp -m 6 -q 78 -resize 512 512`. |
| Walk and seat | Exposed aggregate and fine brush lines | [Concrete Floor 03](https://polyhaven.com/a/concrete_floor_03), photographed by Matterfield and processed by Rob Tuytel, [Poly Haven CC0](https://polyhaven.com/license). The [1K diffuse JPEG](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_floor_03/concrete_floor_03_diff_1k.jpg) was encoded with `cwebp -m 6 -q 77 -resize 640 640`. |
| Metal | Wear and normal detail on painted steel | [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02), [Poly Haven CC0](https://polyhaven.com/license). |

The walk uses WebP derivatives of the six original concrete, metal and brick JPEGs. With `cwebp -m 6` the square sizes and quality settings are 1024/83 and 768/80 for concrete, 768/80 and 640/82 for steel, and 512/80 and 384/81 for brick (color then normal map). The original files remain available as inputs. The browser only fetches the embedded versions.

For `cut.webp`, pack the green channel from the 1K Cliff Side diffuse JPEG and the Y and X channels of the 1K OpenGL normal JPEG into R, G and B respectively. Encode the packed image with `cwebp -m 6 -q 64 -resize 512 512`. This material supplies fractures and bedding detail. Treat the colours and scale as an interpretation of the local stone.

The sky contains no buildings, land or water. To prepare it from the original 8K Radiance file, run `node scene/tools/sky.mjs path/to/sky.hdr new-output-directory` with FFmpeg and libsvtav1. Preparation is optional. The build uses local assets.

The foreground leaf atlas uses the 1K [leaf color](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/island_tree_01/island_tree_01_leaves_diff_1k.jpg) and [opacity](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/island_tree_01/island_tree_01_leaves_alpha_1k.jpg) maps from Island Tree 01. To reproduce it in Chrome, run `node scene/tools/blades.mjs color.jpg alpha.jpg new-blades.webp`. The six stem positions in `sprig.js` refer to these crops. The branching and wind are procedural.

The sign is an original model of the real landmark. The lettering uses custom outlines. Grain Belt and the marks on the sign belong to their respective owners. The scene makes no claim to the brand or endorsement by it.

The study used location photos, images and videos as references. The live viewer bundles only the scene, its local data and its textures. The [historical archive](../runs/001-astra-overnighter/inputs/evidence.md) preserves selected scene renders and diagnostics.

## What informed the design

- The [National Register file](https://npgallery.nps.gov/GetAsset/b59fc916-e2f0-44a5-ab2f-c111aae75e8d) records the dimensions and shows earlier conditions. The [restoration proposal](https://lims.minneapolismn.gov/Download/RCA/1308/wcmsp-201149.pdf), [lighting supplier's account](https://tmbarchitectural.com/news/tmbs-ims-illuminates-iconic-minneapolis-grain-belt-beer-sign-landmark) and [relighting photographs](https://www.startribune.com/after-21-years-of-darkness-landmark-grain-belt-sign-relit-above-hennepin-avenue-bridge/467331393) distinguish individual lamps from the continuous contours. The model depicts the restored sign. [Carol M. Highsmith’s night exposure](https://www.loc.gov/pictures/item/2020723473/) resolves individual lamps and doubled red tubes.
- [David Denenberg's photographs](https://www.bridgemeister.com/pic.php?pid=1631) show the railing curls, fittings and cable clamps. [Island bank](https://commons.wikimedia.org/wiki/File:Hennepin_Avenue_Bridge_5492.jpg), [underside](https://commons.wikimedia.org/wiki/File:Under_the_Hennepin_Avenue_Bridge_%2815807862385%29.jpg) and [night](https://commons.wikimedia.org/wiki/File:Minneapolis_August_Night_%2835996605063%29.jpg) views supplied checks for the openings, bracing, crowns and spacing of light on the sidewalk.
- [Streets.mn on the Grain Belt sign](https://streets.mn/2024/11/06/framing-the-familiar-exploring-perspectives-on-the-grain-belt-sign/) and [the streets of Nicollet Island](https://streets.mn/2025/06/19/walking-all-the-streets-of-nicollet-island/) informed sightlines, brickwork and rooflines.
- In motion, [GTA VI Trailer 1](https://www.rockstargames.com/VI/downloads/videos) showed how separate lights break across water and how backlight changes the edges of tall grass. The [Red Dead Redemption 2 PC trailer](https://store.steampowered.com/app/1174180/Red_Dead_Redemption_2/) offered examples of near-bank silhouettes against distant haze. These were observations from video. No game assets are included.
- Near-bank branches follow the [space colonization method of Runions, Lane and Prusinkiewicz](https://www.algorithmicbotany.org/papers/colonization.egwnp2007.pdf#page=3), using measured crown volumes as growth targets. Descriptions of [Nicollet Island’s tree cover](https://fmr.org/sites/default/files/attachments/abovethefalls_final_small.pdf#page=23) and [Minnesota floodplain forests](https://www.dnr.state.mn.us/rys/pg/floodplainforest.html) informed the mix of tall, spreading and trailing forms.
- The foliage wind separates the large motion of branches from tip flutter, informed by [GPU Gems 3, chapter 16](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis).
- [Real-Time Underwater Spectral Rendering](https://graphics.unizar.es/projects/EG24Underwater/) informed the separation of direct sunlight from diffuse light in the water. The scene uses a surface approximation. A trial with [focused light](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-2-rendering-water-caustics) made the river look too shallow. The flecks drifting in daylight are procedural, based on the June 12, 2024 bridge photo.
- The water combines wave slopes, two staggered flow phases and filtered reflections. References include [GPU Gems, chapter 1](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models), [Valve's flow maps](https://steamcdn-a.akamaihd.net/apps/valve/2011/gdc_2011_grimes_nonstandard_textures.pdf) and [Bruneton, Neyret and Holzschuch on scales of water detail](https://anato-data.inrialpes.fr/Publications/2010/BNH10/article.pdf#page=4).
- The moving afternoon light on the steel follows two of the same wave bands as the Mississippi. The reflected sun uses the deck shadow, a straight approximation of the downtown bank between map points (30.8, 160.6) and (85.1, 150.1), and the openings between the modeled girders. Its spread and intensity are estimates.

### Minneapolis to orbit

| Data | Application |
| --- | --- |
| [USDA NAIP, Minnesota 2023](https://mn.gov/mngeo/gis-data-and-maps/info-by-topic/air-photos/compare.jsp) via [MnGeo WMS](https://imageserver.gisdata.mn.gov/cgi-bin/wms?VERSION=1.3.0&SERVICE=WMS&REQUEST=GetCapabilities) | Summer natural color, layer `fsa2023`, in NAD83 UTM zone 15N |
| [USGS Landsat](https://www.usgs.gov/landsat-missions/landsat-data-access) via [Microsoft Planetary Computer](https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2) | Landsat 8 and 9 Collection 2 Level 2 surface reflectance, RGB and near infrared. [Conversion](https://www.usgs.gov/faqs/how-do-i-use-a-scale-factor-landsat-level-2-science-products) and [scene IDs](data-tools/fetch.py) |
| [NASA Earth Observatory, Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/) | August composite with shaded terrain, global and A1/B1 tiles |
| [NASA Earth Observatory, Black Marble](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) | 2016 VIIRS global night color and A1/B1 grayscale intensities |
| [NASA Earth Observatory, Blue Marble 2002](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/) | Reto Stöckli and Robert Simmon, global cloud mosaic |
| [Minnesota extract](https://download.geofabrik.de/north-america/us/minnesota.html) courtesy of Geofabrik, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) | Building and road geometry, river polygons and derived map data under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| [USGS 3DEP](https://registry.opendata.aws/usgs-lidar/) | Wider sample from the original survey project, public domain |

[Rebuild the flight survey](data-tools/README.md#rebuild). The maps are resampled
and color adjusted. Lighting, weather and perspective effects are simulated.

### Riverfront paths and furniture

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The derived databases in `trails/paths.json` and `trails/features.json` use the local projection in `data-tools/map.py`. The four API map extracts used longitude and latitude bounds of −93.274, 44.987 to −93.258, 44.998, −93.272, 44.979 to −93.250, 44.990, −93.260, 44.973 to −93.238, 44.987 and −93.249, 44.968 to −93.227, 44.984. Paths store the paving code, width in decimeters and centerline in meters. Exact edge matches with the existing paving layer were omitted. Features group points and polygon or line vertices by tag. Heights, materials, unmapped light spacing and parking stripes are estimates. Some fixtures shift sideways to clear the modeled pavement.

The [Boom Island Park gallery](https://www.minneapolisparks.org/parks-destinations/parks-lakes/boom_island_park/) informed the park furniture and planting. The [Mill Ruins Park history](https://www.minneapolisparks.org/parks-destinations/parks-lakes/mill_ruins_park/) describes the oak plank road.
- Around Tyler Street NE, the lot, roofs and pavement follow Hennepin County's [2026 aerial](https://gis.hennepin.us/arcgis/rest/services/Imagery/UTM_Aerial_2026/MapServer). Building faces follow photographs from [Hillcrest Development](https://www.hillcrestdevelopment.com/crown-center-renovation-story), [McMonigal Architects](https://www.mcmonigal.com/architects/commercial/crown-iron-works-studio/) and [Office Snapshots](https://officesnapshots.com/2026/10/06/livefront-offices-minneapolis/). Faces with no photograph use inferred windows. No photographs are bundled.
- The half wing painted under the crane refers to the B-29 wings built at Crown Iron Works during World War II, as reported by [Hillcrest](https://www.hillcrestdevelopment.com/crown-center-renovation-story) and the [Twin Cities Daily Planet](https://www.tcdailyplanet.net/craft-brewerie-furniture-showrooms-many-northeast-developments-are-underway/). The floor layout and the lettering on the crane are inventions.

### Recorded plants

- Street trees around Tyler Street NE come from a public copy of the Minneapolis Park Board's [May 2012 tree inventory](https://www.arcgis.com/home/item.html?id=edc6654fe86f4067bb845726daad86fd). The listing states no licence. `node scene/tools/street-trees.mjs` fetches species, trunk width, condition and date, and writes `districts/tyler/street-trees.json`. It leaves out ash, which the city [finished removing by 2024](https://www.startribune.com/minneapolis-and-st-paul-finished-removing-public-ash-trees/601158861), dead trees, empty planting spaces, and groups of three or more records on one spot. Heights come from the laser scan where a crown matches and from trunk width elsewhere. Some trees move up to a few metres to clear modeled pavement.
- Seven wildflower patches near the Stone Arch Bridge start at research-grade [iNaturalist](https://www.inaturalist.org/) sightings linked in `places/riverfront/sightings.js`. The flower at the center stands for the sighting. The rest of each patch is invented, and estimated trees and shrubs around it were cleared.
- Bloom dates are typical for Minnesota and link to their sources in `library/species.js`.
