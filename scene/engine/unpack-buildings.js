import { expandRows } from './survey-rows.js'

export const precision = [2, 4, 10, 100, 1000, 10000, 1000000]

export function blockTile(i, j, width, blocks) {
  const clip = [i * width, j * width, (i + 1) * width, (j + 1) * width]
  const layers = new Set()
  let x = Infinity, y = Infinity, z = Infinity, u = -Infinity, v = -Infinity, w = -Infinity
  for (const { owner, path, base, top, raised } of blocks) {
    layers.add(owner)
    y = Math.min(y, base > 3 && !raised ? 1 : base)
    v = Math.max(v, top)
    for (const [a, b] of path) {
      x = Math.min(x, a)
      z = Math.min(z, b)
      u = Math.max(u, a)
      w = Math.max(w, b)
    }
  }
  return { key: i + ',' + j, clip, layers: [...layers], bounds: [x, y, z, u, v, w], type: 'tile',
    bytes: 0, blocks, memory: 0, baseMemory: 0, draws: 0, shadows: 0 }
}

export function expandBuildings(plain, width, sources, palette, data, survey) {
  if (survey) expandRows(plain, ...survey)
  if (!data) return plain
  const raw = atob(data)
  const decimal = new DataView(new ArrayBuffer(8))
  let offset = 0
  function integer() {
    let n = 0, step = 0, byte
    do {
      byte = raw.charCodeAt(offset++)
      n |= (byte & 127) << step
      step += 7
    } while (byte & 128)
    return n >>> 0
  }
  function signed(n) {
    return (n >>> 1) ^ -(n & 1)
  }
  function literal() {
    for (let k = 0; k < 8; k++) decimal.setUint8(k, raw.charCodeAt(offset++))
    return decimal.getFloat64(0, true)
  }
  function number(scale) {
    const code = integer()
    return code ? signed(code - 1) / scale : literal()
  }
  function polygon() {
    const code = integer(), count = code >>> 3, scale = precision[(code & 7) - 1]
    const path = []
    let x = 0, z = 0
    for (let k = 0; k < count; k++) {
      if (scale) {
        x += signed(integer())
        z += signed(integer())
        path.push([x / scale, z / scale])
      } else path.push([literal(), literal()])
    }
    return path
  }
  const tiles = []
  let next = 0
  while (offset < raw.length) {
    const code = integer(), fixed = code & 1
    for (let k = code >>> 1; k; k--) tiles.push(plain[next++])
    const x = fixed && signed(integer()), z = fixed && signed(integer())
    const count = integer(), blocks = []
    for (let k = 0; k < count; k++) {
      const [owner, source, edge] = sources[integer()]
      const [tint, kind, raised, shadowOnly] = palette[integer()]
      const base = number(4), top = number(4), floors = number(1), path = polygon()
      const block = { base, top, floors, tint, kind, raised, shadowOnly, source, path, owner }
      if (edge != null) block.edge = edge
      blocks.push(block)
    }
    tiles.push(fixed ? blockTile(x, z, width, blocks) : { ...plain[next++], blocks })
  }
  return tiles.concat(plain.slice(next))
}
