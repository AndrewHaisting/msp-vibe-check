# Astra Overnighter

The viewer builds live scenes from Git history. Generated snapshots and build caches
stay local. Use Node 20.9+, Git, tar and a browser with WebGL 2.

## First run

Run all commands from the repository root.

The report and viewer live in `viewer/` on main. The original experiment is
archived under the `astra-overnighter` tag. Editing `concepts/river/` on main
leaves the report and historical scenes unchanged.

Use a trusted full clone because the viewer runs historical build scripts.
If your clone lacks the snapshot, fetch the tag and its history.

```sh
git fetch origin tag astra-overnighter
```

Install dependencies and start the viewer.

```sh
npm ci
npm run viewer
```

On macOS you can also open `Open Overnight Viewer.command`. The loopback server
opens the original prototype in Before view. Keep the terminal open while reviewing.
Ctrl+C stops the server. Use `npm run viewer -- --no-open` to print the URL without
opening a browser.

## Overnight report

Open **Settings → Read the full report** in the viewer or append `/report/` to its base URL.
Compare the river in daylight or at night. The live viewer also offers Bridge
and Underneath viewpoints. Expand five notes on the prompt to read excerpts and
the eight steps Astra followed. Select a linked excerpt or inline prompt link to highlight
the passage in the original launch prompt
(`viewer/web/report/OVERNIGHT_PROMPT.md`). The Markdown preview leaves private
reference links inactive. **A list of things** highlights all seven investigation
headings and opens at the first one. Open **I gave it all night** for timing, token use,
source changes and journal totals. Times use the recorded goal interval in
Minneapolis. The diff includes scripts, styles, templates, tools and tests.
It excludes data files, media, documentation and the journal’s HTML entries.
Reproduce the source counts with the pinned baseline and final revision.

```sh
git diff --shortstat d215a50 5bc9c07 -- 'concepts/river/*.js' 'concepts/river/*.mjs' \
  'concepts/river/*.py' 'concepts/river/*.css' 'concepts/river/*.html' \
  ':!concepts/river/journal/index.html'
```

The geography note’s “more than two dozen” counts 26 additional references in
the pinned river revision. In `concepts/river/SOURCES.md`, “What informed the
design” lists 19 after excluding the supplied essay and two games named in the
prompt. `SURVEY.md` adds two bulb specifications, three bridge references,
NOAA solar equations and USGS flow records. This excludes map and LiDAR
datasets, assets, licenses and duplicate citations.

**Look closer** has six topics. In Sign, Light, Trees, River and Skyline, pick a thumbnail,
then drag the divider or use the arrow keys to compare frames. Enlarge keeps
the same controls. Sightline switches viewpoints because the camera moved.
Sources and journal links in these studies open in new tabs. Expand a topic
for related decisions. All 90 decisions, including camera and controls, are
still searchable in the journal.

In **Look closer**, select Sign or Bridge. The models load automatically. Drag to
rotate, pinch or use + and − to zoom, or use the arrow keys and Home with the
model focused. Use the sun and moon controls inside each model. Try **Show me
the bulbs** on the sign. Select **Bulbs**, **Bottle cap** or **Neon** for
comparisons, then **Full sign** to return to the model. Bridge opens on the full span. Select **Underneath**,
**Cable clamp** or **Railing** to inspect a detail alongside its sources and
journal decision. Bridge links open in new tabs. All four views also work as
stills without WebGL.

The inspector loads as you approach the section and shares one canvas. It builds from the same
pinned river revision as the report. The sign has its original lamp circuits.
The bridge keeps its two decks, towers, suspension and lighting, omitting the island street and paving.
Both use studio lighting. Open a decision in the journal to visit the full
historical scene in 3D with its original lighting. The report serves its typefaces locally
alongside their licenses.

Each bridge cable marks a decision. The cables turn blue through the selected
decision and a red marker shows its position. Hover to preview the original
problem and click to open it. On touchscreens, drag to preview and release to open.
With the bridge focused, use the arrow keys, Home or End. The scale runs
from 11 PM to 7 AM Minneapolis time. Within each hour the cables are evenly
spaced, including entries that share a timestamp. Filter by hour in search.
Find a decision searches the original answers, titles, chapters and SHAs.
Each decision has a direct link such as `/report/#frames`. The problem
and solution or finding appear beside the screenshots on desktop and above
them on phones. Expand **What Astra tried** for separate trial notes or
**Other decisions from this commit** for related entries. Open a screenshot
to inspect it and use the arrows to compare images. **Back to the bridge**
returns to the selected cable.

In the viewer’s commit list, **See why Astra did this** opens the first
matching decision in a new tab with links to any others. Revisions without
a recorded decision offer **Browse the journal** instead.
Uncommitted experiments remain in the decision index. A decision's 3D link
opens the matching viewer revision in history mode, including at the endpoints.

The report, stills and viewer history are pinned to `5bc9c07` in `viewer/snapshot.mjs`. If updating the source,
review the extracted fields and image inventory in `viewer/report.mjs` before
changing the revision.

## Reviewing the run

**Before** shows the first commit and **After** shows the latest. Open **Settings**
and enable **Show full commit history** to add a floating commit picker on the left.
Both comparison buttons stay visible. Neither is selected for an intermediate
commit. Click the picker’s message to expand the list or
press **C** to open it directly. Turning history off returns to the last
endpoint you selected. Search by message or hash. Open the
ellipsis for the full body or click the short hash to copy it. Commits appear
newest first in the list. The **Final** badge marks the last revision in both
the list and the picker. Choose a viewpoint under **Settings → POV**.
Commits tagged `docs:` or `docs(scope):` are omitted. The current URL links back to the selected commit.

| Action | Shortcut |
| --- | --- |
| Before or After, or step one commit in history mode | ← / → |
| Baseline or latest | Home / End |
| Viewer settings | V |
| Bridge, River, Underneath | 1 / 2 / 3 |
| Day or night | N |
| Look, zoom, move | Drag, wheel, WASD |
| Rise or descend vertically | E / Q |
| Slow down for detail work | Hold Shift |
| Close an open panel | Esc |

The viewer opens directly in the interactive 3D world. Your position, direction,
zoom and lighting carry across commits. The current scene remains visible
until the next one has rendered. Choosing a preset resets your position.
All commits use the updated framing, including the first two scenes.

Drag to aim and hold W to fly where you look. Aim up to climb or down
to descend. S reverses course, A and D strafe, and releasing the keys
stops the camera. Hold Shift for a closer look. Every revision uses the same
touch controls. Drag with one finger to look around, pinch to zoom around
the midpoint of your fingers, or slide two fingers together to travel.
Touch panning slows as you zoom in, down to a 5° vertical field of view.
Fly upriver to the rail bridge or downriver to Third Avenue. The camera
stops just short of each crossing and stays above the riverbanks. Smaller objects such as trees and cables can still clip.
Press 1, 2 or 3 to return to a preset.

The local viewer builds scenes on demand in `.overnight-viewer/` and
reuses identical builds across commits.

## Vibe Check

Run `npm run viewer:export` to regenerate the snapshot. The final overnight run spans
`d215a50` through `5bc9c07` on `river/astra-evening`. The exporter builds a self-contained static site in `dist/public/astra-overnighter/`.
The export contains live scenes, shared textures, a commit manifest and the
report at `/astra-overnighter/report/`. It excludes the private reference library,
raw journal, author fields, and co-author and model trailers. Review the
commit messages before publishing. Broken revisions stay in the list and are
marked unavailable. The terminal shows their diagnostics.

At widths up to 900 CSS pixels, the report uses smaller day and night images.
The static export also generates smaller WebP textures with Sharp. The viewer
shows a still while the first scene loads. The static page includes the history
manifest so it can request the selected scene without a separate lookup.
Mobile scenes request their WebP textures while the scene code downloads.

After the first scene paints, the viewer preloads the opposite endpoint unless
data saving or full history is enabled. At widths up to 900 CSS pixels or with
a coarse primary pointer, the hidden scene waits for a quiet interval and
yields between build stages. A drag delays the next stage. An early switch
prioritizes the requested scene and keeps the previous one pannable until the
new frame is ready. Individual WebGL operations can still stall input.
Both scenes stay available for subsequent switches. Larger screens with
a fine pointer continue to build the second scene immediately.

During mobile camera movement, the viewer simplifies rail curves but keeps
the same leaves so the tree beside the bridge stays consistent.
Small turns can reuse the previous frame's reflection
while the water continues to move. Full detail returns after 120 ms at rest,
including when reduced motion is enabled. The drawing resolution stays the same.

The local development server keeps the original inline textures, so use the
static export to measure network performance.

For hosting, copy only that generated directory into Vibe Check as a sibling of
`public/psychosis-report/`. Keep the other public sites intact. The following
local staging commands assume the two worktrees are siblings.

```sh
npm run viewer:export
mkdir -p ../vibe-check/public/astra-overnighter
cp -R dist/public/astra-overnighter/. ../vibe-check/public/astra-overnighter/
```

Preview and publish from Vibe Check using its README. The public route is
`/astra-overnighter/`. The hosted site needs no Node process or Git access.
New commits reach it when you regenerate, stage and publish the export.
Reload the hosted page to pick up a new snapshot.

## Verification

With desktop Chrome installed, run `npm run viewer:test` for Git, HTTP, navigation, error recovery
and camera checks. With a local Vibe Check preview running, use
`node viewer/check-export.mjs http://127.0.0.1:8787/astra-overnighter/`
to visit each exported commit and verify that its 3D scene loads.
Use the port printed by Wrangler.
