# Viewer

The viewer provides flight controls, instruments and a model inspector.
It also bundles the baked world and renderer into a static site.

## Quick start

```sh
./msp-vibe-check build
./msp-vibe-check viewer world
```

Open the printed URL to fly. The local server reads `oven/out/world/`
directly, so you can skip the build if the baked world is current.

## Fly around the world

The default HUD shows speed, heading and elevation. Touch the scene to reveal
the flight controls. They fade after you lift your fingers.

The speedometer shows current flight speed in mph, including vertical movement.
Heading is the camera bearing clockwise from grid north. Elevation is signed
height relative to the zero grid in meters. There is no sea-level reference yet.

| Flight | Desktop | Mobile |
|---|---|---|
| Look | Drag to pull the scene, click to aim with the mouse, click again or press Esc to release | Drag |
| Zoom | Scroll | Pinch |
| Fly · 12 m/s | WASD | Left stick |
| Sprint · 30 m/s | Double-tap and hold W | Push the stick forward to the rim |
| Fast · 110 m/s | Hold F or R | Hold Fast while moving |
| Precision | Hold Z or C for 2 m/s | Move the stick slightly |
| Rise / descend | Space / Shift or E / Q | Hold ↑ / ↓ |

Forward follows your gaze at every height. Backward reverses that direction.
Rise and descend stay vertical regardless of camera pitch.

The table gives speeds near the grid. Above 36 m, flight and vertical
movement accelerate with height, up to the 2,450 m North up view. Hold F with
Space or Shift to climb or descend at 110 m/s near the grid. Higher up, Fast
uses the greater of 110 m/s and three times the normal vertical speed.
Keyboard precision stays at 2 m/s for forward or vertical movement.
Space and Shift ease into vertical movement and brake quickly on release.

## Debug the world

Open `/debug` for destinations, orbit, grid, controls and LOD diagnostics.
Jump to a destination or hold its button to face it without moving. Orbit rotates
around the view center. Starting to fly leaves orbit. A jump resets zoom.

In debug mode, Alt/Option-click also faces a destination. The grid has 100 m spacing.
North up looks straight down on the east/north grid. Above 250 m the grid shows
the WGS84 origin, 500 m axis marks and model origins. Arrows point along each
model's −Z axis. The dashed distance uses the horizontal positions of the first two placements.
The sign frame center and stadium turf both sit at zero. The tower extends below the grid.

## Inspect a model

```sh
./msp-vibe-check viewer asset us-bank-stadium-three
```

Add a second asset ID or GLB path to compare models. Open the printed URL.

- Drag to rotate, scroll to approach and double-click to select a surface.
- Use Sections to show or hide groups. Fit frames the whole model.
- Distance presets from 10 m up target the origin. Closer presets use the
  selected surface.
- In Fly, use WASD and Q/E. Hold Shift to accelerate.
- In Walk, use WASD to move at constant height without collisions. Double-click
  the pavement before selecting Walk to start 1.65 m above that point.
- Press N to switch lighting or H to hide controls.

Stats count submitted scene triangles and draw calls, including both passes
of double-sided transparent surfaces and excluding bloom. GPU instances
include off-screen members of visible batches.

## Capture day and night views

```sh
./msp-vibe-check viewer capture us-bank-stadium-three --poses poses.json --out viewer/out/captures
```

Chrome saves the views as PNGs. Omit `--poses poses.json` to use the default
views. A custom poses file uses the model's coordinates in meters.

```json
{"west":{"eye":[-235,25,0],"target":[-110,27,0]},"aerial":{"eye":[-310,260,270],"target":[0,15,0]}}
```

## Build the static site

Run `./msp-vibe-check viewer build` to bundle the current world with the
viewer in `viewer/out/site/`. Serve that directory with any static file
server.
