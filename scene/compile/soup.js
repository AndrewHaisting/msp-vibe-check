const linear = value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4
const tones = new Map()
export function tone(hex) {
  if (!tones.has(hex)) tones.set(hex, [16, 8, 0].map(shift => Math.round(255 * Math.sqrt(linear((hex >> shift & 255) / 255)))))
  return tones.get(hex)
}
export const encodeTone = (r, g, b) => [r, g, b].map(v => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v)))))

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const unit = v => {
  const length = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / length, v[1] / length, v[2] / length]
}

export const stride = 12

export class Soup {
  constructor({ origin = [0, 0], heading = 0 } = {}) {
    this.position = new Float32Array(3 << 14)
    this.traits = new Uint8Array(stride << 14)
    this.index = new Uint32Array(6 << 14)
    this.vertices = this.corners = 0
    this.origin = origin
    this.cos = Math.cos(heading)
    this.sin = Math.sin(heading)
    this.turn = Math.round((heading / (Math.PI / 2) % 1 + 1) % 1 * 255)
  }

  vertex(p, n, color, finish, seed = 0, a = 0, b = 0) {
    const i = this.vertices * 3, k = this.vertices * stride
    if (i + 3 > this.position.length) this.position = grow(this.position)
    if (k + stride > this.traits.length) this.traits = grow(this.traits)
    this.position[i] = this.origin[0] + p[0] * this.cos + p[2] * this.sin
    this.position[i + 1] = p[1]
    this.position[i + 2] = this.origin[1] + p[2] * this.cos - p[0] * this.sin
    const t = this.traits
    t[k] = 127.5 + 127 * (n[0] * this.cos + n[2] * this.sin)
    t[k + 1] = 127.5 + 127 * n[1]
    t[k + 2] = 127.5 + 127 * (n[2] * this.cos - n[0] * this.sin)
    t[k + 3] = this.turn
    t[k + 4] = color[0]
    t[k + 5] = color[1]
    t[k + 6] = color[2]
    t[k + 7] = 255
    t[k + 8] = finish
    t[k + 9] = seed
    t[k + 10] = a
    t[k + 11] = b
    return this.vertices++
  }

  join(a, b, c) {
    if (this.corners + 3 > this.index.length) this.index = grow(this.index)
    this.index[this.corners++] = a
    this.index[this.corners++] = b
    this.index[this.corners++] = c
  }

  take() {
    return {
      position: this.position.slice(0, this.vertices * 3),
      traits: this.traits.slice(0, this.vertices * stride),
      index: this.index.slice(0, this.corners),
    }
  }
}

function grow(array) {
  const wider = new array.constructor(array.length * 2)
  wider.set(array)
  return wider
}

export function mason(soup) {
  function face(finish, points, tint, seed = 0, a = 0, b = 0, facing) {
    const across = cross(minus(points[1], points[0]), minus(points[2], points[0]))
    const n = facing ?? unit(across)
    if (facing && across[0] * n[0] + across[1] * n[1] + across[2] * n[2] < 0) points = points.slice().reverse()
    const color = tone(tint)
    const first = soup.vertices
    for (const p of points) soup.vertex(p, n, color, finish, seed, a, b)
    for (let i = 2; i < points.length; i++) soup.join(first, first + i - 1, first + i)
  }

  function box(finish, x0, x1, y0, y1, z0, z1, tint, seed = 0, a = 0, b = 0, skip = '') {
    const side = (name, n, ...points) => { if (!skip.includes(name)) face(finish, points, tint, seed, a, b, n) }
    side('+z', [0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
    side('-z', [0, 0, -1], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
    side('+x', [1, 0, 0], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
    side('-x', [-1, 0, 0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
    side('+y', [0, 1, 0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
    side('-y', [0, -1, 0], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
  }

  function basis(a, b, up) {
    const w = unit(minus(b, a))
    const u = unit(cross(up ?? (Math.abs(w[1]) > .95 ? [1, 0, 0] : [0, 1, 0]), w))
    return [u, cross(w, u)]
  }

  function beam(finish, a, b, width, height, tint, seed = 0, up, wear = 0) {
    const [u, v] = basis(a, b, up)
    const at = (p, i, j) => p.map((n, k) => n + u[k] * i * width / 2 + v[k] * j * height / 2)
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (let i = 0; i < 4; i++) {
      const p = ring[i], q = ring[(i + 1) % 4]
      face(finish, [at(a, ...p), at(a, ...q), at(b, ...q), at(b, ...p)], tint, seed, wear)
    }
    face(finish, ring.map(p => at(b, ...p)), tint, seed, wear)
    face(finish, ring.map(p => at(a, ...p)).reverse(), tint, seed, wear)
  }

  function tube(finish, path, radius, tint, sides = 8, seed = 0, a = 0, b = 0) {
    const color = tone(tint)
    const widths = path.map((_, i) => typeof radius === 'function' ? radius(i / (path.length - 1)) : radius)
    let before, u
    for (let i = 0; i < path.length; i++) {
      const from = Math.max(0, i - 1), to = Math.min(path.length - 1, i + 1), run = minus(path[to], path[from]), w = unit(run)
      const lean = u && dot(u, w)
      u = u && Math.abs(lean) < .98 ? unit(u.map((value, k) => value - w[k] * lean)) : basis(path[from], path[to])[0]
      const v = cross(w, u), r = widths[i], slope = (widths[from] - widths[to]) / (Math.hypot(...run) || 1)
      const ring = []
      for (let j = 0; j <= sides; j++) {
        const angle = j / sides * 2 * Math.PI
        const n = u.map((value, k) => value * Math.cos(angle) + v[k] * Math.sin(angle))
        ring.push(soup.vertex(path[i].map((value, k) => value + n[k] * r), slope ? unit(n.map((value, k) => value + w[k] * slope)) : n, color, finish, seed, a, b))
      }
      if (before) for (let j = 0; j < sides; j++) {
        soup.join(before[j], before[j + 1], ring[j + 1])
        soup.join(before[j], ring[j + 1], ring[j])
      }
      before = ring
    }
  }

  function disk(finish, center, radius, tint, sides = 12, seed = 0, facing = 1, a = 0) {
    const points = Array.from({ length: sides }, (_, i) => {
      const angle = -facing * i / sides * 2 * Math.PI
      return [center[0] + Math.cos(angle) * radius, center[1], center[2] + Math.sin(angle) * radius]
    })
    face(finish, points, tint, seed, a, 0, [0, facing, 0])
  }

  function drum(finish, x, y0, y1, z, radius, tint, sides = 12, seed = 0, a = 0) {
    tube(finish, [[x, y0, z], [x, y1, z]], radius, tint, sides, seed, a)
    disk(finish, [x, y1, z], radius, tint, sides, seed, 1, a)
  }

  function ball(finish, x, y, z, radius, tint, seed = 0, a = 0) {
    const color = tone(tint), rows = 5, sides = 8, first = soup.vertices
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= sides; j++) {
      const p = i / rows * Math.PI, q = j / sides * 2 * Math.PI
      const n = [Math.sin(p) * Math.cos(q), Math.cos(p), Math.sin(p) * Math.sin(q)]
      soup.vertex([x + n[0] * radius, y + n[1] * radius, z + n[2] * radius], n, color, finish, seed, a)
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) {
      const k = first + i * (sides + 1) + j
      soup.join(k, k + 1, k + sides + 1)
      soup.join(k + 1, k + sides + 2, k + sides + 1)
    }
  }

  return { face, box, beam, tube, disk, drum, ball }
}
