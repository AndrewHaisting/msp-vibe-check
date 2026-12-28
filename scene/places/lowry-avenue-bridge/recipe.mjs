import { definePlace } from '../define.mjs'
import { deck, pier, signals, sides } from '../../library/spans.js'
import { landing, lowryWalk } from '../../library/landings.js'

const eastOnly = sign => sign > 0 ? [0, 0] : undefined

function lowry({ make }) {
  const site = make.sections()
  const { box, beam, lamp, water, shadow } = site
  const y = 12.87,
    w = 31.6,
    r = 68.58
  const blue = 0x2869ab
  deck(site, -162, 168, y, w, {
    count: 8, depth: 2.36, paint: 0x96a4ae, walk: 4.3, promenade: lowryWalk, ramp: eastOnly,
  })
  landing(site, false, y, w, 4.3)
  for (const side of sides) {
    const t = r * side
    box(0x998776, 0, water + 0.41, t, 35, 2.09, 6.3)
    for (const x of [-11.86, 11.86]) {
      for (const k of sides)
        beam(0xccbfb1, [x, water + 1.22, t], [x, y - 2.4, t + 7.7 * k], 5.54, 3.01, 0.92, 0, 0.67)
      box(0xb3a391, x, water + 1.59, t, 6.56, 1.14, 6.2)
      box(0xbab4a9, x, y - 2.9, t, 6.26, 1.13, 17.9, 0.83)
      lamp(x, y - 3.4, t, 0x7ab3ff, 0.47, 6)
    }
    pier(site, side * 134, y - 2.84, 28, 2.94)
  }
  const arch = (side, t) => {
    const f = 1 - (t / r) ** 2
    return [side * (12.5 - 9.6 * f), y + 0.57 + 32.6 * f, t]
  }
  for (const s of sides) {
    box(0x677885, s * 12.5, y - 0.58, 0, 2.15, 2.12, 2 * r)
    for (let i = 0; i < 52; i++) {
      const t = -r + (i * 2 * r) / 52
      const a = arch(s, t),
        b = arch(s, t + (2 * r) / 52)
      beam(blue, a, b, 1.48, 1.76, 1, 1.22)
      beam(0x559ae6, [a[0] + s * 0.7, a[1], a[2]], [b[0] + s * 0.7, b[1], b[2]], 0.13, 0.36, 0.86, 2.24)
    }
    for (let i = 1; i < 18; i++) {
      const t = r * (i / 9 - 1)
      for (const k of sides) beam(0x58616e, [s * 12.5, y + 0.15, t + k * 3.46], arch(s, t - k * 3.46), 0.097)
    }
    for (const t of [-r, r]) box(blue, s * 12.5, y + 0.44, t, 2.93, 1.61, 5.24)
  }
  for (const t of [-46, -24, 0, 24, 46]) beam(blue, arch(-1, t), arch(1, t), 1.45, 0.92, 1, 0.82)
  signals(site, y - 1.38, w, 0, r - 9)
  shadow(w, y)
}

export const site = definePlace({
  id: 'lowry-avenue-bridge', origin: [-3013.5, -808.7], heading: Math.atan2(-0.497, 0.868), floor: 12.87,
}, { skin: lowry })
