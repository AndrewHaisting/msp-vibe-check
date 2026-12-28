import { definePlace } from '../define.mjs'
import { roadway, arches, pale, rail, slate } from '../../library/gorge.mjs'
import { sides, signals } from '../../library/spans.js'

function franklin({ make }) {
  const site = make.sections()
  const { beam, box, lamp } = site
  const height = (t) => 9.18 - 0.0307 * (Math.sqrt((t - 12) ** 2 + 27 ** 2) - 27) + 0.0043 * (t - 12)
  const axes = [-143, -110.52, -49, 83.56, 144.58, 179]
  roadway(site, -143, 179, height, 20.26, {
    ramp: side => side < 0 ? [15.5, 1.12] : undefined,
    walk: 4.4,
    bulb: 0xffdc9b,
    crib: 3.55,
    pair: false,
    lamps: 24,
    lanes: 2,
  })
  arches(site, axes, height, 10.09, {
    color: 0xb8b8ac,
    spacing: 6.45,
    width: 3.29,
    depth: 1.95,
    pier: 10.61,
    rises: [5.26, 17.87, 24.52, 17.25, 6.15],
    counts: [5, 8, 16, 8, 5],
  })
  for (const s of sides) {
    for (let t = -143; t < 178; t += 7) {
      const v = Math.min(t + 7, 179)
      beam(slate, [1.38 * s, height(t) - 2.35, t], [1.38 * s, height(v) - 2.35, v], 0.48, 0.46, 0.66)
      box(rail, s * 1.322, height(t) - 1.63, t, 0.12, 2.21, 0.155)
      if (s === 1) box(rail, 0, height(t) - 2.58, t, 3.62, 0.141, 0.12, 0.69)
    }
    for (const t of [-49, 83.56]) {
      box(pale, s * 10.49, height(t) + 1.25, t, 0.78, 2.12, 1.05)
      lamp(s * 10.49, height(t) + 2.33, t, 0xffbe6a, 0.64, 9)
    }
  }
  signals(site, (t) => height(t) - 0.74, 20.1, 17.28, 65.1)
}

export const site = definePlace({
  id: 'franklin-avenue-bridge', origin: [3788, -1444], heading: Math.atan2(0.151, 0.989), floor: 9.18,
}, { skin: franklin })
