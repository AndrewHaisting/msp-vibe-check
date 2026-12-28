import { definePlace } from '../define.mjs'
import { deck, signals, sides } from '../../library/spans.js'
import { landing } from '../../library/landings.js'

const eastOnly = sign => sign > 0 ? [0, 0] : undefined

function camden({ make }) {
  const site = make.sections()
  const { box, beam, shadow } = site
  const y = 13.23,
    width = 21.34
  deck(site, -171, 227, y, width, { paint: 0x98afba, depth: 2.3, lamps: 36, lampInset: 0, ramp: eastOnly })
  landing(site, true, y, width, 2.2)
  for (const t of [-153, -94, -35, 39, 99, 160, 220]) {
    for (const x of [-6, 0, 6]) {
      box(0xaea08b, x, 6.29, t, 1.87, 9.6, 2.1)
      for (const s of sides) beam(0xb5a995, [x, 7.6, t], [x + 2 * s, 10, t], 1.82, 1.35, 0.71)
    }
    box(0x948b76, 0, 1.82, t, 16.8, 1.72, 3.4)
    box(0xc6bca1, 0, 9.83, t, 20.4, 1.32, 2.62, 0.64)
    box(0x7f7767, 0, 10.38, t, 20.8, 0.19, 2.78)
  }
  for (const x of sides) {
    box(0x66858c, x * 9.64, y - 1.02, 28, 0.27, 0.38, 398)
    for (let t = -170; t < 225; t += 3.46) box(0x92a8ad, x * 9.72, y - 1.59, t, 0.28, 2.21, 0.102, 0.6)
  }
  signals(site, y - 1.55, width, 2, 36)
  shadow(width, y)
}

export const site = definePlace({
  id: 'camden-bridge', origin: [-5185, -1358], heading: Math.atan2(-0.211, 0.978), floor: 13.23,
}, { skin: camden })
