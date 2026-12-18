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
