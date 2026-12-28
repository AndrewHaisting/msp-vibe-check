import { Box3, Vector3 } from 'three'
import { terrainHeight } from '../geography/heights.mjs'
import { branches } from '../library/branches.js'
import { pathTree } from '../library/path-tree.js'
import { left, top, width } from '../geography/path-light.js'
import { visitPoints } from './primitives.mjs'
import { clippedArea, frame } from './grid.mjs'

export const emptyBox = () => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]

export function extend(box, x, y, z) {
  box[0] = Math.min(box[0], x)
  box[1] = Math.min(box[1], y)
  box[2] = Math.min(box[2], z)
  box[3] = Math.max(box[3], x)
  box[4] = Math.max(box[4], y)
  box[5] = Math.max(box[5], z)
  return box
}

export function union(box, other) {
  extend(box, other[0], other[1], other[2])
  return extend(box, other[3], other[4], other[5])
}

export function extent([x, , z, u, , v], margin = 0) {
  const low = n => 4 * Math.floor((n - margin) / 4)
  const high = n => 4 * Math.ceil((n + margin) / 4)
  return [low(x), low(z), Math.max(4, high(u) - low(x)), Math.max(4, high(v) - low(z))]
}

function placement(item, sizes, point) {
  const { model, at, height, width, yaw = item.seed * 2.399963 } = item
  const { box, size } = sizes.get(model)
  const scale = height / size
  const c = Math.cos(yaw) * scale * width, s = Math.sin(yaw) * scale * width
  for (const x of [box[0], box[3]]) for (const z of [box[2], box[5]]) {
    const a = at[0] + c * x + s * z, b = at[2] + c * z - s * x
    point(a, at[1] + scale * box[1], b)
    point(a, at[1] + scale * box[4], b)
  }
}

export function modelBounds(pages) {
  const result = new Map()
  for (const { model, bounds, size } of pages) {
    if (!result.has(model)) result.set(model, { box: emptyBox(), size })
    union(result.get(model).box, bounds)
  }
  return result
}

export function measure(site, { rows, primitives, marks, borders, pixels, placements, lettering, clip, walks, emitters, rowLights, imprints, trees, blocks, graded, decks }, sizes) {
  const { world, local } = frame(site)
  const box = emptyBox(), bounds = emptyBox()
  function point(x, y, z) {
    const [u, v] = world(x, z)
    extend(box, x, y, z)
    extend(bounds, u, y, v)
  }
  for (const { part, span } of rows) {
    const stop = 3 * (span.start + span.vertices)
    for (let i = 3 * span.start; i < stop; i += 3)
      point(part.position[i], part.position[i + 1], part.position[i + 2])
  }
  for (const entry of primitives ?? []) visitPoints(entry, point)
  for (const { path, base, top, raised } of blocks ?? []) {
    for (const [u, v] of path) {
      const [x, z] = local(u, v)
      point(x, top, z)
      point(x, base > 3 && !raised ? 1 : base, z)
    }
  }
  for (const tree of trees ?? []) {
    const { fine, coarse, ...crowns } = pathTree(tree)
    const area = new Box3(), sample = new Box3()
    for (const stem of [fine, coarse]) {
      stem.computeBoundingBox()
      area.union(stem.boundingBox)
    }
    const unit = new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1))
    for (const [kind, parts] of Object.entries(crowns)) {
      unit.max.y = kind === 'leaves' ? 1.8 : 1
      for (const { matrix } of parts) area.union(sample.copy(unit).applyMatrix4(matrix))
    }
    for (const u of [area.min.x, area.max.x]) for (const v of [area.min.z, area.max.z]) {
      const [x, z] = local(u, v)
      point(x, area.min.y, z)
      point(x, area.max.y, z)
    }
  }
  for (const { origin: [u, y, v] } of imprints ?? []) {
    const [x, z] = local(u, v)
    point(x, y, z)
  }
  for (const [u, y, v] of rowLights ?? []) {
    const [x, z] = local(u, v)
    point(x, y, z)
  }
  for (const item of placements) placement(item, sizes, point)
  for (const { args: [, center, along, up, width, height, , { depth = 0 } = {}] } of lettering) {
    const normal = [0, 1, 2].map(i => {
      const a = (i + 1) % 3, b = (i + 2) % 3
      return along[a] * up[b] - up[a] * along[b]
    })
    for (const u of [-.5, .5]) for (const v of [-.5, .5]) for (const h of [0, depth])
      point(...center.map((x, i) => x + u * along[i] * width + v * up[i] * height + h * normal[i]))
  }
  for (const strip of decks ?? []) for (const edge of strip.rows ?? strip) for (const [u, y, v] of edge) {
    const [x, z] = local(u, v)
    point(x, y, z)
  }
  for (const walk of walks) {
    const low = Math.min(...walk.levels), high = Math.max(...walk.levels)
    for (const [, , x, z] of clippedArea(walk.bounds, clip, world)) {
      point(x, low, z)
      point(x, high, z)
    }
  }
  for (const [left, top, right, bottom] of borders ?? []) {
    for (const a of [left, right]) for (const b of [top, bottom]) {
      const [x, z] = local(a, b)
      point(x, site.floor, z)
    }
  }
  for (const [, kind, u, v, ...data] of marks ?? []) {
    const [x, z] = local(u, v)
    if (kind === 'span') {
      point(x, data[3], z)
      continue
    }
    if (kind === 'branches') {
      const origin = [u, data[0], v].map(n => Math.round(n * 100))
      point(x, data[0], z)
      for (const { p } of branches(origin, data[3])) {
        const [a, b] = local(p.x, p.z)
        point(a, p.y, b)
      }
      continue
    }
    const absolute = kind === 'tree' || kind === 'stand'
    const y = absolute ? data[0] : kind === 'crown' ? terrainHeight(u, v) : site.floor
    const height = absolute ? data[1] : kind === 'clear' ? 0 : data[0]
    point(x, y, z)
    point(x, y + height, z)
  }
  if (graded) {
    for (const [, , x, z] of clippedArea(site.surround ?? site.coverage, clip, world))
      point(x, site.ground(x, z), z)
  }
  if (!Number.isFinite(box[0])) {
    for (const { entry } of emitters ?? []) point(...entry[0])
  }
  if (!Number.isFinite(box[0])) {
    if (pixels) for (const index of pixels) {
      const [x, z] = local(left + .5 + index % width, top + .5 + Math.floor(index / width))
      point(x, site.floor, z)
    }
  }
  return { bounds, box }
}
