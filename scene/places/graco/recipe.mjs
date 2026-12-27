import { random } from '../../library/plants.js'
import { SOIL } from '../../library/mason.js'

export const site = { id: 'graco', recipe: graco, origin: [-1137, 60], heading: 0, extent: [-36, -32, 72, 64], floor: 1 }

const maple = {
  credit: 'liren · 31 July 2022 · iNaturalist · CC BY',
  url: 'https://www.inaturalist.org/observations/130433730',
}
const susan = {
  credit: 'nolankerr · 13 July 2020 · iNaturalist · ±6 m',
  url: 'https://www.inaturalist.org/observations/53010624',
}

function floodplain({ make }) {
  make.plant('amur', [15, .48, 20], 5.2, 80, { width: 1.45, observation: maple })
  make.plant('silver', [-13, 1, -17], 10.3, 121, { width: 1.1 })
  make.plant('silver', [9, .9, -12], 8.8, 2, { width: 1.24 })
  make.place('broadleaf', [-19, .84, -10], 6.2, 26, 1.36)
  make.place('shrub', [15, .5, 19], 1.1, 99)
  const roll = random(182)
  for (let i = 0; i < 160; i++) {
    const x = 15 + (roll() - .5) * 8, z = 18 + roll() * 4
    make.place(i % 5 ? 'grass' : 'straw', [x, .51, z], .25 + .3 * roll(), i)
  }
}

function island({ make }) {
  const roll = random(67)
  const height = (x, z) => .693 - .018 * z + Math.max(0, x - 3) * .004
  function point(x, z, h) {
    return [x, height(x, z) + h, z]
  }
  for (let k = 0; k < 48; k++) {
    const a = k * Math.PI / 24, b = (k + 1) * Math.PI / 24
    const at = (angle, r, lift) => point(Math.cos(angle) * 8.3 * r, Math.sin(angle) * 2.42 * r - 1.9, lift)
    make.face(SOIL, [point(0, -1.9, .09), at(a, .8, .068), at(b, .8, .068)], 0x594331, 3, 10, 0, [0, 1, 0])
    make.face(SOIL, [at(a, .8, .068), at(a, 1, -.066), at(b, 1, -.066), at(b, .8, .068)], 0x5a4531, 3, 10, 0, [0, 1, 0])
  }
  for (let i = 0; i < 855; i++) {
    const t = roll() * Math.PI * 2, r = Math.sqrt(roll())
    const x = Math.cos(t) * r * 7.9, z = Math.sin(t) * r * 2.3 - 1.9
    const size = .24 + roll() * .42
    const kind = Math.sin(x * 1.9 + z) + roll() * 1.7
    make.place(kind < -.3 ? 'straw' : kind < .24 ? 'grass' : 'tuft', point(x, z, .07 * (1 - r ** 5)), size, i, .84 + .66 * roll())
  }
  for (let clump = 0; clump < 14; clump++) {
    const cx = (clump - 6.5) * .92, cz = -1.85 + .84 * Math.sin(2.06 * clump)
    for (let i = 0; i < 22; i++) {
      const x = cx + roll() - .5, z = cz + roll() * .74 - .37
      const oxeye = clump % 4 === 1
      make.plant(oxeye ? 'oxeye' : 'susan', point(x, z, .045),
        (oxeye ? .86 : .6) + roll() * .23, i + 100 * clump, { observation: clump === 7 ? susan : undefined })
    }
  }
}

export default function graco(group) {
  group('foliage', 'scene/places/graco/recipe.mjs', floodplain, island)
}
