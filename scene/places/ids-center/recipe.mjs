import { definePlace } from '../define.mjs'
import { surveyBlocks } from '../../library/high-rise.mjs'
import { landmarks } from '../../geography/building-plans.mjs'
import { tower } from '../../library/tower.mjs'
import { finishes } from '../../library/wall-finishes.js'

const { IDS, METAL, GRILLE, DOTS, LIT } = finishes

function ids(context) {
  const block = surveyBlocks(context)
  const [path, base] = landmarks.get('ids')
  const { trim } = tower(block, 601.24, 1185.15, 0.881, -0.473)
  block(path, base, 235.4, 52, 0x3f5666, IDS)
  block(path, 235.4, 238.2, 1, 0x414145, METAL, true)
  block(path, 238.2, 249.4, 1, 0x322e30, GRILLE, true)
  block(path, 249.4, 251.7, 1, 0x725d4c, DOTS, true)
  trim(4, 2, 14.7, 9.6, 251.7, 256.9, 0x4a4c4e)
  for (const side of [-1, 1]) {
    const u = side * 14.7,
      v = -side * 4.7
    const tip = side > 0 ? 292.8 : 290.6
    trim(u, v, 1.18, 1.18, 251.7, 261, 0x665d5a)
    trim(u, v, 0.57, 0.57, 261, tip, 0x776b64)
    for (let i = 0; i < 8; i++) {
      const y = 268 + i * 2.45
      trim(u + side * 0.65, v, 1.43, 0.43, y, y + 0.55, 0x453d3d)
      trim(u + side * 1.5, v, 0.42, 0.42, y - 0.52, y + 0.67, 0x95594a)
    }
    trim(u, v, 1.05, 1.05, tip - 0.26, tip + 0.63, side > 0 ? 0xfbffff : 0xff3720, LIT)
    for (let j = -2; j <= 2; j++) {
      const x = side * (24 + j * 3.4)
      trim(x, j * 2, 1.26, 1.73, 251.7, 254.6, 0x8a8a81)
      trim(x, j * 2, 0.32, 0.32, 254.6, 258.8 + 2.6 * Math.cos(j * 4.3), 0x616162)
    }
  }
}

export const site = definePlace({ id: 'ids-center', origin: [601.24, 1185.15], floor: 15.5 }, { skin: ids })
