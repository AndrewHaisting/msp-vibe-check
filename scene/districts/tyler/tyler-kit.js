import { streetHeight } from '../../tyler/ground.js'
import * as M from '../../library/mason.js'
import { plane, slab, panel, wall, sash } from '../../library/wall.js'

export { M, plane, slab, panel, wall, sash, streetHeight }

export function lowest(axis, at, from, to) {
  let low = Infinity
  for (let i = 0; i <= 8; i++) {
    const u = from + (to - from) * i / 8
    low = Math.min(low, axis === 'z' ? streetHeight(u, at) : streetHeight(at, u))
  }
  return low
}

export function coping(make, site, from, to, y, tint = 0x5d6163, height = .09, out = .06) {
  slab(make, site, M.RIBBED, from, to, y, y + height, -.34, out, tint, 3, 20, 240)
}

export function drainpipe(make, x, z, bottom, top, tint = 0x4c4a45) {
  make.tube(M.STEEL, [[x, top, z], [x, bottom + .35, z], [x, bottom + .12, z + .16]], .055, tint, 7, 5, 25)
  for (let y = bottom + 1.2; y < top; y += 2.4) make.box(M.STEEL, x - .09, x + .09, y, y + .05, z - .07, z + .02, tint, 2, 30)
}

export function wallPack(make, light, x, y, z, normal, lamp = true, tint = 0xffd9a0) {
  const [nx, , nz] = normal
  const along = Math.abs(nz) > .5
  const w = .17, d = .2
  const x0 = along ? x - w : Math.min(x, x + nx * d), x1 = along ? x + w : Math.max(x, x + nx * d)
  const z0 = along ? Math.min(z, z + nz * d) : z - w, z1 = along ? Math.max(z, z + nz * d) : z + w
  make.box(M.PLAIN, x0, x1, y, y + .22, z0, z1, 0x2c2d2e)
  make.box(M.GLOW, x0 + .02, x1 - .02, y - .05, y, z0 + .02, z1 - .02, 0xfff0d0, 1, 60, 55)
  if (lamp) light.lamp([x + nx * .4, y - .1, z + nz * .4], tint, 26, 16, [nx * .55, -1, nz * .55], -.05)
}

export function gooseneck(make, light, x, y, z, normalZ, lamp, tint = 0x17191b) {
  make.tube(M.PLAIN, [[x, y, z], [x, y + .22, z + normalZ * .16], [x, y + .24, z + normalZ * .5], [x, y + .08, z + normalZ * .68]], .02, tint, 6)
  make.tube(M.PLAIN, [[x, y + .08, z + normalZ * .68], [x, y - .12, z + normalZ * .7]], t => .05 + .15 * t, tint, 12)
  make.disk(M.GLOW, [x, y - .1, z + normalZ * .7], .13, 0xffe6bd, 10, 1, -1, 60)
  if (lamp) light.lamp([x, y - .16, z + normalZ * .7], 0xffc98a, 15, 11, [0, -1, -normalZ * .25], .05)
}

export function bollard(make, x, z, height = 1.05, radius = .085, tint = 0xe0ad10) {
  const y = streetHeight(x, z)
  make.drum(M.STEEL, x, y - .1, y + height, z, radius, tint, 12, x * 7 & 255, 28)
  make.ball(M.STEEL, x, y + height, z, radius, tint, 3, 24)
}

export function hvac(make, x, y, z, w, h, d, tint = 0xa9aba6) {
  make.box(M.PLAIN, x - w / 2 - .1, x + w / 2 + .1, y - .05, y + .18, z - d / 2 - .1, z + d / 2 + .1, 0x4c4d4b)
  make.box(M.RIBBED, x - w / 2, x + w / 2, y + .18, y + h, z - d / 2, z + d / 2, tint, 7, 25, 60)
  make.drum(M.PLAIN, x + w * .18, y + h, y + h + .12, z, Math.min(w, d) * .3, 0x3a3c3c, 14)
  make.box(M.PLAIN, x - w * .4, x - w * .12, y + .4, y + h - .2, z + d / 2, z + d / 2 + .02, 0x33383a)
}
