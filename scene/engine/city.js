import { cityBlocks, facadeMaterial } from './blocks.js'
import { skylineBatch } from './skyline.js'
import { silhouettes } from './coverage.js'

export function city(scene, maps, shadows, resident, night = { value: 0 }) {
  const material = facadeMaterial(maps, shadows, night)
  const orders = new Map()
  for (const tile of resident.tiles) {
    if (!tile.blocks) continue
    for (const block of tile.blocks) {
      const pass = block.shadowOnly ? false : block.edge ?? true
      if (!orders.has(pass)) orders.set(pass, [])
      const queue = orders.get(pass)
      if (queue.at(-1)?.key !== tile.key) queue.push({ key: tile.key, blocks: [] })
      queue.at(-1).blocks.push(block)
    }
  }
  function batch(pass) {
    return skylineBatch(cityBlocks(scene, shadows), orders.get(pass) ?? [], resident, material, pass === false)
  }
  batch(false)
  batch(true)
  const context = new Map()
  for (const { id } of resident.sites) if (orders.has(id)) context.set(id, batch(id))
  silhouettes(scene, shadows, material, resident, context)
}
