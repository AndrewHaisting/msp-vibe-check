# River development

Use the [river journal workflow](journal/README.md) only when the user or the
launch brief explicitly requests a journaled run. Duration alone does not opt in.
Ordinary edits need no journal, even if another run exists.

For a journaled run, read the [shared project context](experiments/README.md),
the individual brief and the journal workflow before editing the scene.
On resume use the run’s saved `context.md` and `prompt.md`. Start the run
from its baseline or resume its existing ID. Use `begin` and `end` around
meaningful changes, including rejected trials. Record follow-up prompts and
substantial research as you work. Cite specific evidence inline.
Check after each batch. Before reporting completion, run
`npm run journal -- finish <run-id>` and verify that it succeeded.
If it fails, resolve the reported gaps or report the run as incomplete.
Never invent measurements, sources or usage to pass validation.
