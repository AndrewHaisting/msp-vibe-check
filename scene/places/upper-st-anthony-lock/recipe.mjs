import { definePlace } from '../define.mjs'
import { upperLock } from '../../geography/locks.js'
import { sides } from '../../library/spans.js'
import { lock, fence, lantern, lime, wet, cap } from '../../library/lock.mjs'

function upper({ make }) {
  const site = make.sections()
  const { box, beam, lamp } = site
  lock(site, 17, 102.5, 0, -15.93)
  box(lime, -108, -2.57, 90.3, 168.9, 8.08, 6.85, 0.9, 0, 1.04)
  box(cap, -108, 1.4, 90.3, 168.9, 0.29, 7.04)
  fence(site, -192, -38, 1.54, 87.42)
  for (let u = -175; u < -40; u += 30) lantern(site, u, 1.54, 91, 1)
  box(0xa39480, -108, -2.73, 114.7, 168, 8.72, 4.67, 0.85, 0, 0.91)
  for (const side of sides) {
    const t = side * 65.9
    box(0x978976, 8, -10.4, t, 74, 16.2, 3.3, 0.72, 0, 0.72)
    box(lime, 3, -2.41, t, 64, 0.49, 3.57)
    box(wet, -44, -5.7, t, 55, 7.28, 3.01)
    fence(site, -66, 34, -2.13, t)
    for (let x = -52; x <= 34; x += 21) lamp(x, -1.53, t, 0xffba61, 0.29, 4)
    beam(lime, [35, -3, t], [60, -13.5, t], 3.15, 2.21)
    box(wet, 58, -15.33, t, 36, 4.93, 3.19)
  }
  box(lime, -38, -8.61, 78, 131, 18.7, 21.5, 0.97, 0, 0.71)
  box(0x696754, -38, 0.86, 78, 131, 0.57, 21.6)
  for (let i = -97; i < 25; i += 7) box(cap, i, 1.12, 68.7, 5.8, 0.96, 2.68)
  box(0x938573, -9, -7.1, -96, 81, 16.64, 58.45, 0.88, 0, 0.94)
  box(0x626844, -10, 1.2, -96, 82, 0.51, 58)
  box(0x967254, -22, 5.76, -112, 27, 9.25, 19, 1, 0, 0.31)
  box(0x575552, -22, 10.51, -112, 28, 0.52, 19.8)
  for (let t = -119; t <= -104; t += 3.16) box(0x6c8491, -8.42, 6, t, 0.13, 5.7, 1.86, 1, 1.4)
  for (let i = 0; i < 43; i++) {
    box(wet, 44.5, -16.34, -63 + 3 * i, 3.11, 1.45, 1.58)
  }
}

export const site = definePlace({
  id: 'upper-st-anthony-lock', origin: upperLock.slice(0, 2), heading: Math.atan2(upperLock[2], upperLock[3]), floor: 2.1,
}, { skin: upper })
