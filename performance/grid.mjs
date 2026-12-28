import { Vector3 } from 'three'
import { tileIndex, detailDistance, approachDistance } from '../scene/engine/space.js'
import { route } from './route.mjs'
import tyler from './tyler-street.json' with { type: 'json' }
import crossing from './crossing.json' with { type: 'json' }
import miller from './miller.json' with { type: 'json' }
import { gzipSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
import { places } from '../scene/places/index.mjs'
import { divide } from '../scene/engine/grid.mjs'
import { author } from '../scene/engine/author.mjs'
import { cachedCity } from '../scene/engine/cache.mjs'
import { packBuildings } from '../scene/engine/pack-buildings.mjs'
import { contributions } from './contributions.mjs'

const [output, ...sides] = process.argv.slice(2)
const widths = sides.length ? sides.map(Number) : [64, 128, 192, 256]
if (widths.some(width => !Number.isSafeInteger(width) || width < 1)) throw Error('Invalid tile size')
const report = {}

function sum(items, value) {
  return items.reduce((total, row) => total + value(row), 0)
}

const faces = item => item.layout.instance ? 0 : item.index.length / 3
const instance = item => Number(Boolean(item.layout.instance))

for (const site of places) {
  const start = performance.now()
  const content = author(site.recipe, site)
  const compileMs = performance.now() - start
  const source = sum(content.parts, part => part.index.length / 3) + sum(content.primitives, faces)
  const expected = content.placements.length + sum(content.primitives, instance)
  const measurements = widths.map(width => {
    const begin = performance.now()
    const cells = [...divide(site, content, width).values()]
    const cutMs = performance.now() - begin
    const instances = sum(cells, cell => cell.placements.length + sum(cell.primitives, instance))
    if (instances !== expected) throw Error('Lost placement in ' + site.id)
    const triangles = sum(cells, cell => sum(cell.rows, row => row.span.corners / 3) + sum(cell.primitives, faces))
    return { width, tiles: cells.length, cutMs, instances, triangles, extra: triangles - source }
  })
  report[site.id] = { compileMs, faces: source, measurements }
}

function demand(tiles) {
  const search = tileIndex(tiles)
  const samples = [route(), ...[tyler, crossing, miller].map(stops => route(stops).filter(p => p.name.startsWith('focus')))]
  const rows = samples.flat().map(({ x, y, z }) => {
    const eye = new Vector3(x, y, z)
    const base = search(eye).filter(tile => tile.url && !tile.onlyGround &&
      detailDistance(tile.box.distanceToPoint(eye), y, tile.box.min.y) < approachDistance * (tile.hold ?? 1))
    return [base.length, sum(base, tile => tile.bytes), sum(base, tile => tile.draws)]
  })
  const p95 = axis => rows.map(row => row[axis]).sort((a, b) => a - b)[Math.ceil(rows.length * .95) - 1]
  return { poses: rows.length, candidateTilesP95: p95(0), candidateBytesP95: p95(1), candidateDrawsP95: p95(2) }
}

async function measure(width) {
  const begin = performance.now()
  const packets = new Map()
  const write = (file, bytes) => packets.set(file, bytes)
  const city = await cachedCity(write, undefined, width)
  const buildMs = performance.now() - begin
  const warm = performance.now()
  const cached = await cachedCity(() => {}, undefined, width)
  const warmMs = performance.now() - warm
  if (cached.rebuilt.length || cached.compiled.length) throw Error('Unstable build at ' + width)
  const { sites, tiles, distant } = city
  const { result, compressed, baseMemory } = contributions({ tiles, packets, distant }, sites)
  const index = gzipSync(JSON.stringify([sites, packBuildings(tiles), distant])).length
  const values = sites.map(site => report[site.id].measurements.find(row => row.width === width))
  const resident = tiles.flatMap(tile => tile.resident?.flatMap(([, pages]) => pages) ?? [])
  const pages = result.flatMap(({ part }) => part.pages)
  const totals = {
    ...demand(tiles), width, tiles: tiles.length, places: sites.length,
    overlaps: sum(tiles, tile => tile.layers.length), bodies: tiles.filter(tile => tile.url).length,
    ground: tiles.filter(tile => tile.sheets).length, distant: distant.length,
    pages: pages.length, resident: resident.length, blocks: sum(tiles, tile => tile.blocks?.length ?? 0),
    instances: sum(values, row => row.instances), extra: sum(values, row => row.extra),
    draws: sum(tiles, tile => tile.draws), shadows: sum(tiles, tile => tile.shadows),
    largest: Math.max(...tiles.map(tile => tile.baseMemory + (tile.sheets?.memory ?? 0))),
    memory: baseMemory, residentBytes: sum(resident, page => page.memory), index,
    bytes: compressed, published: sum([...packets.values()], bytes => bytes.length),
    cutMs: sum(values, row => row.cutMs), compiled: city.compiled.length, rebuilt: city.rebuilt.length, buildMs, warmMs,
  }
  if (!Object.values(totals).every(Number.isFinite)) throw Error('Incomplete grid measurement')
  return totals
}

const sums = []
for (const width of widths) {
  const totals = await measure(width)
  sums.push(totals)
  console.log(JSON.stringify(totals))
}
if (output) writeFileSync(output, JSON.stringify({ date: new Date().toISOString(), report, sums }) + '\n', { flag: 'wx' })
