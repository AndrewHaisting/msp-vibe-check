import { createHash } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { boundsOf, byLayer, pack } from './pack.js'
import { distill, sparkBlock } from './glow.js'
import { fold } from './pages.js'
import { stride } from './soup.js'
import { plates, rods, survivors, weld } from './weld.js'

export const limits = { triangles: 20000, coarse: 20000, smallest: 4, finest: 1400 }
export const pageDepth = 3
const finestGlow = .02
const coarseGrain = .1
const none = () => ({ position: new Float32Array(), traits: new Uint8Array(), index: new Uint32Array(), instances: [], lamps: [], sparks: [], error: 0 })
export const ready = Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])

export function saver(folder) {
  return (bytes, kind) => {
    const name = createHash('sha256').update(bytes).digest('hex').slice(0, 16) + '.' + kind
    const path = folder + '/' + name
    if (!existsSync(path)) writeFileSync(path, bytes)
    return name
  }
}

export function merge(parts) {
  let points = 0, corners = 0
  for (const p of parts) { points += p.position.length; corners += p.index.length }
  const out = { position: new Float32Array(points), traits: new Uint8Array(points / 3 * stride), index: new Uint32Array(corners), instances: [], lamps: [], sparks: [], error: 0 }
  let at = 0, corner = 0
  for (const p of parts) {
    out.position.set(p.position, at)
    out.traits.set(p.traits, at / 3 * stride)
    const base = at / 3
    for (let i = 0; i < p.index.length; i++) out.index[corner++] = p.index[i] + base
    at += p.position.length
    out.instances.push(...p.instances)
    out.lamps.push(...p.lamps)
    out.sparks.push(...p.sparks ?? [])
    out.error = Math.max(out.error, p.error)
  }
  return out
}

function compact(position, traits, index) {
  const seen = new Int32Array(position.length / 3).fill(-1)
  let count = 0
  const next = new Uint32Array(index.length)
  for (let i = 0; i < index.length; i++) {
    if (seen[index[i]] < 0) seen[index[i]] = count++
    next[i] = seen[index[i]]
  }
  const p = new Float32Array(count * 3), t = new Uint8Array(count * stride)
  for (let i = 0; i < seen.length; i++) if (seen[i] >= 0) {
    p.set(position.subarray(i * 3, i * 3 + 3), seen[i] * 3)
    t.set(traits.subarray(i * stride, (i + 1) * stride), seen[i] * stride)
  }
  return { position: p, traits: t, index: next }
}

function joinIndex(whole, kept, count) {
  const added = kept.filter(i => i >= count), joined = new Uint32Array(whole.length + added.length)
  joined.set(whole)
  joined.set(added, whole.length)
  return joined
}

function reduce({ position, traits, index }, error) {
  if (!index.length) return { position, traits, index, error: 0 }
  const [low, high] = boundsOf(position)
  const extent = Math.max(high[0] - low[0], high[1] - low[1], high[2] - low[2], .001)
  const local = new Float32Array(position.length), looks = new Float32Array(position.length * 2)
  for (let i = 0; i < position.length / 3; i++) {
    for (let k = 0; k < 3; k++) {
      local[i * 3 + k] = position[i * 3 + k] - low[k]
      looks[i * 6 + k] = traits[i * stride + k] / 127.5 - 1
      looks[i * 6 + 3 + k] = traits[i * stride + 4 + k] / 255
    }
  }
  const groups = byLayer(index, traits)
  const run = (tolerance, share) => {
    let worst = 0
    const weights = [1, 1, 1, 3, 3, 3].map(w => w * tolerance / extent)
    const kept = groups.map(g => {
      const [result, reached] = MeshoptSimplifier.simplifyWithAttributes(g.index, local, 3, looks, 6, weights, null, Math.floor(g.index.length * share / 3) * 3, tolerance, ['Permissive', 'Prune', 'ErrorAbsolute'])
      worst = Math.max(worst, reached)
      if (tolerance < coarseGrain) return result
      const massed = survivors(local, traits, g.index, result, tolerance / extent)
      const joined = new Uint32Array(result.length + massed.length)
      joined.set(result)
      joined.set(massed, result.length)
      return joined
    })
    const total = kept.reduce((n, k) => n + k.length, 0)
    const joined = new Uint32Array(total)
    let at = 0
    for (const k of kept) { joined.set(k, at); at += k.length }
    return { index: joined, error: worst }
  }
  let result = run(error, 0)
  for (let tolerance = error * 1.6; result.index.length > limits.coarse * 3 && tolerance < error * 30; tolerance *= 1.6) result = run(tolerance, 0)
  const reach = Math.max(error, result.error)
  const flat = plates({ position, traits, index }, result.index, reach)
  const slim = rods({ position: flat.position, traits: flat.traits, index: joinIndex(index, flat.index, position.length / 3) }, flat.index, reach)
  return { ...compact(slim.position, slim.traits, slim.index), error: result.error }
}

const chance = (x, z) => {
  const n = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453
  return n - Math.floor(n)
}

function thin(instances, error) {
  const out = []
  for (const plant of instances) {
    const share = Math.min(1, (plant.height * (plant.grown ?? 1) / (error * 8)) ** 2)
    if (share < 1 && chance(plant.x, plant.z) > share) continue
    const kept = Math.min(share, plant.share ?? 1)
    out.push(kept < 1 ? { ...plant, share: kept, grown: Math.min(2, kept ** -.5) } : plant)
  }
  return out
}

function gather(lamps, size) {
  if (size < 256) return lamps
  if (size >= 1024) lamps = lamps.filter(lamp => !lamp.halo)
  const cell = size / 48, groups = new Map()
  const halos = lamps.filter(lamp => lamp.halo)
  for (const lamp of lamps) {
    if (lamp.halo) continue
    const key = Math.floor(lamp.spot[0] / cell) + ',' + Math.floor(lamp.spot[2] / cell)
    const total = groups.get(key)
    if (!total) groups.set(key, { ...lamp, spot: [...lamp.spot], light: [...lamp.light], along: [0, 0, 0], weight: 1 })
    else {
      total.weight++
      for (let k = 0; k < 3; k++) {
        total.spot[k] += (lamp.spot[k] - total.spot[k]) / total.weight
        total.light[k] += lamp.light[k]
      }
      total.reach = Math.max(total.reach, lamp.reach, cell)
    }
  }
  return [...groups.values(), ...halos]
}

function instanceBlock(instances, kinds) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
  for (const { x, y, z } of instances) [x, y, z].forEach((v, k) => { low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v) })
  const step = 2 ** Math.ceil(Math.log2(Math.max(high[0] - low[0], high[1] - low[1], high[2] - low[2], .01) / 65000))
  const words = new Uint16Array(instances.length * 8), bytes = new Uint8Array(words.buffer)
  const sorted = instances.slice().sort((a, b) => a.model - b.model)
  sorted.forEach((plant, i) => {
    [plant.x, plant.y, plant.z].forEach((v, k) => { words[i * 8 + k] = Math.round((v - low[k]) / step) })
    words[i * 8 + 3] = Math.min(65535, Math.round(plant.height * (plant.grown ?? 1) * 200))
    const at = i * 16 + 8
    bytes[at] = plant.model
    bytes[at + 1] = kinds.indexOf(plant.kind)
    bytes[at + 2] = Math.round((plant.yaw / 6.28318 % 1 + 1) % 1 * 255)
    bytes[at + 3] = Math.min(255, Math.round(plant.spread * 64))
    bytes[at + 4] = Math.round(plant.tone * 255)
    bytes[at + 5] = plant.observed ? 1 : 0
  })
  return { data: words, origin: low, step, count: sorted.length }
}

function lampBlock(lamps) {
  const data = new Float32Array(lamps.length * 16)
  lamps.forEach(({ spot, reach, light, spread, aim, along, halo = 0 }, i) => data.set([...spot, reach, ...light, spread, ...aim, 0, ...along, halo], i * 16))
  return data
}

function weightOf(low, high, landmarks) {
  let most = 1
  for (const { x, z, radius, weight } of landmarks) if (Math.hypot(Math.max(low[0] - x, 0, x - high[0]), Math.max(low[2] - z, 0, z - high[2])) < radius) most = Math.max(most, weight)
  return high[0] - low[0] > 400 ? 1 : most
}

export function describe(content, save, kinds, landmarks, children) {
  const { position, traits, index, instances, lamps, sparks, error } = content
  const plants = instanceBlock(instances, kinds)
  const lights = lampBlock(lamps), glints = sparkBlock(sparks)
  const packed = pack(position, traits, byLayer(index, traits), {
    instances: { count: plants.count, origin: plants.origin.map(v => Number.isFinite(v) ? v : 0), step: plants.step || 1 }, lamps: lamps.length, sparks: { origin: glints.origin, step: glints.step },
  }, [plants.data, lights, glints.data], error / 10)
  const [low, high] = boundsOf(position)
  for (const { x, y, z, height, spread, grown = 1 } of instances) {
    const r = height * grown * .45 * Math.max(1, spread)
    low[0] = Math.min(low[0], x - r); low[1] = Math.min(low[1], y); low[2] = Math.min(low[2], z - r)
    high[0] = Math.max(high[0], x + r); high[1] = Math.max(high[1], y + height * grown); high[2] = Math.max(high[2], z + r)
  }
  if (children) for (const child of children) for (let k = 0; k < 3; k++) {
    low[k] = Math.min(low[k], child.low[k])
    high[k] = Math.max(high[k], child.high[k])
  }
  const round = v => Math.round(v * 100) / 100
  return {
    file: save(packed.bytes, 'tile'), bytes: packed.bytes.length, gpu: packed.gpu, triangles: packed.corners / 3, plants: instances.length,
    error: Math.round(Math.max(error * weightOf(low, high, landmarks), ...children?.map(c => c.error) ?? []) * 1e4) / 1e4, low: low.map(round), high: high.map(round), ...children && { children },
  }
}

export function paginate(node, save, depth = pageDepth) {
  if (!node.children) return node
  if (depth > 0) return { ...node, children: node.children.map(c => paginate(c, save, depth - 1)) }
  const { children, ...rest } = node
  const page = save(Buffer.from(JSON.stringify(fold(children.map(c => paginate(c, save))))), 'json')
  return { ...rest, page }
}

export function combine(results, size, save, kinds, landmarks) {
  const merged = merge(results.map(r => r.content))
  const error = size / limits.finest
  const lit = error > finestGlow ? distill(merged, Math.max(.15, error * 4)) : merged
  const small = reduce(weld(lit), error)
  const content = { ...small, sparks: lit.sparks, instances: thin(merged.instances, error), lamps: gather(merged.lamps, size), error: small.error + merged.error }
  return { content, node: describe(content, save, kinds, landmarks, results.map(r => r.node)) }
}

const isEmpty = ({ index, instances, lamps }) => !index.length && !instances.length && !lamps.length
const isSmall = ({ index, instances }, size) => size <= limits.smallest || index.length / 3 <= limits.triangles && instances.length < 6000

export function grow(content, x, z, size, save, kinds, landmarks) {
  if (isEmpty(content)) return
  if (isSmall(content, size)) return { content: { ...content, sparks: [], error: 0 }, node: describe({ ...content, sparks: [], error: 0 }, save, kinds, landmarks) }
  const results = quarters(content, x, z, size).map(part => grow(part.content, part.x, part.z, part.size, save, kinds, landmarks)).filter(Boolean)
  return combine(results, size, save, kinds, landmarks)
}

export function quarters({ position, traits, index, instances, lamps }, x, z, size) {
  const triangles = index.length / 3
  const half = size / 2, cx = x + half, cz = z + half
  const quarter = (u, v) => (u >= cx ? 1 : 0) + (v >= cz ? 2 : 0)
  const which = new Uint8Array(triangles), counts = [0, 0, 0, 0]
  for (let i = 0; i < triangles; i++) {
    const [a, b, c] = [index[i * 3] * 3, index[i * 3 + 1] * 3, index[i * 3 + 2] * 3]
    counts[which[i] = quarter((position[a] + position[b] + position[c]) / 3, (position[a + 2] + position[b + 2] + position[c + 2]) / 3)]++
  }
  const lists = counts.map(n => new Uint32Array(n * 3)), at = [0, 0, 0, 0]
  for (let i = 0; i < triangles; i++) {
    const q = which[i]
    for (let k = 0; k < 3; k++) lists[q][at[q]++] = index[i * 3 + k]
  }
  return lists.map((list, q) => ({ x: q & 1 ? cx : x, z: q & 2 ? cz : z, size: half, content: {
    ...compact(position, traits, list), sparks: [], error: 0,
    instances: instances.filter(p => quarter(p.x, p.z) === q), lamps: lamps.filter(l => quarter(l.spot[0], l.spot[2]) === q),
  } }))
}
export { none }
