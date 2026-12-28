import { definePlace } from '../define.mjs'
import { deck, signals, sides } from '../../library/spans.js'

function broadway({ make }) {
  const site = make.sections()
  const { box, shadow, water } = site
  const w = 25,
    y = 10.75
  const spans = [-155, -95, -32, 32, 94, 148]
  const a = spans[0],
    b = spans.at(-1)
  deck(site, a, b, y, w, {
    count: 7,
    depth: 2.19,
    paint: 0x648481,
    lamps: 34,
    bulb: 0xffa554,
  })
  for (const t of spans) {
    for (const side of sides) {
      const u = (side * w) / 4
      const high = y - 2.7
      box(0xb4a58d, u, (high + water) / 2, t, 4.57, high - water + 1.28, 2.87, 0.66, 0, 0.5)
      box(0x897c69, u, water + 0.28, t, 6.33, 1.98, 4)
      box(0xc2b6a3, u, high - 0.33, t, 7.34, 0.76, 3.22, 0.6)
    }
    box(0x938374, 0, y - 3.3, t, w - 2, 1.24, 3.39)
  }
  signals(site, y - 1.7, w, 0, spans[3] - 2)
  shadow(w, y)
}

export const site = definePlace({
  id: 'broadway-bridge', origin: [-1694, 45], heading: Math.atan2(-0.59, 0.807), floor: 10.75,
}, { skin: broadway })
