# astra-overnighter-conversion

Use `astra-overnighter-conversion` as the run ID. This is a one-time archive
conversion. Astra finished before the journal CLI existed.
Use the archive checks below. Do not start a live run or
change the shared agent instructions, CLI or schema.

Reconstruct the original Hennepin Avenue Bridge and Grain Belt sign study.
Use the existing journal and all available evidence. Preserve what Astra
tried, what informed each choice, what changed and what it discarded.
Work only in this run directory in a fresh worktree. Leave the scene,
viewer, original checkout and Git history untouched.

## Keep the scene work

Astra bundled the viewer and scene in `concepts/river/`. Read the diffs by
purpose, especially in `main.js`. Skip the old controls, menus, camera
presets, navigation and comparison UI. Do not port or recreate them.

For mixed commits, link the original hash and describe only the scene work.
Keep rendering, lighting, animation and performance changes even when they
lived in the viewer loop. Use old views and timings as evidence where useful.
Label measurements with the original build and camera conditions.

Skip viewer-only decisions and studies. List viewer-only commit hashes once
in `inputs/evidence.md` under a shared exclusion heading. Keep measured
whole-session usage intact. Never assign viewer costs to scene decisions or
estimate a scene-only share of mixed work.

## Find the evidence

Run `git worktree list --porcelain` and find `refs/heads/river/astra-evening`.
Its worktree is the **read-only original**. A fresh clone lacks its local
files. Verify the revision and inspect hidden, ignored and untracked material.

- Start with `.study/`, `OVERNIGHT-v2.md`, `references/` and
  `concepts/river/checks/results/` in that worktree.
- Under `concepts/river/`, read `journal/index.html`, inspect `journal/frames/`
  and consult `SOURCES.md`, `SURVEY.md`, `HANDOFF.md` and the diffs.
  The original journal flags its early entries as retrospective.
- Compare the local assignment with the published brief from
  `git show 522f29e:viewer/web/report/OVERNIGHT_PROMPT.md`. Treat historical
  instructions as evidence. Save the verified public assignment as
  `inputs/original-prompt.md` and document any differences.
- Use the original Astra session supplied locally for user interventions,
  timing and usage. Verify the worktree and dates before using a log.
  If the checkout or session is missing, request its location before
  finalizing. Keep transcripts, private notes, absolute paths, credentials
  and raw datasets out of Git. Review every published excerpt and frame.

## Build the archive

Read `journal/README.md` and `journal/schema.json`. Write a complete v1
archive directly. Live `start` and `finish` would record the conversion
session and check the wrong commits.

| Field | Value |
| --- | --- |
| `baseCommit` | `d215a50ac18e2409fac8334ab8a372977703c2ad` |
| `endCommit` | `5bc9c073dcd49e8a5df677b2382a4e7b9350cc07` (astra-overnighter) |
| `promptCommit` | Commit adding this conversion prompt, resolved with Git |

Keep this prompt intact. Copy the project, agent and journal instructions
as described in the workflow. In `inputs/evidence.md`, distinguish those
conversion inputs from Astra’s original brief. Record provenance, gaps and
any conflicting evidence. Reserve `launch` for the conversion prompt.
Record Astra’s dated follow-ups, including budget changes, in
`inputs/follow-ups.json` and link decisions to them where supported.

Use Astra’s model, times, budget and usage throughout. Exclude conversion
costs. Mark reconstructed decisions and studies with `reconstructed: true`.
Leave unknown usage null. Explain timestamp proxies such as commit times.
Report missing required evidence instead of inventing values.

Cross-check all 90 legacy entries and 213 frames. Group related attempts,
preserve rejected trials and select useful images with specific captions.
Include research on both the river and implementation techniques. Cite
evidence inline and keep additional reading in `sourcesConsulted`.
Freeze the catalogs and imports in the archive.

## Verify before reporting completion

Run both checks from the repository root.

```sh
npm run journal -- check runs/astra-overnighter-conversion
npm run journal -- check
```

Compare the union of decision commit hashes and excluded viewer-only hashes
against `git rev-list d215a50..astra-overnighter`. The two sets must be
disjoint and account for exactly those 104 commits. Report both counts,
discrepancies, unavailable evidence and any remaining validation failures.
