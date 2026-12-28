import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three'

const side = 256, modes = 84

function dice(seed) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

export function rippleMap() {
  const random = dice(419631), turn = 2 * Math.PI, amplitude = Math.sqrt(2 / modes)
  const samples = new Float32Array(side * side * 4)
  const sine = Float32Array.from({ length: side }, (_, i) => Math.sin(turn * i / side))
  for (let i = 0; i < modes; i++) {
    const angle = (random() + random() + random() - 1.5) * 1.27, frequency = 10 * 4.06 ** random()
    const kx = Math.round(frequency * Math.cos(angle)), kz = Math.round(frequency * Math.sin(angle))
    const offset = Math.floor(random() * side), phase = Math.floor(random() * side), a = amplitude / Math.hypot(kx, kz)
    for (let y = 0, j = 0; y < side; y++) {
      let t = y * kz + offset
      for (let x = 0; x < side; x++, t += kx, j += 4) {
        const gradient = a * sine[t + 64 & 255]
        samples[j] -= kx * gradient
        samples[j + 1] -= kz * gradient
        samples[j + 2] += 20 * a * sine[t & 255]
        samples[j + 3] += amplitude * sine[t + phase & 255]
      }
    }
  }
  const map = new DataTexture(Uint8Array.from(samples, v => Math.min(255, Math.max(0, Math.round(v * 32 + 128)))), side, side, RGBAFormat)
  map.wrapS = map.wrapT = RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}
