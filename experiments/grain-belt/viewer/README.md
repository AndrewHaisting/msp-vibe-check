# Grain Belt inspection viewer

Run `npm ci` at the worktree root. Run the commands below from `experiments/grain-belt`. The local server prints a loopback URL. Supply only the author's GLB during construction. For A2 use `--a2` instead.

```sh
node viewer/server.mjs --a1 submission/dist/master.glb
```

Use `--port 4174` to choose a fixed port. Reload after rebuilding the GLB. Restart the server after changing the viewer itself. Only the named files are served. Supply trusted, self-contained glTF 2.0 binaries with standard PBR materials, embedded PNG or JPEG textures, and no external decoder requirements. The viewer uses Three.js GLTFLoader. Keep embedded lights out of submissions. Day disables material emission. Night restores the exported intensity and adds bloom. Both use the same environment map, 50° vertical field of view and ACES tone mapping.

## Compare frozen masters

Pass both paths after both authors finish. Substitute the frozen GLBs for the two synthetic exports in this example.

```sh
node viewer/server.mjs --a1 toolchains/out/A1.glb --a2 toolchains/out/A2.glb
```

Both files stay resident for instant switching. Click A1 or A2 to switch without changing the camera. If either file fails to load, try each alone to isolate format or GPU memory problems. Fit frames the active model from +Z. Press it once before comparing if you need a new framing.

- Drag to orbit. In Fly mode drag to look around. Use WASD to move, Q/E to descend or climb and Shift for speed. Scroll to change the range.
- Distance buttons from 500 m to 10 m use the frame origin and current viewing direction. For a straight-on view press F first. For 1 m and 10 cm, double-click a visible surface and choose the distance. Without a selection those buttons try a ray through the center pixel. Picking measures geometric surfaces and can hit transparent triangles.
- Save the current surface view with Shift+1 (lamp), Shift+2 (bracket) or Shift+3 (joint). Recall with 1, 2, 3 or the study buttons. The positions stay fixed across submissions even when surfaces differ. Use **Save views** before reload to download the session's studies for scripted captures.
- N toggles lighting, H hides or restores controls and F fits the model. **Capture** saves the current image without the interface.

## Automated evidence

Use Google Chrome, or set `CHROME_PATH` to a compatible Chromium executable. The capture command starts and stops its own server. It captures a common fit from the first model and any additional named poses, in both lighting modes at 1600 × 900. Use a separate output directory per iteration. Single-author mode accepts either flag alone.

```sh
node viewer/capture.mjs --a1 submission/dist/master.glb --out submission/evidence
node viewer/capture.mjs --a1 toolchains/out/A1.glb --a2 toolchains/out/A2.glb --poses studies.json --out /tmp/comparison
```

The optional JSON contains named eye and target coordinates in local meters. Use the downloaded studies or write poses directly.

```json
{
  "front": { "eye": [0, 0, 50], "target": [0, 0, 0] },
  "underside": { "eye": [8, -13, 12], "target": [0, 0, 0] }
}
```

After generating both synthetic toolchain fixtures, run `node --test viewer/viewer.test.mjs` to check isolation, lighting, switching, distance controls, bookmark recall and flight. These checks do not validate the glTF specification.

## Blind comparison

After both researchers finish, from the grain-belt directory run `node phase-2b/review.mjs`. The local server requires all six GLBs from each compiler. Keep those outputs immutable during review. The first launch creates a private randomized order in phase-2b/reviews/comparison/private.json. Restarting resumes that study. Keep this file private until voting ends.

Switch A/B without moving the camera. Click the trial distance to reset. Open Vote & notes to choose a verdict or save an observation with the current camera, side and lighting. Click a saved note to return to that view. Votes save immediately. Next becomes available after saving a verdict. The last trial reports completion once all six votes are saved.

Run `node --test viewer/viewer.test.mjs phase-2b/review.test.mjs` to check both modes with sample models.
