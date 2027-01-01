# Deploy

The deploy layer packages the static site from `viewer/out/site/` for
Cloudflare and handles previewing and publishing.

## Quick start

```sh
./msp-vibe-check build
./msp-vibe-check deploy cloudflare
```

This creates a local copy in `deploy/out/cloudflare/` and leaves the site
unpublished. Packaging compresses GLBs with gzip and checks the 25 MiB
file limit. The Worker serves models at their original GLB URLs.

## Preview and verify

Run `./msp-vibe-check deploy cloudflare --preview` to serve the package
locally with Wrangler. Use `./msp-vibe-check deploy cloudflare --dry-run`
to check the package without publishing.

## Publishing

Publish from a Mac with Blender 5.3.1, `uv` and a Wrangler login.

```sh
./msp-vibe-check build
./msp-vibe-check deploy cloudflare --publish
```

This uploads the local build, committed or not. Commit and push first to keep
GitHub and the live site in step. Pushing to GitHub does not publish.

Cloudflare's Workers Builds cannot build the site because its machines lack
Blender. Keep the repository disconnected in the Worker's build settings.
