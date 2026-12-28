import { gunzipSync } from 'node:zlib'
import { Scene } from 'three'
import { cachedCity } from '../engine/cache.mjs'
import { readTile } from '../engine/packet.js'
import { readShape, drawShape } from '../engine/shapes.js'

export async function tiledGeometry(include) {
  const assets = new Map()
  const { tiles, sites } = await cachedCity((key, data) => assets.set('./' + key, data))
  const frames = new Map(sites.map(site => [site.id, site]))
  const scene = new Scene()
  for (const tile of tiles) {
    const parts = tile.url ? readTile(gunzipSync(assets.get(tile.url))) : []
    if (tile.sheets) parts.push(...readTile(gunzipSync(assets.get(tile.sheets.url))))
    for (const { id, pages } of parts) {
      const { origin, heading } = frames.get(id) ?? { origin: [0, 0], heading: 0 }
      for (const page of pages) {
        if (!page.attributes || !include(page, id)) continue
        const shape = readShape(page, page.data ?? gunzipSync(assets.get(page.url)))
        const pattern = page.pattern && readShape(page.pattern, gunzipSync(assets.get(page.pattern.url)))
        const mesh = drawShape({ ...page, book: undefined }, shape, null, pattern)
        mesh.name = (id ?? tile.key) + ' · ' + page.surface
        mesh.position.set(origin[0], 0, origin[1])
        mesh.rotation.y = heading
        scene.add(mesh)
      }
    }
  }
  scene.updateMatrixWorld()
  return scene
}
