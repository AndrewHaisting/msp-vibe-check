# Astra Overnighter

A lightweight viewer for the finished river scene. It opens at the river and has
one control: day or night. The scene is built from a commit pinned in
`scene.mjs`, so edits to `scene/` don't appear here. Build caches stay local. Use Node 20.9+, Git, tar and a browser with WebGL 2.

## Run it

Run all commands from the repository root. If your clone lacks the pinned
commit, fetch it first: `git fetch origin tag astra-overnighter`. Use a trusted
clone because the viewer runs that commit's build script.

```sh
npm ci
npm run viewer
```

On macOS you can also open `Open Overnight Viewer.command`. Keep the terminal
open while flying around. Ctrl+C stops the server. Use `npm run viewer -- --no-open`
to print the URL without opening a browser.

## Controls

Fly around like Minecraft creative mode.

| Action | Desktop | Touch |
| --- | --- | --- |
| Look | Click to capture the mouse (Esc releases), or drag | Drag |
| Move | W A S D | Thumb stick at the lower left |
| Rise / descend | Space or E / Shift or Q | Buttons at the right |
| Sprint | Double-tap W and hold | Push the stick to its rim |
| Slow down for detail | Hold Z | |
| Zoom | Wheel | Pinch |
| Day or night | Sun and moon toggle | Sun and moon toggle |

The camera stops just short of the rail bridge and Third Avenue and stays above
the riverbanks. Smaller objects such as trees and cables can still clip.

## Static export

`npm run viewer:export` builds a self-contained site in
`dist/public/astra-overnighter/` with the live scene and its textures. If the
scene fails to build, the previous export stays in place.

At widths up to 900 CSS pixels the export uses smaller WebP textures (made with
Sharp), and mobile scenes request them while the scene code downloads. During
mobile camera movement the viewer simplifies rail curves and reuses reflections
for small turns, restoring full detail after 120 ms at rest.

For hosting, copy only the generated directory into Vibe Check as a sibling of
its other public sites, then preview and publish from there using its README.
The public route is `/astra-overnighter/`. The hosted site needs no Node process
or Git access.

```sh
npm run viewer:export
mkdir -p ../vibe-check/public/astra-overnighter
cp -R dist/public/astra-overnighter/. ../vibe-check/public/astra-overnighter/
```

## Verification

With desktop Chrome installed, run `npm run viewer:test`. With a local Vibe Check
preview running, `node viewer/check-export.mjs http://127.0.0.1:8787/astra-overnighter/`
checks that the exported scene loads and the toggle works. Use the port
Wrangler prints.
