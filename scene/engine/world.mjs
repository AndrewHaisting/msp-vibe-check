import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { pack } from './compile.mjs'
import { author } from './author.mjs'
import graco from '../graco/recipe.mjs'
import tyler from '../tyler/recipe.mjs'
import { heading, origin } from '../tyler/frame.js'

export const places = [
  { id: 'tyler', coverage: [-190, -112, 101, 100], recipe: tyler, origin, heading, extent: [-232, -160, 384, 296], floor: 14 },
  { id: 'graco', recipe: graco, origin: [-1137, 60], heading: 0, extent: [-36, -32, 72, 64], floor: 1 },
]

function validate({ id, origin, heading, floor, extent, coverage }, ids) {
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id) || ids.has(id)) throw Error('Invalid or duplicate place ' + id)
  if (origin?.length !== 2 || extent?.length !== 4 ||
      ![...origin, heading, floor, ...extent].every(Number.isFinite) ||
      extent.slice(2).some(n => n <= 0 || !Number.isInteger(n)))
    throw Error('Invalid frame or extent for ' + id)
  if (coverage && (coverage.length !== 4 || !coverage.every(Number.isFinite) ||
      coverage[0] >= coverage[2] || coverage[1] >= coverage[3])) throw Error('Invalid coverage for ' + id)
  ids.add(id)
}

export function publish(write, sources = places, compose = author) {
  const ids = new Set(), files = new Set(), programs = new Set(), sites = []
  function store(name, body) {
    const key = createHash('sha256').update(body).digest('hex').slice(0, 16) + '-' + name
    if (!files.has(key)) write(key, body)
    files.add(key)
    return './' + key
  }
  for (const { recipe, ...site } of sources) {
    validate(site, ids)
    const content = compose(recipe, site)
    const { roofs, ...manifest } = pack(content, data => store('mesh.bin', data), site.coverage)
    for (const page of manifest.pages) programs.add((page.model ? 'instance/' : '') + page.surface)
    if (manifest.lettering.length) programs.add('glyphs')
    const body = Buffer.from(JSON.stringify(manifest))
    const data = gzipSync(body)
    const memory = body.length * 3
    const baseMemory = manifest.pages.reduce((total, page) => total + (page.tier ? 0 : page.memory), memory)
    const url = store(site.id + '.bin', data)
    sites.push({ ...site, roofs, url, bytes: data.length, memory, baseMemory })
  }
  return { sites, programs: [...programs] }
}
