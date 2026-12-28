import { Box3, Vector3 } from 'three'

function order(tile) {
  const [i, j] = tile.key.split(',').map(Number)
  return 5 * i - 2 * j
}

function crop(geometry, bins) {
  return visible => {
    if (!visible) return geometry.setDrawRange(0, geometry.index.count)
    let lo = 0, hi = bins.length - 1
    while (lo <= hi && !visible(bins[lo].box)) lo++
    while (hi > lo && !visible(bins[hi].box)) hi--
    const first = lo ? bins[lo - 1].end : 0
    geometry.setDrawRange(first, lo > hi ? 0 : bins[hi].end - first)
  }
}

export function skylineBatch(builder, tiles, book, material, shadowOnly = false) {
  const bins = [], parts = []
  const surface = 'facade'
  const sheet = { surface, attributes: true, ends: [], owners: [], sources: [], tiles: [], parts,
    shader: 'scene/library/facade.glsl', texture: 'Sky and roof reflections' }
  const point = new Vector3()
  for (const tile of tiles.slice().sort((a, b) => order(a) - order(b))) {
    const box = new Box3()
    for (const { owner, source, path, base, top, floors, tint, kind, raised } of tile.blocks) {
      const start = builder.count, vertex = builder.vertices
      builder.block(path, base, top, floors, tint, kind, raised)
      if (builder.count === start) continue
      for (const [u, v] of path) {
        box.expandByPoint(point.set(u, base > 3 && !raised ? 1 : base, v))
        box.expandByPoint(point.set(u, top, v))
      }
      const triangles = (builder.count - start) / 3
      const last = parts.at(-1)
      const same = last && last.key === tile.key && last.owner === owner && last.source === source
      const part = same ? last : { key: tile.key, owner, source, tier: 0, surface, vertices: 0, triangles: 0,
        url: tile.key + '/' + owner + (shadowOnly ? '/occluder/' : '/facade/') + start }
      part.vertices += builder.vertices - vertex
      part.triangles += triangles
      if (!same) {
        parts.push(part)
        sheet.sources.push(source)
        sheet.owners.push(owner)
        sheet.tiles.push(tile.key)
      }
      sheet.ends[parts.length - 1] = builder.count / 3
    }
    if (!box.isEmpty()) bins.push({ box: box.expandByScalar(1.5), end: builder.count })
  }
  if (!parts.length) return
  const draw = builder.finish(shadowOnly, material)
  const mesh = draw?.mesh
  if (mesh) {
    mesh.userData.crop = crop(mesh.geometry, bins)
    mesh.userData.source = { page: sheet, surface }
  }
  const indexWidth = builder.indexWidth
  for (const part of parts) {
    part.memory = part.vertices * 56 + part.triangles * 3 * indexWidth
    book.add(part.key, part.owner, part, mesh, true)
  }
  return draw
}
