import { recipes } from '../scene/places/files.mjs'
import { divide } from '../scene/engine/grid.mjs'
import { author } from '../scene/engine/author.mjs'
import { surfacePages } from '../scene/engine/compile.mjs'
import { writeFileSync } from 'node:fs'

const output = process.argv[2]
const widths = [64, 128, 192, 256]
const report = {}
const rows = []
const places = await Promise.all(recipes.map(async path => (await import(path)).site))
for (const site of places) {
  const { id, recipe } = site
  const start = performance.now()
  const content = author(recipe)
  const compileMs = performance.now() - start
  const { parts } = content
  const faces = parts.reduce((n, part) => n + part.index.length / 3, 0)
  const measurements = []
  for (const width of widths) {
    const begin = performance.now()
    const tiles = divide(site, content, width)
    const cutMs = performance.now() - begin
    const record = { id, width, tiles: tiles.size, cutMs, pages: 0, triangles: 0, memory: 0, bytes: 0, largest: 0, instances: 0, batches: 0 }
    for (const tile of tiles.values()) {
      const pages = surfacePages(tile.rows, () => '')
      record.instances += tile.placements.length
      record.batches += new Set(tile.placements.map(item => item.model)).size
      record.pages += pages.length
      let total = 0
      for (const page of pages) {
        total += page.memory
        record.triangles += page.triangles
        record.bytes += page.bytes
      }
      record.largest = Math.max(record.largest, total)
      record.memory += total
    }
    if (record.instances !== content.placements.length) throw Error('Lost placement in ' + id)
    record.extra = record.triangles - faces
    record.gridMs = performance.now() - begin
    measurements.push(record)
    rows.push(record)
  }
  report[id] = { compileMs, faces, measurements }
}
const sums = widths.map(width => {
  const group = rows.filter(row => row.width === width)
  const result = { width }
  for (const name of ['tiles', 'pages', 'bytes', 'memory', 'extra', 'instances', 'batches', 'largest', 'cutMs', 'gridMs']) {
    const entries = group.map(row => row[name])
    result[name] = name === 'largest' ? Math.max(...entries) : entries.reduce((n, v) => n + v, 0)
  }
  return result
})
console.table(sums)
if (output) writeFileSync(output, JSON.stringify({ date: new Date().toISOString(), report, sums }) + '\n', { flag: 'wx' })
