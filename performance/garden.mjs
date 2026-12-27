import { CORTEN, GALVANIZED, RUBBER, SOIL, WOOD } from '../scene/library/mason.js'
import { random } from '../scene/library/plants.js'

function planter(make, x, y, z, seed) {
  const roll = random(seed)
  const w = .5 + .08 * roll(), d = .70 + .1 * roll()
  const soil = y + .42 + roll() * .27
  const color = [0xaa5f38, 0x773b2a, 0x99513a, 0x864837][seed % 4]
  make.box(SOIL, x - w, x + w, y + .09, soil, z - d, z + d, 0x463422, seed)
  for (const sign of [-1, 1]) {
    const u = x + sign * w, v = z + sign * d
    make.box(CORTEN, u - .014, u + .014, y + .075, soil + .064, z - d, z + d, color, seed, 42)
    make.box(CORTEN, x - w - .014, x + w + .014, y + .075, soil + .064, v - .014, v + .014, color, seed, 42)
    make.box(WOOD, u - .033, u + .033, soil + .064, soil + .088, z - d, z + d, 0xae7943, seed)
    make.box(WOOD, x - w - .033, x + w + .033, soil + .064, soil + .088, v - .035, v + .035, 0xb4875b, seed)
    for (const side of [-1, 1]) {
      const a = u - sign * .065, b = z + side * (d - .065)
      make.drum(RUBBER, a, y - .025, y + .106, b, .054, 0x292f2c, 8, seed)
      make.drum(GALVANIZED, a, soil, soil + .16, b, .014, 0xaba698, 8, seed)
      make.drum(GALVANIZED, a, soil + .16, soil + .173, b, .019, 0x8e9389, 6, seed)
    }
    const top = soil + 1.25 + roll() * .39
    for (let i = 0; i < 3; i++) {
      const a = u - sign * (.065 + .041 * i)
      const b = d - .065 - .044 * i
      const h = top - .068 * i
      const points = [[a, soil, z - b], [a, h - .08, z - b], [a, h - .024, z - b + .024],
        [a, h, z - b + .078], [a, h, z + b - .078], [a, h - .024, z + b - .024],
        [a, h - .08, z + b], [a, soil, z + b]]
      make.tube(GALVANIZED, points, .006, 0xa4a99c, 7, seed)
    }
  }
  for (let i = 0; i < 42; i++) {
    const u = x + ((i % 6 + .3 + roll() * .4) / 3 - 1) * (w - .039)
    const v = z + ((Math.floor(i / 6) + .24 + roll() * .52) / 3.5 - 1) * (d - .06)
    const at = [u, soil, v], key = seed * 100 + i
    if (i % 3) make.plant(i % 2 ? 'susan' : 'oxeye', at, .58 + roll() * .57, key)
    else make.place('grass', at, .32 + roll() * .31, key)
  }
}

export function garden(make, x, y, front, bay, tier) {
  if (tier) make.box(GALVANIZED, x - 1.86, x + 1.86, y, y + .071, front, front + 4, 0x726960, bay, 37)
  for (let i = 0; i < 4; i++)
    planter(make, x + (i % 2 ? 1.21 : -1.21), y + (tier ? .071 : 0),
      front + (i < 2 ? .98 : 2.79), tier * 128 + bay * 4 + i)
}
