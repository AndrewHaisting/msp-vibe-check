import * as M from './mason.js'

export const random = seed => () => {
  seed = seed + 0x6d2b79f5 | 0
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
  return ((t ^ t >>> 14) >>> 0) / 4294967296
}

const greens = [0x56653a, 0x63703c, 0x4a5c33, 0x707844, 0x4e6234]

function card(make, x, y, z, size, roll, tint, seed) {
  const a = roll() * 6.283, b = (roll() - .5) * 2.2
  const u = [Math.cos(a) * size, 0, Math.sin(a) * size]
  const v = [-Math.sin(a) * Math.sin(b) * size, Math.cos(b) * size, Math.cos(a) * Math.sin(b) * size]
  const n = [0, 1, 0]
  const at = (i, j) => [x + u[0] * i + v[0] * j, y + v[1] * j, z + u[2] * i + v[2] * j]
  const out = [Math.cos(a + 1.57) * .5, .8, Math.sin(a + 1.57) * .5]
  make.face(M.LEAF, [at(-.5, -.5), at(.5, -.5), at(.5, .5), at(-.5, .5)], tint, seed, Math.floor(roll() * 100), 0, out ?? n)
}

export function tree(make, x, z, height, spread, seed, { base = 0, density = 1, bark = 0x5f564a, palette = greens, stems = 1 } = {}) {
  const roll = random(seed)
  const tips = []
  function limb(from, direction, length, radius, depth) {
    const path = [from]
    let at = from, d = direction
    const steps = depth ? 3 : 4
    for (let i = 0; i < steps; i++) {
      d = [d[0] + (roll() - .5) * .28, d[1] + .05, d[2] + (roll() - .5) * .28]
      const s = length / steps / Math.hypot(...d)
      at = at.map((v, k) => v + d[k] * s)
      path.push(at)
    }
    make.tube(M.BARK, path, t => radius * (1 - t * .55), bark, depth > 1 ? 4 : depth ? 5 : 8, seed & 255)
    if (depth === 3) return tips.push(at)
    const branches = depth === 0 ? 5 : 3
    const turn = roll() * 6
    for (let i = 0; i < branches; i++) {
      const a = turn + i / branches * 6.283 + roll() * .7, lean = depth ? .75 : .62
      const origin = path[path.length - 1 - (i % 2)]
      limb(origin, [Math.cos(a) * lean * spread, .55 + roll() * .5, Math.sin(a) * lean * spread], length * (.55 + roll() * .16), radius * .5, depth + 1)
    }
  }
  for (let i = 0; i < stems; i++) limb([x + (stems > 1 ? Math.cos(i * 2.1) * .12 : 0), base, z + (stems > 1 ? Math.sin(i * 2.1) * .12 : 0)], [stems > 1 ? Math.cos(i * 2.1) * .3 : 0, 1, stems > 1 ? Math.sin(i * 2.1) * .3 : 0], height * .38, height * .019 / Math.sqrt(stems), 0)
  for (const [u, y, v] of tips) for (let i = 0; i < 7 * density; i++) {
    const r = height * .085
    card(make, u + (roll() - .5) * 2 * r, y + (roll() - .5) * 1.7 * r, v + (roll() - .5) * 2 * r, height * (.055 + roll() * .035), roll, palette[Math.floor(roll() * palette.length)], Math.floor(roll() * 255))
  }
}

export function shrub(make, x, y, z, radius, seed, palette = greens, count = 14) {
  const roll = random(seed)
  for (let i = 0; i < count; i++) {
    const a = roll() * 6.283, r = Math.sqrt(roll()) * radius
    card(make, x + Math.cos(a) * r, y + radius * (.25 + roll() * .9), z + Math.sin(a) * r, radius * (.6 + roll() * .4), roll, palette[Math.floor(roll() * palette.length)], Math.floor(roll() * 255))
  }
}

export function grass(make, x, y, z, height, seed, tint = 0x9a8f52, blades = 30) {
  const roll = random(seed)
  for (let i = 0; i < blades; i++) {
    const a = roll() * 6.283, lean = height * (.18 + roll() * .5), w = .005 + height * .0045
    const r = roll() * height * .2
    const p = [x + Math.cos(a) * r, y, z + Math.sin(a) * r], s = [-Math.sin(a) * w, 0, Math.cos(a) * w]
    const h = height * (.65 + roll() * .4)
    const mid = [p[0] + Math.cos(a) * lean * .35, y + h * .62, p[2] + Math.sin(a) * lean * .35]
    const tip = [p[0] + Math.cos(a) * lean, y + h, p[2] + Math.sin(a) * lean]
    const n = [Math.cos(a) * .4, .85, Math.sin(a) * .4]
    const near = [mid[0] - s[0] * .8, mid[1], mid[2] - s[2] * .8], far = [mid[0] + s[0] * .8, mid[1], mid[2] + s[2] * .8]
    make.face(M.BLADE, [[p[0] - s[0], y, p[2] - s[2]], [p[0] + s[0], y, p[2] + s[2]], far, near], tint, seed & 255, i * 5, 0, n)
    make.face(M.BLADE, [near, far, tip], tint, seed & 255, i * 5, 0, n)
  }
}

export function tuft(make) {
  const roll = random(222)
  for (let i = 0; i < 34; i++) {
    const a = roll() * 6.283, dx = Math.cos(a), dz = Math.sin(a)
    const h = .38 + roll() * .59, lean = .2 + roll() * .65, r = roll() * .21
    const w = .009 + roll() * .008, curl = roll() * .32
    const point = (t, side) => {
      const s = r + lean * (t * .38 + .62 * t * t)
      const l = w * side * (1 - t * t) + curl * t * t
      return [s * dx - l * dz, h * t * (1.68 - t * (.58 + lean * .6)) - .06, s * dz + l * dx]
    }
    const n = [dx * .6, .8, dz * .6]
    for (let j = 0; j < 3; j++) {
      const t = j / 3, e = (j + 1) / 3
      const path = [point(t, -1), point(t, 1), point(e, 1)]
      if (j < 2) path.push(point(e, -1))
      make.face(M.BLADE, path, [0x374421, 0x536429, i % 4 ? 0x778038 : 0xae8838][j], i * 5, j * 34, 0, n)
    }
  }
}
