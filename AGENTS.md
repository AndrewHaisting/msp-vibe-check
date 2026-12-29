# River development

## Code comments

Do not write comments in code, in any language, including shaders embedded in
strings. Do not add them back when editing. Make the code explain itself with
clear names and small functions. Put rationale in the commit message or PR
description, and lasting facts in the relevant Markdown file.

The only exceptions are text that a program needs (shebangs, tool directives,
`/* CSS */` style build placeholders), required license notices, and Python
docstrings that describe a script's purpose or usage.

## Journaled runs

Ordinary edits need no journal. For `runs/<id>`, work in the dedicated
worktree. Never rewrite the assignment commit or invent measurements,
sources or usage.

If `run.json` exists, resume with the saved instructions in `inputs/` and
read the saved guide with `node journal/cli.mjs guide ID` from the worktree.
For a new run, read the [project brief](runs/PROJECT.md),
`runs/<id>/inputs/prompt.md` and [journal workflow](journal/README.md)
before editing. Use the project brief’s terminology.

Finish and verify the journal before reporting completion. If gaps remain,
report the run as incomplete.

## Capture cleanup

Keep scratch output in a fresh folder under `.overnight-viewer/` for each
comparison. Select the smallest useful camera set. Reuse a matching baseline
across iterations and keep passing images only for a specific review or journal
entry. See [capture retention](performance/REFERENCE.md#capture-retention).

After each comparison, remove superseded captures you generated. Before
finishing a run, verify the journal and any selected evidence are saved outside
scratch, then remove your remaining scratch folders, temporary builds and
unused baselines. Stop preview servers you started unless requested to leave
them running. Preserve other agents' files and report any large outputs you
need to leave behind.
