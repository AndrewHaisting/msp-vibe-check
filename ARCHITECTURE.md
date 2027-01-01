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
| **library** | Editable sources, reviewed masters, geography, placements | Budget for distance | Two landmarks, no geography or placements |
| **oven / spatial-compiler** | Tiling: placing everything in one world, cutting it into nested tiles, choosing each tile's detail | Simplify geometry itself | [Stadium experiment](experiments/stadium-tiles/README.md) |
| **oven / asset-compiler** | Reducing geometry and texture cost within an allowed error | Know where it is in the city | [C3](oven/asset-compiler/compiler/compile.mjs) |
| **renderer** | Streaming tiles, picking which detail to show, materials, light, water, weather | Know about landmarks, or how the world was made | Mixed into the viewers |
| **viewer** | Navigation, controls, interface, inspection tools | Touch tiles, meshes or shaders | [Stadium inspector](viewer/README.md) |

## What passes between them

1. **library to oven.** Masters are self-contained GLBs in meters, each with its own local origin. Placements are separate data, so one tree can stand in many places. Geography supplies the terrain, shorelines and building footprints. The coordinate system and placement format are undecided.
2. **oven to renderer.** A self-contained, standard 3D Tiles directory. Each tile states its error in meters. Anything else the renderer needs goes in metadata, never in filenames. List the glTF extensions used.
3. **viewer to renderer.** Camera, time, weather and quality go in. A picture, loading state and statistics come out.

## Principles

- **The library is the truth.** Everything in `out/` is disposable. Compile from masters, never from earlier output.
- **Every implementation is provisional.** Keep the jobs separate and accept that replacing a layer may take a migration. Don't build abstractions for a swap nobody is making.
- **Borrow first.** Use standards and existing tools.
