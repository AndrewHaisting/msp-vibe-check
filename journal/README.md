# Overnight Journal

Start the journal before editing. To resume an existing run, use `status ID`
in the same worktree. Read the full guide with `node "$J" guide ID` for a
saved run or `node "$J" guide` for the current workflow and field examples.
Use `npm run journal -- guide` when working in the tooling checkout.

## Start a journal

[Create a run](../runs/PROJECT.md#create-a-run) to prepare the worktree. `HEAD` must add
only `runs/<id>/inputs/prompt.md`. The CLI saves its hash as `promptCommit`
and its single parent as `baseCommit`. Use `--base REV` to check the parent.

Run commands from the scene worktree. Set `J` to the CLI path.
Use the run ID from the worktree in place of `river-night-02`.

```sh
J=/absolute/path/to/msp-vibe-check/journal/cli.mjs
[ -d journal ] || node "$J" init
node "$J" start river-night-02 MODEL --purpose "$PURPOSE" --budget 5000000
```

`init` copies the component catalog and creates an empty source list.
For local tooling, replace `node "$J"` with `npm run journal --`.

Replace `MODEL` with the model name. Set `PURPOSE` to the goal in one sentence.

| Option | Value |
| --- | --- |
| `--effort LEVEL` | Reasoning effort |
| `--budget N` | Recorded token budget. Set the limit in the harness. |
| `--repeat-of RUN-ID` | Previous run ID |
| [`--counters FILE`](#optional-telemetry) | Token counts or compactions |

## Record a decision

Read the [writing guide](WRITING.md) before the first decision. It covers
field choices, examples and screenshots. Use `begin` before editing,
commit or revert the trial, then use `end` and `check`.

## Command reference

All commands taking JSON accept a file or `-` for stdin. They print the saved
entry. IDs default to slugs with collision suffixes. Use explicit stable IDs
when other work will refer to an entry. Serialize writes within one worktree.

| Command | Behavior |
| --- | --- |
| `begin ID TITLE`, `end ID JSON` | Record a decision. Start and end with a clean scene and viewer. The CLI records timing, counter deltas, and intervening scene and viewer commits. |
| `begin ID QUESTION --research`, `end ID JSON` | Record a study. Standalone studies require clean boundaries. A nested study pauses the decision and permits uncommitted edits. |
| `capture ID IMAGE ROLE CAPTION [--pair NAME]` | Attach an image with a unique filename. Optionally link a before and after with the same pair name. |
| `cancel ID` | Clear an accidental interval. Keep commits, edits, and frames. Use `end` for rejected trials. |
| `status ID` | Read `pending` and, during a nested study, `parentDecision`. Resume in the same worktree. Pending state and counters are local to Git. |
| `prompt ID JSON` | Record a follow-up. See the guide for examples. Time defaults to now. |
| `plan ID` | List the baseline, prompt commit, inputs, initial budget, and timed follow-ups. `atBaseline` compares HEAD to the prompt commit and ignores uncommitted edits. |
| `sources`, `components` | List catalog entries. Use `source add JSON` or `component add JSON` to add one. |

Before substantial research, run `begin ID QUESTION --research`, even
during a decision. Finish one study with `end ID JSON` before starting
another. Ending a nested study resumes
the decision and adds the study to `nestedStudyIds`. Include its ID in
`researchRefs` if it informed the decision. Cancelling a nested study
resumes the decision and retains its usage. Reuse the returned `frames`
array to attach saved captures.

### Recovery

- Correct invalid input and retry `end`. If saving was interrupted, retry
  `end` to recover the saved entry. Recovery ignores the new payload.
- If `check` reports a partial snapshot, rerun `finish`.
- For missed intervals, use `decision ID JSON` with a title and commit hashes
  or `research ID JSON`. Set `reconstructed: true`. Supply only known times.
  Untimed research during a decision leaves study usage unknown and counts
  the work toward the decision.

## Journal format

Bump `schemaVersion` only when a change requires a different reader or
validator. Version 3 adds an optional frame pair ID that older validators
reject. Keep old archives and imported studies readable. Changes to
[writing advice](WRITING.md), examples and workflow need no version bump.

At start the CLI saves this workflow and the writing guide together as
plain Markdown. It also copies the schema for inspection. The dashboard
reads those files directly. Validation uses the tooling's supported formats.

[The schema](schema.json) defines required fields and enums. The schema property `prompts` maps to
`inputs/follow-ups.json`. Other properties use their own names. See [three decisions](examples/decisions.json),
[two studies](examples/research.json) and [four sources](examples/sources.json)
adapted from the river work at `5bc9c07`. Examples are excluded from run history.

Each run lives in `runs/<run-id>/`. The CLI also supports older snapshots with
scene code in `concepts/river/` and no viewer.

| Run file | Contents |
| --- | --- |
| `run.json` | Version, model, baseline, time, usage, purpose (v2+), optional compactions, effort and budget, final revision when closed |
| `inputs/project.md` | Shared project instructions copied at start |
| `inputs/agent-instructions.md` | Repository instructions from the tooling checkout |
| `inputs/journal-instructions.md` | Workflow and writing guide at launch |
| `inputs/schema.json` | Schema at launch (v3+) |
| `inputs/prompt.md` | Original assignment committed before handoff |
| `inputs/follow-ups.json` | Chronological follow-ups, initially empty |
| `decisions.json` | Chronological decisions including rejected trials |
| `research.json` | Studies with questions, conclusions, cited findings, next steps and outcomes |
| `frames/` | Optional images referenced by filename, role and caption |
| `components.json`, `sources.json`, `imports.json` | Frozen definitions and imported studies, written at finish |

### Optional telemetry

Any agent can report token usage, context compactions or both. Pass
`--counters FILE` to `start` with a JSON file outside the repository (up
to 16 KiB). Update it before each reading at `start`, `begin`, `end`,
`status` and `finish`. For Codex, use the [session adapter](#codex-session-adapter) instead.

```json example:counters
{
  "thread": "session-1",
  "response": "turn-7",
  "counts": { "inputTokens": 420, "cachedInputTokens": 300, "outputTokens": 78, "reasoningTokens": 12 },
  "compactions": ["2026-12-15T05:10:00.000Z"]
}
```

Use the same `thread` ID for the whole run. The file path, IDs and counter
checkpoints stay in private worktree state. A missing file or a different
thread leaves automatic measurements unknown.

For token usage, supply cumulative measured `counts` and change `response`
with each new reading. Omit `reasoningTokens` or set it to `null` if unknown.
Missing or invalid counters, unchanged response IDs and counter resets yield
null usage. You can also provide usage directly on an entry. Explicit usage
takes precedence. Label estimates and preserve unknowns.

#### Codex session adapter

1. Start the journal in the working session. Pass `--codex` instead of `--counters FILE`.
2. Finish in the same thread. Verify log coverage before backfilling.

The adapter locates the rollout for `CODEX_THREAD_ID` under
`CODEX_HOME/sessions` (default `~/.codex/sessions`). For usage it samples
cumulative `token_usage_record` counters from the last 4 MiB of the log.
Reported responses can lag tool calls.

For compactions it scans the full launch thread for top-level `compacted`
events. The log must contain the initial token checkpoint. A missing checkpoint,
an unreadable log or a different thread at finish leaves the measurement
unknown. Status and explicit backfill can read the original thread from
another session.

### Context compactions

Supply `compactions` as the full list of observed timestamps for the session,
including events between decisions. Include a time zone on each timestamp.
For compactions alone, supply just `thread` and `compactions`. For token
usage alone, omit `compactions`.

`status ID` reports `compactionCount`. At finish, the CLI saves the
`compactions` array in `run.json`. It keeps only events from run start
through finish and sorts the timestamps in UTC. An empty list means zero
observed events.
Omit the list if coverage is incomplete. A missing or malformed list leaves
the count null and the field absent without affecting valid token readings.
Existing archives remain valid. Use the updated validator for archives
containing the field.

To fill a missing list on a finished run, use the original worktree with
its private state and telemetry source. For `--counters`, supply the full
history for the original thread at the saved path. Verify coverage first.

```sh
node "$J" backfill-compactions river-night-02
node "$J" check runs/river-night-02
git diff -- runs/river-night-02/run.json
```

Backfill preserves existing measurements, including an empty list. It fails
without writing if the original telemetry is unavailable.

## Finish and verify

```sh
node "$J" finish river-night-02
node "$J" check runs/river-night-02
```

`finish` requires a clean scene and viewer, no open interval, and at least
one decision. Cover every commit listed by the following command, including
documentation changes.

```sh
git rev-list PROMPT_COMMIT..HEAD -- scene viewer concepts/river
```

Link relevant changes outside those paths explicitly. Multiple decisions
can reference the same commit. Keep all commit references in range.

`check` validates structure, IDs, chronology, references, counters, and frames.
Resolve gaps and retry. Directory checks also work outside Git without shared
catalogs or other runs.

`finish` freezes definitions, imported studies, and their referenced prompts.
Only compaction backfill can modify a finished journal.
Follow the [archive procedure](../runs/PROJECT.md#archive-a-run).
