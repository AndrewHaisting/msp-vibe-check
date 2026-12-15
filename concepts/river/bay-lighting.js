import * as T from 'three'
import { inner, outer, pitch } from './alignment.js'
import { toSun } from './sky.js'

// One 25 ft panel of one carriageway, repeated longitudinally. The field
// describes empty space around the steel, so even a flat plate can receive
// a soft shadow from the flange of the crossing brace.
const across = 240,
  along = 80,
  layers = 32
const plane = across * along
const dx = 22.8 / across,
  dz = pitch / along,
  dy = 3 / layers

function openings() {
  const pass = new Float32Array(plane * layers).fill(1)
  const half = (outer - inner - 0.9) / 2
  for (let k = 0; k < along; k++) {
    const z = (k + 0.5) * dz,
      floor = Math.min(z, pitch - z)
    for (let i = 0; i < across; i++) {
      const x = (i + 0.5) * dx
      const edge = Math.min(Math.abs(x - outer), Math.abs(x - inner))
      const beam = Math.abs(x - 3.506 - 3.175 * Math.round((x - 3.506) / 3.175))
      const run = (x - inner - 0.45) % half
      const brace =
        Math.min(Math.abs(run - (z * half) / pitch), Math.abs(run - ((pitch - z) * half) / pitch)) * 0.62
      let p = i + k * across
      for (let j = 0; j < layers; j++, p += plane) {
        const d = (j + 0.5) * dy
        if (edge < 0.46 && d > 0.28 && d < 2.58) pass[p] = 0
        else if (x >= 2.09 && x < 20.42 && d < 0.47) pass[p] = 0
        else if (x < 1.52 || x > 20.86) continue
        else if (d < 1.15 && d > 0.44) {
          if (beam < 0.052 || (beam < 0.145 && d > 1.06)) pass[p] = 0.1
        } else if (d > 1.1 && d < 2.57) {
          if (floor < 0.077 || (floor < 0.23 && (d > 2.48 || d < 1.23))) pass[p] = 0.04
          if (d > 2.18 && (brace < 0.067 || (brace < 0.123 && d > 2.47))) pass[p] = 0.12
        }
      }
    }
  }
  return pass
}

// Sweep once from the sky and three times from the river. The diffuse
// sweeps widen with distance. The last two carry a low, warm reflected
// beam through the mirrored sets of diagonals in opposite directions.
export function bayLighting() {
  const pass = openings()
  const grid = new Uint8Array(pass.length * 4)
  const light = new Float32Array(pass.length)
  function sweep(channel, direction, slopeX = 0, slopeZ = 0) {
    const ox = (slopeX * dy) / dx,
      oz = (slopeZ * dy) / dz
    const sx = Math.floor(ox),
      sz = Math.floor(oz)
    const a = ox - sx,
      b = oz - sz
    for (let j = 0; j < layers; j++) {
      const layer = direction > 0 ? j : layers - 1 - j
      const prev = (layer - direction) * plane
      for (let k = 0; k < along; k++) {
        const k0 = (k + sz + along) % along,
          k1 = (k0 + 1) % along
        const front = prev + k0 * across,
          back = prev + k1 * across
        const left = prev + ((k + along - 1) % along) * across
        let p = layer * plane + k * across
        for (let i = 0; i < across; i++, p++) {
          const x = i + sx
          let v = 1
          if (j && x >= 1 && x < across - 1) {
            v =
              channel < 2
                ? light[front + i] * 0.36 +
                  0.16 *
                    (light[front + i - 1] + light[front + i + 1] + light[back + i] + light[left + i])
                : (1 - b) * ((1 - a) * light[front + x] + a * light[front + x + 1]) +
                  b * ((1 - a) * light[back + x] + a * light[back + x + 1])
          }
          grid[p * 4 + channel] = Math.round(v * 255)
          light[p] = v * pass[p]
        }
      }
    }
  }
  sweep(0, 1)
  sweep(1, -1)
  sweep(2, -1, toSun.x / toSun.y, toSun.z / toSun.y)
  sweep(3, -1, -toSun.x / toSun.y, toSun.z / toSun.y)
  const tex = new T.Data3DTexture(grid, across, along, layers)
  tex.wrapT = T.RepeatWrapping
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
