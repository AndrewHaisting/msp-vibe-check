# MSP Vibe Check

The **showcase world** is the 3D model of Minneapolis on `main`.
To explore it locally, run `npm ci`, then `npm run viewer`.

Each [run](runs/PROJECT.md) is an independent experiment by an AI coding agent.
We promote the best changes to the showcase world.

## Deploy the viewer

Connect this GitHub repository to [Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) with these settings.

| Setting | Value |
| --- | --- |
| Worker name | `msp-vibe-check` |
| Root directory | Repository root |
| Production branch | `main` |
| Preview branch builds | Enabled |
| Preview command | `npx wrangler preview` |
| Build command | `npm run viewer:export` |
| Deploy command | `npx wrangler deploy` |

Every push to `main`, including a merge, triggers a production build. Pushes to other branches create or update a separate preview for each branch. Both serve only the exported viewer from `dist/viewer/` at `/`.
