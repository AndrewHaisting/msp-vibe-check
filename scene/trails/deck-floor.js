const levels = new Map()
const key = (x, z) => Math.floor(x / 32) * 1024 + Math.floor(z / 32)

export function clearFloors() {
  levels.clear()
}

function triangle([x, y, z], [r, s, t], [a, b, c]) {
  const dx = r - x,
    dz = t - z,
    ex = a - x,
    ez = c - z
  const area = dx * ez - dz * ex
  if (Math.abs(area) < 1e-7) return
  const cell = { x, y, z, dx: dx / area, dz: dz / area, ex: ex / area, ez: ez / area, dy: s - y, ey: b - y }
  for (let i = Math.floor(Math.min(x, r, a) / 32); i <= Math.floor(Math.max(x, r, a) / 32); i++)
    for (let j = Math.floor(Math.min(z, t, c) / 32); j <= Math.floor(Math.max(z, t, c) / 32); j++) {
      const k = i * 1024 + j
      if (!levels.has(k)) levels.set(k, [])
      levels.get(k).push(cell)
    }
}

export function deckFloor(rows) {
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = rows[i - 1],
      [p, q] = rows[i]
    triangle(a, b, p)
    triangle(p, q, b)
  }
}

export function crossingHeight(x, z, y) {
  const cell = levels.get(key(x, z))
  let h = -Infinity
  if (cell)
    for (const t of cell) {
      const dx = x - t.x,
        dz = z - t.z
      const u = dx * t.ez - dz * t.ex
      if (u < -0.00002 || u > 1.00002) continue
      const v = dz * t.dx - dx * t.dz
      if (v < -0.00002 || u + v > 1.00002) continue
      const f = t.y + t.dy * u + t.ey * v
      if (f > h && y > f - 0.68) h = f
    }
  return h
}
