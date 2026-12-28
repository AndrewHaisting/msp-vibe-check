import { BLADE, FLORET, PETAL } from './mason.js'
import { random } from './plants.js'

export function rays(make) {
  const roll = random(21)
  const stem = [[0, -.02, 0], [.014, .29, -.02], [.009, .48, -.012], [.034, .66, .006], [.052, .77, .03]]
  make.tube(BLADE, stem, t => .0035 - .0021 * t, 0x638533, 6)
  for (let j = 0; j < 9; j++) {
    const i = Math.floor(j / 3)
    const p = stem[i].map((v, k) => v + (stem[i + 1][k] - v) * ((j % 3 + .75) / 3))
    const a = 2.4 * j
    const length = .137 - .006 * j
    const point = (r, w, h) => [p[0] + Math.cos(a) * r * length - Math.sin(a) * w * .018, p[1] + h * length,
      p[2] + Math.sin(a) * r * length + Math.cos(a) * w * .018]
    const tip = point(1, 0, .12 + roll() * .34), mid = point(.52, 0, .34)
    for (const side of [-1, 1]) {
      const edge = point(.48, side, .41)
      make.face(BLADE, [p, edge, mid], 0x5f7b35, j, 2)
      make.face(BLADE, [mid, edge, tip], 0x779333, j, 15)
    }
  }
  const [x, y, z] = stem.at(-1)
  const head = (a, r, w, h) => {
    const u = Math.sin(a) * r + Math.cos(a) * w
    return [x + Math.cos(a) * r - Math.sin(a) * w, y + h * .8 - u * .6, z + u * .8 + h * .6]
  }
  for (let j = 0; j < 14; j++) {
    const a = j * Math.PI / 7 + roll() * .08
    const r = .029 + roll() * .008, drop = .004 - roll() * .012
    const p = head(a, .003, 0, 0), m = head(a, r * .64, 0, .002), t = head(a, r, 0, drop)
    for (const s of [-1, 1]) {
      const side = head(a, r * .68, s * .0057, .004)
      make.face(PETAL, [p, head(a, r * .34, s * .0037, .003), side, m], 0xf3a514, j)
      make.face(PETAL, [m, side, head(a, r * .94, s * .0037, drop + .002), t], 0xffc532, j)
    }
  }
  const path = [-.002, .003, .007, .011, .012].map(h => head(0, 0, 0, h))
  make.tube(FLORET, path, t => [.009, .011, .009, .005, 0][t * 4], 0xffffff, 12)
  for (let k = 0; k < 46; k++) {
    const a = k * 2.399963, r = Math.sqrt(k / 46) * .0108, h = Math.sqrt(.011 ** 2 - r ** 2) + .002
    const top = head(a, r + .0007, 0, h + .0007)
    make.face(FLORET, [head(a, r, -.0014, h - .002), top, head(a, r, .0014, h - .002)], 0xffe49e, k)
    if (k > 32) make.face(PETAL, [head(a, r, -.0006, h), top, head(a, r, .0006, h)], 0xe88f0c, k)
  }
}
