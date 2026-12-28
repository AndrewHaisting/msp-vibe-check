import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { cpus } from 'node:os'
import { incremental } from './incremental.mjs'

const [output, ...builders] = process.argv.slice(2)
if (!output || !builders.length) throw Error('Supply a report name and one or more place folders or builder paths')
const report = { date: new Date().toISOString(), cpu: cpus()[0].model, node: process.version, results: [] }
const median = times => [...times].sort((a, b) => a - b)[Math.floor(times.length / 2)]

await incremental(async ({ cwd, run, change }) => {
  let previous = await run()
  report.cold = previous.ms
  report.places = previous.sites.length
  report.tiles = previous.tiles.length
  const edits = []
  for (const path of builders) {
    if (!/^[a-z][a-z0-9-]*(\/[a-z0-9-]+\.m?js)?$/.test(path)) throw Error('Expected a place or builder in scene/places')
    const [id, file = 'recipe.mjs'] = path.split('/')
    const site = previous.sites.find(site => site.id === id)
    if (!site) throw Error('No such place ' + id)
    const builder = 'places/' + id + '/' + file
    const text = await readFile(resolve(cwd, 'scene', builder), 'utf8')
    const tint = text.match(/0x[\da-f]{6}\b/i)?.[0]
    if (!tint) throw Error('Choose a builder containing a six-digit color for ' + id)
    const row = { id, builder, tint, size: site.extent.slice(2),
      tiles: previous.tiles.filter(tile => tile.layers.includes(id)).length, trials: [] }
    report.results.push(row)
    edits.push({ row, from: tint })
  }
  report.warm = []
  for (const tint of ['0x86af7c', '0x435e67', '0xfed321']) {
    const warm = await run()
    if (warm.compiled.length || warm.rebuilt.length) throw Error('Cache miss on unchanged sources')
    report.warm.push(warm.ms)
    for (const edit of edits) {
      const { row, from } = edit
      await change(row.builder, from, tint)
      edit.from = tint
      const next = await run()
      const urls = new Map(previous.tiles.map(t => [t.key, t.url]))
      const changed = next.tiles.filter(tile => tile.url !== urls.get(tile.key)).map(tile => tile.key)
      if (!next.compiled.includes(row.id) || !changed.length) throw Error('No visible change for ' + row.id)
      row.trials.push({ ms: next.ms, compiled: next.compiled, rebuilt: next.rebuilt, changed })
      previous = next
    }
    edits.reverse()
  }
  for (const row of report.results) {
    row.ms = median(row.trials.map(t => t.ms))
    console.log(row.id, row.size.join(' × '), 'm', row.tiles, 'tiles', row.ms.toFixed(1), 'ms',
      row.trials.map(t => t.rebuilt.length).join('/'), 'rebuilt')
  }
})
console.log('warm median', median(report.warm).toFixed(1), 'ms')
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' })
