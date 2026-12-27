# Adding scenery

Keep the shape that makes a place recognizable visible from far away.
Add richness as the visitor approaches. For example, the Grain Belt sign
keeps its frame and lettering while [its cables](../scene/trestle.js) only
exist close up.

- Repeat a shape with [batch](../scene/model.js) so copies share a draw.
- Use [nearDetail](../scene/detail.js) for a mesh with a cheaper distant
  shape. Both shapes stay in memory.
- Use [nearby](../scene/nearby.js) for optional close details on a static
  parent. Register a small cluster with a local bounding box, range in
  metres and a function that fills a group. Build geometry inside the
  function and reuse existing materials.

```js
nearby(parent, bounds, 45, group => {
  const { box, finish } = batch(group)
  for (const [x, y, z] of joints) box(materials.dark, x, y, z, .08, .04, .08)
  finish()
})
```

The viewer indexes clusters by location, keeps the closest 32, builds at
most two per frame and releases geometry after departure. A small margin
keeps a quick reversal cheap. The group owns its geometry and instance
buffers. Materials and textures belong to the world. Keep each build small.
These accents skip reflections and shadow casting. Keep silhouettes, ground,
collision and lighting in the base model.

This bounds active clusters. Code, registration data and embedded assets
still ship with the opening page. For citywide growth, the next step is to
load district catalogs and assets on demand behind the same interface.
