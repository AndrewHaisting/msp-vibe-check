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
