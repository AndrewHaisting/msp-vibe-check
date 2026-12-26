# River development

Use the [project terminology](README.md) when describing the showcase world and runs.

## Code comments

Do not write comments in code, in any language, including shaders embedded in
strings. Do not add them back when editing. Make the code explain itself with
clear names and small functions. Put rationale in the commit message or PR
description, and lasting facts in the relevant Markdown file.

The only exceptions are text that a program needs (shebangs, tool directives,
`/* CSS */` style build placeholders), required license notices, and Python
docstrings that describe a script's purpose or usage.

## Journaled runs

Ordinary edits need no journal. When asked to run `runs/<id>`, work in
that run's dedicated worktree.

1. Read [the project](runs/PROJECT.md), `runs/<id>/inputs/prompt.md` and
   [the journal workflow](journal/README.md). The first run commit must
   already contain the assignment. Never rewrite it.
2. Before editing, run `npm run journal -- start <id> <model>` with the
   applicable run options. If `run.json` already exists, use `status` and
   resume with the saved instructions under `inputs/`.
3. Use `begin` and `end` around meaningful changes, including rejected trials.
   Before substantial research, even during a decision, run
   `begin <id> 'Question?' --research`. Use `end <id> study.json` to save
   the study and resume the decision. Record follow-ups and cite evidence inline.
   Check after each batch. Never invent measurements, sources or usage.
4. Run `npm run journal -- finish <id>` before reporting completion.
   Resolve reported gaps or report the run as incomplete.
