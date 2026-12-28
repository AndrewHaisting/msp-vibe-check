import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { distanceScales, rangeLimit } from './range.js'
import { visitPoints } from './primitives.mjs'
import { frame } from './grid.mjs'
import { emptyBox, extend, union } from './measure.mjs'
import { tone, GLOW, GLASS, WINDOW, TURF, SOIL, ASPHALT, BALLAST, MESH } from '../library/mason.js'

const ground = new Set([TURF, SOIL, ASPHALT, BALLAST, MESH])
const crowns = new Set(['canopy', 'broadleaf', 'clump', 'birch'])

const cube = [0, 2, 1, 2, 3, 1, 4, 5, 6, 6, 5, 7, 0, 4, 2, 4, 6, 2,
  1, 3, 5, 3, 7, 5, 0, 1, 4, 4, 1, 5, 2, 6, 3, 6, 7, 3]

function emission(level) {
  return level <= 149 ? level : Math.min(173, 149 + Math.round((level - 149) / 2))
}

function horizonColor({ data, layout: { instance, surface, attributes, distant }, bounds }, explicit) {
  const sizes = [0, 1, 2].map(i => bounds[i + 3] - bounds[i]).sort((a, b) => b - a)
  const start = instance ? 16 : 6
  if (!attributes.finish || (!instance && !attributes.coating)) {
    if (distant) return [...distant.slice(0, 3), emission(distant[3])]
    if (surface === 'amber') return [255, 156, 36, 8]
    return
  }
  const glow = Math.abs(data[start + 3])
  if (!explicit && (glow > .25 ? glow < 5 && sizes[0] < .36 : sizes[1] < .47 || sizes[0] * sizes[1] < 2.75)) return
  const tint = []
  for (let i = 0; i < 3; i++)
    tint.push(Math.min(255, Math.round(255 * Math.sqrt(data[start + i] * data[start + 4]))))
  const course = data[start + 5]
  if (surface === 'frontage') return [...tint, course === 1 || course === 2 ? 199 : 198]
  if (course >= 6) return [...tint, 200 + Math.min(55, Math.round(glow * 10))]
  if (data[start + 3] < 0) return [...tint, Math.min(197, 174 + Math.floor(glow / .1))]
  return [...tint, glow > .1 ? emission(2 + Math.round(glow / .12)) : 0]
}

function colors(part, span) {
  const k = 12 * span.start, bytes = part.bytes
  const r = bytes[k + 4], g = bytes[k + 5], b = bytes[k + 6], light = bytes[k + 11]
  if (span.kind === GLASS || span.kind === WINDOW) {
    const lit = span.kind === GLASS && (bytes[k + 9] * 37 + 13) % 100 < light
    return [r >> 1, g >> 1, b >> 1, lit ? 1 : 0]
  }
  return [r, g, b, span.kind === GLOW ? emission(2 + light) : 0]
}

function faceWidth(part, span) {
  const p = part.position, indices = part.index
  let width = 0
  for (let k = span.first; k < span.first + span.corners; k += 3) {
    const i = 3 * indices[k], j = 3 * indices[k + 1], m = 3 * indices[k + 2]
    const x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2]
    const u = p[m] - p[i], h = p[m + 1] - p[i + 1], v = p[m + 2] - p[i + 2]
    const twiceArea = Math.hypot(y * v - z * h, z * u - x * v, x * h - y * u)
    const length = Math.max(Math.hypot(x, y, z), Math.hypot(u, h, v), Math.hypot(u - x, h - y, v - z))
    if (length) width = Math.max(width, twiceArea / length)
  }
  return width
}

export function outlines(parts, floor) {
  const selected = new WeakSet()
  for (const part of parts) {
    if (part.surface !== 'skin') continue
    for (const span of part.spans) {
      const { bounds, kind } = span
      if (span.tolerance > 0 || ground.has(kind) || bounds[4] < floor + 1.1) continue
      const [a, b] = [0, 1, 2].map(i => bounds[i + 3] - bounds[i]).sort((a, b) => b - a)
      if (kind === GLOW) {
        if (a >= .35) selected.add(span)
        continue
      }
      const glass = kind === GLASS || kind === WINDOW
      if (b < .52 || a * b < (glass ? 1.6 : 4)) continue
      if (kind === GLASS && a * b < 4 && !colors(part, span)[3]) continue
      if (faceWidth(part, span) >= .4) selected.add(span)
    }
  }
  return selected
}

function lozenge([x, y, z], radius, height, emit) {
  const top = [x, y + height, z], bottom = [x, y - height, z]
  const ring = [[x + radius, y, z], [x, y, z + radius], [x - radius, y, z], [x, y, z - radius]]
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i + 1) % 4]
    emit(top, b, a)
    emit(bottom, a, b)
  }
}

function shadowBody(item) {
  if (item.layout.cast !== true) return false
  if (item.layout.surface === 'profile') {
    const { bounds } = item
    let sides = 0
    for (let k = 0; k < 3; k++) if (bounds[k + 3] - bounds[k] >= .25) sides++
    return sides >= 2
  }
  if (item.layout.instance !== 'box') return true
  const { data } = item
  let sides = 0
  for (let k = 0; k < 12; k += 4) {
    if (Math.hypot(data[k], data[k + 1], data[k + 2]) >= .25) sides++
  }
  return sides >= 2
}

export function distanceShapes(site, cell, selected) {
  const casts = [], rest = []
  for (const item of cell.primitives ?? []) {
    if (item.layout.resident) continue
    if (shadowBody(item)) casts.push(item)
    else rest.push(item)
  }
  const solid = casts.length ? distanceShape(site, {
    key: cell.key, clip: cell.clip, primitives: casts, placements: [], rows: [],
  }, selected, true) : undefined
  const other = distanceShape(site, { ...cell, primitives: rest }, selected, false)
  if (solid || other) return [solid, other].filter(Boolean)
}

function shadowScale(cell, world, left, top, explicit) {
  let reach = 0
  for (const item of cell.primitives) {
    if (item.layout.range && !explicit) continue
    visitPoints(item, (x, y, z) => {
      const [u, v] = world(x, z)
      reach = Math.max(reach, Math.abs(y), Math.abs(u - left), Math.abs(v - top))
    })
  }
  return distanceScales.find(scale => reach * scale <= 32767) ?? 32
}

function distanceShape(site, cell, selected, casts) {
  const explicit = !selected
  const { world } = frame(site)
  const points = [], colorsAt = [], faces = [], sources = [], ends = []
  const bounds = emptyBox()
  const vertices = new Map()
  const [x, z, u, v] = cell.clip
  const left = (x + u) / 2, top = (z + v) / 2
  const scale = casts ? shadowScale(cell, world, left, top, explicit) : 32
  let source, color

  function vertex([x, y, z]) {
    const [u, v] = world(x, z)
    const a = Math.round(scale * (u - left)), b = Math.round(scale * y), c = Math.round(scale * (v - top))
    const key = String.fromCharCode(a, b, c, ...color)
    let id = vertices.get(key)
    if (id !== undefined) return id
    if (Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) > 32767) throw Error('Distant geometry out of range for ' + site.id)
    id = vertices.size
    vertices.set(key, id)
    extend(bounds, left + a / scale, b / scale, top + c / scale)
    points.push(a, b, c)
    colorsAt.push(...color)
    return id
  }

  function triangle(p, q, r) {
    const a = vertex(p), b = vertex(q), c = vertex(r)
    if (a === b || a === c || b === c) return
    if (source !== sources.at(-1)) {
      sources.push(source)
      ends.push(0)
    }
    faces.push(a, b, c)
    ends[ends.length - 1] = faces.length / 3
  }

  for (const { part, span, original = span } of cell.rows) {
    if (selected && !selected.has(original)) continue
    source = span.source ?? part.source
    color = colors(part, span)
    const at = i => {
      const start = part.index[i] * 3
      return part.position.subarray(start, start + 3)
    }
    for (let k = span.first; k < span.first + span.corners; k += 3) {
      const a = at(k), b = at(k + 1), c = at(k + 2)
      if (!explicit && span.kind !== GLOW && original === span) {
        const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]
        const u = c[0] - a[0], h = c[1] - a[1], v = c[2] - a[2]
        const twiceArea = Math.hypot(y * v - z * h, z * u - x * v, x * h - y * u)
        if (twiceArea < .4) continue
      }
      triangle(a, b, c)
    }
  }
  for (const item of cell.primitives ?? []) {
    if (item.layout.range && !explicit) continue
    color = horizonColor(item, explicit)
    if (!color) continue
    source = item.source
    const points = []
    visitPoints(item, (x, y, z) => points.push([x, y, z]))
    const indices = item.index ?? cube
    for (let k = 0; k < indices.length; k += 3)
      triangle(points[indices[k]], points[indices[k + 1]], points[indices[k + 2]])
  }
  for (const item of cell.placements) {
    if (!crowns.has(item.model) || item.height < 3) continue
    const { at: [x, y, z], height, width } = item
    source = item.source
    color = [...tone(item.model === 'birch' ? 0x7d8f3e : 0x515e33), 0]
    lozenge([x, y + .63 * height, z], .33 * width * height, .38 * height, triangle)
  }
  for (const { entry: [at, tint, power, radius], source: owner } of cell.emitters ?? []) {
    if (radius < 4 || power < 1) continue
    source = owner
    color = [...tone(tint), emission(Math.round(36 + power * 3))]
    const size = Math.min(.48, .12 + .042 * Math.sqrt(power))
    lozenge(at, size, size, triangle)
  }
  if (!faces.length) return
  const size = vertices.size
  if (size > 65535) throw Error('Too many distant vertices in ' + site.id + ' at ' + cell.key)
  const data = new Uint8Array(size * 10 + faces.length * 2)
  const words = new Uint16Array(data.buffer)
  for (let i = 0; i < size; i++) {
    for (let k = 0; k < 3; k++) words[k * size + i] = points[3 * i + k]
    for (let k = 0; k < 4; k++) data[(6 + k) * size + i] = colorsAt[i * 4 + k]
  }
  for (let i = 0; i < faces.length; i++) words[5 * size + i] = faces[i] - (faces[i - 1] ?? 0)
  const header = { site: site.id, key: cell.key, left, top, scale: scale === 32 ? undefined : scale, size, count: faces.length, sources, ends, explicit }
  return { header, bounds, data, casts, survey: site.coverage ? site.id : undefined }
}

function enclosure(steps, [x, , z, u, , v]) {
  let area = (u - x) * (v - z) * .55
  if (area < 256 || steps.length < 2) return
  let box
  const corners = steps.flatMap(({ bounds: [a, , b, c, , d] }) => [[a, b], [a, d], [c, b], [c, d]])
  for (let i = 1; i < 24; i++) {
    const heading = i * Math.PI / 48
    const c = Math.cos(heading), s = Math.sin(heading)
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
    for (const [a, b] of corners) {
      const r = c * a - s * b, t = s * a + c * b
      left = Math.min(left, r)
      right = Math.max(right, r)
      top = Math.min(top, t)
      bottom = Math.max(bottom, t)
    }
    const w = right - left, h = bottom - top
    if (w * h >= area) continue
    area = w * h
    const r = (left + right) / 2, t = (top + bottom) / 2
    box = [i, c * r + s * t, c * t - s * r, w, h].map(n => Math.round(n * 8) / 8)
  }
  return box
}

export function distancePages(write, results) {
  const areas = new Map()
  for (const { tile, shapes } of results) {
    if (!shapes?.length) continue
    const [x, z] = tile.clip
    const area = Math.floor(x / 768) + ',' + Math.floor(z / 768)
    if (!areas.has(area)) areas.set(area, [])
    areas.get(area).push(...shapes)
  }
  const packets = []
  for (const area of areas.values())
    for (let i = 0; i < area.length; i += rangeLimit) packets.push(area.slice(i, i + rangeLimit))
  return packets.map(steps => {
    const bounds = emptyBox()
    steps.sort((a, b) => Number(b.casts) - Number(a.casts))
    let vertices = 0, count = 0, shadows = 0
    for (const step of steps) {
      union(bounds, step.bounds)
      vertices += step.header.size
      count += step.header.count
      if (step.casts) shadows += step.header.count / 3
    }
    const text = Buffer.from(JSON.stringify(steps.map(step => step.header)))
    const prefix = Buffer.alloc(4 + text.length + text.length % 2)
    prefix.writeUInt32LE(text.length)
    text.copy(prefix, 4)
    const data = gzipSync(Buffer.concat([prefix, ...steps.map(step => step.data)]))
    const name = createHash('sha256').update(data).digest('hex').slice(0, 16) + '-distant.bin'
    write(name, data)
    const memory = text.length * 3 + rangeLimit * 8 + 17 * vertices + count * (vertices > 65535 ? 4 : 2)
    const survey = steps.every(step => step.survey) ? [...new Set(steps.map(step => step.survey))] : undefined
    return { type: 'distant', survey, shadows: shadows || undefined, url: './' + name, bounds, enclosure: enclosure(steps, bounds), vertices, triangles: count / 3, bytes: data.length, memory }
  })
}
