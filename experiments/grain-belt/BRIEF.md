# Build the restored Grain Belt sign from scratch

The goal is a browser-based model of Minneapolis that autonomous agents will build and revisit over years. A visitor flying 200 m above the river should recognize the landmark, descend beside it, circle behind it and get close enough to see how a lamp attaches. Push the master as far as this Mac can comfortably display in the shared viewer. No triangle or file-size target. Leave phone checks to the user at the end.

Start with the [shared research index](../../research/grain-belt/README.md) and your assigned toolchain. Create your own geometry, outlines and materials from the real landmark. Do not consult the existing implementation, previous renders, repository history or other submissions. You may research additional sources. In `submission/references.md`, record URLs, what they changed and uncertainties. Licensed textures are allowed with provenance. Do not use a premade sign or project a reference photograph onto a billboard.

## How far to take it

Build the whole structure from the supports through the top of the frame. Check proportions early, then keep revisiting the weakest visible area. Match August 2026, including visible weathering. Omit the rear sign box unless you find a post-restoration photo that shows it. Earlier damage may have been repaired.

At night use the classic green frame, red diamond, warm letters and pale yellow cap. Keep those groups and the M emblem independently recolorable. Reuse a shared mesh for each repeated part.

| View | What should survive inspection |
|---|---|
| 500 and 200 m | Distinctive cap, tilted diamond, open support structure and night outline. Check legibility against the real apparent size. |
| 50 m | Letter shapes, spacing, proportions, color, double contours and lit versus unlit regions. |
| 10 m | Folded rim, panel joints, framing, cross-bracing, backs of letters where visible and plausible connections. Orbit behind and below. |
| 1 m | Globe and socket profiles, tube supports, fasteners, panel edges, cable routing and material transitions. Look for floating hardware. |
| 10 cm from a surface | Show three close studies shared across variants. Inspect a letter lamp meeting its socket, a tube mounting bracket and a rear steel connection. Show contact, thickness, edge treatment and plausible finish variation. |

Prioritize details that change the view in motion. Repeat the same construction quality across comparable parts. Use geometry where silhouettes or parallax matter. Use surface detail where it works. Skip invisible internals. Label inferred connections and wear. Do not invent precision or spend the budget chasing an exact bulb count.

Match photographed features as accurately as possible. For the tube bracket and rear connection, aim for believable construction unless close photographs establish the details.

## Phase 1 assignment

Your job now is to create the most convincing editable master you can. The shared pipeline will handle delivery costs later. Stop after step 1. Do not generate lighter copies, tune for phones or start repair until explicitly resumed.

## Budget and sequence

Only 400,000 tokens of uncached input plus output are available now. The remaining 100,000 are reserved for a separate phase. In **each stage**, keep improving the weakest visible area until roughly 10% remains. Use that last portion for a clean rebuild, inspection and handoff notes.

1. **Master · 400,000 tokens.** Read the [contract](ASSET-CONTRACT.md) and [review procedure](EVALUATION.md). Use the [inspection viewer and capture commands](viewer/README.md) with your own GLB only. Block out the whole structure, export early, and inspect every scale in motion by day and night. Iterate against photographs. Freeze the master and pause.
2. **Shared automatic pass.** The coordinator tests automatic alternatives from the frozen exports alone. The number of levels is open. This costs no authoring tokens.
3. **Repair · 100,000 tokens.** Continue in this conversation. Restoring prior context is accounted separately. Only if explicitly resumed, inspect the selected copies and address the agreed issues. Tune available settings or supply targeted substitutes. Preserve the master and automatic outputs.

Future agents will integrate terrain, foliage, reflections, weather, lighting and spatial streaming. Leave those systems to the viewer and world. Keep the asset easy to relight and edit.
