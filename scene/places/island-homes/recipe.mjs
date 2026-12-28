import { definePlace } from '../define.mjs'
import { islandHouse } from '../../geography/island-yards.js'
import { pavedGround } from '../../geography/paving.js'
import plan from '../../geography/plan.json' with { type: 'json' }
import heights from '../../geography/roofs.json' with { type: 'json' }
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { seedRandom } from '../../library/random.js'
import { ring, edges } from '../../library/craft.js'

const west = new Set([81047099, 81047136, 81047137, 81047160, 81047164, 494550353])
const garages = new Set([
  81047109, 81047121, 81047158, 81047161, 157652942, 157652943, 494550351, 494550354, 494550355, 494550356,
])
const boards = [0x917051, 0x7b9184, 0x8b5141, 0xcaac7e, 0xbfc2b1, 0x627582, 0x998972, 0xcba475]
const slate = [0x4a4341, 0x6c655d, 0x4d5454, 0x594e43]
const sides = [-1, 1]

function village({ make, landscape }) {
  const base = make.sections({ survey: [0, 0] })
  const fine = make.sections({ survey: [0, 0], range: 155 })
  for (const { id, outline } of plan.buildings) {
    if (!islandHouse(outline)) continue
    const garage = garages.has(id)
    const random = seedRandom(id)
    const pick = (list) => list[Math.floor(random() * list.length)]
    const [a, b] = outline
    let angle = Math.atan2(b[1] - a[1], b[0] - a[0])
    const front = west.has(id)
      ? 0
      : id === 494550352
        ? -Math.PI / 2
        : id === 81047150
          ? Math.PI / 2
          : a[1] < -112
            ? Math.PI
            : 0
    angle += (Math.round((front - angle) / (Math.PI / 2)) * Math.PI) / 2
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const xx = outline.map(([x, z]) => x * c + z * s),
      zz = outline.map(([x, z]) => z * c - x * s)
    const l = Math.min(...xx),
      r = Math.max(...xx),
      lo = Math.min(...zz),
      hi = Math.max(...zz)
    const u = (l + r) / 2,
      v = (lo + hi) / 2
    const x = u * c - v * s,
      z = v * c + u * s
    const w = (r - l) * 0.5,
      d = (hi - lo) * 0.5
    const y = heights[id]?.[0] ?? ground(x, z)
    const floors = garage ? 1 : 2
    const h = garage ? 2.99 : 5.98 + random() * 0.87
    const peak = garage ? 1.14 : Math.min(4.12, 1.35 + w * 0.39)
    const color = id === 81047164 ? 0x936358 : pick(boards)
    const roof = pick(slate)
    const trimColor = pick([0xf0e4c6, 0xc3c5ba, 0xd7c7a2, 0xd4dbc6])
    const paint = pick([0x305049, 0x393c44, 0x674034, 0x274358])
    const p = (a, b, t) => [x + a * c - t * s, y + b, z + a * s + t * c]
    function block(tint, a, b, t, width, height, depth, light = 1, glow = 0, course = 0, site = base) {
      site.beam(tint, p(a - width / 2, b, t), p(a + width / 2, b, t), depth, height, light, glow, course)
    }
    function ornament(tint, a, b, t, width, height, depth) {
      block(tint, a, b, t, width, height, depth, 0.89, 0, 0, fine)
    }
    function gable(mid, half, back, face, bottom, rise) {
      const profile = (t) => [
        p(mid - half, bottom, t),
        p(mid + half, bottom, t),
        p(mid + 0.015, bottom + rise, t),
        p(mid - 0.015, bottom + rise, t),
      ]
      base.loft(color, [profile(back), profile(face)], 0.88, 0, 0.141)
      for (const sign of sides) {
        const e = mid + sign * (half + 0.32)
        const section = (t) => [
          p(e, bottom - 0.17, t),
          p(mid, bottom + rise, t),
          p(mid, bottom + rise + 0.182, t),
          p(e, bottom + 0.019, t),
        ]
        base.loft(roof, [section(back - 0.28), section(face + 0.34)])
        for (const t of [back - 0.29, face + 0.35])
          base.beam(trimColor, p(e, bottom - 0.092, t), p(mid, bottom + rise + 0.08, t), 0.132, 0.183)
        block(trimColor, e, bottom - 0.123, (face + back) / 2, 0.127, 0.197, face - back + 0.69)
      }
      block(roof, mid, bottom + rise + 0.132, (face + back) / 2, 0.29, 0.176, face - back + 0.76)
    }
    block(0x8f8170, 0, -2.73, 0, w * 2 + 0.15, 6.54, d * 2 + 0.16, 0.72, 0, 0.349)
    block(color, 0, h * 0.5 + 0.21, 0, w * 2, h - 0.42, d * 2, 0.82, 0, 0.145)
    for (const side of sides) {
      block(trimColor, 0, h - 0.14, side * d, w * 2 + 0.21, 0.24, 0.183)
      block(paint, 0, 0.55, side * d, w * 2 + 0.21, 0.18, 0.184)
      for (const i of sides) block(trimColor, i * w, h * 0.5, side * d, 0.167, h, 0.17)
    }
    const twin = w > 6.7 && !garage
    if (twin) for (const sign of sides) gable(sign * w * 0.5, w * 0.5, -d, d, h - 0.027, peak * 0.83)
    else gable(0, w, -d, d, h - 0.027, peak)
    if (garage) {
      block(trimColor, 0, 1.41, d, Math.min(4.7, w * 1.75), 2.48, 0.14)
      for (let j = 0; j < 6; j++)
        ornament(paint, 0, 0.37 + j * 0.397, d + 0.08, Math.min(4.7, w * 1.75), 0.036, 0.03)
      continue
    }
    const chimney = w * 0.51
    block(0x814633, chimney, h + peak * 0.31, -d * 0.49, 0.77, peak * 1.18, 0.95, 0.84, 0, 0.111)
    block(0x9d7763, chimney, h + peak * 0.9, -d * 0.49, 0.91, 0.19, 1.07)
    for (const sign of sides) {
      const count = Math.max(3, Math.round(w * 0.34) * 2 + 1)
      for (let i = 0; i < count; i++) {
        const a = w * ((2 * (i + 0.5)) / count - 1)
        for (let j = 0; j < floors; j++) {
          const b = 1.99 + (j * (h - 0.51)) / floors
          const door = sign === 1 && i === Math.floor(count / 2) && !j
          const height = door ? 2.29 : 1.59
          const face = d * sign
          const mid = door ? 1.71 : b
          block(trimColor, a, mid, face, 1.29, height + 0.23, 0.19)
          const warm = random() < 0.41 && !door
          block(
            door ? paint : warm ? 0xfdaa63 : 0x273546,
            a,
            mid,
            face + 0.105 * sign,
            1.04,
            height,
            0.057,
            warm ? 0.063 : 0.72,
            warm ? 0.86 : 0,
          )
          ornament(trimColor, a, b, face + 0.148 * sign, 1.07, 0.068, 0.073)
          ornament(trimColor, a, b, face + 0.144 * sign, 0.051, 1.58, 0.061)
          ornament(trimColor, a, mid + height / 2 + 0.155, face + 0.07 * sign, 1.52, 0.116, 0.261)
          if (door) ornament(0x677d81, a, 2.22, d + 0.159, 0.75, 0.83, 0.034)
          if (i === 0 || i === count - 1)
            for (const k of sides)
              ornament(paint, a + k * 0.834, mid, face + 0.078 * sign, 0.327, 1.78, 0.079)
        }
      }
      for (let j = 0; j < 2; j++)
        for (let i = -1; i <= 1; i++) {
          const t = i * d * 0.62,
            b = 1.94 + (j * (h - 0.5)) / 2
          block(trimColor, w * sign, b, t, 0.17, 1.83, 1.21)
          block(0x2e3e49, (w + 0.102) * sign, b, t, 0.076, 1.57, 0.981, 0.67, random() < 0.38 ? 1.04 : 0)
          ornament(trimColor, (w + 0.142) * sign, b, t, 0.051, 0.067, 1.01)
        }
      if (twin || sign === 1) {
        const t = twin ? (sign * w) / 2 : 0
        block(trimColor, t, h + 0.81, d, 0.88, 1.02, 0.16)
        block(paint, t, h + 0.81, d + 0.096, 0.71, 0.86, 0.06)
        for (let j = -2; j < 3; j++) ornament(trimColor, t, h + 0.78 + j * 0.13, d + 0.15, 0.74, 0.039, 0.05)
      }
    }
    const reach = Math.min(2.16, d * 0.49)
    const rail = Math.min(w - 0.16, 5.88)
    block(0x88735a, 0, 0.311, d + reach / 2, rail * 2, 0.53, reach, 0.82)
    block(trimColor, 0, 0.611, d + reach / 2, rail * 2 + 0.175, 0.114, reach + 0.075)
    block(roof, 0, 3.49, d + reach / 2, rail * 2 + 0.65, 0.235, reach + 0.58)
    block(trimColor, 0, 3.31, d + reach + 0.12, rail * 2 + 0.44, 0.198, 0.183)
    for (const sign of sides) {
      for (const a of [1.07, rail - 0.17]) {
        block(trimColor, a * sign, 2, d + reach - 0.14, 0.163, 2.77, 0.177)
        for (const b of [0.9, 2.99, 3.19])
          ornament(trimColor, a * sign, b, d + reach - 0.14, 0.29, 0.195, 0.27)
      }
      for (const b of [0.79, 1.47])
        ornament(trimColor, sign * (rail + 1) * 0.5, b, d + reach - 0.14, rail - 1, 0.1, 0.095)
      for (let i = 1.2; i < rail - 0.12; i += 0.184)
        ornament(trimColor, sign * i, 1.11, d + reach - 0.14, 0.047, 0.62, 0.048)
    }
    const land = (a, t) => {
      const [X, , Z] = p(a, 0, t)
      return ground(X, Z) - y
    }
    for (const sign of sides) {
      ornament(paint, sign * 0.866, 2.62, d + 0.255, 0.16, 0.28, 0.42)
      block(0xffd489, sign * 0.866, 2.44, d + 0.385, 0.154, 0.263, 0.18, 0.86, 2.37)
    }
    const [porchX, , porchZ] = p(0, 0, d + reach)
    landscape.pool(porchX, porchZ, 0.34)
    const start = d + reach
    let run = 0
    for (let j = 0; j < 43; j++) {
      const [X, , Z] = p(0, 0, start + run)
      if (j > 0 && pavedGround(X, Z, 0.946)) break
      run += 0.27
    }
    const n = Math.min(Math.round(run / 0.27), Math.max(1, Math.round((0.66 - land(0, start + run)) / 0.161)))
    const end = start + n * 0.27
    const rise = Math.max(0.035, (0.66 - land(0, end)) / n)
    for (let j = 0; j < n; j++) {
      const t = start + 0.135 + j * 0.27,
        top = 0.66 - (j + 1) * rise + 0.034
      block(0x998d79, 0, top - 0.47, t, 1.83, 0.94, 0.271, 0.82)
      ornament(0xc6bca5, 0, top, t, 1.92, 0.061, 0.292)
    }
    for (const sign of sides) {
      for (let j = 0; j < n; j += 4) {
        const t = start + j * 0.27
        ornament(paint, 0.847 * sign, 1.05 - j * rise, t, 0.067, 1.05, 0.067)
      }
      fine.beam(paint, p(0.847 * sign, 1.58, start), p(0.847 * sign, 1.58 - n * rise, end), 0.069)
    }
    for (let j = end; j < start + run; j += 0.57) {
      const a = p(0, land(0, j) - 0.079, j)
      const b = p(0, land(0, j + 0.57) - 0.079, j + 0.57)
      base.beam(0xb6ad9d, a, b, 1.59, 0.227, 0.83)
    }
    for (let j = 0; j < 14; j++) {
      const a = (random() - 0.5) * 2 * rail
      if (Math.abs(a) < 1.26) continue
      const t = start + 0.47 + random() * 0.78
      const [X, , Z] = p(a, 0, t)
      if (pavedGround(X, Z, 0.66)) continue
      const b = land(a, t)
      landscape.garden(X, Z, 0.86 + random() * 0.85, 1.08 + random() * 0.63)
      landscape.shade(X, Z, 1, 0.69)
    }
    if (id === 81047164) {
      const tower = ring(8, 2.29, 2.29, 0.393)
      edges(tower, ([a, b], [f, g]) => {
        const A = (k, t) => p(w - 1.41 + k * a, t, d - 1.61 + k * b),
          B = (k, t) => p(w - 1.41 + k * f, t, d - 1.61 + k * g)
        const stage = (k, t) => [A(k, t), B(k, t), B(0.001, t), A(0.001, t)]
        base.loft(color, [stage(1, 0.24), stage(1, 8.25)], 1, 0, 0.145)
        base.loft(roof, [stage(1.155, 8.25), stage(0.049, 13.69)])
        base.beam(trimColor, A(1.13, 8.25), B(1.13, 8.25), 0.24, 0.218)
        base.beam(trimColor, A(1.02, 7.01), B(1.02, 7.01), 0.118, 1.45)
        base.beam(paint, A(1.052, 7.01), B(1.052, 7.01), 0.066, 1.17)
        fine.beam(trimColor, A(1, 0.62), A(1, 8.31), 0.154)
      })
      block(paint, w - 1.41, 13.97, d - 1.61, 0.091, 0.76, 0.088)
    }
    if (id === 81047160 || id === 81047136) {
      const t = d + 4.31
      for (const sign of sides) {
        for (const b of [0.29, 0.87])
          fine.beam(
            trimColor,
            p(sign * 1.28, b + land(sign * 1.28, t), t),
            p(sign * w, b + land(sign * w, t), t),
            0.087,
            0.089,
          )
        for (let j = 1.28; j < w; j += 0.165) {
          const [a, , b] = p(sign * j, 0, t)
          const land = ground(a, b) - y
          ornament(trimColor, sign * j, land + 0.47, t, 0.11, 1.05, 0.052)
        }
      }
    }
    landscape.shade(x + 4, z - 7, Math.max(w, d) * 1.74, 0.92)
  }
}

export const site = definePlace({
  plantingOrder: 6,
  id: 'island-homes', origin: [-365, -72], floor: 10.3,
}, { skin: village })
