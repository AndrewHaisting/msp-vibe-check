# MSP Vibe Check

This README introduces MSP Vibe Check, a 3D model of Minneapolis built by AI coding agents.

## Deploy the viewer

Connect this GitHub repository to [Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) with these settings.

| Setting | Value |
| --- | --- |
| Worker name | `msp-vibe-check` |
| Root directory | Repository root |
| Production branch | `main` |
| Preview branch builds | Disabled |
| Build command | `npm run viewer:export` |
| Deploy command | `npx wrangler deploy` |

Every push to `main`, including a merge, triggers a production build. Wrangler serves the exported viewer at `/` on the Worker's `workers.dev` URL. Only `dist/viewer/` is published.
