import { floorShading } from './occlusion.mjs'
import { bake } from './bake.mjs'
import { simplify } from './simplify.mjs'
import { models } from '../library/models.mjs'
import { gzipSync } from 'node:zlib'
import { encode } from './codec.js'
import { author } from './author.mjs'
import * as M from '../library/mason.js'

export const finishes = Object.fromEntries(Object.entries(M).filter(([, value]) => typeof value === 'number')
  .map(([name, value]) => [value, name.toLowerCase()]))
const botanical = new Set([M.LEAF, M.BLADE, M.BARK, M.PETAL, M.FLORET])
const cutout = new Set([M.PAINT, M.MESH])
const foundation = new Set([M.GLASS, M.WINDOW, M.MEMBRANE, M.BRICK, M.BLOCK, M.ASPHALT, M.TURF, M.SOIL])
const widths = [1024, 384, 112, 64]
const errors = [0, .55, .16, .045]

function band({ bounds, kind, corners }, surface) {
  const [a, b] = bounds.slice(0, 3).map((v, k) => bounds[k + 3] - v).sort((x, y) => y - x)
  if (surface === 'paint') return 1
  if (kind === M.BLADE) return 3
  if (kind === M.LEAF) return 2
  if (kind === M.BARK) return a > 3 ? 1 : 2
  if (corners === 36 && b >= .22 && a * b >= 1) return 0
  if (corners <= 12 && (foundation.has(kind) || a > 1)) return 0
  if (kind === M.GLOW || kind === M.MESH) return 1
  const width = Math.max(b, Math.sqrt(a * b) * .27)
  if (width > 1.2) return 0
  if (width > .32) return 1
  return width > .08 ? 2 : 3
}

export function roofBoxes(parts, coverage) {
  const boxes = []
  if (!coverage) return boxes
  const [left, top, right, bottom] = coverage
  for (const part of parts) {
    for (const { bounds, kind, source } of part.spans) {
      if (kind !== M.MEMBRANE && kind !== M.RIBBED) continue
      const [x, y, z, u, h, v] = bounds
      if (x < left || z < top || u > right || v > bottom || (u - x) * (v - z) < 40) continue
      boxes.push([...([x, u, z, v, (h + y) / 2].map(n => Math.round(n * 10) / 10)), source ?? part.source])
    }
  }
  return boxes
}

export function compile(recipe, store, coverage) {
  return pack(author(recipe), store, coverage)
}

export function pack({ parts, fixtures, lettering, placements, flora, rooms = [], walks }, store, coverage, shared = new Map()) {
  const rows = parts.flatMap(part => part.spans.map(span => ({ part, span })))
  const pages = surfacePages(rows, store, false)
  pages.push(...modelPages(placements, store, shared))
  return { pages, rooms, walks: walks?.length ? walks : undefined, reflections: bake(parts, rooms), floors: floorShading(parts, placements, rooms),
    fixtures: fixtures.concat(pools(placements)), lettering, placements, flora, finishes, roofs: roofBoxes(parts, coverage) }
}

export function surfacePages(input, store, tiled = true) {
  const bins = new Map()
  for (const row of input) {
    const { part, span, original = span } = row
    const surface = span.kind === M.WINDOW ? 'window' :
      part.surface === 'skin' && cutout.has(span.kind) ? 'cutout' : part.surface
    const size = span.tolerance
    const tier = size == null ? band(original, surface) : !size ? 0 : size > .08 ? 1 : size > .02 ? 2 : 3
    const error = size ?? errors[tier]
    const cell = k => tiled ? 0 : Math.floor(.5 + (span.bounds[k] + span.bounds[k + 3]) / (2 * widths[tier]))
    const key = [tier, error, cell(0), cell(2), surface].join('/')
    if (!bins.has(key)) bins.set(key, { surface, tier, error, rows: [] })
    bins.get(key).rows.push(row)
  }
  const pages = []
  for (const { rows, tier, error, surface } of bins.values()) {
    let batch = [], vertices = 0
    function flush() {
      const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
      const sources = [], ends = []
      let triangles = 0
      for (const { part, span } of batch) {
        const source = span.source ?? part.source
        if (source !== sources.at(-1)) {
          sources.push(source)
          ends.push(0)
        }
        triangles += span.corners / 3
        ends[ends.length - 1] = triangles
        for (let i = 0; i < 6; i++)
          bounds[i] = (i < 3 ? Math.min : Math.max)(bounds[i], span.bounds[i])
      }
      const { data: raw, memory } = encode(batch, bounds, tiled)
      const data = gzipSync(raw)
      const url = store(data, raw)
      pages.push({ url, bounds, surface, tier, error, sources, ends,
        bytes: data.length, memory, triangles })
      batch = []
      vertices = 0
    }
    for (const row of rows) {
      if (vertices && vertices + row.span.vertices > 32000) flush()
      vertices += row.span.vertices
      batch.push(row)
    }
    if (vertices) flush()
  }
  return pages
}

export function modelPages(placements, store, shared) {
  const pages = []
  for (const model of new Set(placements.map(item => item.model))) {
    if (!Object.hasOwn(models, model)) throw Error('Unknown model ' + model)
    if (!shared.has(model)) shared.set(model, modelData(model))
    for (const { data, ...page } of shared.get(model)) pages.push({ ...page, url: store(data) })
  }
  return pages
}

function modelData(model) {
  const { draw, size = 1, surface, file = 'scene/library/models.mjs', lighting, detail } = models[model]
  const make = M.mason()
  draw(make)
  const part = make.finish()
  let reach = 0
  for (let k = 0; k < part.position.length; k += 3)
    reach = Math.max(reach, Math.hypot(part.position[k], part.position[k + 1], part.position[k + 2]) / size)
  reach = Math.ceil(reach * 1000 + 1) / 1000
  const bins = new Map()
  for (const span of part.spans) {
    const width = Math.max(...span.bounds.slice(0, 3).map((v, k) => span.bounds[k + 3] - v))
    const twig = span.kind === M.BARK && width < size * .16
    const error = span.tolerance ?? detail ?? (twig ? .18 : span.kind === M.BLADE ? .16 : 0)
    if (!bins.has(error)) bins.set(error, [])
    bins.get(error).push({ part, span })
  }
  const pages = []
  function append(batch, error, role, layer) {
    const tier = !error ? 0 : error > .08 ? 1 : error > .02 ? 2 : 3
    const bounds = [0, 1, 2, 3, 4, 5].map(i => batch.reduce((v, { span }) =>
      (i < 3 ? Math.min : Math.max)(v, span.bounds[i]), i < 3 ? Infinity : -Infinity))
    const { data: raw, memory } = encode(batch, bounds)
    const data = gzipSync(raw)
    const triangles = batch.reduce((n, { span }) => n + span.corners / 3, 0)
    let family = surface ?? (batch.every(({ span }) => botanical.has(span.kind)) ? 'plant' : 'skin')
    if (family === 'plant' && !batch.some(({ span }) => span.kind === M.LEAF)) family = 'stems'
    if (family === 'skin' && batch.some(({ span }) => cutout.has(span.kind))) family = 'cutout'
    pages.push({ model, size, reach, file, lighting, surface: family, bounds, data, tier, error, role, layer,
      bytes: data.length, memory, triangles })
  }
  for (const [error, batch] of bins) {
    const tolerance = size * .046
    const shell = !error && lighting && simplify(batch, tolerance)
    if (shell) append(shell, 0, 'shell', error)
    const entry = shell ? tolerance : error
    const threshold = Math.min(size * (lighting ? .012 : .005), entry * .18)
    const proxy = (lighting || detail) && threshold && simplify(batch, threshold)
    if (proxy) append(proxy, entry, 'proxy', error)
    append(batch, proxy ? threshold * 1.45 : entry, shell ? 'body' : undefined, error)
  }
  return pages
}

export function pools(placements) {
  const lights = new Map()
  for (const { at, model, height, yaw = 0, width } of placements) {
    const { lighting, size } = models[model]
    if (!lighting?.spill) continue
    const [dx, dy, dz] = lighting.emitter
    const [tint, power, reach] = lighting.spill
    const scale = height / size
    const x = at[0] + scale * width * (Math.cos(yaw) * dx + Math.sin(yaw) * dz)
    const y = at[1] + scale * dy
    const z = at[2] + scale * width * (Math.cos(yaw) * dz - Math.sin(yaw) * dx)
    const group = [model, Math.floor(x / 4), Math.floor(y / 4), Math.floor(z / 4)].join('/')
    if (!lights.has(group)) lights.set(group, [[0, 0, 0], tint, 0, reach, [0, -1, 0], -1.1, 2])
    const entry = lights.get(group)
    const q = power / (power + entry[2])
    entry[0] = entry[0].map((v, k) => v * (1 - q) + [x, y, z][k] * q)
    entry[2] += power
  }
  return [...lights.values()]
}
