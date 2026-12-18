# Project brief

You’re building a full-screen view of the Mississippi in Minneapolis.
Visitors start over the river in afternoon light. They can fly around the
bridge and switch between day and night from the same position.

Use meters. The Grain Belt sign marks the horizontal origin (44.9861386° N,
93.2634441° W). Y rises from water level, +Z follows the bridge toward
downtown and +X points southeast. Keep the viewer’s opening view at
(4, 2.8, 139) clear. Define flight limits and collisions in the scene.

- **Desktop** — Click to capture the mouse or drag to look. Use WASD to fly,
  Space to rise, Shift to descend and the wheel to zoom.
- **Touch** — Drag to look, pinch to zoom, use the stick or slide two fingers
  to move and use the arrows to rise or descend.

Work in `scene/`. Change `viewer/` when the brief calls for work on the host
or controls. Otherwise keep it consistent across runs. Run `npm run viewer`
in the run worktree and reload after edits. For a standalone file, rebuild
with `npm run scene` and open `scene/index.html`. On older snapshots with
`concepts/river/`, use the build instructions from that snapshot.

Check the opening view, fly up to the bridge and underneath it, and test
both lighting modes and fast movement. Say which build you tested. Follow
your brief for the goal and budget. Journal decisions, evidence and rejected
ideas as you go.
