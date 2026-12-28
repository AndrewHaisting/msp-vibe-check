import { gunzipSync } from 'node:zlib'
import { DoubleSide, MeshBasicMaterial, Scene } from 'three'
import { cachedCity } from '../engine/cache.mjs'
import { readTile } from '../engine/packet.js'
import { readShape, drawShape } from '../engine/shapes.js'

export async function geometryCatalog() {
  const assets = new Map()
  const { tiles, sites } = await cachedCity((key, data) => assets.set('./' + key, data))
  const frames = new Map(sites.map(site => [site.id, site]))
  return { tiles, sites, assets, frames }
}

export function structuralGeometry(catalog) {
  const spans = new Set(['section', 'riveted', 'profile', 'wearing', 'lining', 'aluminum', 'ashlar'])
  return tiledGeometry((page, id) => id === 'grain-belt-sign' || id === 'west-river-wall' || id === 'hennepin-avenue-bridge' || spans.has(page.surface), catalog)
}

export async function tiledGeometry(include, catalog) {
  const { tiles, assets, frames } = catalog ?? await geometryCatalog()
  const scene = new Scene()
  const surface = new MeshBasicMaterial({ side: DoubleSide })
  const solid = new MeshBasicMaterial()
  for (const tile of tiles) {
    const parts = tile.url ? readTile(gunzipSync(assets.get(tile.url))) : []
    if (tile.sheets) parts.push(...readTile(gunzipSync(assets.get(tile.sheets.url))))
    for (const { id, pages } of parts) {
      const { origin, heading } = frames.get(id) ?? { origin: [0, 0], heading: 0 }
      const finest = new Map()
      for (const page of pages) {
        if (page.variant && (page.range ?? Infinity) < (finest.get(page.variant) ?? Infinity))
          finest.set(page.variant, page.range)
      }
      for (const page of pages) {
        if (!page.attributes || page.reflect === 'mirror' || !include(page, id)) continue
        if (page.variant && page.range !== finest.get(page.variant)) continue
        const shape = readShape(page, page.data ?? gunzipSync(assets.get(page.url)))
        const pattern = page.pattern && readShape(page.pattern, gunzipSync(assets.get(page.pattern.url)))
        const mesh = drawShape({ ...page, book: undefined }, shape, page.drape || page.surface === 'ashlar' ? surface : solid, pattern)
        mesh.layers.enableAll()
        mesh.userData.owners = page.owners ?? [id]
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
