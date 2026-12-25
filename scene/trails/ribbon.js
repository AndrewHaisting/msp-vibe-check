import { nearbyFaces } from '../river/ground.js'

// Clip a terrain triangle to the four sides of the pavement in plan.
// Carry Y through every cut, including across the interior diagonal of
// each bend. Sampling just the corners would bury alternate slabs.
export function drape(emit) {
  const q = new Float64Array(12)
  const first = new Float64Array(24), second = new Float64Array(24)
  function clip(p, n, out, i, j) {
    if (!n) return 0
    const u = q[i], v = q[i + 2], dx = q[j] - u, dz = q[j + 2] - v
    let a = n - 3, d = (p[a] - u) * dz - (p[a + 2] - v) * dx
    let size = 0
    for (let b = 0; b < n; b += 3) {
      const e = (p[b] - u) * dz - (p[b + 2] - v) * dx
      if ((e >= 0) !== (d >= 0)) {
        const t = d / (d - e)
        for (let k = 0; k < 3; k++) out[size++] = p[a + k] + t * (p[b + k] - p[a + k])
      }
      if (e >= 0) {
        out[size++] = p[b]
        out[size++] = p[b + 1]
        out[size++] = p[b + 2]
      }
      d = e
      a = b
    }
    return size
  }
  function face(p, a, b, c) {
    for (let i = 0; i < 3; i++) {
      first[i] = p[a + i]
      first[3 + i] = p[b + i]
      first[6 + i] = p[c + i]
    }
    let n = clip(first, 9, second, 3, 6)
    n = clip(second, n, first, 9, 0)
    n = clip(first, n, second, 0, 3)
    n = clip(second, n, first, 6, 9)
    if (n >= 9) emit(first, n)
  }
  function end(point, i, j, dx, dz, extra) {
    const x = point.x + dx * extra, z = point.z + dz * extra
    q[i] = x - point.nx
    q[j] = x + point.nx
    q[i + 2] = z - point.nz
    q[j + 2] = z + point.nz
    q[i + 1] = q[j + 1] = point.y
  }
  return (a, b, dx, dz) => {
    end(a, 0, 3, dx, dz, -a.cap)
    end(b, 9, 6, dx, dz, b.cap)
    if (a.y !== null) {
      emit(q, 12)
      return
    }
    nearbyFaces(
      Math.min(q[0], q[3], q[6], q[9]), Math.min(q[2], q[5], q[8], q[11]),
      Math.max(q[0], q[3], q[6], q[9]), Math.max(q[2], q[5], q[8], q[11]), face,
    )
  }
}

// Offset the whole centreline. Limit the mitre at a sharp corner or
// a pair of closely spaced points to avoid a fold across the next slab.
export function join(line, half) {
  for (let i = 0; i < line.length; i++) {
    const b = line[i], a = line[i - 1] || b, c = line[i + 1] || b
    const before = b.station - a.station, after = c.station - b.station
    const u = (b.x - a.x) / (before || 1), v = (b.z - a.z) / (before || 1)
    const x = (c.x - b.x) / (after || 1), z = (c.z - b.z) / (after || 1)
    const dot = u * x + v * z
    const scale = half / Math.max(.5, 1 + dot)
    b.nx = -(v + z) * scale
    b.nz = (u + x) * scale
    b.cap = !before || !after ? Math.min(.53, half * .31) : .003
    if (before && after && (dot < -.5 || Math.abs(u * b.nx + v * b.nz) > .45 * Math.min(before, after))) {
      b.nx = -z * half
      b.nz = x * half
      b.cap = Math.min(1.25, half * .54)
    }
  }
}
