# Minneapolis, one summer evening

Imagine you're playing a contemporary open-world game set in Minneapolis.
You were on your way somewhere else, but halfway across the Hennepin Avenue
Bridge you stop at the railing.

Across the water, the Grain Belt sign rises out of the trees. A gust reaches
the treetops on Nicollet Island. Down on the Mississippi, the last strip of
sunlight breaks up in the current. You stay there for a minute just to watch.

**Build the place that makes someone stop.**

[Create a run](#create-a-run) · [Archive a run](#archive-a-run) · [Promote changes](#promote-changes)

## The ambition

What would this stretch of the Mississippi look like in a game like GTA VI
set in Minneapolis?

Render an ordinary Minnesota summer with extraordinary attention to detail.
Someone who knows this stretch of the river should recognize it even if they
cover the sign with their hand.

This is the opening scene of a website. The first frame should earn a
visitor's attention even if they never touch a control. Moving around should
make the illusion stronger. Fly under the bridge, stop halfway and look back.
What gives the illusion away first?

And it all has to run in a web browser, on a phone.

You’re building a full-screen view of the Mississippi in Minneapolis.
Visitors start just above the water in afternoon light, looking toward the
Grain Belt sign with the Hennepin Avenue Bridge in view. They can look around
and switch between day and night from the same position. The viewer also
supports free flight for inspection.

Run `npm run viewer` in the run worktree and reload after edits. For a standalone file, rebuild
with `npm run scene` and open `scene/index.html`.

You may change the server, build and scene code to stream scenery. Load the
opening view first and have nearby detail ready before the visitor reaches
it. Release distant detail without stalls, visible pops or holes in the world.

For now, focus on the 3D environment itself. Leave cars, other road traffic
and people out of the scene. Let the river, trees and shifting light bring
the place to life.

## Your assignment

The **showcase world** is the 3D model of Minneapolis on `main`.
Your run is a chance to improve it.

Build on the existing scenery and streaming systems. When a feature recurs
across Minneapolis, make its geometry or materials reusable and keep local
details in the district. Improve the shared tools when they limit what
visitors can see or how smoothly they can explore.

Treat this as a sustained creative and engineering assignment.
Take ownership of the result. Research, build, inspect, measure,
and iterate. Exercise your own judgment about where to invest
effort. Keep looking for meaningful improvements while budget
remains. Don't stop simply because you've achieved a functional
first pass.

## Visual iteration process

Follow these steps for each substantial improvement.

1. Capture the current visual baseline.
2. Identify specific visual shortcomings.
3. Research promising solutions. Look up the real places you model.
   Seek out primary sources such as survey data, engineering drawings
   and photographs. Use them to check dimensions, elevations and what
   visitors can see. Record sources and approximations in the journal.
4. Implement an improvement.
5. Render the affected viewpoints in a browser.
6. Compare before and after from the same camera and lighting. Fly past and
   turn back. Check that the new detail reads clearly and stays in place.
7. Retain improvements and revise or discard regressions.

## Target requirements

**Prioritize performance first, scenery detail second and water surface
detail third.** When frame time is tight, simplify ripples and reflections
before sacrificing detail in the trees, trails, buildings or bridges.
The river's course, banks and changes in water level are part of the scenery.

Give the opening view just above the water and eye-level views the richest detail.
Keep the city recognizable in flight. Check the skyline, bridge profiles, tree
cover and shoreline as you climb, turn around and descend into a neighborhood.
Compare renders with photographs taken from similar heights and angles.

On a first visit over a 5 Mbps connection with 100 ms latency, visitors
should see the river and be able to move within 10 seconds.

Target 60 FPS with zero dropped frames on mobile and desktop while walking,
flying at full speed, panning, switching lighting or loading new scenery.

### Performance record

Use the [scenery helpers](../performance/README.md#adding-scenery) for close detail.
For detailed neighborhoods, use a [place](../performance/README.md#choosing-the-size-of-a-place)
and its focus route, as in [Tyler Street](../performance/README.md#tyler-street).
Keep the skyline clear. Never buy speed with extra fog, shorter sightlines
or lower resolution.

Benchmark before editing the scene and again at the end. The default ride
includes fast flight and a quick look back. For a new area, add the same
[focus route](../performance/README.md#focus-route) to both commands.

```sh
mkdir -p .overnight-viewer
npm run bench -- .overnight-viewer/base.json
```

```sh
npm run bench -- .overnight-viewer/final.json --against .overnight-viewer/base.json
```

Save each report’s `measurements` in the journal decision. Investigate
failures. Growth warnings are advisory. Verify sustained performance on a
real phone before promotion.

## Create a run

1. Choose an unused number across run folders, branches, and tags.
2. Create a worktree from the starting revision. This example uses `main`.

   ```sh
   id=006-ford-dam-night
   worktree="$HOME/.herdr/worktrees/msp-vibe-check/$id"
   git worktree add -b "runs/$id" "$worktree" main
   cd "$worktree"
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
Give the agent this brief along with the tooling checkout’s
[instructions](../AGENTS.md) and [journal CLI](../journal/README.md#start-a-journal).
Run the CLI from the scene worktree. Use `npm run journal:dry-run` in the
tooling checkout to rehearse.

## Archive a run

For each completed run, preserve the full implementation in a Git
tag and open a draft PR containing only its journal.

### Tag the run

1. Commit the implementation and required assets. Preserve recorded commits
   so the journal's links keep working. Don't rebase, squash or amend them.
2. In the run worktree, read “Finish and verify” in the guide saved for
   that run. For example, use the commands below for `006-ford-dam-night`.
   Replace the example name with your run ID. The first command prints
   the guide, the second closes the journal and the third checks the archive.

   ```sh
   npm run journal -- guide 006-ford-dam-night
   npm run journal -- finish 006-ford-dam-night
   npm run journal -- check runs/006-ford-dam-night
   ```

   If the journal is already closed, skip `finish` and run `check` again.
   A rejected run can have a complete journal. Never tag an incomplete run.
3. Review the history and journal for private material. Commit the complete
   `runs/<id>/` folder, including inputs, frames and frozen catalogs. Tag this
   commit because `endCommit` predates the finished journal. First confirm
   that `git status --short` prints nothing.
4. Run `git tag -a runs/<id> -m "Archive run <id>" HEAD` and
   `git push origin refs/tags/runs/<id>`. Verify the commit shown by
   `git ls-remote origin 'refs/tags/runs/<id>^{}'` matches the archive commit.
   On retry, reuse a matching tag. Never move or overwrite one.

### Open a journal-only draft PR

1. Fetch `origin/main`. Create a separate worktree on a new branch
   `journal/<id>` based on `origin/main`, even if the run started
   from another run. Stop if the run ID is already on main.
2. In that worktree, run
   `git restore --source=refs/tags/runs/<id> --staged --worktree -- runs/<id>/`.
   Validate the copied archive with `npm run journal -- check runs/<id>`
   using the tooling checkout if needed. Commit only that directory.
3. Check `git diff --name-status origin/main...HEAD`. Every change must be
   an addition under `runs/<id>/`. Verify `git diff --exit-code refs/tags/runs/<id> HEAD -- runs/<id>/`
   shows no differences. Keep the implementation and shared catalogs out of the PR.
4. Push `journal/<id>` and open a draft PR against `main`.
   Summarize results, measurements, rejected ideas and limitations.
   Include representative frames when available. On retry, reuse the existing
   branch and PR after verifying their contents.

Report the tag, archive commit and PR URL. If publication is blocked, report
what remains local and which step failed. Keep the run worktree intact.

## Promote changes

Push the archive tag before promoting changes to the showcase world.

- To promote the entire run, merge the original run branch into `main` with a merge commit.
- To promote selected changes, cherry-pick them onto a branch from `main` and rebase-merge the PR.
