# Grain Belt · Nicollet Island

**Library checkout.** Use the [current build and inspection instructions](../../../README.md). The original handoff below describes the author workspace and references local evidence that is not included.


Blender master for the August 2026 condition. Open [the packed assembly](<source/Grain Belt.blend>) to inspect or edit the geometry. Load [the GLB](dist/master.glb) in the shared viewer to judge the lighting. The [handoff](HANDOFF.md) includes the inspection route, results and limitations. See [the evidence log](references.md) for what was measured and what was inferred.

## Build from source

Run these commands at the A2 repository root on macOS. The generator starts from an empty scene. It replaces the BLEND and GLB, so save any direct Blender edits under a different name before running it.

```sh
npm ci
./submission/build.sh
npm run validate -- "$PWD/submission/dist/master.glb"
npm run viewer -- --a2 submission/dist/master.glb
```

Use the local viewer URL printed by the last command. Press F to fit and N to switch lighting. The geometry and material build needs only the second command.

- Blender 5.3.1, build `6dba84d904e6`, from `/Applications/Blender.app/Contents/MacOS/Blender`. Use the bundled Python 3.13.13 and NumPy 2.3.4. The build checks the Blender version and uses its glTF exporter.
- uv 0.13.10 installs the binary wheels listed in [requirements.txt](source/requirements.txt) to the private `submission/.deps` directory. Shapely 2.1.2 cuts the sign and panels, Pillow 12.3.0 and OpenCV headless 4.13.0.92 rasterize the drawings and surface maps. The install deliberately keeps Blender's NumPy. First run needs cached wheels or access to the package index. Move `.deps` aside to force a fresh install. Generated texture files in `.work` are disposable once Blender has packed the project.
- Node 24.21.0 and the root lockfile supply Three.js 0.187.0, gltf-validator 2.0.0-dev.3.10, esbuild 0.28.2 and playwright-core 1.66.0. Captures use local Google Chrome. The shared viewer and validator stay outside the submission.

The [build entry point](source/build.py) bakes original image maps, constructs linked meshes and collections with bpy, packs the images, saves the editable scene and exports the default scene with Y up. No reference photograph or study directory is read during a build.

## Editing

Model space in the generator matches glTF. X points right, Y up and Z toward the viewer. The green frame is centered at the origin with its face at Z = 0. Read the lettering from +Z. [shop.py](source/shop.py) converts to Blender's native Z-up axes. Blender's front view looks along +Y. Dimensions are meters. World position, heading and terrain are external.

| Change | Where to edit |
|---|---|
| Crown contour, letter outlines, diamonds, tube centerlines, panel grid or rotation | [drawing.py](source/drawing.py). The flat drawing runs right and down at 80 units/m. Point (800, 520) maps to (0.02, 1.63) before applying the 6.46° tilt to local offsets. Keep the lamp and fixing points in this drawing space. |
| Painted folds, keylines, enamel age, little maker plate | [artwork.py](source/artwork.py), [patina.py](source/patina.py), [badge.py](source/badge.py). The visible scallops are cut geometry. The dimensional illustration inside them is paint. |
| Sheet relief, edge returns and subframe | [face.py](source/face.py). Hardware seats use the triangulated surface. [fixings.json](source/fixings.json) drives marks and [fasteners.py](source/fasteners.py) places metalwork. |
| Lamp layout | [lamps.json](source/lamps.json) groups positions by letter. A third entry marks an unlit globe. [lighting.py](source/lighting.py) builds the globe, socket, contours and stand-offs. [layout.py](source/layout.py) places clips and feeds. Check both face and rear after moving lights. |
| Frame and support structure | [steel.py](source/steel.py) holds the levels, rails, girder sections and rakes. [connections.py](source/connections.py) builds the lower gussets and fasteners. [service.py](source/service.py) and [electrical.py](source/electrical.py) add access, switching and wiring. |
| Surface and emission | [finishes.py](source/finishes.py), [reflection.py](source/reflection.py) and [materials.py](source/materials.py). Rebuild after layout changes to update receiver maps and wear. |

In Blender, edit a shared mesh in Edit Mode to update all its uses. Make the object data single-user first for a local exception. The BLEND is a complete mesh assembly. To preserve changes through regeneration, edit the Python or JSON inputs. For a manual export, use the glTF options at the end of [build.py](source/build.py), including normals, tangents, active vertex color, UVs and materials.

## Light controls

Match by full material name. The values are linear RGB multipliers and exported night strengths. Set emissive intensity to zero for daylight. Preserve the base color, UVs and emission map when recoloring.

| Material | Linear RGB | Strength |
|---|---|---:|
| `01 \| Frame · emerald` | 0.001, 1, 0.29 | 2.13 |
| `02 \| Diamond · scarlet` | 1, 0.0035, 0.0011 | 3.67 |
| `03 \| Letters · warm white` | 1, 0.48, 0.084 | 3.45 |
| `04 \| Cap · pale straw` | 1, 0.79, 0.225 | 2.06 |
| `05 \| M emblem · mint` | 0.017, 1, 0.24 | 2.05 |

Each light group shares a grayscale emission atlas between the sources and nearby painted surfaces. White regions drive the actual lamps or tubes. Softer areas approximate the short-range reflected color on the face. They follow the same tint and turn off with the source. This gives five editable groups without a light per bulb. The day finish, enamel shadows painted into the crown illustration, localized dirt and staining stay visible. Sunlight, environment, exposure and bloom belong to the viewer. There are no embedded lights, cameras or baked world illumination.
