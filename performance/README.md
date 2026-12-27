# Measuring performance

All commands need installed Chrome and hardware graphics. Each writes a new
report file, except `bench:first`, which only prints. Expect one to three
minutes. Close heavy programs first and
run one at a time. None of them needs a phone.

| Command | Question it answers |
| --- | --- |
| `npm run bench -- REPORT.json` | Does the viewer meet its targets? |
| `npm run bench:capacity -- REPORT.json --against OTHER_CHECKOUT` | Did my change make a view slower? |
| `npm run bench:first` | Does a first visit pause while shaders compile? |
| `npm run bench:headroom -- REPORT.json` | How much more detail fits on one block? |
| `npm run bench:scale -- REPORT.json` | Does a larger city still open and travel well? |

Add `--only compact` or `--only desktop` for one profile. `bench` also takes
`--segments river,climb` for part of the ride and `--focus FILE.json` for
[your own route](#focus-routes).

## Before and after a change

Keep a second checkout at the commit you started from:

```sh
git worktree add --detach /path/to/before
npm run bench:capacity -- .overnight-viewer/change.json --against /path/to/before
```

The two builds take turns in one browser, so a busy computer affects both.
Trust the `change` column. Two identical builds agree within about 0.1 ms.
Numbers from separate launches can differ by 2 ms or more.

## First visits

Clearing the browser profile doesn't clear the shader cache that macOS keeps.
`bench:first` changes the shader text so every pipeline is built again.
The viewer draws each material once while loading, so later frames don't
wait for that. When you add a material, add it to `warm` in
[engine.js](../scene/engine/engine.js) with the render target it uses.

## Targets

The numbers are in [score.mjs](score.mjs). `bench` and `bench:scale` check them.

| Target | Desktop | Phone profile | Why |
| --- | --- | --- | --- |
| Cost of one frame | 10 ms | 5 ms | A 60 Hz frame lasts 16.7 ms. The rest is room for slower computers and future scenery. The phone limit allows for a graphics chip about three times slower than the test laptop. That ratio is an assumption. |
| Frame interval, 99th percentile | 17.5 ms | 17.5 ms | Movement stays at 60 frames per second. |
| Longest pause | 50 ms | 50 ms | Three frames, short enough to keep steering. |
| Script time per frame, 95th percentile | 5 ms | 5 ms | Leaves time for input and the browser. |
| First view at 5 Mbps | 6.5 s | 5 s | The replaced viewer took 8.6 s on desktop. |
| Startup download | 5 MB | 3.2 MB | Includes files still arriving when the controls first respond. |
| First visit to a place at 25 Mbps | 3 s | 3 s | The brief asks for 3 to 5 s. |
| Return visit | 0.5 s | 0.5 s | Recent places stay in memory. |
| Loaded scenery | 280 MB | 110 MB | The engine aims for 256 and 96 MB. The rest covers tiles in use while others are released. |

Frame cost is measured without waiting for the display. A fixed test drawing
is timed beside every sample. Samples taken while another program slows
that drawing are repeated. `BUSY` means the computer never calmed down. Draw calls,
triangles and graphics timers are reported but have no limits, because
they don't predict frame cost well here.

Check a real phone occasionally, and always before promoting a run.

## Focus routes

Each entry adds 180 frames between two camera poses. A pose is x, y and z in
metres, then yaw and pitch in radians. Zero yaw looks toward negative Z.

```json
[{ "from": [-677, 15.1, -2005, 0.24, 0.07], "to": [-660, 15.4, -2019, 0.25, 0.02], "night": true }]
```
