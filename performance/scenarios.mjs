import { core } from '../scene/places/tyler/ground.js'
import { definePlace } from '../scene/places/define.mjs'
import { center } from '../scene/places/tyler/recipe.mjs'
import { author } from '../scene/engine/author.mjs'
import { places } from '../scene/places/index.mjs'
import { publish } from '../scene/engine/world.mjs'

const tyler = places.find(site => site.id === 'tyler')

const saltFor = index => (index * 109) & 255

export const sampleSize = index => index ? 1 + (saltFor(index) - 128) * .00025 : 1

function sample(origin, index) {
  const size = sampleSize(index)
  const { floor, ground, surround, coverage } = tyler
  const horizontal = value => value * size
  return {
    ...tyler, id: 'sample-' + index, origin,
    coverage: coverage.map(horizontal), surround: surround.map(horizontal),
    ground: (x, z) => floor + (ground(x / size, z / size) - floor) * size,
  }
}

function vary(template, index, size = sampleSize(index)) {
  if (index === 0) return template
  const salt = saltFor(index)
  const scale = (v, i) => i % 3 === 1 ? tyler.floor + (v - tyler.floor) * size : v * size
  const rooms = template.rooms.map(bounds => bounds.map(scale))
  const walks = template.walks.map(({ bounds, levels, ...rest }) => ({
    ...rest, bounds: bounds.map(n => n * size), levels: levels.map(n => scale(n, 1)),
  }))
  const parts = template.parts.map(part => {
    const bytes = part.bytes.slice()
    for (let p = 0; p < bytes.length; p += 12) {
      const bias = (bytes[p + 9] + salt) % 13 - 6
      bytes[p + 4] = Math.min(255, Math.max(0, bytes[p + 4] + bias))
      bytes[p + 9] += salt
    }
    const spans = part.spans.map(span => ({ ...span, bounds: span.bounds.map(scale) }))
    return { ...part, bytes, position: part.position.map(scale), spans }
  })
  const placements = template.placements.map(item => ({
    ...item, at: item.at.map(scale), height: item.height * size,
    seed: item.yaw === undefined && !item.species ? item.seed + index : item.seed,
  }))
  const fixtures = template.fixtures.map(([point, color, power, reach, ...settings]) => {
    if (settings[3]) settings[3] = settings[3].map(v => v * size)
    return [point.map(scale), color, power * size ** 2, reach * size, ...settings]
  })
  const lettering = template.lettering.map(({ source, args: [text, at, right, up, width, height, ...font] }) =>
    ({ source, args: [text, at.map(scale), right, up, width * size, height * size, ...font] }))
  const emitters = template.emitters.map(({ source }, index) => ({ source, entry: fixtures[index] }))
  return { ...template, parts, placements, fixtures, emitters, lettering, rooms, walks }
}

export function scenario(sources, compose) {
  const packets = new Map()
  const result = publish((key, body) => packets.set(key, body), sources, compose)
  return { ...result, packets }
}

export function localGrid(x, z) {
  const [u, v] = tyler.origin
  const a = Math.cos(tyler.heading), b = Math.sin(tyler.heading)
  return [u + x * a + z * b, v - x * b + z * a]
}

export function copies(origins) {
  const template = author(tyler.recipe)
  const sources = [tyler, ...origins.map((origin, i) => sample(origin, i + 1))]
  const indices = new Map(sources.map((site, index) => [site.id, index]))
  return scenario([...sources, ...places.filter(site => site !== tyler)], (recipe, site) =>
    recipe === tyler.recipe ? vary(template, indices.get(site.id)) : author(recipe, site))
}

export function distributed(count) {
  const origins = []
  const add = (i, j) => origins.push(localGrid(i * 1400, j * 1400))
  add(1, -1)
  add(0, 1)
  for (let ring = 2; origins.length < count - 1; ring++) {
    for (let i = -ring; i <= ring; i++) for (let j = -ring; j <= ring; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue
      const [x, z] = localGrid(i * 1400, j * 1400)
      if (Math.hypot(x, z) < 3050) continue
      add(i, j)
    }
  }
  return copies(origins.slice(0, count - 1))
}

export const coreSize = [core.left, core.top, core.right - core.left, core.bottom - core.top]

export function quarters(site, extra = [], decorate) {
  const base = definePlace(site, center)
  function interior(group) {
    base.recipe(group)
    decorate?.(group)
  }
  interior.local = base.recipe.local
  const [x, z, width, depth] = coreSize
  const origins = [[0, 0], [width, 0], [0, -depth], [width, -depth]]
  origins.push(...extra)
  const blocks = origins.map(([u, v], i) => ({
    ...site, recipe: interior, id: i ? 'sample-' + i : site.id, origin: localGrid(u, v),
    coverage: [x, z, x + width, z + depth], surround: undefined,
  }))
  const index = new Map(blocks.map((block, i) => [block.id, i]))
  const template = author(interior)
  return scenario(blocks, (_, block) => vary(template, index.get(block.id), 1))
}
