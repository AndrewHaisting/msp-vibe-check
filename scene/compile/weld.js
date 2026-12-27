import { MeshoptSimplifier } from 'meshoptimizer'
import { layerFor } from '../library/finishes.js'
import { stride } from './soup.js'

const creased = .9
const unlit = 128

function sharedBy(count, sameAs) {
  let size = 1
  while (size < count * 2) size *= 2
  const table = new Int32Array(size).fill(-1), leader = new Int32Array(count)
  for (let i = 0; i < count; i++) {
    let slot = sameAs.hash(i) & size - 1
    while (table[slot] >= 0 && !sameAs.equal(table[slot], i)) slot = slot + 1 & size - 1
    if (table[slot] < 0) table[slot] = i
    leader[i] = table[slot]
  }
  return leader
}

function matcher(position, traits, first) {
  const bits = new Uint32Array(position.buffer, position.byteOffset, position.length)
  return {
    hash(i) {
      let h = 2166136261
      for (let k = 0; k < 3; k++) h = Math.imul(h ^ bits[i * 3 + k], 16777619)
      for (let k = first; k < stride; k++) h = Math.imul(h ^ traits[i * stride + k], 16777619)
      return h ^ h >>> 15
    },
    equal(a, b) {
      for (let k = 0; k < 3; k++) if (bits[a * 3 + k] !== bits[b * 3 + k]) return false
      for (let k = first; k < stride; k++) if (traits[a * stride + k] !== traits[b * stride + k]) return false
      return true
    },
  }
}

export function weld({ position, traits, index }) {
  const count = position.length / 3
  const leader = sharedBy(count, matcher(position, traits, 3))
  const flat = new Uint8Array(count), looks = traits.slice()
  const part = (i, k) => traits[i * stride + k] / 127.5 - 1
  for (let i = 0; i < count; i++) {
    const at = leader[i]
    if (part(i, 0) * part(at, 0) + part(i, 1) * part(at, 1) + part(i, 2) * part(at, 2) < creased) flat[at] = 1
  }
  for (let i = 0; i < count; i++) if (flat[i]) looks.fill(unlit, i * stride, i * stride + 3)
  return { position, traits: looks, index: index.map(i => leader[i]) }
}

function pieces(position, traits, index) {
  const parent = sharedBy(position.length / 3, matcher(position, traits, stride))
  const root = i => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = root(index[i])
    parent[root(index[i + 1])] = a
    parent[root(index[i + 2])] = root(a)
  }
  return root
}

function areas(position, index, root) {
  const total = new Map()
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]
    const u = [0, 1, 2].map(k => position[b + k] - position[a + k]), v = [0, 1, 2].map(k => position[c + k] - position[a + k])
    const key = root(index[i])
    total.set(key, (total.get(key) ?? 0) + Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2)
  }
  return total
}

function rodThrough(position, members) {
  const at = i => [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]]
  const farthest = from => members.reduce((best, i) => {
    const d = Math.hypot(...at(i).map((v, k) => v - from[k]))
    return d > best.d ? { d, i } : best
  }, { d: -1 })
  const start = at(farthest(at(members[0])).i), { d: length, i: tip } = farthest(start), end = at(tip)
  const axis = end.map((v, k) => (v - start[k]) / (length || 1))
  let radius = 0
  for (const i of members) {
    const from = at(i).map((v, k) => v - start[k]), along = from[0] * axis[0] + from[1] * axis[1] + from[2] * axis[2]
    radius = Math.max(radius, Math.hypot(...from.map((v, k) => v - axis[k] * along)))
  }
  return { start, end, axis, length, radius }
}

function plateThrough(position, triangles) {
  const at = i => [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]]
  const minus = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = a => a.map(v => v / (Math.hypot(...a) || 1))
  let widest = { size: -1 }
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = triangles.slice(i, i + 3).map(at), across = cross(minus(b, a), minus(c, a)), size = Math.hypot(...across)
    if (size > widest.size) widest = { size, normal: unit(across), corners: [a, b, c], from: triangles[i] }
  }
  const { normal, corners: [a, b, c], from } = widest
  const edges = [minus(b, a), minus(c, b), minus(a, c)].sort((p, q) => Math.hypot(...p) - Math.hypot(...q))
  const u = unit(edges[1]), v = cross(normal, u), axes = [u, v, normal]
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
  for (const i of triangles) axes.forEach((axis, k) => {
    const d = dot(at(i), axis)
    low[k] = Math.min(low[k], d)
    high[k] = Math.max(high[k], d)
  })
  const size = high.map((h, k) => h - low[k]), middle = (low[2] + high[2]) / 2
  const corners = [[low[0], low[1]], [high[0], low[1]], [high[0], high[1]], [low[0], high[1]]].map(([x, y]) => [0, 1, 2].map(k => u[k] * x + v[k] * y + normal[k] * middle))
  return { corners, size, from }
}

const thin = 1 / 12, mostRods = 400, mostPlates = 1500, solid = .85

export function plates({ position, traits, index }, kept, tolerance) {
  const root = pieces(position, traits, index), before = areas(position, index, root), after = areas(position, kept, root)
  const members = new Map()
  for (const [key, area] of before) if (area > tolerance * tolerance * 2 && (after.get(key) ?? 0) < area * .4) members.set(key, [])
  for (let i = 0; i < index.length; i += 3) members.get(root(index[i]))?.push(index[i], index[i + 1], index[i + 2])
  const looksOf = i => layerFor(traits[i * stride + 8]) === 0 && [4, 5, 6, 8].map(k => traits[i * stride + k]).join()
  const uniform = triangles => looksOf(triangles[0]) && triangles.every(i => looksOf(i) === looksOf(triangles[0]))
  const found = []
  for (const [key, triangles] of members) {
    if (!uniform(triangles)) continue
    const plate = plateThrough(position, triangles), [wide, tall, deep] = plate.size
    if (deep < tolerance * 1.5 && Math.min(wide, tall) > tolerance && before.get(key) > wide * tall * 2 * solid) found.push({ key, area: wide * tall, ...plate })
  }
  found.sort((a, b) => b.area - a.area)
  found.length = Math.min(found.length, mostPlates)
  const points = [], looks = [], corners = []
  for (const plate of found) {
    const base = position.length / 3 + points.length / 3
    for (const corner of plate.corners) {
      points.push(...corner)
      looks.push(...traits.slice(plate.from * stride, (plate.from + 1) * stride).fill(unlit, 0, 3))
    }
    corners.push(...[0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0].map(i => base + i))
  }
  return replacing({ position, traits }, kept, root, found, { points, looks, corners })
}

function replacing({ position, traits }, kept, root, found, { points, looks, corners }) {
  const replaced = new Set(found.map(r => r.key)), rest = []
  for (let i = 0; i < kept.length; i += 3) if (!replaced.has(root(kept[i]))) rest.push(kept[i], kept[i + 1], kept[i + 2])
  const joined = { position: new Float32Array(position.length + points.length), traits: new Uint8Array(traits.length + looks.length), index: Uint32Array.from(rest.concat(corners)) }
  joined.position.set(position)
  joined.position.set(points, position.length)
  joined.traits.set(traits)
  joined.traits.set(looks, traits.length)
  return joined
}

export function rods({ position, traits, index }, kept, tolerance) {
  const root = pieces(position, traits, index), before = areas(position, index, root), after = areas(position, kept, root)
  const members = new Map()
  for (const [key, area] of before) if ((after.get(key) ?? 0) < area * .4) members.set(key, new Set())
  for (const i of index) members.get(root(i))?.add(i)
  let found = []
  for (const [key, set] of members) {
    const rod = rodThrough(position, [...set])
    if (rod.radius < tolerance * 1.5 && rod.radius < rod.length * thin && rod.length > tolerance * 6) found.push({ key, ...rod })
  }
  if (found.length > mostRods) {
    found.sort((a, b) => b.length - a.length)
    const shortest = found[mostRods].length * 1.01
    found = found.filter(rod => rod.length > shortest)
  }
  const points = [], looks = [], corners = []
  for (const { key, start, end, axis, radius } of found) {
    const base = position.length / 3 + points.length / 3
    const side = Math.abs(axis[1]) > .9 ? [1, 0, 0] : [0, 1, 0]
    const u = [axis[1] * side[2] - axis[2] * side[1], axis[2] * side[0] - axis[0] * side[2], axis[0] * side[1] - axis[1] * side[0]], l = Math.hypot(...u)
    const v = [axis[1] * u[2] - axis[2] * u[1], axis[2] * u[0] - axis[0] * u[2], axis[0] * u[1] - axis[1] * u[0]]
    const look = traits.slice(key * stride, (key + 1) * stride).fill(unlit, 0, 3)
    for (const tip of [start, end]) for (let i = 0; i < 3; i++) {
      const a = i * 2.0944
      points.push(...tip.map((p, k) => p + (u[k] * Math.cos(a) + v[k] * Math.sin(a)) / l * radius))
      looks.push(...look)
    }
    for (let i = 0; i < 3; i++) {
      const next = (i + 1) % 3
      corners.push(base + i, base + next, base + 3 + next, base + i, base + 3 + next, base + 3 + i)
    }
  }
  return replacing({ position, traits }, kept, root, found, { points, looks, corners })
}

export function survivors(position, traits, index, kept, tolerance) {
  const count = position.length / 3, root = pieces(position, traits, index)
  const alive = new Uint8Array(count)
  for (const i of kept) alive[root(i)] = 1
  const lost = []
  for (let i = 0; i < index.length; i += 3) if (!alive[root(index[i])]) lost.push(index[i], index[i + 1], index[i + 2])
  if (!lost.length) return new Uint32Array()
  return MeshoptSimplifier.simplifySloppy(Uint32Array.from(lost), position, 3, null, 0, tolerance)[0]
}
