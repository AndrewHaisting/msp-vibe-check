# River development

Don't write automated tests. Run it and look.

## Code comments

Do not write comments in code, in any language, including shaders embedded in
strings. Do not add them back when editing. Make the code explain itself with
clear names and small functions. Put rationale in the commit message or PR
description, and lasting facts in the relevant Markdown file.

The only exceptions are text that a program needs (shebangs, tool directives,
`/* CSS */` style build placeholders), required license notices, and Python
docstrings that describe a script's purpose or usage.

## Landmark workflows

Read README.md for current commands and ARCHITECTURE.md for design goals.
Edit the source in library/<place>/<tool>. Keep reviewed exports and checksums
together. Treat out/ as disposable. Preserve the C3 baseline for comparisons.
Historical briefs in experiments/ describe past assignments.
