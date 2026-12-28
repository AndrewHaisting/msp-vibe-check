import { postCap, postShoe, lampStandard } from './iron.mjs'
import { fermenter } from './fermenter.mjs'
import { trestle, stool } from './trestle.mjs'
import { caseModel } from './bulkhead.mjs'
import { bistro } from './bistro.mjs'
import { rays } from './rays.mjs'
import { tree, shrub, grass, tuft, random } from './plants.js'
import * as M from './mason.js'

function canopy(make) {
  const roll = random(972)
  make.tube(M.BARK, [[0, 0, 0], [.015, .45, .015], [0, .7, .03]], t => .019 * (1.2 - t), 0x5f564a, 5)
  const palette = [0x46552f, 0x515e33, 0x3e4e2b, 0x5c6539, 0x42542c]
  for (let i = 0; i < 38; i++) {
    const a = roll() * Math.PI * 2, v = roll() * 2 - 1, r = .28 * (.45 + .55 * Math.sqrt(roll()))
    const flat = Math.sqrt(1 - v * v), n = [Math.cos(a) * flat, v * .8 + .35, Math.sin(a) * flat]
    const p = [Math.cos(a) * flat * r, .63 + v * .36, Math.sin(a) * flat * r]
    const size = .09 + roll() * .05, spin = roll() * 6.283, tip = (roll() - .5) * 1.8
    const u = [Math.cos(spin) * size, 0, Math.sin(spin) * size]
    const w = [-Math.sin(spin) * Math.sin(tip) * size, Math.cos(tip) * size, Math.cos(spin) * Math.sin(tip) * size]
    const at = (s, t) => p.map((value, k) => value + u[k] * s + w[k] * t)
    make.face(M.LEAF, [at(-.8, -.5), at(.2, -.9), at(.9, .1), at(.1, .9), at(-.7, .5)], palette[i % palette.length], i * 7 & 255, 0, 0, n.map(value => value / Math.hypot(...n)))
  }
}

const plants = 'scene/library/plants.js'
const crown = (stems, seed, options) => make => tree(make, 0, 0, 6, .8, seed, { stems, density: .76, ...options })

export const models = {
  postShoe: { draw: postShoe, size: .084, detail: .049, surface: 'skin', file: 'scene/library/iron.mjs' },
  postCap: { draw: postCap, size: .038, surface: 'skin', file: 'scene/library/iron.mjs' },
  lampStandard: { draw: lampStandard, size: 4.124, surface: 'skin', file: 'scene/library/iron.mjs' },
  fermenter: { draw: fermenter, size: 5.662, surface: 'skin', file: 'scene/library/fermenter.mjs' },
  trestle: { draw: trestle, size: .76, surface: 'skin', file: 'scene/library/trestle.mjs' },
  barstool: { draw: make => stool(make, .76, 0x158898), size: .76, surface: 'skin', file: 'scene/library/trestle.mjs' },
  seat: { draw: make => stool(make, .46, 0xc5392a), size: .46, surface: 'skin', file: 'scene/library/trestle.mjs' },
  bulkhead: caseModel,
  bistro,
  rays: { draw: rays, size: .78, detail: .08, file: 'scene/library/rays.mjs' },
  canopy: { draw: canopy },
  broadleaf: { file: plants, draw: crown(1, 18), size: 6 },
  clump: { file: plants, draw: crown(2, 37), size: 6 },
  birch: { file: plants, draw: crown(3, 55, { bark: 0xc9c2b2, palette: [0x7d8f3e, 0x93a04a, 0x6c8238] }), size: 6 },
  shrub: { file: plants, draw: make => shrub(make, 0, 0, 0, 1, 73) },
  flowerBed: { file: plants, draw: make => shrub(make, 0, 0, 0, 1, 91, [0x6d7f3d, 0x8d5f8f, 0xc9992f]) },
  tuft: { file: plants, draw: tuft },
  grass: { file: plants, draw: make => grass(make, 0, 0, 0, 1, 28, 0x78804b, 22) },
  straw: { file: plants, draw: make => grass(make, 0, 0, 0, 1, 44, 0x9a8f52, 16) },
}
