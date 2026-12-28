import { reserveWharf } from './rice.js'
import { stripIndex } from './lines.js'
import { first } from './parkway.js'
import { terrainHeight } from './heights.mjs'
import { pavedGround } from './paving.js'
import { bed, canopy, shore } from '../river/shore.js'
import { seedRandom } from '../library/random.js'
import plan from '../plan.json' with { type: 'json' }
import fitted from './grove.json' with { type: 'json' }

function plant(add) {
  let index = 0
  function tree([x, y, z], height, tier) {
    add(x, y, z, height, tier, index++)
  }
  const fitted = (x) => (x >= -131 && x < 38) || (x >= 87 && x < 111)
  const random = seedRandom(4429)
  const between = (min, max) => min + (max - min) * random()
  for (const [tier, gap, low, high] of [
    [0, 6.5, 3.9, 9],
    [1, 3.62, 1.14, 4.16],
    [2, 1.48, 0.43, 1.73],
    [2, 2.12, 1.93, 3.42],
  ]) {
    for (let x = -345; x < 236; x += gap * between(0.66, 1.4) * (Math.abs(x) > 148 ? 1.37 : 1)) {
      if (x > 34 && x < 84) continue
      const d = between(low, high)
      const base = bed(x, d) - 0.26
      const ceiling = canopy(x) - base
      const height =
        tier === 0
          ? Math.max(5, ceiling + between(-1.7, 1.2))
          : tier === 1
            ? Math.max(3.5, ceiling * between(0.48, 0.86))
            : between(1.28, 4.96)
      if (tier === 2 || !fitted(x)) tree([x, base, shore(x) - d], height, tier)
    }
  }
  for (let x = -324; x < 225; x += between(5.7, 11.5)) {
    if ((x > 29 && x < 85) || (x > -101 && x < -29)) continue
    const d = between(13, 21)
    const y = bed(x, d)
    if (!fitted(x)) tree([x, y - 0.25, shore(x) - d], Math.max(4, canopy(x) - y + between(-6.3, -0.6)), 1)
  }
  const wharf = stripIndex()
  reserveWharf(wharf.markStrip)
  for (let j = 1; j < plan.west.length; j++) {
    const [a, b] = plan.west[j - 1],
      [u, v] = plan.west[j]
    const span = Math.hypot(u - a, v - b)
    for (let d = 0; d < span; d += between(5.1, 8.7)) {
      const x = a + ((u - a) * d) / span
      if (x >= first || x < -227 && x > -373) continue
      const z = b + ((v - b) * d) / span + (x > -227 && x < -172 ? 8.211 : x < -373 ? 10.142 : 5)
      if (!pavedGround(x, z, .53) && !wharf.onStrip(x, z, .53)) tree([x, terrainHeight(x, z) - .227, z], between(7.9, 16.7), 0)
    }
  }
}

function reach(x, z) {
  if (z > 100) return 'rice-parkway-trees'
  if (x < -134) return 'nicollet-railroad-bank'
  if (x > 85) return 'nicollet-pavilion-bank'
  return 'nicollet-sign-bank'
}

export function islandGroves({ landscape }, id) {
  plant((x, y, z, h, tier, index) => {
    if (reach(x, z) === id) landscape.stand(x, y, z, h, tier, index)
  })
  for (const [index, [form, origin, data]] of fitted.entries()) {
    if (reach(origin[0] / 100, origin[2] / 100) === id) landscape.branches(form, origin, data, index)
  }
}
