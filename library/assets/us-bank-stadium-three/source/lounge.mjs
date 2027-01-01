import * as T from 'three'
import { V, UP, cushion, chamfer, merge, facing, along } from './kit.mjs'
import { rod, localFrame } from './entries.mjs'
import { venueScreen } from './wayfinding.mjs'
import { guard } from './concourse.mjs'
import { ART_CELLS } from './textures.mjs'
import { at, outward, ring, sweep, advance, lengthOf, reach, yaw } from './plan.mjs'

export function castBeam(s, M, a, b, w, h, up = UP) {
  const m = along(a, b, w, h, up), corner = (x, y, z) => V(x, y, z).multiplyScalar(.5).applyMatrix4(m), centre = corner(0, 0, 0)
  const sides = [[[1, -1], [1, 1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]], [[-1, -1], [1, -1]]]
  for (const [[x0, y0], [x1, y1]] of sides) {
    const out = corner((x0 + x1) / 2, (y0 + y1) / 2, 0).sub(centre)
    s.add(M.concrete, facing(corner(x0, y0, -1), corner(x0, y0, 1), corner(x1, y1, 1), corner(x1, y1, -1), out, 5))
  }
  for (const k of [-1, 1]) s.add(M.concrete, facing(corner(-1, -1, k), corner(1, -1, k), corner(1, 1, k), corner(-1, 1, k), corner(0, 0, k).sub(centre), 5))
}

const pack = kit => Object.fromEntries(Object.entries(kit).map(([k, list]) => [k, merge(list)]))
const FRAME = merge([chamfer(1.24, .92, .045, .006, 0, 0, .022)])
const MOUNT = facing(V(-.57, -.41, .046), V(.57, -.41, .046), V(.57, .41, .046), V(-.57, .41, .046), V(0, 0, 1))
const PRINTS = ART_CELLS.map(([u0, v0, u1, v1]) => {
  const g = facing(V(-.44, -.3, .048), V(.44, -.3, .048), V(.44, .3, .048), V(-.44, .3, .048), V(0, 0, 1)), uv = g.attributes.uv, p = g.attributes.position
  for (let i = 0; i < 4; i++) uv.setXY(i, u0 + (u1 - u0) * (p.getX(i) + .44) / .88, v1 - (v1 - v0) * (p.getY(i) + .3) / .6)
  return g
})

export function wallPrint(s, M, frame, index, x, y, z, scale = 1) {
  const m = frame.clone().multiply(new T.Matrix4().makeTranslation(x, y, z)).scale(V(scale, scale, 1)), k = index % PRINTS.length
  s.place('wall print frame', FRAME, M.black, m); s.place('wall print mount', MOUNT, M.decal, m); s.place('wall print ' + k, PRINTS[k], M.prints, m)
}
export const hallPrint = (s, M, frame, index) => wallPrint(s, M, frame, index, 1.72, 1.62, .012)

const sofa = k => [cushion(.9, .24, 2.1, k * 1.15, .3, 0, .25), cushion(.26, .56, 2.1, k * 1.5, .58, 0, .3), ...[-1, 1].map(e => cushion(.88, .36, .2, k * 1.15, .48, e * 1.04, .3)), ...[-.5, .5].map(e => cushion(.66, .17, .96, k * 1.06, .47, e, .35))]
const LOUNGE = pack({
  premium: [-1, 1].flatMap(sofa),
  walnut: [chamfer(.75, .05, 1.2, .02, 0, .4, 0), ...[-1, 1].flatMap(k => [-.9, .9].map(z => rod(.05, .22, k * 1.15, .12, z, 10)))],
  bright: [rod(.05, .36, 0, .2, 0), rod(.5, .02, 0, .025, 0, 28)],
  violetPaint: [[-1, -.72], [1, .7]].map(([k, z]) => cushion(.17, .4, .42, k * 1.27, .7, z, .55)),
  decal: [chamfer(.22, .012, .3, .003, .1, .432, .25), rod(.085, .1, -.14, .47, -.28, 18)],
})

export function suiteHall(s, M, { at, outward, ring, advance }, { spans, y, from, to, avoid }, sweep) {
  const seat = (from + to) / 2 + 1
  for (const span of spans) {
    sweep(s, M.hallCarpet, ring(...span, to, 2), [[from, y + .014], [to, y + .014]], 4)
    for (let a = advance(span[0], 7, seat); a < span[1]; a = advance(a, 13, seat)) {
      if (at(a, seat, 0).distanceTo(at(avoid, seat, 0)) < 7) continue
      const m = localFrame(at(a, seat, y + .014), outward(a)).matrix.multiply(new T.Matrix4().makeRotationY(Math.PI / 2))
      for (const [part, g] of Object.entries(LOUNGE)) s.place('hall lounge ' + part, g, M[part], m)
    }
  }
}

export function clubTerrace(s, M, [a0, a1], [d0, d1], [y0, y1]) {
  const steps = 5, tread = (d1 - d0) / steps, rise = (y1 - y0) / steps, g = ring(a0, a1, d1, 2.2), aisles = [a0 + 1.6, -64.6, -54, a1 - 1.6]
  for (let i = 0; i < steps; i++) {
    const d = d0 + i * tread, y = y0 + i * rise
    sweep(s, M.floor, g, [[d, y], [d + tread, y]], 6)
    sweep(s, M.concrete, g, [[d, i ? y - rise : y - .5], [d, y]], 5)
    sweep(s, M.concrete, g, [[d, y - .5], [d + tread, y - .5]], 5, true)
    if (i) sweep(s, M.concrete, g, [[d + .01, y - rise], [d + .01, y - .5]], 5, true)
    sweep(s, M.concrete, g, [[d + tread, y - .5], [d + tread, y]], 5, true)
    if (i) sweep(s, M.uplight, g, [[d - .012, y - .1], [d - .012, y - .06]], 5)
    for (let k = 1; k < aisles.length; k++) {
      const gap = reach(-55, i ? .85 : 0, d), p = aisles[k - 1] + gap, q = aisles[k] - gap, n = Math.max(2, Math.round(lengthOf(p, q, d) / 1.55))
      guard(s, M, at, outward, Array.from({ length: n + 1 }, (_, j) => p + (q - p) * j / n), d + .08, y)
      for (let e = advance(p, 1.9, d + 1.5); e < q - reach(q, 1.2, d); e = advance(e, 4.1, d + 1.5)) for (const [part, h] of Object.entries(LOUNGE)) s.place('hall lounge ' + part, h, M[part], localFrame(at(e, d + 1.55, y), outward(e)).matrix)
    }
    if (i + 1 === steps) continue
    const n = 11, run = tread - .1
    for (const a of aisles) for (let k = 1; k < n; k++) { const top = y + k * rise / n; s.block(M.precast, at(a, d + tread - (n - k) * run / n + run / n / 2, (y + top) / 2), 1.5, top - y, run / n, yaw(a)); s.block(M.nosing, at(a, d + tread - (n - k) * run / n + .03, top + .004), 1.5, .012, .05, yaw(a)) }
  }
  sweep(s, M.concrete, g, [[d1, y1 - rise], [d1, y1]], 5)
  for (const a of [a0, a1]) for (const k of [-1, 1]) for (let i = 0; i < steps; i++) { const d = d0 + i * tread, y = y0 + i * rise; s.add(M.concrete, facing(at(a, d, y - .5), at(a, d + tread, y - .5), at(a, d + tread, y + 1), at(a, d, y + 1), outward(a + 90 * k), 5)) }
}

export function columnDirectory(s, M, frame, index) {
  venueScreen(s, M, frame.matrix.clone().multiply(new T.Matrix4().makeTranslation(0, 1.72, 0)), 'tall', index, 0, 0, 0, .74)
}
