# River journal v1

Opt in for a persistent run by saying “Journal this run as `river-night-02`.”
Ordinary edits require no journal. Record one decision per meaningful experiment.
Group minor variations under `attempts`. Spend the rest of the time building.

## Start from either scene

Install dependencies once with `npm ci` in the tooling checkout (Node 22+).
Run `npm run journal:dry-run` there for a disposable Git rehearsal with synthetic
counters and a synthetic scene. `npm run journal:test` includes that rehearsal.

Use one dedicated Git worktree per live session. Keep the scene
and viewer clean at the start. From the **scene worktree root**, invoke
the CLI by absolute path if that revision predates journaling.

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
node "$J" start river-night-02 MODEL --budget 5000000 --codex
```

`init` copies the component catalog and creates an empty source list.
In this checkout skip `init` and use `npm run journal --` in place of
`node "$J"`. Use the same tooling revision for comparable runs.

Supply the actual model name. Optional flags include `--effort LEVEL`,
`--repeat-of RUN-ID` and `--codex` for local token sampling. The budget is
metadata. Configure the actual limit in the agent harness. Start from inside
the working agent's session for useful counters. The CLI never launches agents.

**Only use publishable material.** The committed prompt stays in place.
Review prompts, source URLs and images for secrets and private references.
Keep credentials, private notes and raw transcripts outside the journal.

## Build and record

```sh
node "$J" begin river-night-02 'Reduce stalls under the bridge'
# Build, test and commit the scene change, or revert the trial.
# Optionally attach an existing image with a unique filename.
node "$J" capture river-night-02 /path/to/span.png after 'Under the deck at speed'
node "$J" end river-night-02 - <<'JSON'
{
  "components": ["girders", "renderer", "bridge"],
  "disciplines": ["performance", "rendering"],
  "magnitude": "small",
  "outcome": "kept",
  "opportunity": "Fast turns under the deck could feel smoother.",
  "evidence": "The trace showed repeated submissions for identical bolts.",
  "approach": "Instance matching bolts and fly the same path twice.",
  "result": "Fewer submissions. The close view still shows every bolt.",
  "measurements": [
    {"metric":"p99 frame time","value":15.8,"unit":"ms","context":"after, warm flight, illustrative"}
  ],
  "promptRefs": ["launch"]
}
JSON
node "$J" status river-night-02
node "$J" check
```

The example is illustrative. Use real measurements with comparable before
and after conditions. For fast flight, document hardware, viewport, pixel ratio,
route and cache state. Record load time, slow frames and visual checks separately.
A high average frame rate can hide a stall.

All commands taking JSON accept a file or `-` for stdin. They print the saved
entry. IDs default to slugs with collision suffixes. Use explicit stable IDs
when other work will refer to an entry. Serialize writes within one worktree.

- **Begin and end** bracket one decision. The CLI supplies title, times, available
  counter deltas and intervening scene and viewer commits. Both boundaries require a clean
  scene and viewer. An invalid end leaves the interval open for correction. Use
  `begin ID 'Question?' --research` and `end ID study.json` for a timed study.
- **Cancel** an accidental decision or study with `cancel ID`. This clears the
  open interval and prints its title and frame metadata. Captures stay in
  `frames/`. Reuse the returned `frames` array in a later decision. Changes and
  commits remain in place and finish still checks coverage. Record actual
  rejected trials with `end`.
- **Resume** with `status ID` in the same worktree. One interval can be open.
  Pending state and counter checkpoints live under Git's per-worktree
  `river-journal` path. They don't travel with a clone. For missed intervals use
  `decision ID file.json` with a title and explicit commit hashes. Mark retrospective
  entries `reconstructed: true` and supply known timestamps. Avoid guessing.
- **Record a follow-up** with `prompt ID file.json`. Supply `kind` (instruction,
  feedback, question or budget) and `text`. Include `tokenBudget` for a revised
  total and `redacted: true` where appropriate. The timestamp defaults to now.
  Only reference prompts that actually motivated a decision or study. Use
  `launch` for the brief. `plan ID` prints the baseline, prompt commit and input paths, initial
  budget and follow-ups with elapsed seconds. It doesn't replay them.
  `atBaseline` means HEAD is the prompt commit, regardless of uncommitted edits.
- **Add research** with `research ID file.json` during a decision for a study
  sharing its measurement window. Leave study usage null to avoid double counting.
  Use `sources`, `source add file.json`, `components` and `component add file.json`
  to consult and extend the catalogs.

## What belongs in the JSON

[The schema](schema.json) defines required fields and enums. The schema property `prompts` maps to
`inputs/follow-ups.json`. Other properties use their own names. See [three decisions](examples/decisions.json),
[two studies](examples/research.json) and [four sources](examples/sources.json)
adapted from the river work at `5bc9c07`. Examples are excluded from run history.

Each run lives in `runs/<run-id>/`. The CLI also supports older snapshots with
scene code in `concepts/river/` and no viewer.

| Run file | Contents |
| --- | --- |
| `run.json` | Version, model, baseline, time, usage, optional effort and budget, final revision when closed |
| `inputs/project.md` | Shared project instructions copied at start |
| `inputs/agent-instructions.md`, `inputs/journal-instructions.md` | Repository and workflow instructions from the tooling checkout |
| `inputs/prompt.md` | Original assignment committed before handoff |
| `inputs/follow-ups.json` | Chronological follow-ups, initially empty |
| `decisions.json` | Chronological decisions including rejected trials |
| `research.json` | Studies with questions, cited findings, application and outcome |
| `frames/` | Optional images referenced by filename, role and caption |
| `components.json`, `sources.json`, `imports.json` | Frozen definitions and imported studies, written at finish |

| Required field | Question |
| --- | --- |
| `opportunity` | What could be improved? |
| `evidence` | What informed this decision? |
| `approach` | What did you try? |
| `result` | What happened? |

List one or more areas of work in `disciplines[]`, such as geometry and
lighting. Describe the work in `approach` and record its disposition in
`outcome`. Optional arrays include
`attempts`, `measurements`, `nextIdeas`, `viewpoints` and `conditions`.

Every decision requires an agent-assessed `magnitude`. Rate how broadly the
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
specific to the bridge. No Three.js object is required. The CLI folds older
saved `scope` IDs into `components` when reading a run.

Register a new subject with, for example,
`{"id":"piers","name":"Piers","kind":"subject"}`. Keep IDs stable, deprecate
retired IDs and never recycle their meanings. A renderer may map these IDs to
current objects. Historical validation never imports the renderer.

### Links and research

The CLI does not track browsing. Registering a source adds it to the shared
catalog. To preserve additional reading, add an optional array of unique source
IDs to a study, for example `"sourcesConsulted": ["city-archive", "bridge-blog"]`.
Use registered IDs without locator suffixes. No need to repeat cited sources.
Only cite a source as evidence when it supports the claim. Consulted sources
stay separate from the decision bibliography.

Finish saves metadata and locators for both cited and consulted sources, even
for studies with no linked decision. Later runs that import a study inherit
those records. External links can still break, so write down what you learned.

A study can combine `scene`, `implementation` and `art_direction`. Distinguish
surveyed facts, estimates and artistic choices. Record how each source was
found in `via`. Cite specific pages, datasets, timestamps or map features.
Use `researchRefs` for local study IDs or `finished-run/study-id` in the same
journal. A study is optional for a direct citation.

Each narrative answer accepts plain text or an ordered array of text and links.

```json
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

The suffix selects a named locator in [the source library](sources.json).
Omit it for the canonical URL. [decisionView](citations.mjs) returns text and
link objects plus a deduplicated bibliography including study citations.
Render text as text nodes. Remote content and availability aren't archived.

### Time and tokens

Wall time runs from `startedAt` to `timestamp` (run level uses `endedAt`).
It includes waits and pauses. Entry start times require a measured or estimated
`timeBasis`. Usage is independently nullable. Input includes cached input and
output includes reasoning. The overnight counter is input minus cached input
plus output. Run totals include time between decisions.

With `--codex`, the CLI reads the last 4 MiB of the local rollout matching
`CODEX_THREAD_ID` under `CODEX_HOME/sessions` (default `~/.codex/sessions`).
It samples cumulative `token_usage_record` counters at boundaries. Counter
checkpoints store IDs and numeric readings in private Git state. Deltas reflect
reported responses and can lag tool calls. Missing readings, unchanged response
IDs, thread switches and resets yield null. Other harnesses can supply a
schema-valid usage object explicitly. Label estimates and preserve unknowns.

For another harness, use `start ID MODEL --counters FILE` in place of
`--codex`. The harness must update a small JSON file (up to 16 KiB) with
cumulative measured totals before each reading. For example,

```json
{"thread":"session-1","response":"turn-7","counts":{"inputTokens":420,"cachedInputTokens":300,"outputTokens":78,"reasoningTokens":12}}
```

Keep the file outside the repository. The CLI remembers its absolute path in
private worktree state and reads it at start, begin, end, status and finish.
Use a stable thread ID and change the response ID with each new reading.
If reasoning usage is unknown, omit `reasoningTokens` or set it to `null`.
Missing or invalid required counters yield null for the whole reading.
Explicit entry usage takes precedence.

## Finish and verify

```sh
node "$J" finish river-night-02
node "$J" check runs/river-night-02
```

Check after each batch. Validation covers shape, IDs, chronology, references,
counters and frame presence. Finish requires a clean scene and viewer, no pending interval,
at least one decision, and coverage of every commit in
`git rev-list PROMPT_COMMIT..HEAD -- scene viewer concepts/river`, including documentation there.
Linked commits must be in range. Use `kept` or `partially_kept` for retained
edits. Both require a commit. Without a retained edit, use `unchanged` for
a completed check, `inconclusive` for an unresolved question or `rejected`
for a discarded trial. These outcomes allow an empty commit array. Multiple
decisions can share a commit. Explicitly link relevant changes outside those
directories. Resolve reported gaps and retry before declaring completion.

Finish freezes used definitions, imported studies and their referenced prompts.
The CLI closes the run to further edits. The directory check works outside Git
with the v1 validator, even without the shared catalogs or other runs. Preserve
the entire folder including frames. Commit journal data according to the run's
instructions. No hooks enforce opt-in or prove that the account is truthful.
The existing Astra viewer still consumes its original snapshot.
