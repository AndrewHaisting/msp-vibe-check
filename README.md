# msp-vibe-check

Fly around Minneapolis and inspect the models that make up the city.

## Humans

With Node 24, Blender 5.3.1 and `uv` on macOS, run

```sh
npm ci
./msp-vibe-check build
./msp-vibe-check viewer world
```

Open the printed viewer URL to fly. Explore the [architecture guide](https://msp-vibe-check.ahaisting.workers.dev/architecture)
or open [ARCHITECTURE.html](ARCHITECTURE.html) locally.

## Agents

Start with `./msp-vibe-check --help`.

## Mobile vs. desktop

Desktop uses the keyboard and mouse. Click to lock the mouse and show the
crosshair. Click again or press Escape to release. On mobile, drag to look,
pinch to zoom and use the stick and lift buttons. Touch controls fade after
release. Both modes share the same scene and instruments. See the
[viewer guide](viewer/GUIDE.md) for controls.

On the architecture page, comments sit beside directory and file names on
wide screens and below them on narrow screens.
