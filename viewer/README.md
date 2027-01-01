# Stadium inspection

Run `npm run viewer -- --a1 out/stadium-three/master.glb`. Optionally add `--a2 second.glb`. Open the printed local URL. Use Sections to show or hide groups, drag to rotate, scroll to approach, and double-click a surface to select it. Fit frames the whole model. Distance presets from 10 m up target the origin. Closer presets use a selected surface.

Fly uses WASD and Q/E. Shift accelerates. Walk uses WASD at constant height without collisions. Double-click the pavement before selecting Walk to start 1.65 m above that point. N switches lighting. H hides controls. Stats count submitted scene triangles and draws including both passes of double-sided transparent surfaces, excluding bloom. GPU instances count submitted instances of instanced meshes, including any off-screen members in a visible batch.

Run `npm run viewer -- capture --a1 out/stadium-three/master.glb --poses poses.json --out evidence` to capture day and night views in Chrome. The poses file is optional. Example in exported meters follows.

```json
{"west":{"eye":[-235,25,0],"target":[-110,27,0]},"aerial":{"eye":[-310,260,270],"target":[0,15,0]}}
```
