import * as T from 'three'
import { V, UP, chamfer, merge, facing, mix } from './kit.mjs'
import { PLAZA } from './survey.mjs'
import { localFrame } from './entries.mjs'
import { standBay, restroomBay } from './concourse.mjs'
import { beltLine } from './wayfinding.mjs'

const PLAN_COUNTERS = [
  { name: 'UNION', from: [21.6, -102.4], to: [34.7, -98.7], queue: true },
  { name: 'CURDS N CAKES', from: [66.8, -85.2], to: [81.9, -74.5] },
  { name: 'CONCESSIONS', from: [83.4, -73.8], to: [98.2, -64.3] },
]
const MAP_STANDS = [
  { name: 'NORTH STAR GRILL', at: [-73.1, -93], out: [.55, .83] },
  { name: 'MN BRAT DOG', at: [-115.7, -44.3], out: [.97, .26] },
  { name: 'CONCESSIONS', at: [109, -47.5], out: [-1, .1] },
  { name: 'CONCESSIONS', at: [113, -28.3], out: [-1, .1] },
  { name: 'NORTH STAR GRILL', at: [103, 66.5], out: [-.88, -.47] },
  { name: '1ST AND FRY', at: [55, 98.2], out: [-.13, -.99] },
  { name: 'NORTH STAR GRILL', at: [-51.7, 105.3], out: [.12, -.99] },
]
const MAP_RESTROOMS = [{ at: [-97, -81], out: [.66, .75] }, { at: [84, 90], out: [-.6, -.8] }, { at: [-85, 79], out: [.4, -.92] }]

export function room(s, M, f, width, depth, height) {
  const wall = (x0, z0, x1, z1, out) => s.add(M.panelwall, facing(f.at(x0, 0, z0), f.at(x1, 0, z1), f.at(x1, height, z1), f.at(x0, height, z0), out, 6))
  const w = width / 2, back = f.n.clone().negate()
  wall(-w, 0, -w, -depth, f.right.clone().negate()); wall(w, 0, w, -depth, f.right); wall(-w, -depth, w, -depth, back)
  s.add(M.shadow, facing(f.at(-w, height, 0), f.at(w, height, 0), f.at(w, height, -depth), f.at(-w, height, -depth), UP))
  s.add(M.trim, chamfer(width + .06, .08, depth + .06, .01, 0, height, -depth / 2).applyMatrix4(f.matrix))
}

function pilasters(s, M, f, width) {
  for (const k of [-1, 1]) { const gap = (width - 9.9) / 2; s.add(M.precast, chamfer(gap, 5.4, .5, .02, k * (width / 2 - gap / 2), 2.7, -.02).applyMatrix4(f.matrix)) }
}

const queue = (s, M, f) => { for (const x of [-3.9, -2.2, 0, 1.9]) beltLine(s, M, [f.at(x, 0, 1.5), f.at(x, 0, 3.1), f.at(x, 0, 4.7)]) }

export function outerStands(s, M) {
  const build = (centre, out, name, width, index, lanes) => {
    const f = localFrame(centre.setY(PLAZA), out)
    standBay(s, M, f, name, index); room(s, M, f, width, 6.4, 5.4); pilasters(s, M, f, width)
    if (lanes) queue(s, M, f)
  }
  PLAN_COUNTERS.forEach(({ name, from, to, queue: lanes }, i) => {
    const a = V(from[0], 0, from[1]), b = V(to[0], 0, to[1]), run = b.clone().sub(a)
    build(mix(a, b, .5), V(-run.z, 0, run.x), name, Math.min(13.4, run.length()), i, lanes)
  })
  MAP_STANDS.forEach(({ name, at, out }, i) => build(V(at[0], 0, at[1]), V(out[0], 0, out[1]), name, 11.4, i + 3))
  for (const { at, out } of MAP_RESTROOMS) {
    const f = localFrame(V(at[0], PLAZA, at[1]), V(out[0], 0, out[1]))
    restroomBay(s, M, f); room(s, M, f, 11.4, 5, 5.4); pilasters(s, M, f, 11.4)
  }
}
