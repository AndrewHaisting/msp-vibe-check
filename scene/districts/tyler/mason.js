export const PLAIN = 0, BRICK = 1, CONCRETE = 2, RIBBED = 3, STEEL = 4, GLASS = 5, ASPHALT = 6, CORTEN = 7, WOOD = 8,
  GLOW = 9, MEMBRANE = 10, GRANITE = 11, PAINT = 12, STONE = 13, BLOCK = 14, SOIL = 15, TURF = 16, BALLAST = 17, LEAF = 18, BLADE = 19, BARK = 20, MESH = 21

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

export function mason(T) {
  let position = [], normal = [], paint = [], trait = [], index = []

  function vertex(p, n, color, kind, seed, a, b) {
    position.push(p[0], p[1], p[2])
    normal.push(n[0] * 127, n[1] * 127, n[2] * 127, 0)
    paint.push(color[0], color[1], color[2], 255)
    trait.push(kind, seed, a, b)
    return position.length / 3 - 1
  }

  function face(kind, points, tint, seed = 0, a = 0, b = 0, facing) {
    const across = cross(minus(points[1], points[0]), minus(points[2], points[0]))
    const n = facing ?? unit(across)
    if (facing && across[0] * n[0] + across[1] * n[1] + across[2] * n[2] < 0) points = points.slice().reverse()
    const color = tone(tint)
    const first = points.map(p => vertex(p, n, color, kind, seed, a, b))[0]
    for (let i = 2; i < points.length; i++) index.push(first, first + i - 1, first + i)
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
        index.push(before[j], before[j + 1], ring[j + 1], before[j], ring[j + 1], ring[j])
      }
      before = ring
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
    const first = position.length / 3
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= sides; j++) {
      const p = i / rows * Math.PI, q = j / sides * 2 * Math.PI
      const n = [Math.sin(p) * Math.cos(q), Math.cos(p), Math.sin(p) * Math.sin(q)]
      vertex([x + n[0] * radius, y + n[1] * radius, z + n[2] * radius], n, color, kind, seed, a, 0)
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) {
      const k = first + i * (sides + 1) + j
      index.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1)
    }
  }

  function finish(material, parent) {
    if (!index.length) return
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.BufferAttribute(new Float32Array(position), 3))
    shape.setAttribute('normal', new T.BufferAttribute(new Int8Array(normal), 4, true))
    shape.setAttribute('paint', new T.BufferAttribute(new Uint8Array(paint), 4, true))
    shape.setAttribute('trait', new T.BufferAttribute(new Uint8Array(trait), 4))
    const Index = position.length / 3 > 65535 ? Uint32Array : Uint16Array
    shape.setIndex(new T.BufferAttribute(new Index(index), 1))
    shape.computeBoundingSphere()
    shape.computeBoundingBox()
    const mesh = new T.Mesh(shape, material)
    mesh.layers.set(1)
    parent.add(mesh)
    position = []; normal = []; paint = []; trait = []; index = []
    return mesh
  }

  return { face, box, beam, tube, disk, drum, ball, finish }
}
