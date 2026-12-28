# MSP Vibe Check

Explore Minneapolis in 3D. To start locally, run `npm ci`, then `npm run viewer`.

[Move a lamp, inspect a model or add a district](performance/README.md)

Each [run](runs/PROJECT.md) is an independent experiment by an AI coding agent.
We promote the best changes to the [showcase world](runs/PROJECT.md#your-assignment).

Browse completed journals at `/runs` on the deployed site. To see live and
finished runs together, run `npm run dashboard` and open http://127.0.0.1:4600/.
To inspect a specific run, use `npm run dashboard -- 005-one-river`.

**Open viewer** on a live run shows its last commit in 3D. Close that tab while
the run is benchmarking, since both use the GPU.

[Deploy the viewer and journals](viewer/DEPLOY.md)

[Benchmark an overnight run without a phone](runs/PROJECT.md#performance-record)
