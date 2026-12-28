import { definePlace } from '../define.mjs'
import { surveyBlocks } from '../../library/high-rise.mjs'
import { landmarks } from '../../geography/building-plans.mjs'
import { tower } from '../../library/tower.mjs'
import { finishes } from '../../library/wall-finishes.js'

const { LIMESTONE, LIT } = finishes

function wells(context) {
  const block = surveyBlocks(context)
  const [path, base] = landmarks.get('wells')
  const { place, body, trim } = tower(block, 578, 1038.2)
  const gold = 0xe5b17f,
    cream = 0xf4dbb3,
    chalk = 0xe4dcce
  block(path, base, 111, 23, gold, LIMESTONE)
  body(0, -3.7, 33.8, 64.6, 111, 162, 12, gold, LIMESTONE)
  body(0, 0, 33.3, 47.4, 162, 214, 12, gold, LIMESTONE)
  body(0, 0, 27.1, 42.3, 214, 229, 3, cream, LIMESTONE)
  body(0, 0, 20.8, 38.2, 229, 238, 2, chalk, LIMESTONE)
  body(0, 0, 14.3, 35.8, 238, 244, 1, chalk, LIMESTONE)
  body(0, 0, 10.9, 33.5, 244, 251.5, 1, chalk, LIMESTONE)
  for (const end of [-1, 1]) {
    const bay = (w, z, d) => [
      place(-w, z * end),
      place(-w, (z + d * 0.57) * end),
      place(-w * 0.62, (z + d) * end),
      place(w * 0.62, (z + d) * end),
      place(w, (z + d * 0.57) * end),
      place(w, z * end),
    ]
    block(bay(5, 22.8, 5.3), 162, 216, 13, cream, LIMESTONE, true)
    block(bay(7.4, 17.7, 5.45), 215.8, 238.3, 5, chalk, LIMESTONE, true)
    block(bay(5.47, 14.3, 7.3), 238, 251.5, 3, chalk, LIMESTONE, true)
    const low = end < 0 ? 162 : 111
    block(
      bay(5.5, 34.8, 3),
      base + 8,
      low + 4,
      Math.round((low - base - 4) / 4.1),
      cream,
      LIMESTONE,
      true,
    )
    for (const side of [-1, 1]) {
      body(side * 12.15, end * 22.6, 2.6, 4.3, 162, 219.3, 13, gold, LIMESTONE)
      body(side * 8.4, end * 20.8, 1.95, 2.1, 218, 234, 4, chalk, LIMESTONE)
    }
    for (let j = -2; j <= 2; j++) {
      trim(j * 1.7, end * 20.9, 0.19, 0.19, 250.7, j === 0 ? 254.6 : 253.4, 0x9d9a90)
    }
    trim(3.5, end * 20.9, 0.92, 0.92, 252.8, 253.65, 0xff3312, LIT)
  }
}

export const site = definePlace({ id: 'wells-fargo-center', origin: [578, 1038.2], floor: 15.5 }, { skin: wells })
