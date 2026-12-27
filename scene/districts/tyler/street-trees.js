import area from './around.json' with { type: 'json' }
import records from './street-trees.json' with { type: 'json' }
import { species } from '../../library/species.js'

const thisYear = 2026
const growthPerYear = .35

export function estimatedHeight(kind, trunk, year) {
  const inches = trunk + (thisYear - year) * growthPerYear
  return Math.max(species[kind].height[0], 17.5 * (1 - Math.exp(-inches / 14)))
}

const verge = 1
const pairs = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] / 10, flat[i * 2 + 1] / 10])
const streets = area.roads.filter(([width]) => width > 8).map(([width, flat]) => ({ clear: width / 2 + verge, path: pairs(flat) }))

export function besideRoads(x, z) {
  for (const { clear, path } of streets) for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1], dx = path[i][0] - a, dz = path[i][1] - b, along = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)
    if (!(along >= 0 && along <= 1)) continue
    const u = a + dx * along, v = b + dz * along, distance = Math.hypot(x - u, z - v)
    if (distance >= clear || distance < .01) continue
    x = u + (x - u) * clear / distance
    z = v + (z - v) * clear / distance
  }
  return { x, z }
}

export const streetTrees = records.map(([kind, x, z, trunk, year]) => ({
  kind, ...besideRoads(x, z), height: estimatedHeight(kind, trunk, year), observed: `Park Board tree inventory, ${year}, trunk ${trunk} in wide`,
}))

export function matchCrowns(crowns, reach = 4) {
  const free = new Set(crowns)
  const planted = streetTrees.map(tree => {
    const near = [...free].map(crown => [Math.hypot(crown[0] - tree.x, crown[1] - tree.z), crown]).filter(([distance]) => distance < reach).sort((a, b) => a[0] - b[0])[0]?.[1]
    if (!near) return tree
    free.delete(near)
    return { ...tree, height: near[2] }
  })
  return { planted, rest: [...free] }
}
