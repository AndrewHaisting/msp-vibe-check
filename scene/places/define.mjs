export function definePlace({ heading = 0, distant, ...site }, groups) {
  const [x, z] = site.origin
  const c = Math.cos(heading), s = Math.sin(heading)
  function recipe(group) {
    for (const [surface, builders] of Object.entries(groups))
      group(surface, ...[builders].flat())
  }
  recipe.local = ([u, y, v]) => [(u - x) * c - (v - z) * s, y, (u - x) * s + (v - z) * c]
  if (!distant) return { ...site, heading, recipe }
  function skyline(group) {
    group('skin', ...[distant].flat())
  }
  skyline.local = recipe.local
  return { ...site, heading, recipe, distant: skyline }
}
