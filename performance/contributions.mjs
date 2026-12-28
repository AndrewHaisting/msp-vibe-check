import { gunzipSync } from 'node:zlib'
import { readDistant } from '../scene/engine/range.js'
import { readTile } from '../scene/engine/packet.js'
import { decodeManifest } from '../scene/engine/manifest.js'

export function contributions({ tiles, packets, distant = [] }, sites) {
  const ids = new Set(sites.map(site => site.id))
  const packetsUsed = new Map(), result = []
  const resource = page => {
    if (page?.url && page.slot === undefined) packetsUsed.set(page.url, packets.get(page.url.slice(2)).length)
  }
  const read = page => gunzipSync(packets.get(page.url.slice(2)))
  let manifest = 0, baseMemory = 0
  const seen = new Set()
  for (const tile of tiles) {
    if (!tile.layers.some(id => ids.has(id))) continue
    baseMemory += tile.baseMemory
    for (const [key, bytes] of tile.shared ?? []) {
      if (seen.has(key)) baseMemory -= bytes
      seen.add(key)
    }
    manifest += tile.bytes
    resource(tile)
    if (tile.sheets) {
      resource(tile.sheets)
      baseMemory += tile.sheets.memory
    }
    if (!tile.url) continue
    for (const part of readTile(read(tile))) {
      for (const page of part.pages) {
        resource(page)
        resource(page.pattern)
        resource(page.ink)
      }
      resource(part.survey)
      resource(part.atlas)
      if (ids.has(part.id)) result.push({ tile, part })
    }
  }
  for (const page of distant) {
    const shape = readDistant(page, read(page))
    if (shape.userData.ranges.some(row => ids.has(row.site))) {
      resource(page)
      baseMemory += page.memory
    }
  }
  const compressed = [...packetsUsed.values()].reduce((n, v) => n + v, 0)
  return { result, compressed, manifest, baseMemory, asset: page => decodeManifest(read(page)) }
}
