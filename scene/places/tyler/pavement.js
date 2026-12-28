import { M, streetHeight } from './tyler-kit.js'

const pitch = 2
const cutsBetween = (from, to) => {
  const list = [from]
  for (let v = Math.floor(from / pitch) * pitch + pitch; v < to - .001; v += pitch) list.push(v)
  list.push(to)
  return list
}

export function layer(make) {
  const at = (x, z, lift) => [x, streetHeight(x, z) + lift, z]
  function area(kind, x0, x1, z0, z1, tint, lift = 0, seed = 0, a = 0, b = 0) {
    const xs = cutsBetween(x0, x1), zs = cutsBetween(z0, z1)
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
      make.face(kind, [at(xs[i], zs[j + 1], lift), at(xs[i + 1], zs[j + 1], lift), at(xs[i + 1], zs[j], lift), at(xs[i], zs[j], lift)], tint, seed, a, b, [0, 1, 0])
    }
  }
  function shape(kind, points, tint, lift = 0, seed = 0, a = 0, b = 0) {
    let turn = 0
    points.forEach(([x, z], i) => {
      const [u, v] = points[(i + 1) % points.length]
      turn += x * v - u * z
    })
    const ring = turn > 0 ? points.slice().reverse() : points
    make.face(kind, ring.map(([x, z]) => at(x, z, lift)), tint, seed, a, b, [0, 1, 0])
  }
  function stroke(kind, path, width, tint, lift = 0, seed = 0, a = 0, b = 0) {
    for (let i = 0; i < path.length - 1; i++) {
      const [x0, z0] = path[i], [x1, z1] = path[i + 1]
      const length = Math.hypot(x1 - x0, z1 - z0)
      const steps = Math.max(1, Math.ceil(length / pitch))
      const nx = -(z1 - z0) / length * width / 2, nz = (x1 - x0) / length * width / 2
      for (let k = 0; k < steps; k++) {
        const p = k / steps, q = (k + 1) / steps
        const ax = x0 + (x1 - x0) * p, az = z0 + (z1 - z0) * p, bx = x0 + (x1 - x0) * q, bz = z0 + (z1 - z0) * q
        make.face(kind, [at(ax - nx, az - nz, lift), at(ax + nx, az + nz, lift), at(bx + nx, bz + nz, lift), at(bx - nx, bz - nz, lift)], tint, seed, a, b, [0, 1, 0])
      }
    }
  }
  return { area, shape, stroke }
}

const white = 0xcfcabb, yellow = 0xc99a22
const asphalt = 0x6f6a60, oldAsphalt = 0x7d7568, freshAsphalt = 0x4d4b47, slabTone = 0x9c9383

const verge = [[-160, -58], [-140, -72], [-118, -88], [-92, -104], [-83, -120], [-44, -174], [-18, -200]]
export function vergeAt(z) {
  if (z >= -18) return -200
  for (let i = 1; i < verge.length; i++) if (z <= verge[i][0]) {
    const [z0, x0] = verge[i - 1], [z1, x1] = verge[i]
    return x0 + (x1 - x0) * Math.max(0, (z - z0) / (z1 - z0))
  }
  return -200
}

function rearYard(make) {
  const at = (x, z) => [x, streetHeight(x, z), z]
  for (let z = -160; z < 0; z += 2) {
    const west = [vergeAt(z), vergeAt(z + 2)]
    const east = z >= -56 ? z >= -28 ? -175 : -125 : z >= -76 ? -86 : z >= -104 ? -63.2 : 120
    const steps = Math.ceil((east - Math.min(...west)) / 4)
    for (let i = 0; i < steps; i++) {
      const p = k => west.map(w => w + (east - w) * k / steps)
      const [a, b] = p(i), [c, d] = p(i + 1)
      make.face(M.ASPHALT, [at(b, z + 2), at(d, z + 2), at(c, z), at(a, z)], oldAsphalt, 5, 80, 0, [0, 1, 0])
    }
  }
}

export function openGround({ make }) {
  for (let x = -232; x < 152; x += 4) for (let z = -160; z < 136; z += 4) {
    if (x > -120 && x < 96 && z > -100 && z < 60) continue
    const p = (u, v) => [u, streetHeight(u, v) - .09, v]
    const bend = streetHeight(x, z) + streetHeight(x + 4, z + 4) - streetHeight(x, z + 4) - streetHeight(x + 4, z)
    const size = Math.abs(bend) > .24 ? 2 : 4
    for (let u = x; u < x + 4; u += size) for (let v = z; v < z + 4; v += size)
      make.face(M.TURF, [p(u, v + size), p(u + size, v + size), p(u + size, v), p(u, v)], 0x716f43, 9, 0, 0, [0, 1, 0])
  }
}

export function pavement({ make }) {
  const { area } = layer(make)
  rearYard(make)
  const west = (x0, x1, z0, z1, kind, tint, seed, a, b) => area(kind, x0, x1, z0, z1, tint, 0, seed, a, b)
  west(-200, 120, 0, 2, M.ASPHALT, 0x79736a, 3, 60)
  west(-200, 120, 2, 9.4, M.ASPHALT, 0x79736a, 3, 60, 14)
  west(-200, 120, 9.4, 16.8, M.ASPHALT, 0x79736a, 3, 60)
  west(-200, 120, 16.8, 23.4, M.ASPHALT, 0x79736a, 3, 60, 14)
  west(-63.2, -47, -103.6, 0, M.CONCRETE, 0x9b9184, 6, 60, 0)
  west(-63.2, 120, -104, -103, M.ASPHALT, oldAsphalt, 5, 80)
  west(6.3, 120, -103, -87.5, M.ASPHALT, oldAsphalt, 8, 75)
  west(-47, 13, -87.5, -43.5, M.ASPHALT, 0x827a6c, 9, 85)
  west(13, 120, -87.5, -77, M.ASPHALT, oldAsphalt, 10, 75)
  west(-47, 0, -43.5, -28.9, M.CONCRETE, 0xa59b8a, 11, 45, 180)
  west(0, 13, -43.5, -35.4, M.ASPHALT, 0x776f63, 9, 85)
  west(0, 9.9, -35.4, 0, M.ASPHALT, 0x776f63, 9, 85)
  west(37.8, 120, -77, -54.8, M.ASPHALT, oldAsphalt, 12, 80)
  west(83.6, 120, -54.8, -17.2, M.ASPHALT, oldAsphalt, 12, 70)
  west(37.8, 120, -17.2, 0, M.ASPHALT, oldAsphalt, 13, 80)
  west(.4, 18, 23.4, 72, M.ASPHALT, 0x77716a, 14, 75)
  west(97, 120, 23.4, 66, M.ASPHALT, oldAsphalt, 15, 75)
  west(-200, .4, 57.3, 72, M.SOIL, 0x8d7f69, 16)
  west(-117, -73, 31, 57.3, M.SOIL, 0x8d7f69, 16)
  west(-200, -117, 31, 57.3, M.ASPHALT, oldAsphalt, 17, 90)
  west(18, 97, 61, 72, M.ASPHALT, oldAsphalt, 18, 75)
}

const joints = (area, x0, x1, z0, z1, step) => {
  for (let x = x0 + step; x < x1; x += step) area(M.PLAIN, x - .008, x + .008, z0, z1, 0x4b463e, .004)
  for (let z = z0 + step; z < z1; z += step) area(M.PLAIN, x0, x1, z - .008, z + .008, 0x4b463e, .004)
}

function wander(from, to, seed, sway = .35) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), steps = Math.ceil(length / .3)
  const nx = -(to[1] - from[1]) / length, nz = (to[0] - from[0]) / length
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, a = seed + t * length
    const d = (Math.sin(a * .9) + Math.sin(a * 2.3 + 1) * .4 + Math.sin(a * 5.7) * .13 + Math.sin(a * 13.1) * .05) * sway * Math.min(1, t * 6, (1 - t) * 6)
    return [from[0] + (to[0] - from[0]) * t + nx * d, from[1] + (to[1] - from[1]) * t + nz * d]
  })
}

function manhole({ area, shape }, x, z, radius = .36, collar = true) {
  if (collar) area(M.CONCRETE, x - radius - .28, x + radius + .28, z - radius - .28, z + radius + .28, 0x8c8475, .005, 5, 70)
  const ring = (r, tint, lift) => shape(M.STEEL, Array.from({ length: 20 }, (_, i) => [x + Math.cos(i * .31416) * r, z + Math.sin(i * .31416) * r]), tint, lift, 5, 60)
  ring(radius, 0x3e3a36, .008)
  ring(radius - .035, 0x5a5148, .01)
  for (let i = -3; i <= 3; i++) {
    const half = Math.sqrt(Math.max(0, (radius - .08) ** 2 - (i * .09) ** 2))
    area(M.STEEL, x - half, x + half, z + i * .09 - .014, z + i * .09 + .014, 0x35312d, .012, 3, 40)
  }
}

function catchBasin({ area }, x, z, size = .62) {
  area(M.ASPHALT, x - 1.55, x + 1.55, z - 1.8, z + 1.8, 0x5d574e, .004, 27, 50)
  area(M.CONCRETE, x - size * .8, x + size * .8, z - size * .8, z + size * .8, 0x8b8373, .007, 4, 70)
  area(M.PLAIN, x - size / 2, x + size / 2, z - size / 2, z + size / 2, 0x0c0b0a, .009)
  for (let i = 0; i <= 8; i++) {
    const u = x - size / 2 + size * i / 8
    area(M.STEEL, u - .017, u + .017, z - size / 2, z + size / 2, 0x5b4a3c, .012, 4, 65)
  }
  for (const v of [-1, 0, 1]) area(M.STEEL, x - size / 2, x + size / 2, z + v * size * .48 - .015, z + v * size * .48 + .015, 0x5b4a3c, .013, 4, 65)
}

function wheelchair({ stroke, area }, x, z, turn = 1, s = .95) {
  const p = list => list.map(([u, v]) => [x + v * s * turn, z + u * s * turn])
  const ring = Array.from({ length: 15 }, (_, i) => {
    const a = .5 + i / 14 * 4.3
    return [-.02 + Math.cos(a) * .34, .22 + Math.sin(a) * .34]
  })
  stroke(M.PAINT, p(ring), .075, white, .006, 2, 38)
  stroke(M.PAINT, p([[-.05, -.42], [-.02, .1], [.3, .12], [.44, .5], [.58, .46]]), .09, white, .006, 3, 38)
  stroke(M.PAINT, p([[-.03, -.16], [.24, -.16]]), .075, white, .006, 4, 38)
  area(M.PAINT, x - .73 * s * turn - .1, x - .73 * s * turn + .1, z - .16, z + .04, white, .006, 5, 38)
}

function hatch({ stroke }, x0, x1, z0, z1, step, wear, flip = false) {
  stroke(M.PAINT, [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], .1, white, .006, 6, wear)
  const w = x1 - x0, h = z1 - z0
  for (let c = step; c < w + h; c += step) {
    const a = c < h ? [0, c] : [c - h, h], b = c < w ? [c, 0] : [w, c - w]
    const place = ([u, v]) => [flip ? x1 - u : x0 + u, z0 + v]
    stroke(M.PAINT, [place(a), place(b)], .1, white, .006, 7 + c * 3, wear)
  }
}

export function lotMarks({ make }) {
  const pen = layer(make), { area, shape, stroke } = pen
  const patch = (points, tint, seed, wear = 45) => {
    shape(M.ASPHALT, points, tint, .003, seed, wear)
    stroke(M.PLAIN, [...points, points[0]], .02, 0x3a3733, .004, seed)
  }
  area(M.ASPHALT, -41, -35.5, -79.5, -49.2, 0x655f55, .002, 31, 65)
  area(M.ASPHALT, -35.5, 2.4, -72.5, -65.6, 0x6b655b, .002, 32, 75)
  patch([[-1.8, -69.2], [5.2, -69.2], [5.2, -65.8], [2.6, -65.8], [2.6, -53], [-1.8, -53]], 0x716a5f, 33, 70)
  patch([[-21, -84.4], [-18.6, -87.2], [-15.6, -84.1], [-18.4, -82.2]], 0x575149, 34, 35)
  patch([[-25.4, -72], [-22, -72], [-22, -68.2], [-25.4, -68.2]], 0x5d574d, 35, 45)
  patch([[-12.5, -63.8], [-11.2, -63.8], [-11.2, -52.6], [-12.5, -52.6]], 0x625c52, 36, 55)
  for (const [x, z, w, h, seed] of [[6.7, -55.4, 1.7, 3.2, 1], [6.2, -50.2, 1.1, 3.3, 2], [5.8, -43.4, 1.1, 2.8, 3], [6, -59.2, 1.4, 1.2, 4], [-1, -49.3, 1.2, 1.8, 5], [3.3, -59.1, .7, .5, 6], [.9, -40, .7, 1.2, 7]]) {
    const wobble = Array.from({ length: 10 }, (_, i) => {
      const a = i * .6283, r = .9 + .14 * Math.sin(i * 5.1 + seed * 2)
      return [x + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .5 * w / 2 * r, z + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .5 * h / 2 * r]
    })
    shape(M.ASPHALT, wobble, 0x4b4843, .005, 40 + seed, 20)
  }
  area(M.CONCRETE, 5.6, 9.4, -53, -37.5, 0x989080, .002, 12, 75, 210)
  area(M.CONCRETE, 5.6, 12.8, -86, -76.4, 0x989080, .002, 13, 75, 240)
  const tar = [[[-30, -83], [-14, -81]], [[-14, -81], [-9, -79.4]], [[-35, -79], [-35.6, -66]], [[-35, -66], [-20, -65.4]], [[-20, -65.4], [2, -66.4]], [[-28, -78], [-31, -73]], [[2.6, -80], [.4, -68]], [[-16, -87], [-14, -82]], [[-41, -65.5], [-35, -66]], [[-37, -49], [-41, -45]], [[-22, -50], [-17, -44]], [[-8, -47], [-5, -43.8]], [[-36, -84], [-30, -83]], [[-40, -82], [-36, -84]], [[-9, -79.4], [5, -80]], [[0, -50], [1, -44]], [[-26, -63], [-25, -53]], [[-6, -65], [-4, -52]]]
  tar.forEach(([a, b], i) => stroke(M.PLAIN, wander(a, b, i * 3.3), .028 + (i % 3) * .009, 0x34312d, .006, i))
  const wear = 47
  for (const [z0, z1, mid] of [[-79.75, -69.2, -74.1], [-61.75, -50.8, -56.25]]) {
    for (let i = 0; i <= 13; i++) {
      const x = -33.5 + i * 2.595
      stroke(M.PAINT, [[x, z0], [x, z1]], .1, white, .007, 50 + i, wear + (i * 37 % 19) - 8)
    }
    stroke(M.PAINT, [[-33.5, mid], [.24, mid]], .1, white, .007, 70, wear)
  }
  const stalls = [-85.5, -82.8, -80.2, -77.5, -75, -72.4, -69.8, -67.2, -64.6, -62, -59.4, -56.8, -54.2, -51.6, -49]
  stalls.forEach((z, i) => stroke(M.PAINT, [[-46.6, z], [-41.1, z]], .1, white, .007, 90 + i, wear + (i * 23 % 17) - 8))
  hatch(pen, -46.4, -41, -80.2, -77.5, .95, 36, true)
  hatch(pen, -46.4, -41, -46.9, -43.9, .95, 42)
  hatch(pen, -46, -41.2, -88, -85.5, .95, 45, true)
  for (const z of [-84.1, -81.5, -76.2]) wheelchair(pen, -42, z, -1)
  manhole(pen, 9, -79.6, .38)
  manhole(pen, 4, -44.8, .34, false)
  manhole(pen, -9.3, -44, .34)
  manhole(pen, -30, -78.7, .14, false)
  manhole(pen, -9.2, -75, .14, false)
  catchBasin(pen, -23, -69.8)
  catchBasin(pen, 3.7, -67.3)
  const drip = [[-44, -62], [-43.6, -72], [-44.2, -57], [-43.8, -67.4], [-31, -76.5], [-18, -59], [-26, -53.4], [-2.4, -71.7], [-12.8, -76.9]]
  drip.forEach(([x, z], i) => shape(M.PAINT, Array.from({ length: 11 }, (_, k) => [x + Math.cos(k * .571) * (.3 + .13 * Math.sin(k * 3 + i)), z + Math.sin(k * .571) * (.38 + .1 * Math.cos(k * 2 + i))]), 0x2f2c29, .005, 20 + i, 62))
}

export function frontMarks({ make }) {
  const pen = layer(make), { area, shape, stroke } = pen
  area(M.CONCRETE, -47, 0, .05, 1.55, 0x9a917f, .003, 21, 65, 180)
  area(M.CONCRETE, 9.8, 21.8, .05, 1.8, 0x9a917f, .003, 22, 65, 180)
  area(M.CONCRETE, -63, -47.2, .1, 5.4, 0x9f9686, .003, 23, 55, 190)
  area(M.CONCRETE, .2, 6.6, .1, 3, 0x9a917f, .003, 24, 80, 150)
  const spots = [-47.1, -44.2, -41.3, -34.6, -31.8, -29, -26.2, -23.4, -20.6, -17.8, -15, -12.2, -5.4, -2.6, 12.9, 15.8, 18.7, 21.6, 27, 30, 33]
  spots.forEach((x, i) => stroke(M.PAINT, [[x, 2.9], [x, 8.7]], .1, white, .007, 120 + i, 46 + i * 13 % 18))
  hatch(pen, -44.2, -37.4, 2.9, 8.7, 1.1, 48)
  hatch(pen, -11, -6.6, 2.9, 8.7, 1.1, 48, true)
  hatch(pen, 6.7, 9.6, 2.9, 8, 1, 44)
  for (const [x, z] of [[-36, 7.6], [10.9, 7.4]]) wheelchair(pen, x, z, 1)
  for (let i = 0; i < 28; i++) stroke(M.PAINT, [[-3 - i * 2.83, 16.9], [-3 - i * 2.83, 22.2]], .1, white, .006, 150 + i, 58 + i * 11 % 16)
  for (let i = 0; i < 24; i++) stroke(M.PAINT, [[-64 - i * 2.83, 3], [-64 - i * 2.83, 8.6]], .1, white, .006, 190 + i, 50 + i * 7 % 18)
  for (const [x0, x1, z0, z1, seed] of [[-49.6, -47.8, -8.6, -1.2, 1], [-49.2, -48.1, -13.4, -9.4, 2]]) area(M.PAINT, x0, x1, z0, z1, 0xc8762a, .012, 230 + seed, 52)
  const holes = [[-33, 14.4], [-41.4, 16.6], [7.1, 10.8], [14.5, 10.6], [10.1, 13.9], [3.8, 17.3], [7.5, 16.6], [4.9, 19.5], [-2.2, 17.4], [-57.5, 16.4]]
  holes.forEach(([x, z], i) => manhole(pen, x, z, i % 3 ? .33 : .4, i % 4 === 0))
  const slab = [[27.6, 12.7], [30.2, 12.5], [30, 15.6], [28, 15.8], [27.5, 14.8]]
  shape(M.CONCRETE, slab, 0xaaa291, .005, 25, 45)
  for (const [x, z, w, h, s] of [[-52, 11, 9, 1.4, 1], [-20, 13.6, 14, 1.1, 2], [14, 12.4, 8, 5, 3], [36, 11, 12, 4, 4], [-85, 12, 17, 1.5, 5], [-130, 13, 20, 2, 6], [8, 20, 5.5, 3, 7]]) {
    area(M.ASPHALT, x - w / 2, x + w / 2, z - h / 2, z + h / 2, s % 2 ? 0x5f5b54 : 0x6b665d, .003, 60 + s, 60)
    stroke(M.PLAIN, [[x - w / 2, z - h / 2], [x + w / 2, z - h / 2], [x + w / 2, z + h / 2], [x - w / 2, z + h / 2], [x - w / 2, z - h / 2]], .022, 0x3a3733, .004)
  }
  const tar = [[[-70, 9.4], [-46, 10.2]], [[-46, 10.2], [-20, 9.7]], [[-20, 9.7], [0, 10]], [[-70, 15.6], [-30, 14.8]], [[-30, 14.8], [2, 15.5]], [[2, 9.8], [3.6, 22]], [[22, 9], [26, 16]], [[26, 16], [36, 12]], [[24, 13], [40, 14.6]], [[31, 9], [32, 17]], [[-60, 8.9], [-61, 16.5]], [[-34, 9], [-32, 16]], [[-8, 9.5], [-10, 16]], [[5, 25], [16, 27]], [[10, 23], [8, 45]], [[-120, 11], [-70, 9.4]], [[-160, 12], [-120, 11]], [[-120, 16], [-70, 15.6]]]
  tar.forEach(([a, b], i) => stroke(M.PLAIN, wander(a, b, i * 2.7 + 9, .28), .034, 0x36332f, .005, i))
}
