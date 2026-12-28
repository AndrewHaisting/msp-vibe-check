import { definePlace } from '../define.mjs'
import { fordLock, fordStation } from '../../geography/locks.js'
import { sides } from '../../library/spans.js'
import { lantern, lime } from '../../library/lock.mjs'

function powerhouse({ make }) {
  const site = make.sections({ survey: fordLock })
  const { box, beam } = site
  const x = 2,
    t = -110,
    y = -7.82
  box(0x8c775c, x, -27.8, t, 29, 12.28, 52, 0.92, 0, 1.18)
  box(0xd8b37f, x, -14.94, t, 24, 14.68, 50, 0.88, 0, 0.31)
  box(0xe5d1ad, x, y, t, 25, 0.82, 51)
  box(0xb1a288, x, -20.63, t, 25.9, 1.24, 51.8)
  for (const side of sides) {
    for (let i = 0; i < 10; i++) {
      const z = t - 22.5 + 5 * i
      box(0x473d34, x + 12.06 * side, -14.5, z, 0.16, 8.68, 3.36)
      for (let k = 0; k < 3; k++)
        box(0xf3af5c, x + 12.17 * side, -17.42 + k * 2.79, z, 0.11, 2.42, 3.01, 0.065, 0.41 + (i % 3) * 0.28)
      box(0xe4cba3, x + 12.31 * side, -14.13, z - 2.24, 0.76, 11.35, 0.92)
      box(lime, x + 12.28 * side, -18.97, z, 1, 0.41, 3.57)
    }
    for (let j = -8; j <= 8; j += 4) {
      box(0x504640, x + j, -14.72, t + 25.18 * side, 2.56, 7.95, 0.41)
      for (let k = 0; k < 3; k++)
        box(0xfcbd78, x + j, -17.2 + k * 2.51, t + 25.44 * side, 2.27, 2.21, 0.14, 0.049, 0.69)
    }
    for (let i = -51; i <= 51; i++) {
      const v = i * 0.5,
        h = Math.min(13, 25.85 - Math.abs(v))
      beam(
        0xac4930,
        [x + side * 13, y + 0.37, t + v],
        [x + side * (13 - h), y + 0.37 + h * 0.371, t + v],
        0.523,
        0.27,
        0.89 + 0.065 * Math.cos(i * 4.7),
      )
    }
    for (let i = -25; i <= 25; i++) {
      const u = i * 0.5,
        h = 13 - Math.abs(u)
      beam(
        0x9a432f,
        [x + u, y + 0.37, t + side * 25.85],
        [x + u, y + 0.37 + h * 0.371, t + side * (25.85 - h)],
        0.53,
        0.31,
      )
    }
    for (const d of sides)
      beam(0x923120, [x + side * 13, y + 0.52, t + d * 25.82], [x, y + 5.36, t + d * 12.82], 0.34, 0.29)
  }
  box(0x9c3b28, x, y + 5.28, t, 0.42, 0.34, 26.1)
  for (let j = 0; j < 6; j++) box(0x292a27, x + 14.6, -28.95, t - 20 + j * 8, 0.41, 5.8, 6.6)
  box(lime, x + 17.1, -25.91, t, 6.03, 0.91, 52)
  for (let j = -24; j <= 24; j += 8) lantern(site, x + 18.7, -25.45, t + j, 1)
}

export const site = definePlace({
  id: 'ford-powerhouse', origin: fordStation(2, -110), heading: Math.atan2(fordLock[2], fordLock[3]), floor: -25.45,
}, { skin: powerhouse })
