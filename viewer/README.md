# World

Run `npm run oven -- world` and then `npm run viewer -- world`. Open the printed URL.
The default HUD shows speed, heading and elevation. Touch the scene to reveal
the flight controls. They fade after you lift your fingers.

Open `/debug` for destinations, orbit, grid, controls and LOD diagnostics.
Jump to a destination or hold its button to face it without moving. Orbit rotates
around the view center. Starting to fly leaves orbit. A jump resets zoom.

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
In debug mode, Alt/Option-click also faces a destination. The grid has 100 m spacing.
North up looks straight down on the east/north grid. Above 250 m the grid shows
the WGS84 origin, 500 m axis marks and model origins. Arrows point along each
model's −Z axis. The dashed distance uses the horizontal positions of those origins.
The sign frame center and stadium turf both sit at zero. The tower extends below the grid.

The default world compiles each whole landmark at the distances in
`oven/world.json` (10, 200 and 1000 m). Edit the list and rerun the oven to
try other levels. The LOD readout shows the compile target for each visible
model. Zoom, viewport height and distance to the bounding box affect switching.
The renderer starts with a one-pixel screen-space error target.

Add `--tiles` to both commands for the experimental stadium subdivision. Its 0.2 m
error is an estimate. The two builds live in `out/world/` and `out/world-tiled/`.

# Stadium inspection

Run `npm run viewer -- --a1 out/stadium-three/master.glb`. Optionally add `--a2 second.glb`. Open the printed local URL. Use Sections to show or hide groups, drag to rotate, scroll to approach, and double-click a surface to select it. Fit frames the whole model. Distance presets from 10 m up target the origin. Closer presets use a selected surface.

Fly uses WASD and Q/E. Shift accelerates. Walk uses WASD at constant height without collisions. Double-click the pavement before selecting Walk to start 1.65 m above that point. N switches lighting. H hides controls. Stats count submitted scene triangles and draws including both passes of double-sided transparent surfaces, excluding bloom. GPU instances count submitted instances of instanced meshes, including any off-screen members in a visible batch.

Run `npm run viewer -- capture --a1 out/stadium-three/master.glb --poses poses.json --out evidence` to capture day and night views in Chrome. The poses file is optional. Example in exported meters follows.

```json
{"west":{"eye":[-235,25,0],"target":[-110,27,0]},"aerial":{"eye":[-310,260,270],"target":[0,15,0]}}
```

## Cloudflare deployment

Run `npm run viewer:export` to compile the whole world from reviewed masters and
bundle the viewer in `out/site/`. Use `npx wrangler dev` to preview it locally.
The export command is also the Workers Builds build command. It does not publish.

The site serves the viewer at `/`. The export gzips each GLB to fit the 25 MiB
static asset limit. A small Worker serves requests for the original GLB URLs
with gzip encoding so the browser decodes each model once. The tileset and
the renderer are identical to local development. A plain file server cannot
serve this export correctly.
