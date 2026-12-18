# Runs

Use a fresh worktree at the scene revision you want. Write the assignment in
your own words. Include a [run purpose](../journal/README.md#run-purpose)
that summarizes the goal in one sentence for the run’s subtitle. If you omit
it, the agent summarizes the goal from the prompt.

The first commit of the run adds only that prompt.

```sh
mkdir -p runs/river-night-02/inputs
# Write runs/river-night-02/inputs/prompt.md in your editor.
git add runs/river-night-02/inputs/prompt.md
git commit -m "docs(runs): record river-night-02 prompt" -- runs/river-night-02/inputs/prompt.md
```

Then tell the agent **Run `runs/river-night-02`.** On a snapshot without
AGENTS.md, also point it to the [Overnight Journal workflow](../journal/README.md) in the tooling checkout.

The agent reads [the shared project instructions](PROJECT.md) and the committed
prompt before editing. The CLI records the prompt commit and its parent, the
starting scene. Later instructions go in `inputs/follow-ups.json`.
Keep all run inputs safe to publish.
