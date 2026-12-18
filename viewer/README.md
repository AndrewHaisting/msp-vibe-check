# River viewer

Run `npm ci` once in the worktree, then `npm run viewer`. Reload the browser
after edits. Each request for `/` bundles this worktree’s `scene/main.js` and
viewer, including uncommitted changes. No scene history or journal is required.

Use `npm run viewer -- --no-open` to print the local URL without opening a
browser. Ctrl+C stops the server. On macOS, double-clicking
`Open Overnight Viewer.command` also starts it.

## Controls

The viewer starts over the river in afternoon light. Reload to reset.

| Action | Desktop | Touch |
| --- | --- | --- |
| Look | Click to capture the mouse, Esc to release, or drag | Drag |
| Move | WASD | Left stick or two-finger slide |
| Rise / descend | Space or E / Shift or Q | Arrow buttons |
| Sprint | Double-tap W and hold | Push the stick forward to its rim |
| Slow down | Hold Z | Move the stick slightly |
| Zoom | Wheel | Pinch |
| Lighting | Sun or moon | Sun or moon |

The viewer sets the opening camera and flight speeds. The [scene](../scene/README.md#navigation)
limits travel to the river study and keeps the camera clear of the bridge
deck. You can pass through smaller objects. Reduced motion freezes the environment.

## Standalone build and tests

`npm run scene` writes the same viewer to `scene/index.html` with scripts,
styles and textures embedded. Open it directly in a WebGL 2 browser.
`npm run viewer:export` writes that single file to
`dist/public/astra-overnighter/index.html` for the existing hosting path.
Only the HTML file is needed.

`npm run viewer:test` runs the flight and local server tests plus desktop
and emulated touch checks in installed Google Chrome.
