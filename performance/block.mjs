import { gunzipSync } from 'node:zlib'
import { decodeManifest } from '../scene/engine/manifest.js'
import { mountBulkhead } from '../scene/library/bulkhead.mjs'
import { strand } from '../scene/library/bistro.mjs'
import { STEEL, GALVANIZED, WOOD } from '../scene/library/mason.js'
import { places } from '../scene/places/index.mjs'
import { streetHeight } from '../scene/places/tyler/ground.js'
import { garden } from './garden.mjs'
import { scenario, quarters } from './scenarios.mjs'

const columns = [0, -4, 4, -2, 2, -6, 6, -1, 1, -3, 3, -5, 5, -7, 7]
const rows = [0, 1, -1, 2, -2, 3, -3, 4]
const casing = 0x335455
const rear = 21.8, front = 17.8
const bays = 32, pitch = 4, anchor = -46.6
const axis = index => anchor + pitch * (index - bays / 2)
const datum = x => streetHeight(x, rear)
export const focal = { x: anchor, y: datum(anchor) + 1.65, z: rear - .1634 }

function booth(make, x, y, bay, tier) {
  const left = x - 1.84, right = x + 1.84, top = y + 3.94
  for (const u of [left, right]) {
    for (const z of [front, rear]) {
      const floor = tier ? y : streetHeight(u, z)
      if (!tier) make.box(GALVANIZED, u - .157, u + .157, floor - .04, floor + .042, z - .146, z + .146, 0x8a887a, bay, 29)
      make.box(STEEL, u - .033, u + .033, floor + .02, top + .08, z - .04, z + .04, casing, 15, 45)
    }
    make.box(STEEL, u - .034, u + .034, top, top + .086, front, rear, casing, 7, 39)
    for (const direction of [-1, 1]) {
      const z = direction > 0 ? rear : front
      make.beam(STEEL, [u, top - .5, z], [u, top, z - .43 * direction], .046, .052, 0x666e65, 17, [1, 0, 0], 35)
    }
  }
  for (const z of [front, rear])
    make.box(STEEL, left, right, top - .084, top, z - .04, z + .04, casing, 17, 34)
  for (const u of [left + .052, x, right - .052])
    make.box(STEEL, u - .034, u + .034, y + .33, top, rear + .06, rear + .101, 0x4b5651, 14, 39)
  make.box(STEEL, left, right, y + .295, y + .362, rear - .031, rear + .101, casing, 23, 42)
  for (let i = -3; i <= 5; i++) {
    const h = y + 1.65 + .38 * i
    const color = [0x956f4d, 0x926849, 0xaa8663, 0x98734d][(i * 5 + bay) & 3]
    make.box(WOOD, left + .03, right - .03, h - .188, h + .188, rear + .019, rear + .066, color, i ^ bay, 26)
  }
}

export function displayPoints(steps) {
  if (!Number.isInteger(steps) || steps < 0 || steps > columns.length * rows.length)
    throw Error('Use zero to 120 lamps per bay')
  return Array.from({ length: steps }, (_, i) => [
    .242 * columns[i % columns.length], rows[Math.floor(i / columns.length)] * .38,
  ])
}

function festival(steps, planting) {
  const stack = Math.ceil(steps / 120)
  if (!Number.isInteger(steps) || steps < 0 || stack > 10) throw Error('Use up to ten rows of displays')
  const racks = Array.from({ length: stack }, (_, i) => displayPoints(Math.min(120, steps - i * 120)))
  return function fixtures({ make, light }) {
    for (const [tier, points] of racks.entries()) for (let bay = 0; bay < bays; bay++) {
      const x = axis(bay), y = datum(x) + tier * 3.94
      booth(make, x, y, bay, tier)
      if (planting) garden(make, x, y, front, bay, tier)
      for (const [u, v] of points) {
        const h = y + 1.65 + v
        mountBulkhead({ make, light }, [x + u, h, rear], [0, 0, -1], {
          seed: bay, tint: 0xffd6a1, power: 4.9 / Math.sqrt(points.length), reach: 9,
        })
        if (!v) {
          const height = y + 3.905
          strand(make, [x + u, height, front], [x + u, height, rear], .272 + .016 * Math.sin(x + u), 12)
        }
      }
    }
  }
}

export function block(steps, { adjacent = false, planting = false } = {}) {
  const decorate = steps ? group => group('skin', festival(steps, planting)) : null
  const sites = places.map(site => site.id === 'tyler' && steps ? {
    ...site,
    recipe(group) {
      site.recipe(group)
      decorate(group)
    },
  } : site)
  const catalog = adjacent ? quarters(places.find(site => site.id === 'tyler'), [], decorate) : scenario(sites)
  const test = catalog.sites.filter(site => site.id === 'tyler' || site.id.startsWith('sample-'))
  const counts = {}, packets = new Map()
  let baseMemory = 0, manifest = 0, fullTriangles = 0, staticTriangles = 0, lights = 0
  for (const site of test) {
    const { pages, groups, fixtures } = decodeManifest(gunzipSync(catalog.packets.get(site.url.slice(2))))
    baseMemory += site.baseMemory
    manifest += site.bytes
    lights += fixtures.length
    const local = new Map()
    for (const [model, { cells }] of groups) {
      const n = cells.reduce((sum, cell) => sum + cell.length, 0)
      local.set(model, n)
      counts[model] = (counts[model] ?? 0) + n
    }
    for (const { url, role, model, triangles, bytes } of pages) {
      packets.set(url, bytes)
      if (!model) staticTriangles += triangles
      if (role !== 'shell' && role !== 'proxy') fullTriangles += triangles * (model ? local.get(model) : 1)
    }
  }
  const workload = {
    steps, planting, bays: bays * test.length, counts, placements: Object.values(counts).reduce((a, b) => a + b, 0),
    lights, pages: packets.size, baseMemory, manifest, staticTriangles, fullTriangles,
    compressed: [...packets.values()].reduce((sum, n) => sum + n, manifest),
  }
  return { catalog, workload }
}
