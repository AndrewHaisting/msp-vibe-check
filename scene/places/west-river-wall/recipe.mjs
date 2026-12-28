import { Color } from 'three'
import { first } from '../../geography/parkway.js'
import { riceEdge } from '../../geography/rice.js'
import { west } from '../../geography/west-bank.js'
import { fixtures } from '../../library/fixtures.mjs'
import { seedRandom } from '../../library/random.js'
import { definePlace } from '../define.mjs'

const [start, , cap] = riceEdge.at(-1)
const stones = west.filter(([x]) => x >= start && x <= first)

function coping({ make }) {
  const drop = cap + 1
  const run = drop / 1.07
  const rows = stones.map(([x, z]) => [
    [x, -1, z - .96 - run],
    [x, cap, z - .96],
    [x, cap, z + .58],
    [x, -1, z + .58 + run],
  ])
  for (let i = 0; i < 3; i++)
    make.deck(rows.map(row => row.slice(i, i + 2)), { solid: true, clip: [start, 50, first, 238] })
}

function riverwalk(context) {
  const { box } = fixtures(context, { shader: 'scene/library/promenade.js', reflect: 'scaled' })
  const masonry = { shader: 'scene/library/building.js', texture: 'Concrete' }
  const mortar = { ...masonry, surface: 'mortarBand', distant: [118, 110, 95, 0] }
  const stone = { ...masonry, surface: 'stoneTrim' }
  const glass = { surface: 'wallLantern', distant: [186, 173, 135, 32] }
  const random = seedRandom(802)
  const rail = 'wallPost'
  for (let j = 1; j < stones.length; j++) {
    const [x, z] = stones[j - 1],
      [u, v] = stones[j]
    const width = Math.hypot(v - z, u - x)
    if (width < 0.5) continue
    const angle = Math.atan2(z - v, u - x),
      dx = Math.sin(angle),
      dz = Math.cos(angle)
    function part(mat, t, depth, y, w, h, d, tint) {
      box(mat, x + t * (u - x) + dx * depth, y, z + t * (v - z) + dz * depth, w, h, d, tint, angle)
    }
    part(mortar, 0.5, -0.12, 1.46, width + 0.1, 3.34, 0.71, 0x766e5f)
    part(stone, 0.5, -0.27, 3.15, width + 0.16, 0.19, 0.93, 0xbcb5a6)
    part(stone, 0.5, -0.34, 0.24, width + 0.18, 0.69, 0.64, 0x4c4a41)
    for (let level = 0; level < 4; level++) {
      const n = Math.max(1, Math.floor(width / (1.56 + 0.23 * (level % 2))))
      for (let i = 0; i < n; i++) {
        const tint = new Color(0xa79c88).multiplyScalar(0.65 + random() * 0.37)
        part(
          stone,
          (i + 0.5) / n,
          -0.42,
          0.89 + level * 0.614,
          width / n - 0.023,
          0.6,
          0.396 + 0.064 * random(),
          tint,
        )
      }
    }
    for (const y of [3.45, 4.21]) part(rail, 0.5, 0.11, y, width + 0.08, 0.08, 0.068)
    for (let i = 0; i < width; i += 1.72) part(rail, i / width, 0.11, 3.74, 0.073, 1.04, 0.073)
    for (let i = 11; i < width; i += 25) {
      part(rail, i / width, 2.43, 5.39, 0.15, 4.91, 0.15)
      part(glass, i / width, 2.43, 7.99, 0.45, 0.63, 0.45)
      part(rail, i / width, 2.43, 8.36, 0.68, 0.15, 0.68)
    }
  }
}

export const site = definePlace({
  id: 'west-river-wall', origin: [-125.7, 172.2], floor: cap,
}, { skin: [riverwalk, coping] })
