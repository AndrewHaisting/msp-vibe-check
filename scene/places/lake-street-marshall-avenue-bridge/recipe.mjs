import { definePlace } from '../define.mjs'
import { roadway, arches, shoreGirders, sand, pale } from '../../library/gorge.mjs'
import { sides, signals } from '../../library/spans.js'

function lake({ make }) {
  const site = make.sections()
  const { box, water } = site
  const height = (t) => 8.38 - 0.023 * (Math.sqrt((t - 36) ** 2 + 48 ** 2) - 48)
  const axes = [-133.1, 36.2, 205.5]
  roadway(site, -188.4, 266.5, height, 23.76, { walk: 3.27, offset: 0.33, crib: 8.32, lamps: 22.17 })
  arches(site, axes, height, 11.87, {
    offset: 0.33,
    color: 0xbca688,
    spacing: 7.24,
    width: 4.11,
    depth: 2.62,
    splitPier: true,
    pier: 7.72,
    rises: [20.53, 20.53],
    counts: [12, 12],
  })
  for (const t of axes)
    for (const s of sides) {
      const x = 0.33 + s * 7.24,
        top = height(t) - 0.57
      box(sand, x, (top + water) / 2, t, 2.5, top - water, 1.82, 0.81)
      box(pale, x, top - 1.58, t, 3.16, 2.31, 2.05)
      if (s < 0) box(sand, 0.33, top - 0.87, t, 22.76, 1.62, 2, 0.74)
    }
  for (const d of sides)
    for (const s of sides) {
      const t = d < 0 ? axes[0] : axes[2]
      const x = 0.33 + s * 7.24
      box(0xa69781, x, water + 1.65, t - d * 2.4, 7.15, 7.87, 9.97, 0.78)
      box(0xc0af94, x, water + 5.55, t - d * 2.46, 7.54, 0.57, 10.27, 0.86)
      box(sand, x, water + 6.5, t - d * 1.72, 5.38, 1.98, 7.14, 0.82)
    }
  shoreGirders(site, height, 11.87, 0.33, -188.4, axes[0], 2)
  shoreGirders(site, height, 11.87, 0.33, axes[2], 266.5, 2)
  for (const t of [-48.45, 120.85]) signals(site, (v) => height(v) - 0.88, 23.35, t, 80.37, 0.33)
}

export const site = definePlace({
  id: 'lake-street-marshall-avenue-bridge', origin: [6105, -1964], heading: Math.atan2(-0.521, 0.854), floor: 8.38,
}, { skin: lake })
