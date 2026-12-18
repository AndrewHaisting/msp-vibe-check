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

The viewer starts 1.85 m above the upper Mississippi in afternoon light.
Choose **Fly up** for a continuous trip to a full view of Earth. It takes
about 44 seconds. Choose **Fly up** again there to keep going. The trip
pauses at the globe for a look, with no upper limit on vertical travel.

Select the height to see the list of views. Choosing one moves through every
intermediate height. The down arrow over the waves returns all the way to the
opening, including the original framing. It keeps your lighting choice.
After sideways exploration, the camera first clears the girders and glides
back to the flight column.

You can look in any direction as you go. **Recenter** smoothly brings the
guide back into view. Manual movement takes over from the guided trip.
The question mark opens the controls.

| Action | Desktop | Touch |
| --- | --- | --- |
| Fly, pause or resume | F | Fly up or Pause |
| Return to river | R | Down arrow over waves |
| Choose a view | Height readout | Height readout |
| Follow the guide again | V | Recenter |
| Hide or show controls | H | Hide in help, tap the view to show |
| Look | Click to capture the mouse, Esc to release, or drag | Drag |
| Move | WASD | Left stick or two-finger slide |
| Rise / descend | Hold Space or E / Shift or Q | Hold the up / down arrows |
| Sprint | Double-tap W and hold | Push the stick forward to its rim |
| Slow down | Hold Z | Move the stick slightly |
| Zoom | Wheel | Pinch |
| Lighting | Sun or moon | Sun or moon |

The [scene](../scene/README.md#navigation) supplies the opening view, scale,
up direction and collision rules. The viewer controls flight in meters per
second. You can pass through smaller objects. Reduced motion freezes the environment.

## Standalone build and tests

`npm run scene` writes the same viewer to `scene/index.html` with scripts,
styles and textures embedded. Open it directly in a WebGL 2 browser.
`npm run viewer:export` writes that single file to
`dist/public/astra-overnighter/index.html` for the existing hosting path.
Only the HTML file is needed.

`npm run viewer:test` runs the flight and local server tests plus desktop
and emulated touch checks in installed Google Chrome.
