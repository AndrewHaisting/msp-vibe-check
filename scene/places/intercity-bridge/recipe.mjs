import { definePlace } from '../define.mjs'
import { roadway, arches, shoreGirders, sand, pale, rail } from '../../library/gorge.mjs'
import { sides } from '../../library/spans.js'
import { shaft } from '../../library/webs.js'

function intercity({ make }) {
  const site = make.sections()
  const { box, beam, lamp } = site
  const height = (t) => 6.76 + 0.00268 * t - 0.000056 * t * t
  const axes = [-200.73, -152.57, -52.91, 46.75, 146.41, 194.57]
  const x = 1.37
  roadway(site, -253.61, 209.46, height, 21.84, {
    walk: 3.25,
    offset: x,
    crib: 2.756,
    bulb: 0xffba6b,
    lamps: 14.161,
  })
  arches(site, axes, height, 10.78, {
    offset: x,
    color: 0xb9aa90,
    spacing: 4.88,
    width: 3.12,
    depth: 1.71,
    arcade: true,
    pier: 8.21,
    rises: [12.7, 22.42, 22.42, 22.42, 12.3],
    counts: [10, 18, 18, 18, 10],
  })
  shoreGirders(site, height, 10.81, x, -253.61, axes[0], 4)
  shoreGirders(site, height, 10.81, x, axes.at(-1), 209.46, 1)
  for (const t of axes.slice(1, -1)) {
    const y = height(t)
    for (const s of sides) {
      const u = x + s * 11.44
      box(pale, u, y - 0.165, t, 2.17, 0.93, 6.51)
      for (const c of [-2.81, 2.81]) {
        box(sand, u, y + 0.76, t + c, 0.84, 2.42, 0.769)
        box(pale, u, y + 1.95, t + c, 1.061, 0.35, 1.01)
      }
      lamp(u + s * 0.62, y - 0.52, t, 0xffd499, 0.447, 7)
    }
  }
  for (const d of sides) {
    const t = -3.08 + d * 39.23,
      u = -44 + d * 6.31,
      y = site.water
    const paint = d > 0 ? 0x15784c : 0xc92f1b
    site.loft(paint, [
      shaft(y - 0.96, u, t, 0.81, 0.81),
      shaft(y + 0.63, u - 0.105, t, 0.74, 0.74),
      shaft(y + 1.27, u - 0.19, t, d > 0 ? 0.67 : 0.29, d > 0 ? 0.67 : 0.29),
    ])
    box(0x411f17, u, y + 0.19, t, 0.89, 0.14, 0.89)
    box(0xe8dab9, u - 0.11, y + 0.71, t, 0.72, 0.16, 0.72)
  }
  for (const s of sides) {
    const u = x + s * 9.77
    for (const d of sides) beam(rail, [u, 5.93, -3.08 + d * 1.26], [u, 1.14, -3.08], 0.079)
    site.lamp(u, 1.14, -3.08, 0x3aff93, 0.376, 14)
  }
}

export const site = definePlace({
  id: 'intercity-bridge', origin: [9018, -230], heading: Math.atan2(-0.515, 0.857), floor: 6.76,
}, { skin: intercity })
