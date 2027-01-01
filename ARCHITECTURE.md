# Architecture

Four layers. Each has one directory and one job.

```mermaid
flowchart TD
  library["<b>library/</b><br/>what exists, and where"]
  subgraph oven["<b>oven/</b> makes it affordable, offline"]
    spatial["<b>spatial-compiler/</b><br/>places everything, cuts the world into tiles"]
    asset["<b>asset-compiler/</b><br/>simplifies and bakes geometry within an allowed error"]
    spatial -->|"geometry + allowed error"| asset
    asset -->|"cheaper geometry"| spatial
  end
  renderer["<b>renderer/</b><br/>streams tiles and draws them"]
  viewer["<b>viewer/</b><br/>what the visitor sees and does"]
  library -->|"masters + placements + geography"| spatial
  spatial -->|"tiled world in out/"| renderer
  viewer -->|"camera + world settings"| renderer
```

| Layer | Owns | Never does | Today |
|---|---|---|---|
| **library** | Editable sources, reviewed masters, geography, placements | Budget for distance | Two landmarks with provisional placements |
| **oven / spatial-compiler** | Tiling: placing everything in one world, cutting it into nested tiles, choosing each tile's detail | Simplify geometry itself | [Whole landmarks](oven/spatial-compiler/world.mjs) and optional [stadium subdivision](experiments/stadium-tiles/README.md) |
| **oven / asset-compiler** | Reducing geometry and texture cost within an allowed error | Know where it is in the city | [C3](oven/asset-compiler/compiler/compile.mjs) |
| **renderer** | Streaming tiles, picking which detail to show, materials, light, water, weather | Know about landmarks, or how the world was made | [World renderer](renderer/world.js) |
| **viewer** | Navigation, controls, interface, inspection tools | Touch tiles, meshes or shaders | [World viewer and stadium inspector](viewer/README.md) |

## What passes between them

1. **library to oven.** Masters are self-contained GLBs in meters, each with its own local origin. Each place has one `placement.json` shared by its Three.js and Blender versions. Reusable assets need no placement file. Latitude and longitude are WGS84 degrees. Heading is the compass bearing of the model’s −Z axis, clockwise from north in degrees. Three.js yaw is the negative of that angle. The oven uses the renderer package’s WGS84 east-north-up frame at 44.98° N, 93.26° W and sets both origins to zero height. There is no terrain, elevation or boundary data yet.
2. **oven to renderer.** A self-contained, standard 3D Tiles directory. Each tile states its error in meters. Anything else the renderer needs goes in metadata, never in filenames. Tile coordinates are east, north, up in meters. The renderer maps them to east, up, south. The grid uses the WGS84 reference point in `root.extras.origin`. Each landmark child carries its label, latitude, longitude and heading in `extras`. The current GLBs use `EXT_mesh_gpu_instancing`, `KHR_mesh_quantization` and `KHR_materials_emissive_strength`.
3. **viewer to renderer.** Camera, time, weather and quality go in. A picture, loading state and statistics come out.

## Viewer

The [world viewer](viewer/world/main.js) owns one camera and frame loop for
both routes. Flight and instruments work on their own. Only `/debug` loads
[debug tools](viewer/world/debug.js). They add orbit, destinations and survey
labels to the same camera. The renderer reports landmark positions, bounds and
visible detail levels. The viewer chooses camera framing and formats the HUD.

The [local inspector](viewer/main.js) opens individual GLBs directly. Its
[capture command](viewer/capture.mjs) drives that same inspector for repeatable
shots. It shares [environment lighting](renderer/room.js) with the world.
Keep controls and rendering specific to each tool until they need the same behavior.

## Whole-landmark detail

The oven reads increasing `lodDistances` from [world.json](oven/world.json).
It compiles every level directly from the master. Each coarse tile has one
finer replacement. Only the outer tile carries the placement transform.
The oven uses C3’s target pixel size in meters as an estimate of geometric
error, not a measured bound. The finest tile has zero error to end refinement.
The renderer chooses levels using screen-space error. The debug viewer displays
the active compile distances from tile metadata.

## Principles

- **The library is the truth.** Everything in `out/` is disposable. Compile from masters, never from earlier output.
- **Every implementation is provisional.** Keep the jobs separate and accept that replacing a layer may take a migration. Don't build abstractions for a swap nobody is making.
- **Borrow first.** Use standards and existing tools.
