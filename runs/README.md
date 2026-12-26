# Runs

This README explains how to create, archive, and promote a run.

## Create

1. Choose an unused number across run folders, branches, and tags.
2. Create a worktree from the starting revision. This example uses `main`.

   ```sh
   id=006-ford-dam-night
   git worktree add -b "runs/$id" "../$id" main
   cd "../$id"
   npm ci
   mkdir -p "runs/$id/inputs"
   ```

3. Write `runs/$id/inputs/prompt.md`. Commit only that file.

   ```sh
   git add "runs/$id/inputs/prompt.md"
   git commit -m "docs(runs): record $id prompt" -- "runs/$id/inputs/prompt.md"
   ```

4. Set the token limit in the agent harness. Open the agent in the worktree.
   Send `Run runs/006-ford-dam-night`.

Keep prompts, sources, and images safe to publish. Exclude credentials,
private notes, and raw transcripts.

### Older snapshots

If the snapshot lacks tooling, run `npm ci` in a separate checkout (Node 22+).
Give the agent that checkout’s [instructions](../AGENTS.md),
[brief](PROJECT.md), and [journal CLI](../journal/README.md#start-a-journal).
Run the CLI from the scene worktree. Use `npm run journal:dry-run` in the
tooling checkout to rehearse.

## Archive

1. Verify that [`finish`](../journal/README.md#finish-and-verify) succeeded.
2. Commit the journal and frames. Confirm `git status --short` prints nothing.
3. Tag the final commit. Push the tag before promotion.

   ```sh
   id=006-ford-dam-night
   git tag -a "runs/$id" -m "Archive run $id"
   git push origin "refs/tags/runs/$id"
   ```

Keep the tag fixed. Journal entries reference the original commits.

## Promote

- **Entire run:** Merge the original run branch into `main` with a merge commit.
- **Selected changes:** Cherry-pick them onto a branch from `main` and rebase-merge the PR.
