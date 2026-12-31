# msp-vibe-check

> [!NOTE]
> The purpose of this document is to describe the structure of the repository
> and define the project's goals and non-goals.

## Goals

- Show what AI coding agents can build by creating a beautiful 3D world you
  can explore along the Mississippi River in Minneapolis.
- Experiment with a journaling API that agents use to record what they tried,
  what they saw, and why they made decisions during overnight runs.
- Give people a visual way to browse past runs and follow each agent's work
  through its decisions and screenshots.

## Non-goals

- Building and maintaining a general-purpose 3D engine.

## World authoring rules

1. Everything has a real physical scale.
2. Everything placed in the world has a geographic reference.
3. Every master has an editable source.
4. Every master can produce a standard representation for compilation.

## How we work

Overnight runs focus on authoring the world. Agents build places, model
details, and check how they look in the scene. We usually tackle changes to
the engine, viewer, and tooling in separate sessions.

Prefer existing tools, libraries, and open standards when they meet our
needs. Write custom code where it makes a difference to the experience of
exploring Minneapolis.

Start with the [four master assets and the Oven](experiments/README.md) to reproduce the latest experiments. See [How River builds Minneapolis](ARCHITECTURE.md) for the proposed architecture.

## Repository structure

```text
msp-vibe-check/
├── dashboard/    GUI for viewing live and completed runs
├── journal/      API and command-line tools for recording runs
├── runs/         Project brief and archive of past runs
├── scene/        Geography, models, materials, and rendering engine
└── viewer/       Browser interface for exploring the scene
```

### The 3D world

- [`scene/`](scene/README.md) builds the world. [Places](scene/places/) describe individual
  locations, and the [library](scene/library/) holds models and materials they share.
- [`viewer/`](viewer/) serves the scene in a browser and handles camera movement
  and controls. It also contains the [deployment guide](viewer/DEPLOY.md).

### Overnight runs

- [`runs/`](runs/) holds the [project brief](runs/PROJECT.md), which defines the
  world requirements, and a folder for each run's assignment, journal, and evidence.
- [`journal/`](journal/) defines the journal format and provides the
  [command-line tools](journal/README.md) agents use to record and verify an autonomous run.
- [`dashboard/`](dashboard/) turns those journals into a local dashboard for live
  and completed runs and a public archive of completed runs at `/runs/`.
