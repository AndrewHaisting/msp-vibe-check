# msp-vibe-check

Run `npm ci` with Node 24.21.0, then `npm run` to discover commands.
Use `npm run <layer> -- --help` for examples. Start with `npm run oven -- --help`.

- [ARCHITECTURE.html](ARCHITECTURE.html): the layers and what passes between them
- [library](library/): landmark sources and reviewed masters
- [oven](oven/): compiles masters into something affordable to draw
- [viewer](viewer/README.md): world viewer and stadium inspector
- [research](research/): references and attribution for each place
- [experiments](experiments/): past briefs and results, including [oven measurements](experiments/oven.md)

## Mobile vs. desktop

The only difference is how you fly in the [world viewer](viewer/README.md).
Desktop uses the keyboard and mouse. Mobile uses a thumbstick, lift and fast
buttons, drag to look and pinch to zoom. Touch controls appear on contact and fade after release. Both use the same world, renderer,
quality settings, instruments, grid, destinations and orbit mode.

Document every future mobile and desktop difference in this section when it ships.
