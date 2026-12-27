import { GLOW, PLAIN, RIVETED, STEEL } from './finishes.js'

const iron = 0x3a3d3f, zinc = 0x9a9d9b, porcelain = 0xd9d5c8, warm = 0xffc98a
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const lerp = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t)

const glass = [[.026, .014], [.038, .021], [.05, .0225], [.061, .017], [.068, .008], [.07, 0]]
export const socketReach = .034, tubeRadius = .0075, clipReach = .014

export function along(path, distance) {
  for (let i = 1; i < path.length; i++) {
    const span = Math.hypot(...path[i].map((v, k) => v - path[i - 1][k]))
    if (distance <= span || i === path.length - 1) return lerp(path[i - 1], path[i], Math.min(1, distance / span))
    distance -= span
  }
}

export const lengthOf = path => path.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, k) => v - path[i][k])), 0)

export function crowding(path, sockets) {
  let nearest = Infinity
  for (let i = 1; i < path.length; i++) for (const s of sockets) {
    const [a, b] = [path[i - 1], path[i]], u = b[0] - a[0], v = b[1] - a[1]
    const t = Math.max(0, Math.min(1, ((s[0] - a[0]) * u + (s[1] - a[1]) * v) / (u * u + v * v || 1)))
    nearest = Math.min(nearest, apart(s, lerp(a, b, t)))
  }
  return nearest
}

export function supportsFor(path, sockets, spacing = .34) {
  const total = lengthOf(path), count = Math.max(2, Math.ceil(total / spacing) + 1), step = total / (count - 1)
  const free = at => sockets.every(s => apart(s, at) > socketReach + clipReach + .004)
  return Array.from({ length: count }, (_, i) => {
    const wanted = Math.min(total - .02, Math.max(.02, i * step))
    for (let shift = 0; shift < step / 2; shift += .01) for (const side of [1, -1]) {
      const distance = wanted + shift * side
      if (distance < 0 || distance > total) continue
      const at = along(path, distance)
      if (free(at)) return at
    }
    throw Error('No room for a tube support near ' + along(path, wanted).map(v => v.toFixed(2)).join(', '))
  })
}

export function rounded(x0, x1, y0, y1, z, radius, steps = 4) {
  const path = []
  for (const [x, y, from] of [[x1 - radius, y1 - radius, 0], [x0 + radius, y1 - radius, 1], [x0 + radius, y0 + radius, 2], [x1 - radius, y0 + radius, 3]]) {
    for (let i = 0; i <= steps; i++) {
      const a = (from + i / steps) * Math.PI / 2
      path.push([x + Math.cos(a) * radius, y + Math.sin(a) * radius, z])
    }
  }
  const seam = [x1, (y0 + y1) / 2, z]
  return [seam, ...path, seam]
}

export function evenly(path, spacing) {
  const total = lengthOf(path), count = Math.max(1, Math.round(total / spacing))
  return Array.from({ length: count }, (_, i) => along(path, (i + .5) * total / count))
}

const blend = (a, b) => [16, 8, 0].reduce((sum, shift) => sum | (((a >> shift & 255) + (b >> shift & 255)) >> 1) << shift, 0)

export function fittings({ make, letters, light }) {
  function cap(finish, [x, y, z], radius, tint, sides, seed = 0, wear = 0) {
    make.face(finish, Array.from({ length: sides }, (_, i) => {
      const a = i / sides * 2 * Math.PI
      return [x + Math.cos(a) * radius, y + Math.sin(a) * radius, z]
    }), tint, seed, wear, 0, [0, 0, 1])
  }

  function stud(finish, [x, y, z], radius, rise, tint, sides = 6, seed = 0, wear = 0) {
    make.tube(finish, [[x, y, z], [x, y, z + rise]], radius, tint, sides, seed, wear)
    cap(finish, [x, y, z + rise], radius, tint, sides, seed, wear)
  }

  function bolt(at, size = .011, wear = 25) {
    stud(STEEL, at, size * 1.7, size * .3, zinc, 10, 3, wear)
    stud(STEEL, [at[0], at[1], at[2] + size * .3], size, size * .9, zinc, 6, 3, wear)
  }

  function bulb([x, y, z], { tint = warm, power = 34 } = {}) {
    make.tube(PLAIN, [[x, y, z], [x, y, z + .006], [x, y, z + .03]], t => t < .4 ? socketReach : .026, porcelain, 8, 3)
    make.tube(GLOW, glass.map(([rise]) => [x, y, z + rise]), t => glass[Math.round(t * (glass.length - 1))][1], tint, 8, 1, 70, power)
  }

  function tube(path, sockets = [], { tint = 0xff5a36, power = 26, wall = 0 } = {}) {
    if (crowding(path, sockets) < socketReach + tubeRadius) throw Error('A tube runs through a bulb socket')
    make.tube(GLOW, path, tubeRadius, tint, 6, 1, 80, power)
    for (const [x, y, z] of supportsFor(path, sockets)) {
      stud(PLAIN, [x, y, wall], .006, z - wall - tubeRadius, porcelain, 5)
      make.tube(STEEL, [[x - clipReach, y, z - .002], [x - .009, y, z + .009], [x + .009, y, z + .009], [x + clipReach, y, z - .002]], .0018, zinc, 4, 2, 10)
    }
  }

  function bracket(x, y, wall, back, drop = .16) {
    make.box(STEEL, x - .02, x + .02, y - drop, y, wall, wall + .006, iron, 5, 45)
    make.box(STEEL, x - .02, x + .02, y - .006, y, wall, back, iron, 5, 45)
    make.beam(STEEL, [x, y - drop * .85, wall + .006], [x, y - .006, back - .02], .012, .012, iron, 5, undefined, 45)
    for (const down of [.035, drop - .03]) bolt([x, y - down, wall + .006], .008, 45)
  }

  function clamp([x, y, z], radius, wear = 30) {
    for (const side of [-1, 1]) {
      const from = side * .012
      make.tube(STEEL, Array.from({ length: 9 }, (_, i) => {
        const a = i / 8 * 2 * Math.PI
        return [x + from, y + Math.sin(a) * (radius + .006), z + Math.cos(a) * (radius + .006)]
      }), .006, zinc, 5, 4, wear)
    }
    for (const side of [-1, 1]) {
      make.box(STEEL, x - .022, x + .022, y + side * (radius + .02) - .012, y + side * (radius + .02) + .012, z - .014, z + .014, iron, 4, wear)
      bolt([x, y + side * (radius + .02), z + .014], .007, wear)
    }
  }

  function signboard({ at: [x, y, z], width, height, text, enamel = 0x8e1712, trim = 0xe7dfca, tube: colour = 0x54e6c4, standoff = .14 }) {
    const [x0, x1, y0, y1, face] = [x - width / 2, x + width / 2, y - height / 2, y + height / 2, z + standoff + .05]
    make.box(PLAIN, x0, x1, y0, y1, face - .05, face, enamel, 7, 30, 0, '+z')
    make.box(PLAIN, x0, x1, y0, y1, face - .004, face, enamel, 7, 18, 0, '-z')
    const lip = rounded(x0 + .02, x1 - .02, y0 + .02, y1 - .02, face, .05)
    make.tube(RIVETED, lip, .012, trim, 6, 5, 35)
    const row = rounded(x0 + .1, x1 - .1, y0 + .1, y1 - .1, face, .07), sockets = evenly(row, .115)
    for (const socket of sockets) bulb(socket)
    for (const inset of [.055, .155]) tube(rounded(x0 + inset, x1 - inset, y0 + inset, y1 - inset, face + .045, .05), sockets, { tint: colour, wall: face })
    for (const [u, v] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) bolt([u + (u < x ? .032 : -.032), v + (v < y ? .032 : -.032), face], .009)
    if (text) {
      const wide = width - .52, tall = Math.min(height - .46, wide / text.length * 1.5)
      letters.write(text, [x, y, face], [1, 0, 0], [0, 1, 0], wide, tall, trim, { depth: .03, glow: 5 })
    }
    for (const u of [x0 + width * .18, x1 - width * .18]) for (const v of [y0 + .2, y1 - .04]) bracket(u, v, z, face - .05)
    const edge = [[x0 + .1, y0 + .1], [x1 - .1, y0 + .1], [x1 - .1, y1 - .1], [x0 + .1, y1 - .1]].map(([u, v]) => [u, v, face + .09])
    edge.forEach((from, i) => light?.lamp(from, blend(warm, colour), .05, 1.5, [0, 0, 1], -2, edge[(i + 1) % 4]))
    return { sockets: sockets.length, face }
  }

  return { bolt, bulb, tube, clamp, bracket, signboard }
}
