export const PLAIN = 0, BRICK = 1, CONCRETE = 2, RIBBED = 3, STEEL = 4, GLASS = 5, ASPHALT = 6, CORTEN = 7, WOOD = 8,
  GLOW = 9, MEMBRANE = 10, GRANITE = 11, PAINT = 12, STONE = 13, BLOCK = 14, SOIL = 15, TURF = 16, BALLAST = 17, LEAF = 18, BLADE = 19, BARK = 20, MESH = 21, PETAL = 22, FLORET = 23,
  ENAMEL = 24, GALVANIZED = 25, OPAL = 26, RUBBER = 27, FILAMENT = 28, WINDOW = 29, STAINLESS = 30, PAINTED_STEEL = 31

const linear = value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4
const tones = new Map()
export function tone(hex) {
  if (!tones.has(hex)) {
    tones.set(hex, [16, 8, 0].map(shift => Math.round(255 * Math.sqrt(linear((hex >> shift & 255) / 255)))))
  }
  return tones.get(hex)
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const unit = v => {
  const length = Math.hypot(...v) || 1
  return v.map(n => n / length)
}

export function mason(trace) {
  let vertices = 0, corners = 0, room = 4096, slots = 8192
  let position = new Float32Array(room * 3), bytes = new Uint8Array(room * 12), index = new Uint32Array(slots)
  const spans = []

  function widen() {
    const wider = new Float32Array(room * 6), more = new Uint8Array(room * 24)
    wider.set(position)
    more.set(bytes)
    position = wider
    bytes = more
    room *= 2
  }

  function join(...list) {
    if (corners + list.length > slots) {
      slots *= 2
      const longer = new Uint32Array(slots)
      longer.set(index)
      index = longer
    }
    for (const corner of list) index[corners++] = corner
  }

  function vertex(p, n, color, kind, seed, a, b) {
    if (vertices === room) widen()
    const i = vertices * 3, k = vertices * 12
    position[i] = p[0]
    position[i + 1] = p[1]
    position[i + 2] = p[2]
    bytes[k] = n[0] * 127
    bytes[k + 1] = n[1] * 127
    bytes[k + 2] = n[2] * 127
    bytes[k + 4] = color[0]
    bytes[k + 5] = color[1]
    bytes[k + 6] = color[2]
    bytes[k + 7] = 255
    bytes[k + 8] = kind
    bytes[k + 9] = seed
    bytes[k + 10] = a
    bytes[k + 11] = b
    return vertices++
  }

  function face(kind, points, tint, seed = 0, a = 0, b = 0, facing) {
    const across = cross(minus(points[1], points[0]), minus(points[2], points[0]))
    const n = facing ?? unit(across)
    if (facing && across[0] * n[0] + across[1] * n[1] + across[2] * n[2] < 0) points = points.slice().reverse()
    const color = tone(tint)
    const first = points.map(p => vertex(p, n, color, kind, seed, a, b))[0]
    for (let i = 2; i < points.length; i++) join(first, first + i - 1, first + i)
  }

  function box(kind, x0, x1, y0, y1, z0, z1, tint, seed = 0, a = 0, b = 0, skip = '') {
    const p = (x, y, z) => [x, y, z]
    if (!skip.includes('+z')) face(kind, [p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)], tint, seed, a, b, [0, 0, 1])
    if (!skip.includes('-z')) face(kind, [p(x1, y0, z0), p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0)], tint, seed, a, b, [0, 0, -1])
    if (!skip.includes('+x')) face(kind, [p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1)], tint, seed, a, b, [1, 0, 0])
    if (!skip.includes('-x')) face(kind, [p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0)], tint, seed, a, b, [-1, 0, 0])
    if (!skip.includes('+y')) face(kind, [p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0)], tint, seed, a, b, [0, 1, 0])
    if (!skip.includes('-y')) face(kind, [p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)], tint, seed, a, b, [0, -1, 0])
  }

  function basis(a, b, up) {
    const w = unit(minus(b, a))
    const guide = up ?? (Math.abs(w[1]) > .95 ? [1, 0, 0] : [0, 1, 0])
    const u = unit(cross(guide, w))
    return [u, cross(w, u), w]
  }

  function beam(kind, a, b, width, height, tint, seed = 0, up, wear = 0) {
    const [u, v] = basis(a, b, up)
    const at = (p, i, j) => p.map((n, k) => n + u[k] * i * width / 2 + v[k] * j * height / 2)
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (let i = 0; i < 4; i++) {
      const p = ring[i], q = ring[(i + 1) % 4]
      face(kind, [at(a, ...p), at(a, ...q), at(b, ...q), at(b, ...p)], tint, seed, wear)
    }
    face(kind, ring.map(p => at(b, ...p)), tint, seed, wear)
    face(kind, ring.map(p => at(a, ...p)).reverse(), tint, seed, wear)
  }

  function tube(kind, path, radius, tint, sides = 8, seed = 0, a = 0, b = 0) {
    const color = tone(tint)
    let before
    for (let i = 0; i < path.length; i++) {
      const from = path[Math.max(0, i - 1)], to = path[Math.min(path.length - 1, i + 1)]
      const [u, v] = basis(from, to)
      const r = typeof radius === 'function' ? radius(i / (path.length - 1)) : radius
      const ring = []
      for (let j = 0; j <= sides; j++) {
        const angle = j / sides * 2 * Math.PI
        const n = u.map((value, k) => value * Math.cos(angle) + v[k] * Math.sin(angle))
        ring.push(vertex(path[i].map((value, k) => value + n[k] * r), n, color, kind, seed, a, b))
      }
      if (before) for (let j = 0; j < sides; j++) {
        join(before[j], before[j + 1], ring[j + 1], before[j], ring[j + 1], ring[j])
      }
      before = ring
    }
  }

  function loft(kind, rings, tint, seed = 0, a = 0, b = 0) {
    const color = tone(tint), sides = rings[0].length
    const offset = vertices
    for (let j = 0; j < rings.length; j++) {
      const ring = rings[j], low = rings[Math.max(0, j - 1)], high = rings[Math.min(rings.length - 1, j + 1)]
      for (let i = 0; i < sides; i++) {
        const tangent = minus(ring[(i + 1) % sides], ring[(i + sides - 1) % sides])
        const n = unit(cross(tangent, minus(high[i], low[i])))
        vertex(ring[i], n, color, kind, seed, a, b)
        if (!j) continue
        const p = offset + (j - 1) * sides + i, q = offset + (j - 1) * sides + (i + 1) % sides
        join(p, q, q + sides, p, q + sides, p + sides)
      }
    }
  }

  function disk(kind, center, radius, tint, sides = 12, seed = 0, facing = 1, a = 0) {
    const points = Array.from({ length: sides }, (_, i) => {
      const angle = -facing * i / sides * 2 * Math.PI
      return [center[0] + Math.cos(angle) * radius, center[1], center[2] + Math.sin(angle) * radius]
    })
    face(kind, points, tint, seed, a, 0, [0, facing, 0])
  }

  function drum(kind, x, y0, y1, z, radius, tint, sides = 12, seed = 0, a = 0) {
    tube(kind, [[x, y0, z], [x, y1, z]], radius, tint, sides, seed, a)
    disk(kind, [x, y1, z], radius, tint, sides, seed, 1, a)
  }

  function ball(kind, x, y, z, radius, tint, seed = 0, a = 0) {
    const color = tone(tint), rows = 5, sides = 8
    const first = vertices
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= sides; j++) {
      const p = i / rows * Math.PI, q = j / sides * 2 * Math.PI
      const n = [Math.sin(p) * Math.cos(q), Math.cos(p), Math.sin(p) * Math.sin(q)]
      vertex([x + n[0] * radius, y + n[1] * radius, z + n[2] * radius], n, color, kind, seed, a, 0)
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) {
      const k = first + i * (sides + 1) + j
      join(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1)
    }
  }

  let tolerance
  function detail(size, draw) {
    const previous = tolerance
    tolerance = size
    draw()
    tolerance = previous
  }

  function record(draw) {
    return (...args) => {
      const start = vertices, first = corners
      draw(...args)
      if (corners === first) return
      const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
      for (let i = start * 3; i < vertices * 3; i += 3) {
        for (let k = 0; k < 3; k++) {
          const v = position[i + k]
          if (!Number.isFinite(v)) throw Error('Nonfinite vertex')
          bounds[k] = Math.min(bounds[k], v)
          bounds[k + 3] = Math.max(bounds[k + 3], v)
        }
      }
      spans.push({ source: trace?.(), tolerance, start, first, vertices: vertices - start, corners: corners - first, bounds, kind: args[0] })
    }
  }

  function finish() {
    return {
      position: position.slice(0, vertices * 3), bytes: bytes.slice(0, vertices * 12),
      index: index.slice(0, corners), spans,
    }
  }

  const tools = Object.fromEntries(Object.entries({ face, box, beam, tube, disk, drum, ball, loft })
    .map(([name, draw]) => [name, record(draw)]))
  return { ...tools, finish, detail }
}
