import { packRows } from './pack-rows.mjs'
import { isDeepStrictEqual } from 'node:util'
import { blockTile, precision } from './unpack-buildings.js'

function table() {
  const indices = new Map(), entries = []
  function index(...row) {
    const key = JSON.stringify(row)
    if (!indices.has(key)) indices.set(key, entries.push(row) - 1)
    return indices.get(key)
  }
  return { entries, index }
}

export function packBuildings(tiles) {
  const plain = [], data = [], sources = table(), palette = table()
  const width = tiles.find(tile => tile.blocks)?.clip
  if (!width) return [tiles]
  const side = width[2] - width[0]
  const decimal = Buffer.alloc(8)
  function integer(n) {
    while (n >= 128) {
      data.push(128 | (n & 127))
      n >>>= 7
    }
    data.push(n)
  }
  function signed(n) {
    return ((n << 1) ^ (n >> 31)) >>> 0
  }
  function literal(n) {
    decimal.writeDoubleLE(n)
    data.push(...decimal)
  }
  function number(n, scale) {
    const k = Math.round(n * scale)
    if (k / scale === n && Math.abs(k) < 0x7fffffff) integer(1 + signed(k))
    else {
      integer(0)
      literal(n)
    }
  }
  function polygon(path) {
    const index = precision.findIndex(scale => path.every(point => point.every(n =>
      Math.abs(n * scale) < 0x40000000 && Math.round(n * scale) / scale === n)))
    integer(path.length * 8 + index + 1)
    if (index < 0) {
      for (const point of path) for (const n of point) literal(n)
      return
    }
    const scale = precision[index]
    let x = 0, z = 0
    for (const [a, b] of path) {
      const u = Math.round(a * scale), v = Math.round(b * scale)
      integer(signed(u - x))
      integer(signed(v - z))
      x = u
      z = v
    }
  }
  let gap = 0
  for (const tile of tiles) {
    const { blocks, ...rest } = tile
    if (!blocks?.length) {
      plain.push(tile)
      gap++
      continue
    }
    const [x, z] = tile.key.split(',').map(Number)
    const fixed = !tile.url && !tile.resident && isDeepStrictEqual(
      JSON.parse(JSON.stringify(tile)), blockTile(x, z, side, blocks))
    integer(gap * 2 + Number(fixed))
    gap = 0
    if (fixed) {
      integer(signed(x))
      integer(signed(z))
    } else plain.push(rest)
    integer(blocks.length)
    for (const { owner, source, edge, tint, kind, raised, shadowOnly, base, top, floors, path } of blocks) {
      integer(sources.index(owner, source, edge))
      integer(palette.index(tint, kind, raised, shadowOnly))
      number(base, 4)
      number(top, 4)
      number(floors, 1)
      polygon(path)
    }
  }
  const [rows, ...survey] = packRows(JSON.parse(JSON.stringify(plain)))
  return [rows, side, sources.entries, palette.entries, Buffer.from(data).toString('base64'), survey]
}
