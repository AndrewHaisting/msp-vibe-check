# Deploy the viewer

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

Every push to `main`, including a merge, triggers a production build. Pushes to other branches create or update a separate preview for each branch. Both serve the viewer at `/` and the completed run archive at `/runs/` from `dist/viewer/`. Run `npm run viewer:export` and `npx wrangler dev` to preview both routes locally.

The archive reads finished journals from the checkout. It includes the four dashboard instruction documents when present, cited sources, frames and recorded usage. The live dashboard and session logs stay local.

The build reads each finished run’s commit list from local Git history. If the history is missing, it fetches the archive tag `runs/<id>` from `origin`. If Git cannot read the history after the fetch, the build logs a warning and publishes the journal without a commit list. The local dashboard uses only local history.

Run `node --test dashboard/*.test.mjs` to check the archive and dashboard.
