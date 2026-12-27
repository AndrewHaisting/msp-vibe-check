import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { sampleGround, sampleGrade } from './paving.mjs'
import { pack } from './compile.mjs'
import { encodeManifest } from './manifest.js'
import { author } from './author.mjs'
import graco from '../graco/recipe.mjs'
import tyler from '../tyler/recipe.mjs'
import { ring, ringHeight } from '../tyler/ring.js'
import { heading, origin } from '../tyler/frame.js'

export const places = [
  {
    id: 'tyler', recipe: tyler, ground: ringHeight, origin, heading, extent: [-232, -160, 384, 296], floor: 14,
    coverage: [-190, -112, 101, 100], surround: [ring.left, ring.top, ring.right, ring.bottom],
  },
  { id: 'graco', recipe: graco, origin: [-1137, 60], heading: 0, extent: [-36, -32, 72, 64], floor: 1 },
]

function validate({ id, origin, heading, floor, extent, coverage, surround }, ids) {
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id) || ids.has(id)) throw Error('Invalid or duplicate place ' + id)
  if (origin?.length !== 2 || extent?.length !== 4 ||
      ![...origin, heading, floor, ...extent].every(Number.isFinite) ||
      extent.slice(2).some(n => n <= 0 || !Number.isInteger(n)))
    throw Error('Invalid frame or extent for ' + id)
  for (const area of [coverage, surround]) {
    if (area && (area.length !== 4 || !area.every(Number.isFinite) ||
        area[0] >= area[2] || area[1] >= area[3])) throw Error('Invalid coverage for ' + id)
  }
  ids.add(id)
}

export function publish(write, sources = places, compose = author) {
  const shared = new Map()
  const ids = new Set(), files = new Set(), programs = new Set(), sites = []
  function store(name, body) {
    const key = createHash('sha256').update(body).digest('hex').slice(0, 16) + '-' + name
    if (!files.has(key)) write(key, body)
    files.add(key)
    return './' + key
  }
  for (const { recipe, ground, ...site } of sources) {
    validate(site, ids)
    const content = compose(recipe, site)
    const { roofs, ...manifest } = pack(content, data => store('mesh.bin', data), site.coverage, shared)
    for (const page of manifest.pages) programs.add((page.model ? 'instance/' : '') + page.surface)
    if (manifest.lettering.length) programs.add('glyphs')
    if (ground) manifest.grade = sampleGrade(ground, site)
    const { body, memory } = encodeManifest(manifest)
    const data = gzipSync(body)
    const baseMemory = manifest.pages.reduce((total, page) => total + (page.tier ? 0 : page.memory), memory)
    const url = store(site.id + '.bin', data)
    const pavingGrid = sampleGround(content.parts, site, ground)
    sites.push({ ...site, roofs, pavingGrid, graded: ground ? true : undefined, url, bytes: data.length, memory, baseMemory })
  }
  return { sites, programs: [...programs] }
}
