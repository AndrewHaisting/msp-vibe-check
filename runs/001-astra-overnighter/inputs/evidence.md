# Astra’s summer evening on the Mississippi

This is a reconstruction of the scene at `astra-overnighter`. The tag peels to
`5bc9c07`, also the head of the original `river/astra-evening` worktree. The
study started from `d215a50`. Paths into that revision below are relative to
`concepts/river/` unless marked otherwise. All local checks were read-only.

**70 decisions, 33 studies, 181 selected images.** For the physical sign,
start with `sign`, `lamp-grid` and `diamond-fit`. For a regression, follow
`stair-light` → `shore-flow` → `amber-return`. For the final lighting tradeoff,
compare `bay-contrast`, `moving-return` and `steel-night-control`.

- [Decisions and attempts](../decisions.json) link the original commits.
  Some hashes document or verify the work. Several decisions share a commit.
- [Research](../research.json) distinguishes external facts from measurements,
  approximations and artistic choices. [Sources](../sources.json) preserves
  the public links from the historical record. Access today was not tested.
- [Entry and image index](#entry-and-image-index) accounts for the original
  90 entries. [Viewer-only exclusions](#viewer-only-exclusions) accounts for
  the rest of the commit range.

## Which instructions applied

[The conversion assignment](prompt.md) was the sole addition in `c709b78`.
That is the v1 prompt commit and the only meaning of `launch`. It lies outside
the historical range. [Project](project.md), [agent](agent-instructions.md)
and [journal](journal-instructions.md) instructions are exact copies of
`runs/PROJECT.md`, `AGENTS.md` and `journal/README.md` at that commit.
They describe the conversion environment. Astra worked before this workflow
existed. No live journal interval, conversion token count or modern viewer
acceptance test is attributed to Astra.

[Astra’s public assignment](original-prompt.md) is byte-identical to
`522f29e:viewer/web/report/OVERNIGHT_PROMPT.md`, Git blob
`a9c05fbc38faf780d95047fcff5025501b5358b5`. This preserves the trailing
space on line 54, the skipped step number and the historical relative links.
The three location photos are private. The reference shelf was never a
directory in this archive.

The surviving untracked `OVERNIGHT-v2.md` is an **edited working copy**.
The full comparison against the public file gave these differences.

| Public lines | Working copy |
| --- | --- |
| 60 | Drops the requirement to preserve navigation experiments. |
| 70 | Tests controls where the public copy says menus. |
| 72–73 | Changes the readiness criterion to readiness before cutoff. Adds the instruction to iterate through six million uncached input plus output tokens from goal creation, refresh the handoff and leave the source checkout untouched. |
| 88 | Omits the menus-off qualifier on the supplied baselines. |

The [14 dated messages](follow-ups.json) include the initial request as
`astra-brief` so historical links never point at the conversion prompt.
The launch path is shortened. Automatic process reports and environment
messages are omitted. The request to open the brief was followed by an
explicit report of no manual edits. The later budget and menu instructions
explain why the local brief differs. The rollout also retains the first
brief read at 04:59:22.656 UTC. After decoding escaped line breaks, all
227 lines through the final period match the public assignment, including
the numbering gap and the trailing space. The original line-count command
reported 226 newlines, consistent with the public file ending without one.

## Time and accounting

The matching Codex rollout opened on the source checkout at `d215a50` on
December 15 UTC. Its worktree command and successful branch switch at
05:00:12 UTC identify the supplied `64ff` checkout. The subsequent files,
builds and 104 commits agree. The other rollout starting in the same second
handled approval reviews. It was excluded.

The scene task ran **04:59:16.382–13:01:06.103 UTC**, December 15, 2026,
or 22:59 on December 14 to 07:01 on December 15 in Minneapolis. These are
the task start and completion events. All 24 turn contexts within the task
report `gpt-6.3-astra` and `persistent`. The earlier general product question
and subsequent publication and inventory turns fall outside the task.
The window includes viewer work, waits and the closing response.

The final `token_usage_record.turn_token_usage` equals the sum of 2,074
distinct response records. Subtracting the previous turn’s thread reading
from the final `thread_token_usage` gives the same numbers.

| Counter | Task total |
| --- | ---: |
| Input including cached | 328,800,612 |
| Cached input | 323,250,430 |
| Uncached input | 5,550,182 |
| Output including 146,700 reasoning tokens | 757,281 |
| Uncached input plus output | 6,307,463 |

There was no numeric limit in the opening request. The optional launch
budget is absent. The first budget message arrived at 05:09:12 UTC.
Astra created the five-million goal at 05:09:16 UTC. The user required
continued iteration at 06:36 and raised the total to six million at 08:19.
The goal completion result at 13:00:54 UTC was **5,999,470**.
The rollout’s separate `token_count` events reproduce the goal exactly.
Using input minus cached input plus output, the display total immediately
after goal creation was 158,416 at 05:09:16.645. The last one before the
completion call was 6,157,886 at 13:00:49.653. Subtraction gives 5,999,470.

The v1 response records count 136,374 before goal creation, 6,170,312
between those same boundaries and 777 for the completion call and reply.
These add to 6,307,463. The two counter families differ by 170,842 in the
common window. The rollout does not explain their different treatment of
usage. The archive preserves the measured v1 values without rescaling.

Decision times follow the original `journal/index.html` minute stamps
(CST, UTC−06). Astra itself reconstructed entries 01–21 through 00:50.
Later timestamps can precede the commit that bundled several changes.
Grouped entries use the last included minute. Study times use the associated
entry as a proxy for when the finding was in use, not a source access date.
The additional survey record and two benchmark entries use the committer
times of `6bbcf1b`, `388e5c5` and `eeecbc4`. All entries are reconstructed.
Work overlapped across builds, research, tests and interface edits. No
reliable per-entry start or token boundaries survive. Usage remains null
at that level.

## What survives locally

The ignored root `.study/` occupies about 8.1 GB including the environment.
A recursive inventory excluding its virtual environment found 9,317 files,
including 6,590 PNGs, 1,364 JPEGs, 507 JSON files, 475 logs and 193 LAZ
files. This was a file inventory with targeted checks of data, code, logs
and trial images. Only the 213 published journal frames received a complete
visual contact-sheet review. The private notes and session were used for
corroboration. No raw log, executable, external study image, video, personal
path or survey dataset is bundled here.

| Local evidence under `.study/` | Cross-check |
| --- | --- |
| `research/` | Nomination pages, restoration and supplier sheets, steel and cable details, two map extracts, survey scripts, sky variants and leaf maps. Trailer contact sheets and sampled frames support the time locators. Decoder warnings limit claims about uninterrupted playback. |
| `research/{survey,wide,treeline}.npy` | Array shapes 1,992,684 × 4, 3,184,266 × 4 and 1,460,648 × 8 agree with SURVEY.md. Tile selections overlap. Counts cannot be added to claim distinct returns. |
| `surveycheck/`, `grovecheck/` | Saved rebuilds of island.json, roofs.json and grove.json match all three committed files byte for byte. No new survey download or generation. |
| `light3`, `denser`, `school2`, `island2`, `obelisk2`, `mirror1` | Intermediate sightlines, material and movement checks. The early timing harness differs from the published benchmark. |
| `pan1` through `pan5`, `marker`, `globes` | Frozen and live pans, near-plane sweeps, glass openings, isolated lamps and multisampling. The Underneath stair patch fell from 18.2074 to 5.9946 RMS with four samples. More blur alone gave 18.5816. |
| `flow1` through `flow8`, `shear`, `winded` | Wave filtering and shoreline variations. The first wave packets preceded the flicker test. Their eventual implementation also shares wind with the canopy. |
| `research/skies`, `skyfallback`, `augmotion`, `shadowtest` | Encoding variants and decode fallback, solar angles and shadow motion. |
| `dotgrid`, `mounted`, `fixture`, `stock1–3`, `faceBake`, `shadowPairs` | Row spacing, collisions, globe shape, finish and shadow alternatives. See SURVEY.md for the disagreement between the two photo fits and the recorded diamond height. |
| `leafEdgesMotion`, `orderedTipsMotion`, `brushTrial`, `walkVisibility` | All four edge filters raised the River score. Whole-frame diffusion reduced it at a cost to fine lettering. The bent spray trial added 3,875,072 triangles in the near view. |
| `wetDebug`, `wetsun`, `breadth/air`, `settled/small` | Separate light contributions and two 56-interval traces. Recomputed the minimum correlation and median X velocity from tracked.csv. These are simulated displacements. |
| `lossTest`, `recovery.log`, `verifiedLast/recovery.log` | Interrupted launch, two restorations per frozen view and two live River resumptions. Desktop WebGL loss was injected. |
| `webTest`, `webTwo`, `webLive`, `webThree`, `castInstalled` | Directed return, moving wave strengths and footprint tests. The first byte comparison failed. Astra’s later pixel comparison reported up to four pixels per image differing by one level. |

### Images and camera conditions

The untracked root `references/river/` has three location photographs and
six supplied baseline PNGs. The ignored `checks/results/capture/` holds
18 PNGs plus poses.json with 12 updated poses at 1920 × 1080. Counts below
compare decoded RGB pixels against the supplied originals. Each nonzero
difference was at most one channel level.

| Original view | First walk in .study/baseline | Later capture check | Published before WebP |
| --- | ---: | ---: | ---: |
| Close afternoon | 19 | 14 | 0 |
| Close night | 7 | 8 | 0 |
| River afternoon | 10 | 9 | 0 |
| River night | 2 | 3 | 0 |
| Underneath afternoon | 10 | 12 | 0 |
| Underneath night | 2 | 8 | 0 |

This resolves an early claim of exact first captures. The correction in
`9b429c1` agrees with the files. All 12 updated capture PNGs match the
corresponding final comparison WebPs in RGB. The matched Close view looks
through the higher rail and clips the cap. Reframed views are separate.
The smaller working images in the journal include crops and off-axis views.
They are evidence of particular trials, not a pixel-matched final gallery.

### Motion, failures and repeatability

The 278 local flicker.json files contain 346 frozen pans, 149 live pans,
three still controls, three flash controls and two steady animated passes.
These are reports across variations, not independent samples of one build.
The historical `checks/README.md` defines the detector. Standard scans
rotate by pointer increments of 0.64 and 0.16 px over 27 draws with 1/60 s
simulation steps. A high score can also mean real motion. Readback stalls
make these passes unsuitable for timing.

Final night patch checks below report peak 32 × 32 brightness excursion
RMS in frozen and live rotation at 1920 × 1080, reframed, Chrome 159.
The third coordinate identifies the frame chosen for the strip. The peak
can occur on a different frame.

| Subject | Patch x, y, frame | Frozen | Live | Evidence |
| --- | --- | ---: | ---: | --- |
| Pinnacle | 848, 336, 18 | 3.9519 | 3.9519 | verifiedLast/tower.log |
| Grove Street Flats | 240, 656, 11 | 2.5574 | 2.8015 | verifiedLast/flats.log |
| River path lamp | 1008, 752, 11 | 1.1647 | 1.0642 | verifiedLast/lamp.log |
| Underneath stair lamp | 816, 656, 3 | 1.6903 | 1.2184 | verifiedLast/stairs.log |
| Streetlamp through leaves | 976, 496, 17 | 2.3062 | 2.0842 | pr-verified/branches.json |
| Deck opening | 1392, 176, 20 | 3.7954 | 3.7955 | pr-verified/slot.json |

The overnight `verifiedLast/branches.log` ends with a closed browser
after the frozen result. The last two rows rely on separate follow-up
files dated 08:34 CST, after handoff. These later checks
have no costs assigned to the run. The live Underneath afternoon score
also varies from 1.599 in castInstalled to 1.5838 in verifiedLast/pan.
The original control check exposed a separate issue with comparing frozen
pixels when the mirror had last updated up to 190 ms earlier. The final
commit changed the hidden-control test setup only.

### Performance across retained builds

The ignored standalone HTML matches the updated SHA-256 in
`checks/measurements.csv` at `eeecbc4`. Its digest starts with
`bc5b322a6cff`. Each local bench1–bench12 set contains 36 timestamp
series. Recalculating FPS from elapsed intervals and the largest adjacent
gap agreed with the rounded summaries for all 432 samples. The table
below selects the seven committed reports by digest. Other local builds
remain exploratory checks.

| Report | Local set | Updated bytes | Lowest mean FPS | Worst gap (ms) | Where |
| --- | --- | ---: | ---: | ---: | --- |
| 388e5c5 | bench2 | 7,411,806 | 59.95 | 36.8 | Matched Underneath afternoon idle |
| 8001a2b | bench7 | 7,414,897 | 59.89 | 28.3 | Matched Close afternoon moving |
| 9f88b62 | bench8 | 7,539,605 | 59.92 | 27.9 | Reframed Close night idle |
| 51b05a6 | bench9 | 7,570,611 | 59.96 | 29.2 | Matched Close afternoon idle |
| aec434c | bench10 | 7,572,492 | 59.93 | 30.0 | Matched Close night moving |
| 52f159b | bench11 | 7,573,371 | 59.94 | 27.6 | Reframed Close afternoon idle |
| eeecbc4 | bench12 | 7,574,673 | 59.92 | 30.2 | Matched River night idle |

The final 36 rates are in `final-benchmark`. Headless Chrome 159.0.8154.59
ran on Apple M1 Max via Metal, 1920 × 1080 actual buffer, scale 1, controls
visible and motion enabled. Each light and view warmed for two seconds.
Four seconds idle preceded two seconds holding A and two holding D.
The baseline opened on Close, the two updated runs on River. First local
draw took 723, 1,379 and 1,354 ms respectively. Startup includes that
difference in scene coverage. Cache state is uncertain.

No updated interval exceeded 1/30 s in the final report. The worst p95
was 24.0 ms. Draw submission cannot prove zero missed refreshes. There is
no physical phone, Safari or presentation trace here. Fine wires and
reflected lamps still shimmer, deep sprays look flat at high zoom, distant
interiors are simple and some covered water remains smooth. See HANDOFF.md
for the original scope of the claims.

## Entry and image index

Each row points back to one article in the legacy journal. The time is
Minneapolis local time, rolling past midnight after row 11. The last column
gives selected images over available images. Open a letter for the archived
file in original figure order. Every selected WebP is an unchanged copy.
All 213 filenames were unique and present, decoded successfully and had
no EXIF or XMP payload. The original publication also records the count
in the local verifiedLast/journal.log.

Of 90 entries, 78 inform scene decisions, entry 02 is a motion study and 11
entries are viewer-only. The cadence and drawing-buffer entries preserve
only the rendering work. Omitted pictures show framing, interface work or
redundant variations. The survey record and two benchmark decisions draw
on files outside the original article sequence.

| No. | Time | Original anchor | Archive ID or disposition | Frames |
| ---: | --- | --- | --- | --- |
| 01 | 23:01 | `baseline` | baseline | 2/2 [A](../frames/first-walk.webp) [B](../frames/first-bays.webp) |
| 02 | 23:04 | `motion` | motion-reference (study) | 0/0  |
| 03 | 23:12 | `sign` | sign | 4/4 [A](../frames/old-sign.webp) [B](../frames/new-sign.webp) [C](../frames/old-light.webp) [D](../frames/new-light.webp) |
| 04 | 23:18 | `framing` | idle-cadence | 0/2  |
| 05 | 23:22 | `sky` | sky | 2/2 [A](../frames/pale.webp) [B](../frames/cloud-break.webp) |
| 06 | 23:24 | `edge` | edge | 2/2 [A](../frames/rim.webp) [B](../frames/slope.webp) |
| 07 | 23:36 | `crowns` | crowns | 2/2 [A](../frames/park.webp) [B](../frames/wooded.webp) |
| 08 | 23:39 | `reach` | reach | 2/2 [A](../frames/empty.webp) [B](../frames/arches.webp) |
| 09 | 23:49 | `stands` | stands | 0/0  |
| 10 | 23:49 | `roofline` | roofline | 2/2 [A](../frames/flat-roof.webp) [B](../frames/new-roof.webp) |
| 11 | 23:49 | `space` | Viewer only | 0/2  |
| 12 | 00:00 | `handrail` | handrail | 2/4 [A](../frames/smooth-rail.webp) [B](../frames/worn-rail.webp) |
| 13 | 00:05 | `frames` | frames | 2/2 [A](../frames/bars.webp) [B](../frames/frames.webp) |
| 14 | 00:08 | `bounce` | bounce | 4/4 [A](../frames/green-fill.webp) [B](../frames/lower-fill.webp) [C](../frames/spill.webp) [D](../frames/lenses.webp) |
| 15 | 00:17 | `island-arches` | island-arches | 4/4 [A](../frames/closed.webp) [B](../frames/opened.webp) [C](../frames/clean-stone.webp) [D](../frames/rock-foot.webp) |
| 16 | 00:22 | `crowning` | crowning | 4/4 [A](../frames/dull-tower.webp) [B](../frames/lit-tower.webp) [C](../frames/hood.webp) [D](../frames/archlight.webp) |
| 17 | 00:28 | `suspension` | suspension | 2/4 [A](../frames/joint.webp) [B](../frames/light-chain.webp) |
| 18 | 00:36 | `beyond` | beyond | 2/2 [A](../frames/road-break.webp) [B](../frames/road.webp) |
| 19 | 00:42 | `footlights` | footlights | 2/2 [A](../frames/dark-path.webp) [B](../frames/light-path.webp) |
| 20 | 00:43 | `fascia` | fascia | 2/2 [A](../frames/pale-box.webp) [B](../frames/blue-box.webp) |
| 21 | 00:50 | `mirror` | mirror | 2/2 [A](../frames/short-reflection.webp) [B](../frames/long-reflection.webp) |
| 22 | 00:55 | `packets` | shore-flow | 2/2 [A](../frames/soft-water.webp) [B](../frames/sharp-water.webp) |
| 23 | 01:09 | `measure` | measure | 4/4 [A](../frames/control.webp) [B](../frames/unstable.webp) [C](../frames/night-heat.webp) [D](../frames/live-water.webp) |
| 24 | 01:15 | `window-depth` | window-depth | 4/4 [A](../frames/depth-before.webp) [B](../frames/depth-after.webp) [C](../frames/railing-clip.webp) [D](../frames/railing-safe.webp) |
| 25 | 01:22 | `stair-light` | stair-light | 4/4 [A](../frames/amber-channel.webp) [B](../frames/amber-stair.webp) [C](../frames/amber-before.webp) [D](../frames/amber-resolve.webp) |
| 26 | 01:28 | `shore-flow` | shore-flow | 4/4 [A](../frames/too-even.webp) [B](../frames/pool-bands.webp) [C](../frames/night-slick.webp) [D](../frames/night-wave.webp) |
| 27 | 01:29 | `amber-return` | amber-return | 3/3 [A](../frames/gap-light.webp) [B](../frames/gap-frost.webp) [C](../frames/steps-amber.webp) |
| 28 | 01:46 | `sky-codec` | sky-codec | 2/2 [A](../frames/sky-blocks.webp) [B](../frames/sky-color.webp) |
| 29 | 01:51 | `sun-angle` | sun-angle | 4/4 [A](../frames/august-prior.webp) [B](../frames/august-under.webp) [C](../frames/august-before.webp) [D](../frames/august-close.webp) |
| 30 | 01:59 | `sun-speckle` | sun-speckle | 4/4 [A](../frames/sun-speckled.webp) [B](../frames/sun-filtered.webp) [C](../frames/sun-hot.webp) [D](../frames/sun-cool.webp) |
| 31 | 02:06 | `cap-motion` | cap-motion | 4/4 [A](../frames/shimmer-before.webp) [B](../frames/shimmer-covered.webp) [C](../frames/shimmer-map.webp) [D](../frames/shimmer-held.webp) |
| 32 | 02:13 | `cap-alignment` | cap-alignment | 4/4 [A](../frames/rim-first.webp) [B](../frames/rim-corrected.webp) [C](../frames/rim-unlit.webp) [D](../frames/rim-lit.webp) |
| 33 | 02:16 | `canvas-width` | drawing-buffer | 0/2  |
| 34 | 02:22 | `thumb-targets` | Viewer only | 0/2  |
| 35 | 02:31 | `pinch` | Viewer only | 0/2  |
| 36 | 02:41 | `portrait` | Viewer only | 0/4  |
| 37 | 02:43 | `turn-zoom` | Viewer only | 0/2  |
| 38 | 02:45 | `first-touch` | Viewer only | 0/0  |
| 39 | 02:49 | `equality` | baseline-alignment | 0/0  |
| 40 | 02:59 | `inspect` | Viewer only | 0/2  |
| 41 | 03:22 | `monogram` | monogram | 2/2 [A](../frames/roundel-old.webp) [B](../frames/roundel-now.webp) |
| 42 | 03:29 | `socket-rows` | socket-rows | 4/4 [A](../frames/grid-start.webp) [B](../frames/grid-break.webp) [C](../frames/row-start.webp) [D](../frames/row-fitted.webp) |
| 43 | 03:34 | `twin-contours` | twin-contours | 2/2 [A](../frames/single-diamond.webp) [B](../frames/double-diamond.webp) |
| 44 | 03:42 | `lit-enamel` | lit-enamel | 2/2 [A](../frames/drifting-spill.webp) [B](../frames/surface-spill.webp) |
| 45 | 03:45 | `tube-diffusion` | tube-diffusion | 4/4 [A](../frames/boxy-halo.webp) [B](../frames/diffuse-halo.webp) [C](../frames/heavy-halo.webp) [D](../frames/tight-halo.webp) |
| 46 | 03:49 | `lamp-angle` | lamp-angle | 4/4 [A](../frames/through-iron.webp) [B](../frames/aimed-light.webp) [C](../frames/low-road.webp) [D](../frames/lit-road.webp) |
| 47 | 03:51 | `clear-posts` | twin-contours | 2/2 [A](../frames/socket-clash.webp) [B](../frames/socket-room.webp) |
| 48 | 04:02 | `deck-light` | deck-light | 4/4 [A](../frames/deck-spark.webp) [B](../frames/deck-filtered.webp) [C](../frames/leaf-spark.webp) [D](../frames/leaf-filtered.webp) |
| 49 | 04:05 | `anchored-glare` | anchored-glare | 4/4 [A](../frames/hood-clip.webp) [B](../frames/hood-clear.webp) [C](../frames/hood-dim.webp) [D](../frames/hood-wide.webp) |
| 50 | 04:14 | `frosted-bulbs` | frosted-bulbs | 2/2 [A](../frames/faceted-bulbs.webp) [B](../frames/short-globes.webp) |
| 51 | 04:17 | `socket-sun` | socket-sun | 2/2 [A](../frames/sun-at-night.webp) [B](../frames/light-at-night.webp) |
| 52 | 04:22 | `uneven-output` | uneven-output | 2/4 [A](../frames/many-dim.webp) [B](../frames/few-dim.webp) |
| 53 | 04:26 | `panel-pitch` | panel-pitch | 2/2 [A](../frames/joint-mismatch.webp) [B](../frames/joint-through.webp) |
| 54 | 04:33 | `casting-tubes` | tube-shadows | 2/2 [A](../frames/tubes-no-shadow.webp) [B](../frames/tube-bracket-cast.webp) |
| 55 | 04:38 | `sheet-wear` | sheet-wear | 4/4 [A](../frames/glaze-test.webp) [B](../frames/glaze-retained.webp) [C](../frames/rain-tail.webp) [D](../frames/rain-stops.webp) |
| 56 | 04:49 | `distant-tubes` | tube-shadows | 4/4 [A](../frames/missing-monogram.webp) [B](../frames/monogram-shadow.webp) [C](../frames/metal-bridge-wide.webp) [D](../frames/metal-bridge-result.webp) |
| 57 | 05:03 | `crown-sightlines` | surveyed-crowns | 2/2 [A](../frames/grove-profile.webp) [B](../frames/grove-sightline.webp) |
| 58 | 05:07 | `branch-competition` | surveyed-crowns | 4/4 [A](../frames/grove-regular.webp) [B](../frames/grove-compete.webp) [C](../frames/grove-channel-old.webp) [D](../frames/grove-channel-fit.webp) |
| 59 | 05:09 | `lower-tube-clearance` | lower-tube-clearance | 2/2 [A](../frames/canopy-over-tube.webp) [B](../frames/canopy-clear-tube.webp) |
| 60 | 05:11 | `leaf-edges` | leaf-edges | 2/2 [A](../frames/grove-overbright.webp) [B](../frames/grove-slope.webp) |
| 61 | 05:20 | `branch-storage` | branch-storage | 0/0  |
| 62 | 05:21 | `canopy-elbows` | canopy-elbows | 2/2 [A](../frames/crooked-limb.webp) [B](../frames/smooth-limb.webp) |
| 63 | 05:24 | `dry-shoots` | dry-shoots | 2/2 [A](../frames/canopy-fan-tips.webp) [B](../frames/canopy-staggered.webp) |
| 64 | 05:28 | `daytime-diffusion` | daytime-diffusion | 2/2 [A](../frames/diffusion-heavy.webp) [B](../frames/diffusion-fine.webp) |
| 65 | 05:38 | `chapter-visibility` | Viewer only | 0/2  |
| 66 | 05:41 | `comparison-rotate` | Viewer only | 0/2  |
| 67 | 05:43 | `frame-detail` | Viewer only | 0/2  |
| 68 | 05:45 | `folded-sprays` | folded-sprays | 2/2 [A](../frames/fans-before.webp) [B](../frames/fans-bent.webp) |
| 69 | 05:49 | `separate-leaves` | separate-leaves | 2/2 [A](../frames/blades-large.webp) [B](../frames/blades-regular.webp) |
| 70 | 05:55 | `sightline-detail` | sightline-detail | 2/2 [A](../frames/sprig-distance.webp) [B](../frames/sprig-coverage.webp) |
| 71 | 06:04 | `leaf-pivots` | leaf-pivots | 0/0  |
| 72 | 06:08 | `sprig-depth` | sprig-depth | 4/4 [A](../frames/leaf-layer-map.webp) [B](../frames/leaf-layer-after.webp) [C](../frames/walk-branch-before.webp) [D](../frames/walk-branch-finish.webp) |
| 73 | 06:12 | `river-dark-strip` | river-dark-strip | 2/2 [A](../frames/water-split-rays.webp) [B](../frames/water-split-tint.webp) |
| 74 | 06:15 | `sun-angle-river` | river-dark-strip | 2/2 [A](../frames/sediment-height-off.webp) [B](../frames/sediment-height-both.webp) |
| 75 | 06:19 | `river-small-flecks` | river-small-flecks | 2/2 [A](../frames/bend-dense.webp) [B](../frames/bend-sparse.webp) |
| 76 | 06:22 | `drifting-groups` | drifting-groups | 2/2 [A](../frames/drift-dense.webp) [B](../frames/drift-small.webp) |
| 77 | 06:25 | `frozen-flow` | drifting-groups | 0/0  |
| 78 | 06:27 | `day-lobe` | day-lobe | 2/2 [A](../frames/tower-reflect-wide.webp) [B](../frames/tower-reflect-narrow.webp) |
| 79 | 06:29 | `flow-fit` | current-continuity | 2/2 [A](../frames/water-track-a.webp) [B](../frames/water-track-b.webp) |
| 80 | 06:31 | `river-composite` | current-continuity | 2/2 [A](../frames/water-before-last.webp) [B](../frames/water-after-last.webp) |
| 81 | 06:34 | `interrupted-view` | restore-passes | 0/0  |
| 82 | 06:35 | `recovery-layers` | restore-passes | 2/2 [A](../frames/reset-redraw.webp) [B](../frames/reset-recovered.webp) |
| 83 | 06:38 | `recovery-sign` | restore-passes | 2/2 [A](../frames/reset-sign-flat.webp) [B](../frames/reset-sign-depth.webp) |
| 84 | 06:43 | `recovery-samples` | recovery-samples | 0/0  |
| 85 | 06:45 | `hidden-focus` | Viewer only | 0/2  |
| 86 | 06:46 | `bay-contrast` | bay-contrast | 2/2 [A](../frames/deck-original-contrast.webp) [B](../frames/deck-reduce-ambient.webp) |
| 87 | 06:49 | `directed-steel` | bay-contrast | 2/2 [A](../frames/deck-overfill.webp) [B](../frames/deck-partial-fill.webp) |
| 88 | 06:50 | `wind-on-steel` | moving-return | 2/2 [A](../frames/deck-before-light.webp) [B](../frames/deck-ripple-hard.webp) |
| 89 | 06:52 | `wave-footprint` | moving-return | 2/2 [A](../frames/deck-early-light.webp) [B](../frames/deck-later-light.webp) |
| 90 | 06:53 | `steel-night-control` | steel-night-control | 2/2 [A](../frames/deck-off-axis.webp) [B](../frames/deck-final-on-axis.webp) |

## Commit accounting

The decision union contains **82 distinct hashes** including implementation,
scene-specific checks, provenance and records. The **22 exclusions** below
are disjoint. Together they equal all 104 commits from
`git rev-list d215a50..astra-overnighter`. No baseline or conversion commit
is counted. A hash on a rejected trial can point to its illustrated record
alone. A shared hash does not imply that every variation shipped.

Classification follows the purpose of the diff. In main.js, `9983144`
removed the idle gate, `214e790` introduced the film pass, `3a9553d` waited
for terrain, `2222096` advanced the structure with elapsed time,
`6d4c608` changed depth precision, `518b3be` changed drawing-buffer scaling,
`719b565` passed the renderer to the landmark and `fbb171a` restored lost
targets. The surveyed walk and cable commits retain their physical scene
work. Their navigation and preset changes are omitted.

The capture commit `9b429c1` corrected the baseline evidence. The two
journal reorganizations rewrote the scene findings. The credits and
benchmark commits preserve asset provenance and visible-draw measurements.
Conversely, forwarding a matching pointer ID to the pan harness changed
input dispatch only. Settling both passes for a hidden-control assertion
changed neither the renderer nor the scene timing protocol.

## Viewer-only exclusions

| Original commit | Reason |
| --- | --- |
| `9ee681fa49340dbffbb2e9c87e421feaded5f79a` | River preset only |
| `ef1d5d8c522fc379c4b468ae6f058bf2498bd24e` | Extract camera presets |
| `8c703fc8f1dd17529cb0c514e4ca89f088261522` | Touch controls |
| `311a582382b2ccd6225e4cacf4f7570fc136c852` | Touch layout record |
| `0d89444602e9d7e315259f23e23ba8637075e948` | Gesture handling and matching test pointer events |
| `8b5e028882af29a2b6de72d60c2eea127b490d24` | Touch navigation tests |
| `d83b864aa379cc17a288a7551553246232ee0c49` | Remove portfolio menus |
| `c3b1371be489f7432d9709be0ae56a5e8b88a469` | Pinch comparison |
| `c11b2e44084cc55b495d9b26f06f16e4ccf4b844` | Phone camera framing |
| `c6afad4a0ae4024bfb12e1fbc0595527662f0b41` | Framing record |
| `91d72e42c9839e9b9aa54cb8f69759e6cd17f6dd` | Rotation and aim |
| `8f80a8a8fdf6f48a6b1149d56a7767c71d03ede1` | Rotation record |
| `1972dbcaf079fb1d860405e9a1004305c7827053` | Gesture hint |
| `3ed4fb3272cfaff44c9c6682df4d64fb5a362bdd` | Comparison interface |
| `3aba0d5cbc5bc7796b9a299aca2ef8e4710bdb66` | Comparison gestures and links |
| `851fec02ce760051558b874d9d69c2c1ba9a8d13` | Hint and comparison record |
| `41814420a61cc8d988159ea22c87f140cc024d62` | Journal chapter navigation |
| `aa4f62c916c993c421482d4836947ac9bca7724d` | Comparison rotation |
| `c0a9b38cdd23e20c631a56d1cab1d1624096225d` | Journal zoom |
| `dc037081205c5e25463d900a2cd4ca7064a46206` | Review interface record |
| `9ae9bb5ef927db7f812a4a5fbb9c062d97e7ecdf` | Keyboard focus and test focus handling |
| `5bc9c073dcd49e8a5df677b2382a4e7b9350cc07` | Hidden-control assertion setup |
