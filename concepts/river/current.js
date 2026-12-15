import * as T from 'three'
import { shore } from './bank.js'
import { west } from './reach.js'
import { seedRandom } from './model.js'

// A periodic packet of short wind waves. Choose integer wave numbers so
// both the height and its analytic gradient join at the texture boundary.
// RG is the outward normal's horizontal component, B height (in cycles of
// the representative wavelength), A a second, independent disturbance.
export const waveMap = spectrum()

function spectrum() {
  const random = seedRandom(419631)
  const side = 256
  const modes = 84
  const samples = new Float32Array(side * side * 4)
  const turn = 2 * Math.PI
  const sine = Float32Array.from({ length: side }, (_, i) => Math.sin((turn * i) / side))
  const amplitude = Math.sqrt(2 / modes)
  for (let i = 0; i < modes; i++) {
    const angle = (random() + random() + random() - 1.5) * 1.27
    const frequency = 10 * 4.06 ** random()
    const kx = Math.round(frequency * Math.cos(angle))
    const kz = Math.round(frequency * Math.sin(angle))
    const offset = Math.floor(random() * side)
    const phase = Math.floor(random() * side)
    const a = amplitude / Math.hypot(kx, kz)
    for (let y = 0, j = 0; y < side; y++) {
      let t = y * kz + offset
      for (let x = 0; x < side; x++, t += kx, j += 4) {
        const gradient = a * sine[(t + 64) & 255]
        samples[j] -= kx * gradient
        samples[j + 1] -= kz * gradient
        samples[j + 2] += 20 * a * sine[t & 255]
        samples[j + 3] += amplitude * sine[(t + phase) & 255]
      }
    }
  }
  const bytes = Uint8Array.from(samples, (v) => T.MathUtils.clamp(Math.round(v * 32 + 128), 0, 255))
  return periodic(bytes, side, T.RGBAFormat, 'Wind wave slopes')
}

function periodic(data, side, format, name) {
  const texture = new T.DataTexture(data, side, side, format)
  texture.name = name
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

// A few loose trails of pale flecks on the river. Preserve the integrated
// coverage when they become smaller than a pixel and wrap at each border.
export function flecks() {
  const random = seedRandom(5862627)
  const side = 512
  const data = new Uint8Array(side * side)
  function deposit(x, y, r, intensity) {
    const n = Math.ceil(2.5 * r)
    for (let v = Math.floor(y) - n; v <= Math.floor(y) + n; v++)
      for (let u = Math.floor(x) - n; u <= Math.floor(x) + n; u++) {
        const d = ((u - x) * (u - x) + (v - y) * (v - y)) / (r * r)
        const j = ((v + side) % side) * side + ((u + side) % side)
        data[j] = Math.max(data[j], Math.round(intensity * Math.exp(-0.5 * d)))
      }
  }
  for (let i = 0; i < 1550; i++) {
    const x = random() * side,
      y = random() * side
    const count = 1 + Math.floor(9 * random() ** 4)
    for (let j = 0; j < count; j++) {
      const dx = (random() - 0.5) * j * 13
      const dy = (random() - 0.5) * j * 7
      deposit(x + dx, y + dy, 0.351 + 0.214 * random(), 54 + 198 * random() ** 2)
    }
  }
  return periodic(data, side, T.RedFormat, 'Floating flecks')
}

// Signed distances to the island and the wall. Interpolate the same two
// profiles as the mesh so streaks follow the bends of this reach.
function wall(x) {
  let i = 1
  while (i < west.length - 1 && west[i][0] < x) i++
  const [a, z] = west[i - 1],
    [b, v] = west[i]
  return T.MathUtils.lerp(z, v, (x - a) / (b - a))
}

export function banks() {
  const size = 1024
  const data = new Uint16Array(size * 4)
  const half = T.DataUtils.toHalfFloat
  for (let i = 0; i < size; i++) {
    const x = (i + 0.5) * 0.5 - 312
    const j = 4 * i
    data[j] = half(shore(x))
    data[j + 1] = half(wall(x))
    data[j + 2] = half((shore(x + 7) - shore(x - 7)) / 14)
    data[j + 3] = half((wall(x + 8) - wall(x - 8)) / 16)
  }
  const bank = new T.DataTexture(data, size, 1, T.RGBAFormat, T.HalfFloatType)
  bank.name = 'Upper pool cross sections'
  bank.magFilter = bank.minFilter = T.LinearFilter
  bank.needsUpdate = true
  return bank
}
