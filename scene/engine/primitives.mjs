import { packSigns } from './signs.mjs'
import { emptyBox, extend, union } from './measure.mjs'
import { arrange, writeIndices } from './arrays.js'

const layouts = new WeakMap()
function format(style) {
  if (!layouts.has(style)) {
    const { anchor } = style
    if (anchor && (!style.instance || !Array.isArray(anchor) || anchor.length !== 3 || !anchor.every(Number.isFinite)))
      throw Error('Invalid model anchor in ' + style.surface)
    const stride = Object.values(style.attributes).reduce((a, b) => a + b, 0)
    const [name, size] = Object.entries(style.attributes)[0] ?? []
    if (style.instance ? name !== 'instanceMatrix' || size !== 16 : name !== 'position' || size !== 3)
      throw Error('Expected a transform or position first in ' + style.surface)
    if (Object.values(style.attributes).some(n => !Number.isSafeInteger(n) || n <= 0 || n > 16))
      throw Error('Invalid vertex format in ' + style.surface)
    layouts.set(style, { ...style, stride })
  }
  return layouts.get(style)
}

export function primitive(style, data, index, source) {
  const layout = format(style)
  const { stride, instance } = layout
  if (!(data instanceof Float32Array) || !data.length || data.length % stride || !data.every(Number.isFinite) ||
      (instance ? data.length !== stride : !index?.length || index.length % 3 ||
        index.some(i => !Number.isInteger(i) || i < 0 || i * stride >= data.length)))
    throw Error('Invalid geometry in ' + source)
  const item = { layout, data, index, source, bounds: emptyBox() }
  visitPoints(item, (x, y, z) => extend(item.bounds, x, y, z))
  return item
}

const corners = [-.5, .5]
export function visitPoints({ layout: { stride, instance, unit }, data }, visit) {
  if (!instance) {
    for (let i = 0; i < data.length; i += stride) visit(data[i], data[i + 1], data[i + 2])
    return
  }
  const a = unit ? [unit[0], unit[3]] : corners
  const b = unit ? [unit[1], unit[4]] : corners
  const c = unit ? [unit[2], unit[5]] : corners
  for (const z of c) for (const y of b) for (const x of a) visit(
    data[12] + x * data[0] + y * data[4] + z * data[8],
    data[13] + x * data[1] + y * data[5] + z * data[9],
    data[14] + x * data[2] + y * data[6] + z * data[10])
}

export function cutPrimitive(item, world, width, cell, strips) {
  const { index, data, layout, source } = item
  const { stride } = layout
  const vertex = i => {
    const row = data.subarray(i * stride, (i + 1) * stride)
    return [...world(row[0], row[2]), ...row]
  }
  for (let k = 0; k < index.length; k += 3) {
    const points = [vertex(index[k]), vertex(index[k + 1]), vertex(index[k + 2])]
    strips(points, 0, width, (i, strip) => {
      strips(strip, 1, width, (j, poly) => {
        if (poly.length < 3) return
        const vertices = new Float32Array(poly.length * stride), order = []
        for (let p = 0; p < poly.length; p++) {
          vertices.set(poly[p].slice(2), p * stride)
          if (p >= 2) order.push(0, p - 1, p)
        }
        const tile = cell(i, j)
        tile.primitives.push(primitive(layout, vertices, order, source))
      })
    })
  }
}

function group(layout, items, count, corners) {
  const { stride, instance } = layout
  const data = new Float32Array(stride * count), index = new Uint16Array(corners)
  const sources = [], ends = [], bounds = emptyBox()
  let cursor = 0, vertex = 0
  for (const item of items) {
    const offset = vertex * stride
    data.set(item.data, offset)
    if (item.index) for (const i of item.index) index[cursor++] = i + vertex
    vertex += item.data.length / stride
    union(bounds, item.bounds)
    if (sources.at(-1) !== item.source) {
      sources.push(item.source)
      ends.push(0)
    }
    ends[ends.length - 1] = instance ? vertex : cursor / 3
  }
  return { layout, bounds, data, index, count, sources, ends }
}

export function batches(items) {
  if (!items?.length) return
  items = packSigns(items)
  const grouped = new Map(), result = []
  const keys = new Map()
  for (const item of items) {
    const { layout } = item
    if (!keys.has(layout)) keys.set(layout, JSON.stringify(layout))
    const key = keys.get(layout)
    if (!grouped.has(key)) grouped.set(key, [])
    grouped.get(key).push(item)
  }
  for (const members of grouped.values()) {
    const { layout } = members[0]
    let start = 0, vertices = 0, indices = 0
    for (const [i, row] of members.entries()) {
      const count = row.data.length / layout.stride
      if (count > 65535) throw Error('Geometry too large in ' + row.source)
      if (vertices && vertices + count > 65535) {
        result.push(group(layout, members.slice(start, i), vertices, indices))
        start = i
        vertices = indices = 0
      }
      vertices += count
      indices += row.index?.length ?? 0
    }
    result.push(group(layout, members.slice(start), vertices, indices))
  }
  return result
}

function reuseVertices(group) {
  const { count, layout: { stride, instance }, data, index } = group
  if (instance || count < 6) return group
  const values = new Uint32Array(data.buffer, data.byteOffset, data.length)
  const vertices = new Uint32Array(values.length)
  const table = new Uint32Array(2 ** Math.ceil(Math.log2(count * 2)))
  const mask = table.length - 1
  const remap = new Uint16Array(count)
  let size = 0
  for (let i = 0, base = 0; i < count; i++, base += stride) {
    let key = 0
    for (let j = 0; j < stride; j++) key = Math.imul(key ^ values[base + j], 16777619)
    let slot = (key ^ (key >>> 16)) & mask
    while (table[slot]) {
      const offset = (table[slot] - 1) * stride
      let j = 0
      while (j < stride && vertices[offset + j] === values[base + j]) j++
      if (j === stride) break
      slot = (slot + 1) & mask
    }
    if (!table[slot]) {
      for (let j = 0; j < stride; j++) vertices[size * stride + j] = values[base + j]
      table[slot] = ++size
    }
    remap[i] = table[slot] - 1
  }
  if (size === count) return group
  const order = new Uint16Array(index.length)
  for (let i = 0; i < order.length; i++) order[i] = remap[index[i]]
  return { ...group, count: size, index: order, data: new Float32Array(vertices.buffer, 0, size * stride) }
}

export function meshPages(groups, store) {
  return (groups ?? []).map(group => {
    const { layout, data, index, bounds, sources, ends, count } = reuseVertices(group)
    const { stride, attributes, surface, range, instance } = layout
    const bytes = new Uint8Array(data.byteLength + index.byteLength)
    arrange(bytes, data, 0, data.length, stride, false)
    writeIndices(bytes, data.byteLength, index)
    const triangles = instance ? count * (layout.faces ?? 12) : index.length / 3
    const url = store(bytes, layout)
    return { ...layout, bounds, attributes, surface, count, triangles, sources, ends, url,
      tier: range ? 1 : 0, memory: bytes.length + (instance ? layout.modelBytes ?? 1024 : 0) + (layout.textureBytes ?? 0) }
  })
}
