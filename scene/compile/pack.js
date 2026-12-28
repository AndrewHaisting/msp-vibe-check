import { gzipSync } from 'node:zlib'
import { MeshoptEncoder } from 'meshoptimizer'
import { layerFor, layers } from '../library/finishes.js'
import { stride } from './soup.js'

export const vertexBytes = 16

function octahedral(x, y, z, out, at) {
  if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 1) {
    out[at] = out[at + 1] = -128
    return
  }
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1
  let u = x / l, v = y / l
  if (z < 0) [u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)]
  out[at] = Math.round(u * 127)
  out[at + 1] = Math.round(v * 127)
}

export function boundsOf(position, count = position.length / 3) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < count * 3; i++) {
    const k = i % 3, v = position[i]
    if (v < low[k]) low[k] = v
    if (v > high[k]) high[k] = v
  }
  return [low, high]
}

const pad = bytes => Buffer.concat([Buffer.from(bytes), Buffer.alloc((4 - bytes.length % 4) % 4)])

export function pack(position, traits, groups, extra = {}, sections = [], finest = .0008) {
  const count = position.length / 3
  const [low, high] = count ? boundsOf(position) : [[0, 0, 0], [0, 0, 0]]
  const span = Math.max(high[0] - low[0], high[1] - low[1], high[2] - low[2], .001)
  const step = 2 ** Math.ceil(Math.log2(Math.max(finest, span / 65000)))
  const origin = low.map(v => Math.floor(v / step) * step)
  const vertices = new Uint8Array(count * vertexBytes)
  const words = new Uint16Array(vertices.buffer), signed = new Int8Array(vertices.buffer)
  for (let i = 0; i < count; i++) {
    const at = i * vertexBytes, t = i * stride
    for (let k = 0; k < 3; k++) words[at / 2 + k] = Math.round((position[i * 3 + k] - origin[k]) / step)
    octahedral(traits[t] - 127.5, traits[t + 1] - 127.5, traits[t + 2] - 127.5, signed, at + 6)
    vertices[at + 8] = traits[t + 4]
    vertices[at + 9] = traits[t + 5]
    vertices[at + 10] = traits[t + 6]
    vertices[at + 11] = traits[t + 8] === 23 ? traits[t + 7] : traits[t + 3]
    for (let k = 0; k < 4; k++) vertices[at + 12 + k] = traits[t + 8 + k]
  }
  let corners = 0
  for (const g of groups) corners += g.index.length
  const joined = new Uint32Array(corners)
  let at = 0
  const ranges = groups.map(({ index, ...rest }) => {
    joined.set(index, at)
    at += index.length
    return { ...rest, start: at - index.length, count: index.length }
  })
  let body = [], used = 0
  if (count) {
    const [remap, unique] = MeshoptEncoder.reorderMesh(joined, true, false)
    const sorted = new Uint8Array(unique * vertexBytes)
    for (let i = 0; i < count; i++) if (remap[i] !== 0xffffffff) sorted.set(vertices.subarray(i * vertexBytes, (i + 1) * vertexBytes), remap[i] * vertexBytes)
    used = unique
    body = [
      MeshoptEncoder.encodeVertexBuffer(sorted, unique, vertexBytes),
      MeshoptEncoder.encodeIndexBuffer(new Uint8Array(joined.buffer), corners, 4),
    ]
  } else body = [new Uint8Array(), new Uint8Array()]
  const parts = [...body, ...sections.map(s => new Uint8Array(s.buffer, s.byteOffset, s.byteLength))]
  const head = Buffer.from(JSON.stringify({ origin, step, vertices: used, corners, groups: ranges, sizes: parts.map(p => p.length), ...extra }))
  const length = Buffer.alloc(4)
  length.writeUInt32LE(head.length + (4 - head.length % 4) % 4)
  const file = Buffer.concat([length, Buffer.concat([head, Buffer.alloc((4 - head.length % 4) % 4, 32)]), ...parts.map(pad)])
  return { bytes: gzipSync(file, { level: 9 }), vertices: used, corners, gpu: used * vertexBytes + corners * (used > 65535 ? 4 : 2) }
}

const drawnLast = layers.indexOf('water')

export function byLayer(index, traits) {
  const pick = i => layerFor(traits[index[i] * stride + 8]), counts = new Map()
  for (let i = 0; i < index.length; i += 3) counts.set(pick(i), (counts.get(pick(i)) ?? 0) + 3)
  const order = [...counts.keys()].sort((a, b) => (a === drawnLast) - (b === drawnLast) || a - b)
  const groups = new Map(order.map(layer => [layer, { layer, index: new Uint32Array(counts.get(layer)), at: 0 }]))
  for (let i = 0; i < index.length; i += 3) {
    const group = groups.get(pick(i))
    group.index.set(index.subarray(i, i + 3), group.at)
    group.at += 3
  }
  return order.map(layer => ({ layer, index: groups.get(layer).index }))
}
