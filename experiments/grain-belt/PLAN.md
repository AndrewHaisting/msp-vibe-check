# Grain Belt authoring experiment

Agents should spend their time creating an extraordinarily detailed Minneapolis. A shared build pipeline should make that city affordable to explore.

This experiment tests the [master library and asset compiler](../../ARCHITECTURE.md).

Choose a starting workflow for River’s next landmark. One attempt per tool gives us a lead. We may keep both workflows for different tasks. A0 is the unchanged historical reference at 3a76700. Only A1 (JavaScript and Three.js) and A2 (Blender and Python) receive assignments. No journal.

## Budget and continuity

Give each author 500,000 tokens across two independent caps. Spend up to 400,000 on the master and 100,000 reserved for possible later author-assisted repair. In each stage improve the weakest visible area until about 10% remains, then rebuild cleanly, inspect and write handoff notes. Keep the same agent and conversation for repair.

Count uncached input plus output, including tool results and images as metered. Count cache writes once as new input and exclude cache reads. If input includes both, subtract only reads. If cache writes are reported separately and excluded from input, add them once. Count reasoning only once within output. Record raw counters and take deltas. Exclude setup and the shared automatic pass. Record any cost of restoring earlier context separately and start the repair meter after restoration. The user opted to skip the preflight dry run. Persistent budget enforcement remains unverified.

## Phase 1 launch checklist

- [x] Prepare the [brief](BRIEF.md), [contract](ASSET-CONTRACT.md), [evaluation](EVALUATION.md), [A1](variants/A1.md) and [A2](variants/A2.md) instructions and [shared research index](../../research/grain-belt/README.md).
- [x] Installed Blender 5.3.1 via Homebrew. Verified [both toolchains](toolchains/README.md) with clean builds, byte-identical repeat exports and glTF validation.
- [x] Built the [single-page viewer](viewer/README.md). Verified both synthetic exports in Chrome, including camera switching, distance presets and automated day and night captures.
- [x] Prepared independent local repos in `~/Documents/repos/grain-belt-experiments/`. A1 uses `a1-three` (0acd84b) and A2 uses `a2-blender` (c8c92ad). Each has one root commit and no remote. Only the assignment README differs. All 47 research checksums passed per repo. Local reference media are ignored by Git. Keep both working directories intact.
- [x] Both isolated viewers passed Chrome checks with synthetic GLBs, including day/night switching and rejection of the other model URL. Independent histories do not enforce filesystem isolation.

At launch use GPT-6.3 Astra Persistent for both authors with a requested 400,000-token Phase 1 allowance each. Preserve each session for the later repair pass.

## Phase 1 handoff and mandatory pause

Launch A1 and A2 for master authoring only. At handoff verify both clean builds, validate and load the GLBs, freeze them with checksums and save the session references. Give the user the same-camera comparison on the Mac. Stop here until the user explicitly starts Phase 2.

## Phase 2 · Blind asset compilation

The [blind experiment protocol](phase-two/README.md) supersedes the initial proposal for three fixed copies and preset triangle ceilings. Start with the two frozen GLBs alone. Keep the number of levels open. Judge each test blind before revealing its cost or method. Author involvement remains paused.

Leave world streaming, environmental integration and city-scale performance to Experiment B.

## Phase 2B · Two independent compilers, both signs

Can an automated build make a landmark cheap enough to include at city scale while keeping it convincing? The [panel seam investigation](phase-two/RESULTS-01.md#panel-seam-check) gives us a regression case. Skip the standalone F1 assignment. Revisit authoring guidance only if a reproducible failure resists a shared fix.

1. **Two fresh infrastructure agents, 150k tokens each.** Claude and Codex independently follow the [same brief](phase-2b/BRIEF.md). Use both frozen GLBs without authoring sources, manual hints or sign-specific code. Produce a repeatable command and portable outputs for the unchanged renderer. Keep the masters and study 01 untouched.
2. **Start at 200 m.** Aim for fewer than 10,000 rendered triangles and 10 model draw calls per sign in the main view. These are exploratory targets. Record actual counts including instances and material groups, bytes, texture memory and frame time under matched conditions. Separate model draws from viewer overhead. Report the closest convincing result if the targets conflict.
3. **Work from projected size.** Record viewport, field of view and distance. Explore screen-space error, omission of small parts, batching and baking. Tiny luminous parts can matter collectively. Check panel continuity, silhouette and the night outline. Compare border locking and tighter tolerances where appropriate. Avoid prescribing an algorithm or a production LOD count.
4. **Blind browser review.** Compare the two compilers on each sign at 200, 50 and 10 m. Shuffle sign order within each distance and randomize A/B independently per trial. Keep assignments fixed during camera movement and day/night switching. Save votes and viewpoint notes before revealing results and costs. Both candidates can share a defect.
5. **Synthesis after feedback.** Give a fresh Codex agent 100k tokens to combine the strongest evidence from both approaches and the review. Compare the result blind against each original master at the same distances before freezing. These distances are probes. Defer the production level count.
6. **Freeze and transfer.** Freeze the pipeline and settings, then run unchanged on an existing, unrelated detailed GLB withheld during development. Record failures before tuning. Use that evidence to decide whether to improve the compiler or request something from authors.

## Later · U.S. Bank Stadium

If the inexpensive holdout justifies further investment, commission one stadium master. Pick the tool when scoping that assignment. Commission a second only if an unresolved tool choice would change what we do. Proposed coverage includes the exterior, roof silhouette and interior detail visible through glazing.
