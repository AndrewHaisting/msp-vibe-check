# Overnight Journal

Opt in for a persistent run by saying “Journal this run as `river-night-02`.”
Ordinary edits require no journal. A journal is made of entries. Each entry is
a decision or a study. Record one decision per meaningful experiment.
Group minor variations under `attempts`. Spend the rest of the time building.

**Only use publishable material.** The committed prompt stays in place.
Review prompts, source URLs and images for secrets and private references.
Keep credentials, private notes and raw transcripts outside the journal.

## Agent workflow

Start with a clean scene and viewer. Use `status ID` to resume, `begin` and
`end` around each experiment, `check` after each batch and `finish ID` at the
end. Put quick checks in the decision's `evidence`. For a substantial
investigation, use `begin ID 'Question?' --research` even if a decision is open.
Save the study with `end ID study.json` to resume the decision.
For a new run see [setup](#start-from-either-scene). Local commands use
`npm run journal --`. In a snapshot without tooling use `node "$J"` with the
absolute path to the tooling checkout’s `journal/cli.mjs`.

## Build and record

Write for someone who can see the result but missed the session. Explain
why you picked this work and what convinced you to keep or undo it.
See [Writing a decision](#writing-a-decision) for a rejected example.
The readings below are synthetic. Replace them with real measurements or omit
`measurements` entirely.

```sh
node "$J" begin river-night-02 'Reduce stalls under the bridge'
# Build, test and commit the scene change, or revert the trial.
# Optionally attach an existing image with a unique filename.
node "$J" capture river-night-02 /path/to/span.png after 'Look for the row of bolts along the lower edge of the girder'
node "$J" end river-night-02 - <<'JSON_DECISION'
{
  "components": ["girders", "renderer", "bridge"],
  "disciplines": ["performance", "rendering"],
  "magnitude": "small",
  "outcome": "kept",
  "opportunity": "The brief asks for smooth flight. Turns under the deck were the only place I could reproduce a stall.",
  "evidence": "During each stall the trace showed separate draw calls for identical bolts.",
  "approach": "I grouped identical bolts into instances and repeated the same warm flight before and after the change.",
  "result": "I kept the change. Slow frames got shorter and every bolt was still visible up close.",
  "measurements": [
    {"metric":"SYNTHETIC p99 frame time","value":24.2,"unit":"ms","context":"before, warm flight, illustrative"},
    {"metric":"SYNTHETIC p99 frame time","value":15.8,"unit":"ms","context":"after, warm flight, illustrative"}
  ],
  "promptRefs": ["launch"]
}
JSON_DECISION
node "$J" status river-night-02
node "$J" check
```

Use real measurements with comparable before
and after conditions. For fast flight, document hardware, viewport, pixel ratio,
route and cache state. Record load time, slow frames and visual checks separately.
A high average frame rate can hide a stall.

All commands taking JSON accept a file or `-` for stdin. They print the saved
entry. IDs default to slugs with collision suffixes. Use explicit stable IDs
when other work will refer to an entry. Serialize writes within one worktree.

- **Begin and end** bracket one decision. The CLI supplies title, times, available
  counter deltas and intervening scene and viewer commits. Both boundaries require a clean
  scene and viewer. An invalid end leaves the interval open for correction.
  If interrupted after saving, retry `end` to recover the saved entry.
  Recovery ignores the new payload.
  `check` fails on a partial snapshot.
  Retry `finish` to rebuild it.
- **Time each study** with `begin ID 'Question?' --research` and `end ID study.json`.
  A study can stand alone or interrupt a decision, including while scene edits
  are uncommitted. Only standalone studies require a clean scene and viewer
  at both boundaries. Finish one study before starting the next. The decision
  keeps its original start, captures and commit history. The CLI records
  the study in `nestedStudyIds`. Include its ID in `researchRefs` if the
  findings informed the decision.
- **Cancel** an accidental decision or study with `cancel ID`. This clears the
  active interval and prints its title and frame metadata. Cancelling a nested
  study resumes the decision and leaves the work in its usage. Captures stay in
  `frames/`. Reuse the returned `frames` array in a later decision. Changes and
  commits remain in place and finish still checks coverage. Record actual
  rejected trials with `end`.
- **Resume** with `status ID` in the same worktree. `pending` names the active
  interval. During a nested study, `parentDecision` names the decision to resume.
  Pending state and counter checkpoints live under Git's per-worktree
  `journal` path. They don't travel with a clone. For missed intervals use
  `decision ID file.json` with a title and explicit commit hashes. Mark retrospective
  entries `reconstructed: true` and supply known timestamps. Avoid guessing.
- **Record a follow-up** with `prompt ID file.json`. Supply `kind` (instruction,
  feedback, question or budget) and `text`. Preserve the user’s wording where safe. Include `tokenBudget` for a revised
  total and `redacted: true` where appropriate. The timestamp defaults to now.
  `plan ID` prints the baseline, prompt commit and input paths, initial
  budget and follow-ups with elapsed seconds. It doesn't replay them.
  `atBaseline` means HEAD is the prompt commit, regardless of uncommitted edits.
- **Recover untimed research** with `research ID file.json` if you missed the
  start. During a decision this leaves the study's usage unknown and the work
  in the decision total. Mark retrospective entries `reconstructed: true`.
  Use `sources`, `source add file.json`, `components` and `component add file.json`
  to consult and extend the catalogs.

### Short examples

For `prompt ID file.json` use the actual follow-up.

```json example:prompt
{"id":"pan-2","kind":"feedback","text":"The leaves flash when I turn toward the bridge."}
```

For a study started with `begin ID 'Does wind cause the flashes?' --research`,
save this local check with `end ID study.json`.

```json example:research
{
  "question":"Does wind cause the flashes?",
  "conclusion":"No. The flashes do not depend on leaf movement, so calming the wind will not fix them.",
  "components":["leaves"],
  "findings":[{"basis":"observed","text":"The edges still flashed with wind disabled."}],
  "application":"Test texture detail next because it can also make edges flicker. Leave the wind as it is.",
  "outcome":"informational"
}
```

For `source add file.json` use a stable ID. Add a locator later with
`locator usgs-3dep region file.json` using a JSON object with a `label` and
optional `url`. Existing locators cannot be overwritten.

```json example:source
{"id":"usgs-3dep","title":"USGS 3DEP LiDAR Point Clouds","type":"geospatial_dataset","url":"https://registry.opendata.aws/usgs-lidar/","publisher":"US Geological Survey"}
```

## What belongs in the JSON

The tables show author input during timed intervals. Nested requirements
apply only when you include the parent item. The CLI fills in metadata and
commit links.

<!-- Edit field descriptions in schema.json and run npm run journal:docs to refresh both tables. -->

[The schema](schema.json) defines required fields and enums. The schema property `prompts` maps to
`inputs/follow-ups.json`. Other properties use their own names. See [three decisions](examples/decisions.json),
[two studies](examples/research.json) and [four sources](examples/sources.json)
adapted from the river work at `5bc9c07`. Examples are excluded from run history.

Each run lives in `runs/<run-id>/`. The CLI also supports older snapshots with
scene code in `concepts/river/` and no viewer.

| Run file | Contents |
| --- | --- |
| `run.json` | Version, model, baseline, time, usage, purpose (v2), optional compactions, effort and budget, final revision when closed |
| `inputs/project.md` | Shared project instructions copied at start |
| `inputs/agent-instructions.md`, `inputs/journal-instructions.md` | Repository and workflow instructions from the tooling checkout |
| `inputs/prompt.md` | Original assignment committed before handoff |
| `inputs/follow-ups.json` | Chronological follow-ups, initially empty |
| `decisions.json` | Chronological decisions including rejected trials |
| `research.json` | Studies with questions, conclusions, cited findings, next steps and outcomes |
| `frames/` | Optional images referenced by filename, role and caption |
| `components.json`, `sources.json`, `imports.json` | Frozen definitions and imported studies, written at finish |

### Run purpose

Use `--purpose` to summarize the prompt’s goal in one sentence for the run’s
subtitle. Use the prompt’s wording if it already provides one.

### Writing a decision

Give the decision a title someone could recognize in a timeline. Name the
change or question and where it matters. “Reduce stalls under the bridge”
tells a reader more than “Performance pass”.

<!-- schema:decision -->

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
| `result` | Required | What changed, what did you keep or undo, and why? Mention any important tradeoff or question the check left open. |
| `researchRefs` | Defaults to [] | Link studies that informed this choice by study ID or run/study. |
| `nestedStudyIds` | Automatic | Local studies recorded during this decision in chronological order, including uncited studies. Omitted when nesting is unknown. |
| `frames` | Optional | Images attached to the decision. Capture adds these automatically. |
| `frames[].file` | Required | Unique image filename. |
| `frames[].role` | Required | Purpose of the image. `before`, `after`, `trial`, `reference`, `diagnostic` |
| `frames[].caption` | Required | Where should the reader look and what should they notice? |

<!-- /schema:decision -->

Keep each answer as short as the work allows. A small viewer fix can take
four short sentences. If the brief set the priority, say so. If you chose it,
give the reason you had at the time. Leave out imagined alternatives and
claims you couldn't check.

**Example of a rejected trial**

- `opportunity` — Leaf shimmer draws the eye away from the bridge during the opening pan.
- `evidence` — The edges still flashed with wind disabled, so I suspected the leaf texture.
- `approach` — I lowered texture detail and replayed the same pan with wind off.
- `result` — The edges still flashed and the canopy blurred. I restored the original texture.

If feedback `pan-2` flagged the shimmer, use `"origin": "user_feedback"` and
`"promptRefs": ["pan-2"]`. If you spotted it yourself, `agent_observation`
fits and you can omit the link. A general brief needn't appear on every entry.

### Classifying the work

List one or more areas of work in `disciplines[]`. For example, a camera
gesture fix might involve `interaction`, while reducing draw calls could
involve both `performance` and `rendering`. Choose the areas you worked on.

For `magnitude`, rate how broadly the
change affects the scene or its behavior. Effort, token usage, lines changed
and the number of components touched do not determine magnitude. For rejected
trials, rate the change tested. Use `outcome` to see whether it survived.
For verification alone, rate the behavior under review.

| Magnitude | Typical reach | Example |
| --- | --- | --- |
| `tiny` | One isolated detail | Adjust bolt spacing |
| `small` | A localized feature | Refine the railing material |
| `medium` | A substantial part of a landmark or system | Rebuild the bridge suspension |
| `large` | A broad area or several systems | Overhaul vegetation across the island |
| `massive` | The scene or experience as a whole | Replace the global lighting model |

For decisions and studies, list [component IDs](components.json) in
`components[]`, primary first. Include broader context when it helps someone
find the entry. For example, use `["girders", "bridge"]` to include the work
in a bridge search. IDs have no implicit parents.

Subjects and systems can appear together. Use `["viewer"]` for a viewer-only
change or `["camera", "viewer", "bridge"]` for a viewer camera adjustment
specific to the bridge. No Three.js object is required. The first ID is the primary
component for reporting. Other IDs are searchable together.

For example, register a new subject with `component add`.

```json example:component
{"id":"piers","name":"Piers","kind":"subject"}
```

Keep IDs stable, deprecate retired IDs and never recycle their meanings. A renderer may map these IDs to
current objects. Historical validation never imports the renderer.

### Links and research

The CLI does not track browsing. Registering a source adds it to the shared
catalog. To preserve additional reading, add an optional array of unique source
IDs to a study. This example uses the [example source catalog](examples/sources.json).

```json example:studyFields
{"sourcesConsulted": ["usgs-3dep"]}
```

Use registered IDs without locator suffixes. No need to repeat cited sources.
Only cite a source as evidence when it supports the claim. Consulted sources
stay separate from the decision bibliography.

Finish saves metadata and locators for both cited and consulted sources, even
for studies with no linked decision. Later runs that import a study inherit
those records. External links can still break, so write down what you learned.

Write a study around a question that could change the work. For example,
“How many decks should be visible from the river?” gives a reader a way
to judge whether the evidence answers the question.

Answer it in `conclusion`, support the answer in `findings` and explain what
happens next in `application`. Use `outcome` to classify how you used the
research. The CLI requires a conclusion for every new study. Studies saved
before this field was added remain valid without one. Leave them as they are.

<!-- schema:study -->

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
| `application` | Required | What happens next, and why? Connect the conclusion to a change, a follow-up or a decision to leave the work alone. If you deferred or rejected the idea, explain why. |
| `limitations` | Optional | When relevant, explain what remains uncertain and how that limits the conclusion. |
| `outcome` | Required | How much of the research did you use? `applied`, `partially_applied`, `rejected`, `deferred`, `inconclusive`, `informational` |

<!-- /schema:study -->

For example, a scan might show gaps between tree crowns. That observation
can guide where to leave open sky, but it cannot establish the path of each
branch. Record the gaps as the finding, the design choice in `application`
and the uncertainty about branches in `limitations`.

Cite specific pages, datasets, timestamps or map features when using external
evidence. A direct citation can stand alone. For firsthand work, describe the
check in the finding. Never manufacture a source.

Each narrative answer accepts plain text or an ordered array of text and links.

```json example:decisionFields
{
  "evidence": [
    "The ",
    { "text": "engineering cross section", "cite": "hennepin-engineering#cross-section" },
    " shows two decks."
  ]
}
```

When saving a decision, the CLI warns on stderr if any of the four answers
exceeds 500 characters of visible text. Link labels count, citation IDs do
not. The full answer is saved and stdout remains JSON.

The suffix selects a named locator in [the example source library](examples/sources.json).
Omit it for the canonical URL. [decisionView](citations.mjs) returns text and
link objects plus a deduplicated bibliography including study citations.
Render text as text nodes. Remote content and availability aren't archived.

### Time and tokens

Decision wall time and `usage` cover the entire experiment, including research.
Supply the full interval if you provide explicit usage. Never add a nested
study's tokens to that total a second time. Use the independently measured
run usage for the budget.

The CLI records local studies completed during a decision in `nestedStudyIds`,
including uncited studies. An empty list means none were recorded. Older
decisions can omit the field when nesting is unknown. `researchRefs` controls
the bibliography independently. A study can inform many decisions and
share the interval of only one.

[decisionView](citations.mjs) derives `exclusiveUsage` from the saved decision
and the study map. For example, a decision with 250 input tokens and two
50-token studies has 150 input tokens outside those studies. The archive
keeps the original 250. If nesting or a measurement is missing, or subtraction
would give impossible counts, only the breakdown is unknown (`null`).
An estimate makes the breakdown an estimate. A counter rollback or thread
change observed during the decision invalidates its automatic total.

Wall time runs from `startedAt` to `timestamp` (run level uses `endedAt`).
It includes waits and pauses. Entry start times require a measured or estimated
`timeBasis`. Usage is independently nullable. Input includes cached input and
output includes reasoning. The overnight counter is input minus cached input
plus output. Run totals include time between decisions.

### Optional telemetry

Any agent can report token usage, context compactions or both. Pass
`--counters FILE` to `start` with a JSON file outside the repository (up
to 16 KiB). Update it before each reading at `start`, `begin`, `end`,
`status` and `finish`. A [local adapter](adapters/README.md) can also
read telemetry directly from a supported session log.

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

Check after each batch. Validation covers shape, IDs, chronology, references,
counters and frame presence. Finish requires a clean scene and viewer, no pending interval,
at least one decision, and coverage of every commit in
`git rev-list PROMPT_COMMIT..HEAD -- scene viewer concepts/river`, including documentation there.
Linked commits must be in range. Multiple decisions can share a commit. Explicitly link relevant changes outside those
directories. Resolve reported gaps and retry before declaring completion.

Finish freezes used definitions, imported studies and their referenced prompts.
Finished runs accept only the compaction backfill described above. The
directory check works outside Git with the journal validator, even without the
shared catalogs or other runs. Preserve the entire folder including frames.
Commit journal data according to the run's instructions. No hooks enforce
opt-in or prove that the account is truthful.

## Start from either scene

Install dependencies once with `npm ci` in the tooling checkout (Node 22+).
Run `npm run journal:dry-run` there for a disposable Git rehearsal with synthetic
counters and a synthetic scene. `npm run journal:test` includes that rehearsal.

Use one dedicated Git worktree per live session. Run commands from the scene worktree root.

[Commit the prompt](../runs/README.md) before handing off the worktree.
At startup HEAD must be a single-parent commit adding only
`runs/<id>/inputs/prompt.md`. The CLI records it as `promptCommit` and its
parent as `baseCommit`. The optional `--base` checks that parent.

For a snapshot without the tooling, give the agent the tooling checkout path.

> Run `runs/river-night-02`. Read TOOLING/AGENTS.md, TOOLING/runs/PROJECT.md,
> TOOLING/journal/README.md and the committed prompt in the scene worktree.
> Invoke TOOLING/journal/cli.mjs from the scene worktree.

```sh
J=/absolute/path/to/landing-site-journal/journal/cli.mjs
node "$J" init  # only in a checkout without a journal directory
node "$J" start river-night-02 MODEL --purpose "$PURPOSE" --budget 5000000
```

`init` copies the component catalog and creates an empty source list.
In this checkout skip `init` and use `npm run journal --` in place of
`node "$J"`. Use the same tooling revision for comparable runs.

Supply the actual model name and set `PURPOSE` to the [run purpose](#run-purpose).
Optional flags include `--effort LEVEL`,
`--repeat-of RUN-ID` and [`--counters FILE`](#optional-telemetry) for measured
usage or compactions. The budget is metadata. Configure the actual limit in
the agent harness. The CLI never launches agents.
