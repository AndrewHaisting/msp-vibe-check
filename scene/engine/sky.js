import { ClampToEdgeWrapping, DataTexture, HalfFloatType, DataUtils, LinearFilter, RGBAFormat } from 'three'

const ground = 6371e3, top = 6451e3
const rayleigh = [5.802e-6, 13.558e-6, 33.1e-6], mie = 5.2e-6, ozone = [.65e-6, 1.881e-6, .085e-6]
const width = 48, height = 40
export const skyRows = height

function depthAlong(y, up, out) {
  const r = ground + y, b = r * up, c = r * r - top * top
  const length = -b + Math.sqrt(Math.max(0, b * b - c)), floor = b * b - (r * r - ground * ground)
  if (up < 0 && floor > 0) return false
  out[0] = out[1] = out[2] = 0
  const steps = 10
  for (let i = 0; i < steps; i++) {
    const t = length * ((i + .5) / steps) ** 2, dt = length * ((i + 1) ** 2 - i ** 2) / steps ** 2
    const h = Math.sqrt(r * r + t * t + 2 * r * t * up) - ground
    const a = Math.exp(-h / 8000), m = Math.exp(-h / 1200), o = Math.max(0, 1 - Math.abs(h - 25000) / 15000)
    out[0] += a * dt
    out[1] += m * dt
    out[2] += o * dt
  }
  return true
}
const pass = (d, k) => Math.exp(-(rayleigh[k] * d[0] + mie * 1.11 * d[1] + ozone[k] * d[2]))

export function sunlight(elevation) {
  const d = [0, 0, 0], up = Math.sin(elevation * Math.PI / 180)
  if (!depthAlong(200, Math.max(up, -.012), d)) return [0, 0, 0]
  const rise = Math.min(1, Math.max(0, (elevation + .9) / 1.2))
  return [0, 1, 2].map(k => 20 * pass(d, k) * rise)
}

function radiance(up, cosine, sunUp, out) {
  const r = ground + 200, b = r * up, c = r * r - top * top
  let length = -b + Math.sqrt(b * b - c)
  const steps = 14, d = [0, 0, 0], seen = [0, 0, 0]
  const pr = .0597 * (1 + cosine * cosine), g = .8
  const pm = .1194 * (1 - g * g) * (1 + cosine * cosine) / ((2 + g * g) * (1 + g * g - 2 * g * cosine) ** 1.5)
  out[0] = out[1] = out[2] = 0
  for (let i = 0; i < steps; i++) {
    const t = length * ((i + .5) / steps) ** 2, dt = length * ((i + 1) ** 2 - i ** 2) / steps ** 2
    const at = Math.sqrt(r * r + t * t + 2 * r * t * up), h = at - ground
    const a = Math.exp(-h / 8000) * dt, m = Math.exp(-h / 1200) * dt, o = Math.max(0, 1 - Math.abs(h - 25000) / 15000) * dt
    seen[0] += a; seen[1] += m; seen[2] += o
    const zenith = (r * sunUp + t * cosine) / at
    const lit = depthAlong(h, zenith, d)
    for (let k = 0; k < 3; k++) {
      const through = pass(seen, k), direct = lit ? pass(d, k) : 0
      const soft = .055 * Math.exp(-Math.max(0, -zenith) * 26) * Math.min(1, .35 + Math.max(0, zenith) * 2.2)
      out[k] += 20 * through * (rayleigh[k] * a * (pr * direct + soft) + mie * m * (pm * direct + soft))
    }
  }
}

export function skyTable() {
  const data = new Uint16Array(width * height * 4)
  const map = new DataTexture(data, width, height, RGBAFormat, HalfFloatType)
  map.magFilter = map.minFilter = LinearFilter
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  const facing = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]
  function update(sun) {
    const flat = Math.hypot(sun[0], sun[2]) || 1e-6, ux = sun[0] / flat, uz = sun[2] / flat
    const pixel = [0, 0, 0], ambient = facing.map(() => [0, 0, 0]), weight = facing.map(() => 0)
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
      const up = (j / (height - 1)) ** 2 * .999 + .0005, side = Math.sqrt(1 - up * up), angle = i / (width - 1) * Math.PI
      const cosine = up * sun[1] + side * flat * Math.cos(angle)
      radiance(up, cosine, sun[1], pixel)
      const at = (j * width + i) * 4
      for (let k = 0; k < 3; k++) data[at + k] = DataUtils.toHalfFloat(pixel[k])
      data[at + 3] = DataUtils.toHalfFloat(1)
      const solid = 2 * (j / (height - 1)) / (height - 1)
      for (const turn of [1, -1]) {
        const x = side * (Math.cos(angle) * ux - turn * Math.sin(angle) * uz), z = side * (Math.cos(angle) * uz + turn * Math.sin(angle) * ux)
        facing.forEach((n, f) => {
          const w = Math.max(0, n[0] * x + n[1] * up + n[2] * z) * solid
          weight[f] += w
          for (let k = 0; k < 3; k++) ambient[f][k] += pixel[k] * w
        })
      }
    }
    map.needsUpdate = true
    return ambient.map((a, f) => a.map(v => v / weight[f] * (f ? .5 : 1)))
  }
  return { map, update }
}
