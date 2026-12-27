import * as T from 'three'
const size = 512, cells = 64, slice = 256
const gains = [.5, .27, .15, .08]
const data = new Uint8Array(size * size * 4)
const sum = new Float32Array(size * size)
let seed = 0x2f6e2b1
let row = 0, octave = 0, sown = 0
const lattice = new Float32Array(size * size)

function next() {
  seed = Math.imul(seed ^ seed >>> 15, seed | 1)
  seed ^= seed + Math.imul(seed ^ seed >>> 7, seed | 61)
  return ((seed ^ seed >>> 14) >>> 0) / 4294967296
}

function layerRow(y) {
  const count = cells << octave, step = size / count
  const v = Math.floor(y / step), g = y / step - v, h = g * g * (3 - 2 * g)
  const top = v * count, below = (v + 1) % count * count
  for (let x = 0; x < size; x++) {
    const u = Math.floor(x / step), f = x / step - u, k = f * f * (3 - 2 * f), right = (u + 1) % count
    const above = lattice[top + u] + (lattice[top + right] - lattice[top + u]) * k
    const under = lattice[below + u] + (lattice[below + right] - lattice[below + u]) * k
    sum[y * size + x] += gains[octave] * (above + (under - above) * h)
  }
}

function packRow(y) {
  for (let i = y * size; i < (y + 1) * size; i++) {
    data[i * 4] = next() * 255
    data[i * 4 + 1] = sum[i] * 255
  }
}

export function fillNoise(map) {
  if (octave <= gains.length) {
    const seeds = octave < gains.length ? (cells << octave) ** 2 : 0
    if (sown < seeds) {
      for (const end = Math.min(seeds, sown + 32768); sown < end; sown++) lattice[sown] = next()
      return true
    }
    const draw = octave < gains.length ? layerRow : packRow
    for (const end = row + slice; row < end; row++) draw(row)
    if (row === size) {
      row = sown = 0
      octave++
    }
    return true
  }
  map.needsUpdate = true
}

export function noiseBook() {
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  return map
}
