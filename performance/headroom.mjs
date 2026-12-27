import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { compile } from '../scene/compile/compile.mjs'
import { fittings } from '../scene/library/fittings.js'
import { heading, toRiver } from '../scene/tyler/frame.js'
import { serve } from '../viewer/server.mjs'
import { capacity } from './capacity.mjs'
import { profiles } from './profiles.mjs'

const words = ['CAFE', 'BREWERY', 'PRINT SHOP', 'BOOKS', 'BAKERY', 'RECORDS', 'HARDWARE', 'TAPROOM']
const rowsPerWall = 4, signsPerRow = 16, spacing = 5, walls = 24

export const dress = count => Object.assign(city => {
  for (let i = 0; i < count; i++) {
    const wall = walls - 1 - Math.floor(i / (rowsPerWall * signsPerRow)), row = Math.floor(i / signsPerRow) % rowsPerWall, column = i % signsPerRow
    const place = city.place(`headroom/${i}`, { origin: toRiver(-45.6 + column * 2.95, wall * spacing), heading })
    fittings(place).signboard({ at: [0, 15.4 + row * 2, 0], width: 2.4, height: 1.2, text: words[(i * 5 + wall) % words.length] })
    place.radiate({ cell: .8 })
  }
}, { toString: () => 'headroom ' + count + readFileSync(new URL(import.meta.url)) })

const looking = Math.asin(.51311)
const seat = (u, y, z, turn, pitch) => {
  const [x, w] = toRiver(u, z)
  return [x, y, w, looking + turn, pitch]
}
const beyond = (walls - 1) * spacing
export const views = {
  'at 35 cm': seat(-23.2, 15.8, beyond + .56, .1, -.05),
  'street 1.65 m': seat(-23, 15.6, beyond + 9, 0, .12),
  'along the wall': seat(-49, 15.6, beyond + 3, 1.2, .08),
  '40 m up': seat(-23, 54, beyond + 45, 0, -.65),
  '150 m up': seat(-23, 164, beyond + 150, 0, -.75),
  '400 m up': seat(-23, 414, beyond + 420, 0, -.75),
}

if (import.meta.main) {
  const { positionals: [output], values } = parseArgs({ allowPositionals: true, options: { signs: { type: 'string', default: '0,16,64,256,1024' }, only: { type: 'string' } } })
  if (!output?.endsWith('.json') || existsSync(output)) throw Error('Use node performance/headroom.mjs FRESH_REPORT.json [--signs 0,64,256] [--only compact]')
  const counts = values.signs.split(',').map(Number), sites = []
  for (const count of counts) {
    const folder = await compile({ extra: count ? dress(count) : undefined, quiet: true }), facts = JSON.parse(readFileSync(join(folder, 'facts.json')))
    sites.push({ count, facts, server: await serve({ preview: true, journal: true, city: folder }) })
    console.log(`${count} signs: ${(facts.triangles / 1e6).toFixed(1)} M source triangles, ${(facts.tileBytes / 1e6).toFixed(1)} MB of tiles, ${facts.seconds} s to compile`)
  }
  const report = { date: new Date().toISOString(), counts, profiles: {} }
  for (const profile of Object.keys(profiles).filter(name => !values.only || name === values.only)) {
    const { width, height, results } = report.profiles[profile] = await capacity({ urls: sites.map(({ server }) => server.url), profile, views, rounds: 5 })
    console.log(`\n${profile} ${width}×${height}   ` + counts.map(count => (count + ' signs').padEnd(26)).join(''))
    for (const view of Object.keys(results[0])) console.log('  ' + view.padEnd(22) + results.map(result => result[view]).map(({ ms, triangles, memory, relaxed, settled }) => `${ms.toFixed(1)} ms ${(triangles / 1e6).toFixed(1)}M ${(memory / 1e6).toFixed(0)}MB${relaxed > 1.05 ? ' ×' + relaxed.toFixed(1) : ''}${settled ? '' : ' late'}`.padEnd(26)).join(''))
  }
  for (const { server } of sites) server.close()
  writeFileSync(output, JSON.stringify(report, null, 1) + '\n', { flag: 'wx' })
  process.exit()
}
