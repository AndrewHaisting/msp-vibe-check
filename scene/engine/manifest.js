import { layerBytes, floorSize } from '../library/probe.js'
import { layout } from './poses.js'
import { Box3, Vector3 } from 'three'

const magic = 0x314e534d
const columns = 8
const pad = n => 4 * Math.ceil(n / 4)

function table() {
  const records = [], ids = new Map()
  function intern(record) {
    const key = JSON.stringify(record)
    if (!ids.has(key)) {
      ids.set(key, records.length)
      records.push(record)
    }
    return ids.get(key)
  }
  return { records, intern }
}

function cluster(placements) {
  const groups = new Map()
  for (const item of placements) {
    const { model, at: [x, , z] } = item
    if (!groups.has(model)) groups.set(model, new Map())
    const cells = groups.get(model)
    const key = Math.floor(x / 128) + ':' + Math.floor(z / 128)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(item)
  }
  return groups
}

function reserve(pages, length) {
  if (pages[0].lighting) {
    const [w, h] = layout(length)
    const dynamic = pages.filter(p => p.error || p.role === 'shell').length
    return w * h * 16 + length * (64 + 12 + pages.length * 4 + dynamic)
  }
  let bytes = 0, dynamic = false
  for (const page of pages) {
    bytes += page.surface === 'plant' ? 76 : 64
    if (page.error || page.role === 'shell') {
      dynamic = true
      bytes += 5
    }
  }
  return length * (bytes + (dynamic ? 76 : 0))
}

export function encodeManifest({ placements, fixtures, reflections = [], floors = [], ...manifest }) {
  const meta = table(), settings = table()
  const models = []
  const data = new Float32Array(placements.length * columns + fixtures.length * 4)
  let cursor = 0, resident = 0
  for (const [id, batches] of cluster(placements)) {
    const pages = manifest.pages.filter(page => page.model === id)
    const start = cursor
    const cells = []
    for (const items of batches.values()) {
      const offset = cursor
      for (const { model, at, height, width, yaw, seed, ...source } of items) {
        const angle = yaw ?? seed * 2.399963
        if (seed !== Math.fround(seed)) source.seed = seed
        data.set([...at, height, width * Math.cos(angle), width * Math.sin(angle), seed, meta.intern(source)], cursor)
        cursor += columns
      }
      cells.push([offset, items.length])
    }
    resident += reserve(pages, (cursor - start) / columns)
    const { reach } = pages[0]
    models.push({ id, cells, reach })
  }
  const lamps = cursor
  for (const [at, ...args] of fixtures) {
    data.set([...at, settings.intern(args)], cursor)
    cursor += 4
  }
  if (!data.every(Number.isFinite)) throw Error('Invalid placement or light')
  const header = new TextEncoder().encode(JSON.stringify({
    ...manifest, models, lamps, styles: meta.records, settings: settings.records,
  }))
  const offset = 8 + pad(header.length)
  const maps = offset + data.byteLength
  const [width, height] = floorSize(manifest.rooms ?? [])
  const floorStart = maps + reflections.length * layerBytes
  const body = new Uint8Array(floorStart + floors.length * width * height)
  for (const [i, mask] of floors.entries()) body.set(mask, floorStart + i * width * height)
  for (const [i, layer] of reflections.entries()) body.set(layer, maps + i * layerBytes)
  new Uint32Array(body.buffer, 0, 2).set([magic, header.length])
  body.set(header, 8)
  new Float32Array(body.buffer, offset).set(data)
  return { body, memory: body.length + header.length * 3 + resident }
}

export function cell(data, styles, model, reach = 1) {
  const length = data.length / columns
  const bounds = new Box3()
  const point = new Vector3()
  let radius = 0
  for (let k = 0; k < data.length; k += columns) {
    const scale = data[k + 3] * Math.max(1, Math.hypot(data[k + 4], data[k + 5]))
    radius = Math.max(radius, scale)
    if (!styles[data[k + 7]] || !(scale > 0)) throw Error('Invalid placement record')
    bounds.expandByPoint(point.fromArray(data, k))
  }
  bounds.expandByScalar(radius * reach)
  function item(index) {
    const k = index * columns
    const style = styles[data[k + 7]]
    return { model, at: [data[k], data[k + 1], data[k + 2]], height: data[k + 3],
      width: Math.hypot(data[k + 4], data[k + 5]), seed: data[k + 6], ...style }
  }
  return { model, length, data, styles, radius, reach, bounds, item }
}

export function decodeManifest(bytes) {
  if (bytes.byteLength < 8 || bytes.byteLength % 4 || bytes.byteOffset % 4) throw Error('Truncated place')
  const [tag, size] = new Uint32Array(bytes.buffer, bytes.byteOffset, 2)
  const offset = 8 + pad(size)
  if (tag !== magic || offset > bytes.length) throw Error('Invalid place description')
  const { models, lamps, styles, settings, ...manifest } = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + size)))
  const rooms = manifest.rooms ?? []
  const [width, height] = floorSize(rooms)
  const floorStart = bytes.length - rooms.length * width * height
  const maps = floorStart - rooms.length * layerBytes
  if (maps < offset) throw Error('Truncated reflection atlas')
  manifest.reflections = bytes.subarray(maps, floorStart)
  manifest.floors = bytes.subarray(floorStart)
  const data = new Float32Array(bytes.buffer, bytes.byteOffset + offset, (maps - offset) / 4)
  const groups = new Map()
  let cursor = 0
  for (const { id, cells, reach } of models) {
    let scale = 0
    const bounds = new Box3(), batches = []
    for (const [start, count] of cells) {
      if (start !== cursor || !Number.isSafeInteger(count) || count <= 0) throw Error('Invalid placement batch')
      cursor += count * columns
      const batch = cell(data.subarray(start, cursor), styles, id, reach)
      batches.push(batch)
      scale = Math.max(scale, batch.radius)
      bounds.union(batch.bounds)
    }
    groups.set(id, { scale, bounds, cells: batches })
  }
  if (cursor !== lamps || cursor > data.length || (data.length - cursor) % 4) throw Error('Invalid light table')
  let low = Infinity, high = -Infinity
  for (let i = lamps + 3; i < data.length; i += 4) {
    if (!settings[data[i]]) throw Error('Invalid lamp profile')
    const height = data[i - 2]
    low = Math.min(low, height)
    high = Math.max(high, height)
  }
  const fixtures = {
    low, high,
    length: (data.length - lamps) / 4,
    at(i) {
      const k = lamps + 4 * i
      return [[data[k], data[k + 1], data[k + 2]], ...settings[data[k + 3]]]
    },
  }
  return { ...manifest, groups, fixtures }
}
