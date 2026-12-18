# Minneapolis, one summer evening

Imagine you're playing a contemporary open-world game set in Minneapolis.
You were on your way somewhere else, but halfway across the Hennepin Avenue
Bridge you stop at the railing.

Across the water, the Grain Belt sign rises out of the trees. A gust reaches
the treetops on Nicollet Island. Down on the Mississippi, the last strip of
sunlight breaks up in the current. You stay there for a minute just to watch.

**Build the place that makes someone stop.**

## The ambition

What would this stretch of the Mississippi look like in a game like GTA VI
set in Minneapolis?

Render an ordinary Minnesota summer with extraordinary attention to detail.
Someone who knows this stretch of the river should recognize it even if they
cover the sign with their hand.

This is the opening scene of a website. The first frame should earn a
visitor's attention even if they never touch a control. Moving around should
make the illusion stronger. Fly under the bridge, stop halfway and look back.
What gives the illusion away first?

And it all has to run in a web browser, on a phone.

## The experience

You’re building a full-screen view of the Mississippi in Minneapolis.
Visitors start just above the water in afternoon light, looking toward the
Grain Belt sign with the Hennepin Avenue Bridge in view. They can fly around
the bridge and switch between day and night from the same position.

The scene defines its origin, axes, scale, opening view and flight limits.

- **Desktop** — Click to capture the mouse or drag to look. Use WASD to fly,
  Space to rise, Shift to descend and the wheel to zoom.
- **Touch** — Drag to look, pinch to zoom, use the stick or slide two fingers
  to move and use the arrows to rise or descend.

Work in `scene/`. Change `viewer/` only when the brief calls for it or
when needed to meet the frame requirement below. Run `npm run viewer`
in the run worktree and reload after edits. For a standalone file, rebuild
with `npm run scene` and open `scene/index.html`. On older snapshots with
`concepts/river/`, use the build instructions from that snapshot.

## Visual iteration process

Follow your run brief for the goal and budget. **For every substantial
change, complete this cycle before moving on.** Judge the result in the
running browser, even when the goal is performance.

1. Start a journal interval with `begin`. Capture the current view and
   measure the baseline. Choose a short camera move you can repeat.
2. Identify a specific problem. Where does the illusion break? When
   does the camera stutter? Describe what you expect to improve.
3. Research promising solutions. For questions about the real place,
   study photographs of the location.
4. Implement one change you can evaluate independently.
5. Render the affected views in the browser. Match the original camera,
   lighting and viewport. Repeat the same move.
6. Inspect the screenshots yourself. Watch the scene in motion, stop
   halfway and look sideways. What gives the effect away?
7. Compare before and after side by side and check against relevant
   references. Look for detail lost elsewhere in the frame.
8. Measure performance under the same conditions. Check frame times both
   at rest and in motion. Report the build, device and test conditions.
9. Keep, revise or discard the change. Repeat the comparison for revisions.
   Commit retained work or revert the trial before closing the interval
   with `end`. Record the evidence and reasoning, including rejected ideas.

Periodically step back and reassess the whole scene. Check the opening view,
fly up to the bridge and underneath it, and test both lighting modes and
fast movement. Use what you see and measure to choose the next improvement.

## Target requirements

On a first visit over a 5 Mbps connection with 100 ms latency, visitors
should see the river and be able to move within 5 seconds.

60 FPS with zero dropped frames on mobile and desktop, even while panning,
flying, switching lighting or loading new scenery.

## Testing mobile

Use the local Pixel over ADB if available and authorized for this session.
Otherwise, test mobile performance another way. Say what you used.

## Testing desktop

Run `npm run viewer` and check frame pacing during fast movement.

## Cleanup

For each completed experiment, preserve the full implementation in a Git
tag and open a draft PR containing only its journal.

### Tag the experiment

1. Commit the implementation and required assets. Preserve recorded commits
   so the journal's links keep working. Don't rebase, squash or amend them.
2. Run `npm run journal -- finish <id>` and then
   `npm run journal -- check runs/<id>`. Use the equivalent tooling checkout
   commands on older snapshots. Resolve failures before publishing. A rejected
   experiment can have a complete journal. Never tag an incomplete run.
3. Review the history and journal for private material. Commit the complete
   `runs/<id>/` folder, including inputs, frames and frozen catalogs. Tag this
   commit because `endCommit` predates the finished journal.
4. Run `git tag -a runs/<id> -m "Archive run <id>" HEAD` and
   `git push origin refs/tags/runs/<id>`. Verify the commit shown by
   `git ls-remote origin 'refs/tags/runs/<id>^{}'` matches the archive commit.
   On retry, reuse a matching tag. Never move or overwrite one.

### Open a journal-only draft PR

1. Fetch `origin/main`. Create a separate worktree on a new branch
   `journal/<id>` based on `origin/main`, even if the experiment started
   from another run. Stop if the run ID is already on main.
2. In that worktree, run
   `git restore --source=refs/tags/runs/<id> --staged --worktree -- runs/<id>/`.
   Validate the copied archive with `npm run journal -- check runs/<id>`
   using the tooling checkout if needed. Commit only that directory.
3. Check `git diff --name-status origin/main...HEAD`. Every change must be
   an addition under `runs/<id>/`. Verify `git diff --exit-code refs/tags/runs/<id> HEAD -- runs/<id>/`
   shows no differences. Keep the implementation and shared catalogs out of the PR.
4. Push `journal/<id>` and open a draft PR against `main`.
   Summarize results, measurements, rejected ideas and limitations.
   Include representative frames when available. On retry, reuse the existing
   branch and PR after verifying their contents.

Report the tag, archive commit and PR URL. If publication is blocked, report
what remains local and which step failed. Keep the experiment worktree intact.
