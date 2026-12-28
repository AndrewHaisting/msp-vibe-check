import { paintPaths } from './patches.mjs'
import { cutPrimitive } from './primitives.mjs'

export const tileWidth = 128

export function frame({ origin: [x, z], heading }) {
  const c = Math.cos(heading), s = Math.sin(heading)
  const across = (a, b) => x + a * c + b * s
  const along = (a, b) => z - a * s + b * c
  const local = (u, v) => [c * (u - x) - s * (v - z), s * (u - x) + c * (v - z)]
  const world = (u, v) => [across(u, v), along(u, v)]
  return { c, s, local, world }
}

export function rectangle([x, z, u, v], map) {
  const [a, b] = map((x + u) / 2, (z + v) / 2)
  const [p, q] = map(x, z), [r, t] = map(u, z)
  const w = Math.max(Math.abs(p - a), Math.abs(r - a))
  const h = Math.max(Math.abs(q - b), Math.abs(t - b))
  return [a - w, b - h, a + w, b + h]
}

export function overlaps([x, z, u, v], [p, q, r, t]) {
  return p < u && q < v && r > x && t > z
}

function intersection(a, b, axis, plane) {
  if (a[axis] > b[axis]) [a, b] = [b, a]
  const t = (plane - a[axis]) / (b[axis] - a[axis])
  const point = a.map((v, i) => v + (b[i] - v) * t)
  point[axis] = plane
  return point
}

function split(poly, axis, plane) {
  const left = [], right = []
  let a = poly.at(-1)
  for (const b of poly) {
    if ((a[axis] < plane && b[axis] > plane) || (a[axis] > plane && b[axis] < plane)) {
      const point = intersection(a, b, axis, plane)
      left.push(point)
      right.push(point)
    }
    if (b[axis] <= plane) left.push(b)
    if (b[axis] >= plane) right.push(b)
    a = b
  }
  return [left, right]
}

export function clippedArea([x, z, u, v], clip, world) {
  let poly = [[x, z], [u, z], [u, v], [x, v]].map(([a, b]) => [...world(a, b), a, b])
  for (let k = 0; k < 4; k++) poly = split(poly, k % 2, clip[k])[k < 2 ? 1 : 0]
  return poly
}

function strips(poly, axis, width, visit) {
  let low = Infinity, high = -Infinity
  for (const p of poly) {
    low = Math.min(low, p[axis])
    high = Math.max(high, p[axis])
  }
  let index = Math.floor(low / width)
  while ((index + 1) * width < high) {
    const [first, rest] = split(poly, axis, (index + 1) * width)
    visit(index++, first)
    poly = rest
  }
  visit(index, poly)
}

function piece({ surface, source }, original) {
  const position = [], bytes = [], index = []
  const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  function append(poly) {
    const start = position.length / 3
    for (const p of poly) {
      for (let i = 0; i < 3; i++) {
        const n = Math.fround(p[i + 2])
        bounds[i] = Math.min(n, bounds[i])
        bounds[i + 3] = Math.max(n, bounds[i + 3])
        position.push(n)
      }
      for (let i = 5; i < p.length; i++) bytes.push(Math.round(p[i]) & 255)
    }
    for (let i = 2; i < poly.length; i++) index.push(start, start + i - 1, start + i)
  }
  function row() {
    const span = { ...original, bounds, first: 0, corners: index.length, start: 0, vertices: position.length / 3 }
    const part = { surface, source, position: new Float32Array(position), bytes: new Uint8Array(bytes), index: new Uint32Array(index) }
    return { part, span, original }
  }
  return { append, row, get size() { return position.length / 3 } }
}

function cut(part, span, world, width, cell) {
  function vertex(k) {
    const [x, y, z] = part.position.subarray(k * 3, k * 3 + 3)
    const p = [...world(x, z), x, y, z]
    for (let i = 0; i < 12; i++) {
      const b = part.bytes[k * 12 + i]
      p.push(i < 3 && b >= 128 ? b - 256 : b)
    }
    return p
  }
  const pieces = new Map()
  for (let k = span.first; k < span.first + span.corners; k += 3) {
    const poly = [vertex(part.index[k]), vertex(part.index[k + 1]), vertex(part.index[k + 2])]
    strips(poly, 0, width, (i, strip) => {
      strips(strip, 1, width, (j, fragment) => {
        const tile = cell(i, j)
        let slice = pieces.get(tile)
        if (slice && slice.size + fragment.length > 32000) {
          tile.rows.push(slice.row())
          slice = null
        }
        if (!slice) pieces.set(tile, slice = piece(part, span))
        slice.append(fragment)
      })
    })
  }
  for (const [tile, slice] of pieces) tile.rows.push(slice.row())
}

export function divide(site, { parts, placements, lettering, walks = [], emitters = [], rowLights = [], imprints = [], trees = [], blocks = [], primitives = [], marks = [], decks = [] }, width = tileWidth, anchor) {
  if (!(width > 0 && Number.isFinite(width))) throw Error('Invalid tile width')
  const { world, local } = frame(site)
  const cells = new Map()
  const column = v => Math.floor(v / width)
  function cell(i, j) {
    const key = i + ',' + j
    if (!cells.has(key)) {
      const clip = [i * width, j * width, (i + 1) * width, (j + 1) * width]
      cells.set(key, { key, clip, rows: [], primitives: [], placements: [], lettering: [], walks: [] })
    }
    return cells.get(key)
  }
  function at([x, , z]) {
    const [u, v] = world(x, z)
    return cell(column(u), column(v))
  }
  function area(bounds, visit) {
    const box = rectangle(bounds, world)
    for (let j = column(box[1]); j * width < box[3]; j++)
      for (let i = column(box[0]); i * width < box[2]; i++) {
        const clip = [i * width, j * width, (i + 1) * width, (j + 1) * width]
        if (overlaps(rectangle(clip, local), bounds)) visit(cell(i, j))
      }
  }
  for (const part of parts) for (const span of part.spans) {
    const [x, , z, u, , v] = span.bounds
    const [a, b, d, e] = rectangle([x, z, u, v], world).map(column)
    if (anchor) at(anchor).rows.push({ part, span })
    else if (a === d && b === e && span.vertices <= 32000) cell(a, b).rows.push({ part, span })
    else cut(part, span, world, width, cell)
  }
  for (const { path, survey, ...block } of blocks) {
    let x = 0, z = 0
    for (const [a, b] of path) {
      x += a
      z += b
    }
    const [u, v] = survey ? [x / path.length, z / path.length] : world(x / path.length, z / path.length)
    const tile = cell(column(u), column(v))
    tile.blocks ??= []
    tile.blocks.push({ ...block, path: survey ? path : path.map(([a, b]) => world(a, b)), owner: site.id })
  }
  for (const item of primitives) {
    if (item.layout.instance) {
      const m = item.data
      at(item.layout.anchor ?? (item.layout.motion ? [0, 0, 0] : [m[12], m[13], m[14]])).primitives.push(item)
      continue
    }
    const [x, , z, u, , v] = item.bounds
    const [a, b, d, e] = rectangle([x, z, u, v], world).map(column)
    if (item.layout.whole) at([(x + u) / 2, 0, (z + v) / 2]).primitives.push(item)
    else if (a === d && b === e) cell(a, b).primitives.push(item)
    else cutPrimitive(item, world, width, cell, strips)
  }
  for (const deck of decks) {
    const rows = deck.rows ?? deck
    let owner, strip
    for (let k = 1; k < rows.length; k++) {
      const [a, b] = rows[k - 1], [c, d] = rows[k]
      const midpoint = i => column((a[i] + b[i] + c[i] + d[i]) / 4)
      const tile = cell(midpoint(0), midpoint(2))
      if (tile !== owner) {
        tile.decks ??= []
        strip = [rows[k - 1]]
        tile.decks.push(deck.rows ? { ...deck, rows: strip } : strip)
        owner = tile
      }
      strip.push(rows[k])
    }
  }
  paintPaths(marks, width, cell)
  for (const item of placements) at(item.at).placements.push(item)
  for (const label of lettering) at(label.args[1]).lettering.push(label)
  for (const { at: point, ...tree } of trees) {
    const tile = at(point)
    const [x, z] = world(point[0], point[2])
    const origin = [x, point[1], z].map(n => Math.round(n * 100))
    tile.trees ??= []
    tile.trees.push({ ...tree, origin, owner: site.id })
  }
  for (const { at: point, ...stamp } of imprints) {
    const tile = at(point)
    const [x, z] = world(point[0], point[2])
    tile.imprints ??= []
    tile.imprints.push({ ...stamp, origin: [x, point[1], z] })
  }
  for (const point of rowLights) {
    const tile = at(point)
    const [x, z] = world(point[0], point[2])
    if (Math.round(x) < -121 || Math.round(x) > 888) throw Error('Lamp outside spill map in ' + site.id)
    tile.rowLights ??= []
    tile.rowLights.push([x, point[1], z])
  }
  for (const item of emitters) {
    const [u, v] = world(item.entry[0][0], item.entry[0][2])
    const tile = cell(column(u), column(v))
    tile.emitters ??= []
    tile.emitters.push(item)
  }
  for (const walk of walks) area(walk.bounds, tile => tile.walks.push(walk))
  if (site.ground && site.coverage) area(site.surround ?? site.coverage, tile => { tile.graded = true })
  return cells
}
