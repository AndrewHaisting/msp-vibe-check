# MSP Vibe Check

Explore Minneapolis in 3D. To start locally, run `npm ci`, then `npm run viewer`.

Each [run](runs/PROJECT.md) is an independent experiment by an AI coding agent.
We promote the best changes to the [showcase world](runs/PROJECT.md#your-assignment).

Browse finished journals at `/runs` on the deployed site, including those in open
journal PRs. To see live and finished runs together, run `npm run dashboard` and
open http://127.0.0.1:4600/. To inspect a specific run, use
`npm run dashboard -- 005-one-river`.

**Open viewer** on a live run shows its last commit in 3D. Close that tab while
the run is benchmarking, since both use the GPU.

[Deploy the viewer and journals](viewer/DEPLOY.md)

[Benchmark an overnight run without a phone](runs/PROJECT.md#performance-record)
