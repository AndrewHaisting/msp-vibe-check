const size = 512, cells = 64

export function noiseBook(T) {
  let seed = 0x2f6e2b1
  const next = () => {
    seed = Math.imul(seed ^ seed >>> 15, seed | 1)
    seed ^= seed + Math.imul(seed ^ seed >>> 7, seed | 61)
    return ((seed ^ seed >>> 14) >>> 0) / 4294967296
  }
  const data = new Uint8Array(size * size * 4)
  const sum = new Float32Array(size * size)
  for (let octave = 0; octave < 4; octave++) {
    const count = cells << octave, step = size / count, gain = [.5, .27, .15, .08][octave]
    const lattice = Float32Array.from({ length: count * count }, next)
    for (let y = 0; y < size; y++) {
      const v = Math.floor(y / step), g = y / step - v, h = g * g * (3 - 2 * g)
      const row = v * count, below = (v + 1) % count * count
      for (let x = 0; x < size; x++) {
        const u = Math.floor(x / step), f = x / step - u, k = f * f * (3 - 2 * f), right = (u + 1) % count
        const above = lattice[row + u] + (lattice[row + right] - lattice[row + u]) * k
        const under = lattice[below + u] + (lattice[below + right] - lattice[below + u]) * k
        sum[y * size + x] += gain * (above + (under - above) * h)
      }
    }
  }
  for (let i = 0; i < size * size; i++) {
    data[i * 4] = next() * 255
    data[i * 4 + 1] = sum[i] * 255
  }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}
