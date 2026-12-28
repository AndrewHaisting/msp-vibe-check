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

# Writing a journal

For the commands below, set `J` to the path of the journal CLI as described in the [workflow](README.md#start-a-journal).

## Record a decision

Record each meaningful change, including rejected trials. Record follow-ups
with `prompt` and [cite evidence inline](#links-and-research).

1. Start with a clean scene and viewer. Run `begin` and save a baseline if a comparison might help.
2. Test the change. Commit it or revert the trial.
3. Choose [screenshots](#choosing-screenshots) that help explain the decision. Run `end` with the decision JSON. Include quick checks in `evidence`.
4. Run `check` after each batch.

Replace the synthetic measurements below or omit `measurements`.

```sh
node "$J" begin river-night-02 'Reduce stalls under the bridge'
```

Build, test and commit the change or revert the trial. If a diagnostic helps, attach it before ending the decision.

```sh
node "$J" capture river-night-02 /path/to/span.webp diagnostic 'Look for the row of bolts along the lower edge of the girder'
node "$J" end river-night-02 - <<'JSON_DECISION'
{
  "components": [
    "girders",
    "renderer",
    "bridge"
  ],
  "disciplines": [
    "performance",
    "rendering"
  ],
  "magnitude": "small",
  "outcome": "kept",
  "opportunity": "The brief asks for smooth flight. Turns under the deck were the only place I could reproduce a stall.",
  "evidence": "During each stall the trace showed separate draw calls for identical bolts.",
  "approach": "I grouped identical bolts into instances and repeated the same warm flight before and after the change.",
  "result": "I kept the instanced bolts because slow frames got shorter and every bolt was still visible up close.",
  "measurements": [
    {
      "metric": "SYNTHETIC p99 frame time",
      "value": 24.2,
      "unit": "ms",
      "context": "before, warm flight, illustrative"
    },
    {
      "metric": "SYNTHETIC p99 frame time",
      "value": 15.8,
      "unit": "ms",
      "context": "after, warm flight, illustrative"
    }
  ],
  "promptRefs": [
    "launch"
  ]
}
JSON_DECISION
node "$J" status river-night-02
node "$J" check
```

Use `measurements[].context` for the test conditions in the project brief’s
“Performance record” section. Keep visual checks in `evidence`.

### Short examples

Supply `text` and `kind` (instruction, feedback, question, or budget). Use `tokenBudget` for a revised total and `redacted: true` for redactions.

For `prompt ID file.json` preserve the actual wording and mark redactions.

```json example:prompt
{
  "id": "pan-2",
  "kind": "feedback",
  "text": "The leaves flash when I turn toward the bridge."
}
```

For a study started with `begin ID 'Does wind cause the flashes?' --research`, save this local check with `end ID study.json`.

```json example:research
{
  "question": "Does wind cause the flashes?",
  "conclusion": "No. The flashes do not depend on leaf movement, so calming the wind will not fix them.",
  "components": [
    "leaves"
  ],
  "findings": [
    {
      "basis": "observed",
      "text": "The edges still flashed with wind disabled."
    }
  ],
  "application": "Test texture detail next because it can also make edges flicker. Leave the wind as it is.",
  "outcome": "informational"
}
```

For `source add file.json` use a stable ID and the published title. Add a locator later with `locator usgs-3dep region file.json` using a JSON object with a `label` and optional `url`. Existing locators cannot be overwritten.

```json example:source
{
  "id": "usgs-3dep",
  "title": "USGS 3DEP LiDAR Point Clouds",
  "type": "geospatial_dataset",
  "url": "https://registry.opendata.aws/usgs-lidar/",
  "publisher": "US Geological Survey"
}
```

## What belongs in the JSON

The tables show author input during timed intervals. Nested requirements
apply only when you include the parent item. The CLI fills in metadata and
commit links.

### Run purpose

Use `--purpose` to summarize the goal in one sentence for the run subtitle. Use the wording from the prompt when it already states the goal.

### Writing a decision

Give the decision a title someone could recognize in a timeline. Name the change or question and where it matters. “Reduce stalls under the bridge” tells a reader more than “Performance pass”.

| Field | Author input | Guidance |
| --- | --- | --- |
| `title` | At begin | Name the change or question and where it matters. |
| `components` | Required | Primary subject or system first, followed by other affected components and useful broader context. |
| `promptRefs` | Optional | Link only prompts that motivated this work. Use launch for the brief or a follow-up ID. |
| `disciplines` | Required | Which areas of work did the change or trial involve? `geometry`, `lighting`, `materials`, `animation`, `rendering`, `composition`, `interaction`, `performance`, `geography`, `tooling` |
| `magnitude` | Required | How broadly the change or trial affects the scene or its behavior, independent of effort, token use or lines changed. `tiny`, `small`, `medium`, `large`, `massive` |
| `outcome` | Required | What survived the trial? Kept and partially kept edits require a commit. Use unchanged for a completed check, rejected for a discarded trial or inconclusive for an unresolved question. `kept`, `rejected`, `partially_kept`, `inconclusive`, `unchanged` |
| `origin` | Optional | Choose the main trigger if clear. Explain why it mattered in opportunity. `prompt`, `agent_observation`, `regression`, `user_feedback` |
| `measurements` | Optional | Use the decision for the overall comparison and each attempt for its own readings. |
| `measurements[].metric` | Required | Quantity measured. |
| `measurements[].value` | Required | Numeric reading. |
| `measurements[].unit` | Required | Unit of the reading. |
| `measurements[].context` | Optional | Identify the version, trial and test conditions for this reading. |
| `nextIdeas` | Optional | Suggest a specific untried check and what it could resolve. |
| `attempts` | Optional | Group minor variations here. |
| `attempts[].trial` | Required | What changed in this variation? |
| `attempts[].outcome` | Required | What happened in this variation? |
| `attempts[].reason` | Optional | Why keep or discard this variation? |
| `attempts[].measurements` | Optional | Use the decision for the overall comparison and each attempt for its own readings. |
| `viewpoints` | Optional | Which views did you check? `close`, `river`, `underneath`, `custom` |
| `conditions` | Optional | Which conditions did you check? `afternoon`, `night`, `motion`, `still` |
| `opportunity` | Required | Why spend time on this now? Connect the problem to a goal, a request or something a visitor would notice. If another option competed for time, say what tipped the choice. |
| `evidence` | Required | What did you see, measure or read that informed the choice? Give the specific observation and where to find it. Say when a cause is still a guess. |
| `approach` | Required | What did you try and how did you check it? Name the change and the comparison that would reveal whether it worked. |
| `result` | Required | Name the specific change you kept, undid or left alone and the observation that tipped the choice. If unresolved, say what remains open. Mention important tradeoffs. |
| `researchRefs` | Defaults to [] | Link each study that informed the decision by study ID or run/study. Say which choice it informed in the decision text. |
| `nestedStudyIds` | Automatic | Local studies recorded during this decision in chronological order, including uncited studies. Omitted when nesting is unknown. |
| `frames` | Optional | Images attached to the decision. Capture adds these automatically. |
| `frames[].file` | Required | Unique image filename. |
| `frames[].role` | Required | Reserve before and after for a matched comparison of the starting scene and the retained change. Use trial for discarded edits, diagnostic for standalone checks and reference for source images. `before`, `after`, `trial`, `reference`, `diagnostic` |
| `frames[].caption` | Required | Where should the reader look and what should they notice? |
| `frames[].pair` | Optional | Link one before and one after in this decision with the same name. |

Keep each answer as short as the work allows. A small viewer fix can take four short sentences. If the brief set the priority, say so. If you chose it, give the reason you had at the time. Leave out imagined alternatives and claims you couldn't check.

Before saving, check whether a reader can point to the choice you made and the evidence that tipped it. For example, “The roof is visible” reports an observation. “I kept the 78 cm grid because the school roof stayed visible through the canopy” explains the decision.

**Example of a rejected trial**

- `opportunity` — Leaf shimmer draws the eye away from the bridge during the opening pan.

- `evidence` — The edges still flashed with wind disabled, so I left the wind settings alone and tested the leaf texture.

- `approach` — I lowered texture detail and replayed the same pan with wind off.

- `result` — The edges still flashed and the canopy blurred. I restored the original texture.

If the [wind study](#short-examples) returned the ID `wind`, include `"researchRefs": ["wind"]` in this decision. The study explains why you tested texture detail. The pan explains why you reverted the change.

If feedback `pan-2` flagged the shimmer, use `"origin": "user_feedback"` and `"promptRefs": ["pan-2"]`. If you spotted it yourself, `agent_observation` fits and you can omit the link. A general brief needn't appear on every entry.

### Choosing screenshots

What would you show someone to explain this decision? Pick the shots that make the change, a tradeoff or a surprising failure easy to see. One strong image can be enough. Skip screenshots when the evidence is clearer in words or measurements.

For a comparison, show the same subject before the edit and after the retained change. Choose a clear angle, keep a landmark in view and match the framing and light unless that is what changed. Inspect both images side by side. If the difference is hard to see, recompose or choose other evidence.

Use `--pair` to link two shots in one decision. If you abandon the comparison, `end` warns and saves the remaining image on its own. Give each comparison its own name and point to the same detail in both captions.

```sh
node "$J" capture river-night-02 sign-old.webp before 'The top of the lettering disappears into the sky.' --pair sign
node "$J" capture river-night-02 sign-new.webp after 'The dark outline separates the letters from the sky.' --pair sign
```

Use any capture method, but `capture` only accepts WebP files to keep the repository small. For a repeatable view without controls, the optional Chrome tool prints its camera settings. Save them before editing and replay them afterward.

```sh
node journal/shot.mjs /tmp/old.webp > /tmp/view.json
node journal/shot.mjs /tmp/new.webp /tmp/view.json
```

Run the tool from a worktree with the matching viewer and journal tooling. The default is the opening view at 1920×1080. Adjust `position`, `rotation` (quaternion), `fov` (degrees), `night`, `width` or `height` in the view file. You can also import `shoot(file, view, compose)` and navigate in an async `compose(page)` callback.

### Classifying the work

List one or more areas of work in `disciplines[]`. For example, a camera gesture fix might involve `interaction`, while reducing draw calls could involve both `performance` and `rendering`. Choose the areas you worked on.

For `magnitude`, rate how broadly the change affects the scene or its behavior. Effort, token usage, lines changed and the number of components touched do not determine magnitude. For rejected trials, rate the change tested. Use `outcome` to see whether it survived. For verification alone, rate the behavior under review.

| Magnitude | Typical reach | Example |
| --- | --- | --- |
| `tiny` | One isolated detail | Adjust bolt spacing |
| `small` | A localized feature | Refine the railing material |
| `medium` | A substantial part of a landmark or system | Rebuild the bridge suspension |
| `large` | A broad area or several systems | Overhaul vegetation across the island |
| `massive` | The scene or experience as a whole | Replace the global lighting model |

For decisions and studies, list [component IDs](components.json) in `components[]`, primary first. Include broader context when it helps someone find the entry. For example, use `["girders", "bridge"]` to include the work in a bridge search. IDs have no implicit parents.

Subjects and systems can appear together. Use `["viewer"]` for a viewer-only change or `["camera", "viewer", "bridge"]` for a viewer camera adjustment specific to the bridge. No Three.js object is required. The first ID is the primary component for reporting. Other IDs are searchable together.

Register a new subject with `component add`. Include a description if its scope is ambiguous.

```json example:component
{
  "id": "piers",
  "name": "Piers",
  "kind": "subject"
}
```

Keep IDs stable, deprecate retired IDs and never recycle their meanings. A renderer may map these IDs to current objects. Historical validation never imports the renderer.

### Links and research

The CLI does not track browsing. Registering a source adds it to the shared catalog. To preserve additional reading, add an optional array of unique source IDs to a study. This example uses the [example source catalog](examples/sources.json).

```json example:studyFields
{
  "sourcesConsulted": [
    "usgs-3dep"
  ]
}
```

Use registered IDs without locator suffixes. No need to repeat cited sources. Only cite a source as evidence when it supports the claim. Consulted sources stay separate from the decision bibliography.

Finish saves metadata and locators for both cited and consulted sources, even for studies with no linked decision. Later runs that import a study inherit those records. External links can still break, so write down what you learned.

Write a study around a question that could change the work. For example, “How many decks should be visible from the river?” gives a reader a way to judge whether the evidence answers the question.

Answer it in `conclusion`, support the answer in `findings` and explain what happens next in `application`. Use `outcome` to classify how you used the research. Studies saved before conclusions were required remain valid. Leave them as they are.

| Field | Author input | Guidance |
| --- | --- | --- |
| `question` | At begin | What uncertainty prompted the study? Name the object, behavior or constraint. |
| `conclusion` | Required | Answer the question in one or two sentences that make sense without the findings. State the overall takeaway instead of listing evidence. If inconclusive, say what remains unknown and what would settle it. |
| `directions` | Optional | What aspect of the work did you study? `scene`, `implementation`, `art_direction` |
| `components` | Required | Primary subject or system first, followed by other affected components and useful broader context. |
| `promptRefs` | Optional | Link only prompts that motivated this work. Use launch for the brief or a follow-up ID. |
| `sourcesConsulted` | Optional | Registered sources reviewed during this study, including those that did not support a finding. |
| `findings` | Required | Record one claim per finding. Only inconclusive studies may use an empty list. |
| `findings[].text` | Required | State one claim per finding. Use `basis` to distinguish what a source shows from what you inferred or chose. For external evidence, cite the specific part supporting the claim. |
| `findings[].basis` | Required | How did you arrive at the claim? Separate direct observations from interpretations. `documented`, `measured`, `derived`, `observed`, `inferred`, `estimated`, `artistic` |
| `findings[].citations` | Conditional | Required for documented claims. Cite external material for any basis. Omit for firsthand work. |
| `findings[].citations[].cite` | Required | Shared source ID, optionally followed by # and a locator ID. |
| `findings[].citations[].via` | Optional | How did you find this source? Use unknown if you cannot tell. `prompt`, `agent`, `reference`, `previous_run`, `unknown` |
| `findings[].citations[].accessedAt` | Optional | Date you consulted the source. |
| `application` | Required | What specific choice follows from the conclusion, and why? Name the change, the next test or what you left alone. If you deferred or rejected the idea, explain why. |
| `limitations` | Optional | When relevant, explain what remains uncertain and how that limits the conclusion. |
| `outcome` | Required | How much of the research did you use? `applied`, `partially_applied`, `rejected`, `deferred`, `inconclusive`, `informational` |

For example, a scan might show gaps between tree crowns. That observation can guide where to leave open sky, but it cannot establish the path of each branch. Record the gaps as the finding, the design choice in `application` and the uncertainty about branches in `limitations`.

Cite specific pages, datasets, timestamps or map features when using external evidence. A direct citation can stand alone. For firsthand work, describe the check in the finding. Never manufacture a source.

Each narrative answer accepts plain text or an ordered array of text and links.

```json example:decisionFields
{
  "evidence": [
    "The ",
    {
      "text": "engineering cross section",
      "cite": "hennepin-engineering#cross-section"
    },
    " shows two decks."
  ]
}
```

When saving a decision, the CLI warns on stderr if any of the four answers exceeds 500 characters of visible text. Link labels count, citation IDs do not. The full answer is saved and stdout remains JSON.

The suffix selects a named locator in [the example source library](examples/sources.json). Omit it for the canonical URL. [decisionView](citations.mjs) returns text and link objects plus a deduplicated bibliography including study citations. Render text as text nodes. Remote content and availability aren't archived.

### Time and tokens

Decision wall time and `usage` cover the entire experiment, including research. Supply the full interval if you provide explicit usage. Never add a nested study's tokens to that total a second time. Use the independently measured run usage for the budget.

The CLI records local studies completed during a decision in `nestedStudyIds`, including uncited studies. An empty list means none were recorded. Older decisions can omit the field when nesting is unknown. `researchRefs` controls the bibliography independently. A study can inform many decisions and share the interval of only one.

[decisionView](citations.mjs) derives `exclusiveUsage` from the saved decision and the study map. For example, a decision with 250 input tokens and two 50-token studies has 150 input tokens outside those studies. The archive keeps the original 250. If nesting or a measurement is missing, or subtraction would give impossible counts, only the breakdown is unknown (`null`). An estimate makes the breakdown an estimate. A counter rollback or thread change observed during the decision invalidates its automatic total.

Wall time runs from `startedAt` to `timestamp` (run level uses `endedAt`). It includes waits and pauses. Entry start times require a measured or estimated `timeBasis`. Usage is independently nullable. Input includes cached input and output includes reasoning. The overnight counter is input minus cached input plus output. Run totals include time between decisions.
