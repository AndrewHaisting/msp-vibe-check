# Minneapolis river landing page

Run `npm ci` and `npm run viewer` in your worktree. Reload to see scene edits.
For an offline copy, run `npm run scene` and open `scene/index.html`.

| Directory | Purpose |
| --- | --- |
| [scene/](scene/README.md) | The live Three.js world and standalone build |
| [viewer/](viewer/README.md) | Lightweight fly-around viewer with a day/night toggle |
| [runs/](runs/README.md) | [Shared instructions](runs/PROJECT.md) and one folder per run |
| [journal/](journal/README.md) | Overnight Journal schema, CLI and shared component and source catalogs |

Use a separate worktree per run. Rehearse with `npm run journal:dry-run`.
Ordinary edits require no journal.

## Start a run

1. Create a dedicated Git worktree at the revision you want to start from.
2. Write the assignment in your own words in `runs/002-reimagined/inputs/prompt.md`.
   Use a new run ID each time. Keep the prompt safe to publish.
3. [Commit only the prompt](runs/README.md) as the first commit of the run.
   Leave that commit at HEAD for the agent.
4. Open an agent in that worktree and tell it **“Run `runs/002-reimagined`.”**

The last step is a chat message. An agent that reads [AGENTS.md](AGENTS.md)
uses the folder name as the run ID, reads the shared instructions and your
prompt, then starts the journal before editing. The CLI verifies the prompt
commit and records its parent as the starting revision. The agent logs
decisions as it works and runs the completion checks at the end.

Set any token limit in the agent harness. Committing the prompt alone won’t
launch an agent. For an older snapshot without `AGENTS.md` or the CLI, use
the [handoff for older snapshots](journal/README.md#start-from-either-scene)
to point the agent at a separate checkout of the tooling.
