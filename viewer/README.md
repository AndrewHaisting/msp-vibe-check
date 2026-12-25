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

The viewer starts over the river in afternoon light. Reload to reset.

| Action | Desktop | Touch |
| --- | --- | --- |
| Look | Click to capture the mouse, Esc to release, or drag | Drag |
| Move | WASD | Left stick or two-finger slide |
| Rise / descend | Space or E / Shift or Q | Arrow buttons |
| Sprint | Double-tap W and hold, or hold F for fast flight | Push the stick forward to its rim |
| Slow down | Hold Z | Move the stick slightly |
| Zoom | Wheel | Pinch |
| Lighting | Sun or moon | Sun or moon |
| Leave any route here | X | Free flight |
| Cruise the river | [ upstream or ] downstream | River, then Camden or Ford Dam |
| Pause a cruise | P | Pause |
| Land on the parkway or take off | G | Walk or Free flight |
| Turn around | R | Turn while walking |
| Climb, pause or resume | U | Lift off, Pause or Resume |
| Return from the climb | B | Back |
| Rejoin the guided framing after looking away | V | Follow |
| Hide or reveal controls | H | ? then Hide controls, tap the view to reveal |
| Reset to the opening | Home | River, then Grain Belt |

Use the height at top left for scenic stops. The reference is the upper
pool beneath the Grain Belt sign. Lower reaches have negative readings.
Lift off pauses at 18,000 km and continues on a second press. Back retraces
the climb and restores the launch view. It works over the river, on the
trail and around the globe. From free flight without a saved launch, Back
returns to the Grain Belt sign.

Free flight stops the guide where you are. Steer along your line of sight
near the ground. Above the city you can look straight down and fly level.
The higher you climb, the faster you can travel. The small arrow points north.
From outside Minneapolis, choose River to fly back to the start of either
cruise, or Lift off to climb over your current location.

Walk follows the closest point on West River Parkway, from Hennepin to
the Water Works junction. Hold Shift to run, or pull back to go the other
way without turning. Rise to leave the trail.
Drag during a cruise to pan, or steer with WASD to take control.

Use `#walk`, `#earth` or a landmark hash such as `#camden`, `#hennepin`, `#stone`,
`#gorge` or `#ford` to open directly at a stop. The full list is in
[`voyage.js`](voyage.js).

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
