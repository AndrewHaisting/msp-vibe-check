import { width, height } from '../geography/path-light.js'
import { decodeManifest } from './manifest.js'

const magic = 0x314c4954
const rounded = n => (n + 3) & ~3

export function packet(parts, buffers) {
  const items = parts.concat(buffers)
  const offset = 4 * (3 + items.length)
  const bytes = items.reduce((n, b) => n + rounded(b.length), offset)
  const result = new Uint8Array(bytes)
  const lengths = new Uint32Array(result.buffer, 0, 3 + items.length)
  lengths.set([magic, parts.length, buffers.length])
  let cursor = offset
  for (const [i, item] of items.entries()) {
    lengths[i + 3] = item.length
    result.set(item, cursor)
    cursor += rounded(item.length)
  }
  return result
}

export function readTile(data, month) {
  if (data.length < 12 || data.byteOffset % 4 || data.length % 4) throw Error('Truncated tile')
  const lengths = new Uint32Array(data.buffer, data.byteOffset, data.length / 4)
  const [tag, count, buffers] = lengths
  let offset = 4 * (3 + count + buffers)
  if (tag !== magic || !count || offset > data.length) throw Error('Invalid tile')
  const parts = [], meshes = []
  for (let i = 0; i < count + buffers; i++) {
    const size = lengths[i + 3]
    if (!size || size > data.length - offset) throw Error('Invalid tile record')
    const body = data.subarray(offset, offset + size)
    if (i < count) parts.push(decodeManifest(body, month))
    else meshes.push(body)
    offset += rounded(size)
  }
  if (offset !== data.length) throw Error('Invalid tile size')
  if (parts[0].pathLight) {
    const area = parts[0].pathLight
    if (!Array.isArray(area) || area.length !== 4 || !area.every(Number.isInteger)) throw Error('Invalid light patch')
    const [x, y, u, v] = area
    if (x < 0 || y < 0 || u > width || v > height || u <= x || v <= y || meshes[0]?.length !== 2 * (u - x) * (v - y))
      throw Error('Invalid light patch bounds')
    parts.pathLight = { area, data: meshes[0] }
  }
  for (const part of parts) for (const page of part.pages) {
    if (page.slot == null) continue
    if (!Number.isInteger(page.slot) || !meshes[page.slot]) throw Error('Missing tile mesh')
    page.data = meshes[page.slot]
  }
  return parts
}
