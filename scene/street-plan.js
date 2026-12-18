// Companion to tools/flight/streets.py. Positions are delta-encoded
// quarter metres. Negative lane counts denote a one-way carriageway.
export function walkStreets(data, visit) {
  const file = new DataView(data.buffer, data.byteOffset, data.byteLength)
  let cursor = 0
  while (cursor < file.byteLength) {
    const kind = file.getUint8(cursor++),
      width = file.getUint8(cursor++) / 10
    const lanes = file.getInt8(cursor++)
    const n = file.getUint16(cursor, true)
    cursor += 2
    const points = []
    let x = 0,
      z = 0
    for (let i = 0; i < n; i++) {
      x += file.getInt16(cursor, true) / 4
      z += file.getInt16(cursor + 2, true) / 4
      cursor += 4
      points.push([x, z])
    }
    visit(points, kind, width, lanes)
  }
}

// At a corner use a shared mitre, limited for sharp turns. Shorten
// long chords before the non-linear projection into the pavement map.
export function strokes(data) {
  const position = [],
    section = [],
    indices = []
  walkStreets(data, (path, kind, width, lanes) => {
    const half = width / 2
    const margin = kind < 3 || kind === 8 ? 0.28 : kind === 5 ? 0.72 : 1.72
    const extent = half + margin + 1.4
    let distance = 0
    function vertex(x, z, dx, dz) {
      const index = position.length / 3
      for (const sign of [-1, 1]) {
        const w = sign * extent
        position.push(x + w * dx, z + w * dz, distance)
        section.push(w, kind, half, lanes)
      }
      if (distance > 0) indices.push(index - 2, index - 1, index, index, index - 1, index + 1)
    }
    let prevX = 0,
      prevZ = 0
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [u, v] = path[i]
      const len = Math.hypot(u - x, v - z)
      const nx = (z - v) / len,
        nz = (u - x) / len
      const k = 1 / Math.max(0.67, 1 + nx * prevX + nz * prevZ)
      vertex(x, z, (nx + prevX) * k, (nz + prevZ) * k)
      const step = 19 + 0.033 * Math.hypot(x - 13.2, z - 141)
      const count = Math.ceil(len / step)
      for (let j = 1; j < count; j++) {
        distance += len / count
        vertex(x + ((u - x) * j) / count, z + ((v - z) * j) / count, nx, nz)
      }
      distance += len / count
      if (i === path.length - 1) vertex(u, v, nx, nz)
      prevX = nx
      prevZ = nz
    }
  })
  return { position, section, indices }
}
