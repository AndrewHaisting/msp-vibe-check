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

When the page loads, the visitor's browser also asks the public GitHub API for open `journal/<id>` PRs and shows those finished runs as “In PR”. It needs no token. PRs from forks are ignored. If GitHub refuses the request, the archive still loads. The repository name is set in `dashboard/open-pulls.js`.

When adding a finished run, run `node dashboard/export.mjs --save-history` in a checkout with its Git history and commit the new file in `dashboard/history/`. Each file stores the short hash, commit date and subject for the run’s base-to-end range. This keeps the commit list available in shallow builds and after deleting run branches. Run `node --test dashboard/*.test.mjs` to check the archive and PR reader.
