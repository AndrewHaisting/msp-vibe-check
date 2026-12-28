import { shopsBlock, millBlock } from './geography/main-street.js'
import { cinemaBlock } from './geography/main-street.js'
import { campusBlock, islandHouse } from './geography/island-yards.js'
import { guthrieBlock, westMills } from './geography/mill-blocks.js'
import { station, offset } from './geography/raceway.js'
import { skylineBatch } from './engine/skyline.js'
import { seedRandom } from './model.js'
import buildings from './assets/flight/city.bin'
import { district } from './district.js'
import { energyBlock } from './geography/energy-site.js'
import { bruininksBlock } from './geography/campus.js'
import { museumBlock } from './geography/museum-site.js'
import { parcels, silhouettes } from './engine/coverage.js'
import { cityBlocks } from './engine/blocks.js'
import plan from './plan.json'
import heights from './roofs.json'

export function city(scene, maps, shadows, resident) {
  const { tiles, sites } = resident
  const city = cityBlocks(scene, maps, shadows)
  const occluders = cityBlocks(scene, maps, shadows)
  const locate = parcels(sites)
  const context = new Map()
  function districtGroup(x, z) {
    const owner = locate(x, z)
    if (!owner) return city
    if (owner.replaced) return
    if (!context.has(owner.id)) context.set(owner.id, cityBlocks(scene, maps, shadows))
    return context.get(owner.id)
  }
  const random = seedRandom(9392)
  const tints = [0xad907b, 0x9b8776, 0x965f44, 0xa6977f, 0xb29b80, 0x876557, 0x957465, 0xcebc9c]
  const podium = {
    93680819: [9.1, 21.4],
    140885484: [11.4, 25.5],
    718232906: [12, 30],
    120623700: [12.4, 21.8],
    125437526: [8, 28],
    65863411: [7.5, 14.2],
  }
  for (const { id, levels, outline } of plan.buildings) {
    if (outline.length < 3 || id === 65863452) continue
    const [base, top] = podium[id] ?? heights[id] ?? [6.8, 6.8 + (Number(levels) || 2) * 3.36 + 0.31]
    const floors = podium[id]
      ? Math.round((top - base) / 3.54)
      : Number(levels) || Math.max(1, Math.round((top - base) / 3.49))
    const hue = tints[Math.floor(random() * tints.length)]
    const kind = random() > 0.4 ? 0 : 1
    if (id === 1499667524 || id === 324307572) continue
    if (id === 39771719 || id === 80313504 || islandHouse(outline) || campusBlock(id) || cinemaBlock(id)) occluders.block(outline,base,top,floors,hue,kind)
    else if (id !== 23125944 && outline.some(([, z]) => z <= 80)) {
      const mean = axis => outline.reduce((sum, point) => sum + point[axis], 0) / outline.length
      districtGroup(mean(0), mean(1))?.block(outline, base, top, floors, hue, kind)
    }
  }
  function neighborhood(path, ...rest) {
    let x = 0, z = 0
    for (const [u, v] of path) {
      x += u / path.length
      z += v / path.length
    }
    const s = station(x, z), v = -offset(x, z)
    if (x === 606 && z === 71.625) return
    const custom = energyBlock(x,z) || bruininksBlock(x,z) || museumBlock(x, z) || shopsBlock(x, z) || millBlock(x, z) || westMills(s, v) || guthrieBlock(s, v)
    const group = custom ? occluders : districtGroup(x, z)
    group?.block(path, ...rest)
  }
  district(buildings, neighborhood, occluders.block)
  occluders.finish(true)
  const lights = city.finish()
  skylineBatch(cityBlocks(scene, maps, shadows), tiles.filter(tile => tile.blocks), resident, lights.mesh.material)
  const distant = silhouettes(scene, shadows, lights.mesh.material, sites, context)
  return (n) => {
    lights(n)
    distant(n)
  }
}
