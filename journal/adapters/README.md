# Local telemetry adapters

Any agent can use the [shared JSON format](../README.md#optional-telemetry).
A local adapter can read an existing session log instead.

## Codex

Start the journal inside the working session with `--codex` in place of
`--counters FILE`. This also works with existing worktrees started with that flag.

The adapter locates the rollout for `CODEX_THREAD_ID` under
`CODEX_HOME/sessions` (default `~/.codex/sessions`). For usage it samples
cumulative `token_usage_record` counters from the last 4 MiB of the log.
Reported responses can lag tool calls.

For compactions it scans the full launch thread for top-level `compacted`
events. The log must contain the initial token checkpoint. A missing checkpoint,
an unreadable log or a different thread at finish leaves the measurement
unknown. Status and explicit backfill can read the original thread from
another session. Verify that the log covers the full run before backfilling.
