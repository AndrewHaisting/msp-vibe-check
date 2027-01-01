# Renderer

The renderer draws a streamed 3D Tiles world or a single GLB. It owns the
scene, lighting and GPU resources. The viewer supplies the canvas and
Three.js camera and schedules frames.

## Quick start

```sh
./msp-vibe-check library build grain-belt-three
./msp-vibe-check viewer asset grain-belt-three
```

Open the printed URL to see the asset renderer. To see the world renderer
after baking a world, run `./msp-vibe-check viewer world`. Both modes use
the renderer's JavaScript API.

## Render a world

`renderWorld(canvas, camera, { onPlaces, onStatus })` streams
`/tileset.json` and returns `resize(width, height)` and `draw(showGrid)`.

Both callbacks are optional. `onPlaces` reports the grid origin and each
model's position and framing information. `onStatus` reports loading,
failures, triangle counts and visible detail levels.

## Render a model

`renderAsset(canvas, camera, onStats)` creates the inspector scene.
Await `load(key, url, progress)` for each GLB, then call `show(key)` to
select a model and get its sections. Call `resize(width, height, pixelRatio)`
when the viewport changes and `draw()` each frame.

Use `bounds()` to frame the model, `sample(x, y)` to pick a surface in
normalized device coordinates and `light(value)` to switch lighting.
