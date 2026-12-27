import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'

export function noiseBook() {
  const size = 512, data = new Uint8Array(size * size * 4), sum = new Float32Array(size * size)
  let seed = 0x2f6e2b1
  const next = () => {
    seed = Math.imul(seed ^ seed >>> 15, seed | 1)
    seed ^= seed + Math.imul(seed ^ seed >>> 7, seed | 61)
    return ((seed ^ seed >>> 14) >>> 0) / 4294967296
  };
  [.5, .27, .15, .08].forEach((gain, octave) => {
    const count = 64 << octave, step = size / count
    const lattice = Float32Array.from({ length: count * count }, next)
    for (let y = 0; y < size; y++) {
      const v = Math.floor(y / step), g = y / step - v, h = g * g * (3 - 2 * g), top = v * count, low = (v + 1) % count * count
      for (let x = 0; x < size; x++) {
        const u = Math.floor(x / step), f = x / step - u, k = f * f * (3 - 2 * f), right = (u + 1) % count
        const a = lattice[top + u] + (lattice[top + right] - lattice[top + u]) * k, b = lattice[low + u] + (lattice[low + right] - lattice[low + u]) * k
        sum[y * size + x] += gain * (a + (b - a) * h)
      }
    }
  })
  for (let i = 0; i < size * size; i++) {
    data[i * 4] = next() * 255
    data[i * 4 + 1] = sum[i] * 255
  }
  const map = new DataTexture(data, size, size)
  map.wrapS = map.wrapT = RepeatWrapping
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}
