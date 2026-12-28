import { PAINTED_STEEL, STEEL, GALVANIZED } from './mason.js'
import { turned } from './turning.mjs'

const iron = 0x66352a, oxide = 0x9b503a, rim = 0xb76547

export function postCap(make) {
  make.box(PAINTED_STEEL, -.084, .084, -.006, .006, -.084, .084, iron, 19, 16)
  const ring = (r, y) => [[r, y, r], [r, y, -r], [-r, y, -r], [-r, y, r]]
  const skirt = ring(.088, .006), crown = ring(.026, .038)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    make.face(PAINTED_STEEL, [skirt[i], skirt[j], crown[j], crown[i]], oxide, 76, 54)
  }
  make.face(PAINTED_STEEL, crown, rim, 73, 61)
  make.detail(.009, () => make.box(PAINTED_STEEL, -.088, .088, .002, .007, -.088, .088, rim, 48, 35))
}

export function postShoe(make) {
  make.box(PAINTED_STEEL, -.114, .114, .002, .008, -.114, .114, 0x402924, 83, 76)
  make.box(PAINTED_STEEL, -.111, .111, .008, .035, -.111, .111, iron, 13, 53)
  make.box(PAINTED_STEEL, -.106, .106, .035, .038, -.106, .106, oxide, 54, 84)
  make.box(PAINTED_STEEL, -.067, .067, .038, .045, -.067, .067, iron, 86, 41)
  for (const x of [-.081, .081]) for (const z of [-.081, .081]) {
    const seed = (x > 0 ? 21 : 45) + (z > 0 ? 31 : 19)
    make.drum(STEEL, x, .038, .043, z, .021, 0x553730, 12, seed, 63)
    make.drum(GALVANIZED, x, .043, .061, z, .0163, 0x756253, 6, seed, 58)
    make.drum(STEEL, x, .061, .071, z, .0096, 0x584238, 10, seed, 46)
    make.detail(.002, () => {
      for (let j = 0; j < 4; j++) {
        const y = .062 + j * .0023
        make.drum(GALVANIZED, x, y, y + .001, z, .0103, 0x978778, 12, seed, 37)
      }
    })
  }
}

export function lampStandard(make) {
  const profile = (tint, rows, wear = 35) => turned(make, PAINTED_STEEL, [0, 0, 0], rows, tint, 20, 71, wear, true)
  make.box(PAINTED_STEEL, -.132, .132, .004, .081, -.132, .132, iron, 7, 57)
  make.box(PAINTED_STEEL, -.134, .134, .014, .025, -.134, .134, oxide, 7, 46)
  profile(oxide, [[.109, .074], [.109, .101], [.1, .113], [.099, .212], [.083, .241], [.081, .28], [.079, 1.48],
    [.077, 1.53], [.065, 1.56], [.055, 1.59], [.052, 4.124]])
  make.detail(.038, () => {
    profile(iron, [[.054, 4.038], [.067, 4.046], [.067, 4.078], [.054, 4.086]])
    profile(iron, [[.111, .083], [.112, .094], [.11, .104], [.103, .111]])
    profile(rim, [[.081, .272], [.092, .28], [.092, .296], [.082, .305]])
    profile(iron, [[.079, 1.465], [.087, 1.473], [.087, 1.486], [.08, 1.49]])
    profile(rim, [[.078, 1.527], [.082, 1.532], [.082, 1.546], [.058, 1.569]])
    for (const x of [-.094, .094]) for (const z of [-.094, .094]) {
      make.drum(STEEL, x, .076, .086, z, .025, 0x543932, 12, 9, 60)
      make.drum(GALVANIZED, x, .086, .106, z, .019, 0x978773, 6, 35, 42)
      make.drum(STEEL, x, .106, .117, z, .011, 0x897262, 9, 76, 65)
    }
  })
  make.detail(.009, () => {
    make.box(PAINTED_STEEL, -.038, .038, .374, .553, .07, .085, iron, 8, 44)
    make.box(PAINTED_STEEL, -.036, .036, .377, .55, .083, .09, oxide, 18, 36)
    for (const y of [.39, .537]) make.ball(STEEL, 0, y, .091, .005, 0x988578)
  })
}
