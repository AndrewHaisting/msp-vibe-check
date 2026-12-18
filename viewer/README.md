# River viewer

Run `npm ci` once in the worktree, then `npm run viewer`. Reload the browser
after edits. Each request for `/` bundles this worktree’s `scene/main.js` and
viewer, including uncommitted changes. No scene history or journal is required.

Use `npm run viewer -- --no-open` to print the local URL without opening a
browser. Ctrl+C stops the server. On macOS, double-clicking
`Open Overnight Viewer.command` also starts it.

## Cold-load tests

Run `npm run viewer:preview`. It builds once, prints raw and gzip byte counts
and serves that snapshot at the printed URL. Restart after edits. Browsers
that accept gzip get the precompressed page. The server disables HTTP caching.

Set 5 Mbps download and 100 ms latency in the browser before navigating.
The server does no throttling. Start timing at navigation and stop when the
river is visible and movement changes the view.

## Controls

The viewer starts on the lower riverside footway under Hennepin Avenue.
The default Walk mode follows the path at eye height. Look around while
you hold forward. Release, face upstream and press forward to head back.
The turn button (R) faces the other way. Switch to Fly for a closer
inspection. Walk returns you to the nearest point on the path.

| Action | Desktop | Touch |
| --- | --- | --- |
| Look | Drag, or click to capture the mouse and Esc to release | Drag |
| Walk forward or back | W / S | Left stick or two-finger slide |
| Sidestep | A / D | Left stick or two-finger slide |
| Turn around on the path | R or turn arrow | Turn arrow |
| Walk or fly | F or mode buttons | Mode buttons |
| Sprint | Double-tap W and hold, or Shift on foot | Push the stick forward to its rim |
| Rise / descend in flight | Space or E / Shift or Q | Arrow buttons |
| Slow down | Hold Z | Move the stick slightly |
| Zoom | Wheel | Pinch |
| Lighting | Sun or moon | Sun or moon |

The [scene](../scene/README.md#navigation) supplies the opening view, scale,
path, up direction and collision rules. Space or E also lifts you off the
path into flight. You can fly through smaller objects. Reduced motion
freezes the environment. Reload to reset the view.

## Standalone build and tests

`npm run scene` writes the same viewer to `scene/index.html` with scripts,
styles and textures embedded. Open it directly in a WebGL 2 browser.
`npm run viewer:export` writes that single file to
`dist/public/astra-overnighter/index.html` for the existing hosting path.
Only the HTML file is needed.

`npm run viewer:test` runs the flight and local server tests plus desktop
and emulated touch checks in installed Google Chrome.
