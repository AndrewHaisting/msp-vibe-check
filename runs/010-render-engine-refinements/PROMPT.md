# Render engine refinements

Make Codex’s 008 engine easier for the next hundred authors to extend. Preserve the atmosphere, lighting, material detail and smooth flight that make this Minneapolis worth exploring.

Start from Codex 008 (`1ce4f24`). Study Claude 008 (`4b46243`) for ideas. Understand how each engine handles the same task before deciding what to borrow.

## Where to look first

- **Iteration.** Move one lamp. How long until you see the change from the same camera in the same light? Repeat at 1×, 10× and 100× city scale. Find out how much unrelated work you can skip.
- **Inspection.** Point at a detail. Can an author or agent find the line that made it, see where else it’s used and explain what it costs to draw?
- **Reuse.** Bring a distinctive effect from an existing landmark to a different real place. Make it easy for the next author to adapt without copying the implementation.
- **Scale.** Build up adjacent blocks. Fly across them, turn at night and land. Find what breaks first as visible detail grows. Revisit 008’s nighttime stalls.
- **Measurement.** Make small regressions easy to detect. Compare the same journeys across builds, separate cold visits from returns and distinguish engine costs from a busy machine.

Also consider how authors could share daylight and seasonal behavior, and how automated visual checks could protect existing landmarks.

## How to decide

Use real scenery throughout. Choose the most consequential problems, measure them, improve the engine and repeat the task. Leave working systems alone when the evidence supports them.

Show what got faster, simpler or more capable. Compare matched views up close and in flight, by day and night. Check 008’s desktop and mobile targets. Leave the author guide short and the experiments in the journal.
