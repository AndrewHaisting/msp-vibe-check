import { toBlock, toRiver } from './frame.js'
import { sites } from '../engine/catalog.js'

const site = sites.find(site => site.id === 'tyler')

export function replaced(worldX, worldZ) {
  if (!site) return false
  const [left, top, right, bottom] = site.coverage
  const [x, z] = toBlock(worldX, worldZ)
  return x > left && x < right && z > top && z < bottom
}

export function standins(block) {
  for (const [x0, x1, z0, z1, top] of site?.roofs ?? []) {
    const floors = Math.max(1, Math.round((top - site.floor) / 3.6))
    const tint = floors >= 4 ? 0x9c9b97 : 0x8d5a40
    block([[x0, z0], [x0, z1], [x1, z1], [x1, z0]].map(([x, z]) => toRiver(x, z)), site.floor - 2, top, floors, tint)
  }
}
