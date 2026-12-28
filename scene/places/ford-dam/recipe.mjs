import { definePlace } from '../define.mjs'
import { fordLock } from '../../geography/locks.js'
import { lock, lime } from '../../library/lock.mjs'

function ford({ make }) {
  const site = make.sections()
  const { box, lamp } = site
  const head = -22.03,
    tail = -30.53
  lock(site, 8, 111, head, tail, { twin: true })
  box(0x898170, 0, -25.78, 92, 22, 11.9, 18, 0.96, 0, 0.9)
  box(lime, 0, -17.34, 92, 5.2, 5.43, 5.36)
  lamp(0, -14.5, 92, 0xff4a2e)
  for (let j = 0; j < 62; j++) {
    const t = -85 + j * 2.77
    box(0x5f5140, 18, tail - 0.28, t, 2.41, 1.15, 1.79)
    box(0x90806c, 36, tail - 0.4, t, 2.25, 1.46, 2.86)
  }
}

export const site = definePlace({
  id: 'ford-dam', origin: fordLock.slice(0, 2), heading: Math.atan2(fordLock[2], fordLock[3]), floor: -19.93,
}, { skin: ford })
