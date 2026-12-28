import { shopsBlock, millBlock, cinemaBlock } from './main-street.js'
import { campusBlock, islandHouse } from './island-yards.js'
import { guthrieBlock, westMills } from './mill-blocks.js'
import { station, offset } from './raceway.js'
import { seedRandom } from '../library/random.js'
import { energyBlock } from './energy-site.js'
import { bruininksBlock } from './campus.js'
import { museumBlock } from './museum-site.js'
import plan from '../plan.json' with { type: 'json' }
import heights from '../roofs.json' with { type: 'json' }
import { outlines } from './building-plans.mjs'

export const neighborhoods = {
  'north-loop': [-566, 657],
  'warehouse-district': [-92, 985],
  'north-washington': [-1465, 559],
  'broadway-west': [-1812, 177],
  'lowry-west': [-3185, -381],
  'near-north': [-1711, 1605],
  'harrison': [-753, 2472],
  'bryn-mawr': [-412, 3175],
  'downtown-west': [380, 1288],
  'loring-park': [642, 2430],
  'stevens-square': [1487, 2512],
  'elliot-park': [1510, 1425],
  'cedar-riverside': [2100, 220],
  'riverside-avenue': [2742, -449],
  'seward': [3402, 232],
  'ventura-village': [2300, 1720],
  'washington-avenue': [320, 472],
  'south-fifth': [676, 852],
  'gateway': [126, 610],
  'mill-district': [883, 68],
  'downtown-east': [1260, 535],
  'mill-ruins': [534, 161],
  'nicollet-island': [-192, -118],
  'central-avenue': [78, -750],
  'saint-anthony-main': [413, -416],
  'marcy-holmes': [718, -1047],
  'pillsbury': [924, -673],
  'dinkytown': [1407, -1457],
  'campus-east': [2183, -1411],
  'campus-west': [2125, -580],
  'stadium-village': [2912, -1798],
  'prospect-park': [3373, -1156],
  'como': [1322, -2421],
  'southeast-industrial': [2148, -2479],
  'beltrami': [208, -2116],
  'mid-city-industrial': [801, -3071],
  'saint-anthony-east': [4, -1321],
  'tyler-street': [-662, -2054],
  'saint-anthony-west': [-738, -839],
  'boom-island': [-905, -366],
  'sheridan': [-1593, -949],
  'bottineau': [-2294, -845],
  'marshall-street': [-2817, -934],
  'lowry-east': [-3265, -1310],
  'holland': [-1768, -1789],
  'logan-park': [-1005, -1696],
  'lyndale-avenue': [-131, 2014],
  'hennepin-avenue': [246, 1751],
  'east-town': [1451, -176],
}

function distribute() {
  const groups = Object.entries(neighborhoods).map(([id, [x, z]]) => ({ id, x, z, plans: [] }))
  function store(path, ...section) {
    const mean = axis => path.reduce((sum, point) => sum + point[axis], 0) / path.length
    const x = mean(0), z = mean(1)
    let closest, best = Infinity
    for (const area of groups) {
      const distance = (x - area.x) ** 2 + (z - area.z) ** 2
      if (distance >= best) continue
      best = distance
      closest = area
    }
    closest.plans.push([path, ...section])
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
    if (id === 39771719 || id === 80313504 || islandHouse(outline) || campusBlock(id) || cinemaBlock(id)) store(outline, base, top, floors, hue, kind, false, true)
    else if (id !== 23125944 && outline.some(([, z]) => z <= 80)) store(outline, base, top, floors, hue, kind)
  }
  for (const [path, base, top, floors, color, kind, raised] of outlines) {
    let x = 0, z = 0
    for (const [u, v] of path) {
      x += u / path.length
      z += v / path.length
    }
    const s = station(x, z), v = -offset(x, z)
    if (x === 606 && z === 71.625) continue
    const custom = energyBlock(x, z) || bruininksBlock(x, z) || museumBlock(x, z) || shopsBlock(x, z) || millBlock(x, z) || westMills(s, v) || guthrieBlock(s, v)
    store(path, base, top, floors, color, kind, raised, Boolean(custom))
  }
  return new Map(groups.map(({ id, plans }) => [id, plans]))
}

export const roofPlans = distribute()
