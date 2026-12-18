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

## Mobile benchmark

Run `npm run benchmark:mobile -- --slow` in the worktree with Node 22+
and Google Chrome. It builds the current edits, serves a temporary page
on loopback and prints JSON. Desktop Chrome uses a mobile viewport and
touch emulation on the host GPU. Omit `--slow` for local speed. The slow
profile delays the response by 100 ms and paces the HTML body at 5 Mbps.
It leaves system and phone network settings alone.

With explicit permission for the current session, run
`npm run benchmark:mobile -- --pixel --slow`. Connect one Pixel over USB,
enable USB debugging and approve this computer on the phone. Chrome must
be available and the page must stay in the foreground. A locked or sleeping
phone may prevent testing. Leave security settings intact. Disconnect and
turn off USB debugging after the session. Computer trust can persist.

The Pixel option waits up to 45 seconds for a shared lock on loopback
port 47281. The OS releases it when the process exits. The runner checks
for one authorized USB Pixel using ADB from the Android SDK or PATH.
It opens the test URL in Chrome over a temporary reverse port mapping.
Chrome may retain a blank tab or history entry. The runner reads no other
tabs and removes its own mapping on normal exit. It never unlocks the phone.

A missing device, ambiguous selection, busy lock or failed phone test
triggers desktop simulation. Keep the fallback reason. A phone report
error or timeout also sets a nonzero exit status so regressions stay visible.
If the fallback itself fails, report the missing measurement.

The probe records time to controls and four three-second phases using
synthetic touch pointer events. It holds still, pans slowly, reverses
quickly and switches to night while panning. It samples animation timestamps
only on frames that call the renderer. Gaps over 25 ms flag potential
stutters at 60 Hz. These are neither display presentation measurements
nor a full flight benchmark. Compare like devices and network profiles.
