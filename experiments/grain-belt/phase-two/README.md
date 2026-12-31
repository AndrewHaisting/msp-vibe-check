# Phase 2A · First simplification study

The [Phase 2B plan](../PLAN.md#phase-2b--two-independent-compilers-both-signs) covers the interactive follow-up. The production level count remains open.

**Open question.** What is the smallest set of representations that keeps the approach convincing on desktop and phone while meeting the cost of showing many landmarks? The answer can vary by asset. Viewing distances are samples, not a requested number of LODs.

## First blind experiment

Use only the two frozen GLBs. No author notes, extra metadata, special handling by component, author repair or new author budgets. Start with a reference and one automatic alternative per sign. This tests a single technique. It cannot establish an optimal level count.

From this directory, install the pinned dependencies with npm ci. The worktree root and sibling toolchains directory also need their locked installs. Verify the SHA256SUMS in ../phase-one before running node compile.mjs, node capture.mjs and node blind.mjs. Keep out/ intact for this round. The private answer key and measurements must stay out of the review page.

Compare each sign to its own reference. Shuffle sign order per distance and randomize which side is the reference independently per pair. Keep the side fixed across day and night. Show neutral A/B labels, identical camera, rendering settings and native 704 × 408 center crops of the same 1600 × 900 frame. No model names, technique labels, cost figures or file sizes before judgment. Recognition of a previously seen sign is possible. The blind variable is the treatment.

Review trials 1–2 at 200 m, 3–4 at 50 m and 5–6 at 10 m. Record A, B, no visible difference or neither and any objection. Preserve choices before revealing results. Treat an indistinguishable pair as a lead for trying a cheaper alternative. When a difference matters, bracket the useful range with additional samples. Compare actual costs after judgment. A visual tie alone does not establish an acceptable cost.

## When to add another level

Test a continuous approach and retreat with the smallest viable set first. Add an intermediate representation only where the cheaper version visibly fails and the next richer one is still too costly to load or render, or where a transition remains distracting. Compare against improving the existing pair. Confirm that the extra level helps in motion enough to justify more bytes, build time, transitions and testing. Include oblique angles, a cold approach and phone review before settling the question.

Run future tests blind as well. Keep the author-assisted stage paused pending review.

[Study 01 results and decoding](RESULTS-01.md)
