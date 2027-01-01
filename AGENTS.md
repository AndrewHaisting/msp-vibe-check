# Development guide

Don't write automated tests. Run it and look.

## Commands

Use `./msp-vibe-check --help` to discover operations. Read the relevant
layer’s guide with `./msp-vibe-check <layer> guide`. Keep commands and
guidance in the owning layer. Support `--help` and `-h` before doing work.
Keep npm for dependency management.

Document every mobile and desktop difference in the root README under “Mobile vs. desktop” when introducing it.

## Code comments

Do not write comments in code, in any language, including shaders embedded in
strings. Do not add them back when editing. Make the code explain itself with
clear names and small functions. Put rationale in the commit message or PR
description, and lasting facts in the relevant Markdown file.

The only exceptions are text that a program needs (shebangs, tool directives,
`/* CSS */` style build placeholders), required license notices, and Python
docstrings that describe a script's purpose or usage.

## Architecture

Open ARCHITECTURE.html for layer boundaries. Keep generated artifacts in
the producing layer’s out/ and private build state in .cache/. Treat
other layers’ outputs as read-only. Publish only on explicit request.
