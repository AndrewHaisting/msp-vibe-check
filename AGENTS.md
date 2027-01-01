# Development guide

Don't write automated tests. Run it and look.

## Commands

Give each layer with runnable tools an npm script named for the layer.
Keep usage beside the implementation. Every public command and subcommand
supports `--help` and `-h` with a working example and exits successfully
before doing any work. Link related commands from the layer's help.

Document every mobile and desktop difference in the root README under “Mobile vs. desktop” when introducing it.

## Code comments

Do not write comments in code, in any language, including shaders embedded in
strings. Do not add them back when editing. Make the code explain itself with
clear names and small functions. Put rationale in the commit message or PR
description, and lasting facts in the relevant Markdown file.

The only exceptions are text that a program needs (shebangs, tool directives,
`/* CSS */` style build placeholders), required license notices, and Python
docstrings that describe a script's purpose or usage.

## Landmark workflows

Read ARCHITECTURE.html for the layers and package.json for commands.
Edit the source in library/<place>/<tool>. When promoting a master, update its
source, master.glb.gz (`gzip -n -c`) and library/SHA256SUMS together. Treat out/
as disposable. Copy the C3 compiler before modifying it.
Historical briefs in experiments/ describe past assignments.
