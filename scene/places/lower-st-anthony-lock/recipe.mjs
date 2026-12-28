import { definePlace } from '../define.mjs'
import { lowerLock } from '../../geography/locks.js'
import { sides } from '../../library/spans.js'
import { lock, fence, lime, cap, pipe, rail, steel } from '../../library/lock.mjs'

function lower({ make }) {
  const site = make.sections()
  const { box, beam, lamp } = site
  const pool = -15.93,
    tail = -21.03
  lock(site, -74, 62.4, pool, tail, { exposedWall: 0 })
  for (let i = 0; i < 5; i++) {
    const t = -33 + i * 20.95
    box(lime, 0, -15.02, t, 9.3, 16.17, 3.73, 0.95, 0, 1.25)
    box(0xad9c85, 6.3, -18.2, t, 10.38, 8.37, 4.13)
    box(cap, 0.2, -6.78, t, 9.88, 0.68, 4.1)
    box(steel, 0, -6.37, t, 8.04, 0.17, 3.04)
    for (const s of sides) {
      for (const d of sides) box(0x473c33, 4.68 * s, -8.75, t + d * 0.81, 0.12, 2.27, 0.39)
      box(0x6f6256, 4.78 * s, -12.08, t, 1.1, 0.27, 4.67)
      lamp(s * 4.99, -10.05, t, 0xffbd69, 0.38, 10)
    }
    if (i === 3) {
      box(lime, 15.9, -18.45, t, 31.9, 8.94, 3.74, 0.84, 0, 1.23)
      for (const side of sides) fence(site, 5, 31.4, -13.96, t + 1.45 * side)
    }
    if (i === 4) continue
    const mid = t + 10.475
    box(0x74392c, 4, -15.46, mid, 2.31, 3.39, 17.32)
    for (const y of [-14.06, -16.79]) box(0x622e21, 5.47, y, mid, 0.54, 0.37, 17.24)
    for (let j = 0; j < 8; j++)
      beam(
        0xac7651,
        [5.6, j % 2 ? -14.06 : -16.79, t + 1.9 + j * 2.14],
        [5.6, j % 2 ? -16.79 : -14.06, t + 4.04 + j * 2.14],
        0.24,
      )
  }
  box(steel, -2.52, -10.14, 8.9, 3.47, 0.91, 98)
  for (const u of [-4, -1]) {
    for (const y of [-9.12, -8.63]) box(pipe, u, y, 8.9, 0.103, 0.09, 98)
    for (let t = -40; t < 58; t += 2.2) box(pipe, u, -9.15, t, 0.08, 1.13, 0.09)
  }
  box(0x74725c, -2, -9.05, 18, 3.91, 1.32, 8)
  box(rail, -2, -8.22, 18, 3.74, 0.17, 8.4)
}

export const site = definePlace({
  id: 'lower-st-anthony-lock', origin: lowerLock.slice(0, 2), heading: Math.atan2(lowerLock[2], lowerLock[3]), floor: -13.83,
}, { skin: lower })
