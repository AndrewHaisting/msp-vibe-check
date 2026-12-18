# Project brief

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

Check the opening view, fly up to the bridge and underneath it, and test
both lighting modes and fast movement. Say which build you tested. Follow
your brief for the goal and budget. Journal decisions, evidence and rejected
ideas as you go.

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

Archive every completed run, even if the experiment didn't work out.
Leave `main` alone. Andrew decides separately what to bring over.

1. Commit the final implementation and any assets it needs. Preserve the
   history referenced by the journal. Don't rebase, squash or amend recorded
   commits.
2. Run `npm run journal -- finish <id>`, then
   `npm run journal -- check runs/<id>`. If either fails, resolve the
   gaps or report the run as incomplete. Never tag an incomplete run.
3. Review and commit the complete `runs/<id>/` folder, including frames
   and frozen catalogs. Keep unrelated files out. Tag this commit because
   `endCommit` was recorded before the finished journal was written.
4. Create an annotated tag with `git tag -a runs/<id> -m "Archive run <id>" HEAD`.
   Verify `git rev-parse 'refs/tags/runs/<id>^{commit}'` matches `git rev-parse HEAD`.
   On retry, reuse a matching tag. Never move or overwrite a tag.
5. When authorized to publish, push only this tag with
   `git push origin refs/tags/runs/<id>`. Verify the remote tag points to
   the same commit with `git ls-remote origin 'refs/tags/runs/<id>^{}'`.
   Report the tag, commit and whether it's local only or verified on origin.
   Leave the branch and worktree in place unless asked to remove them.
