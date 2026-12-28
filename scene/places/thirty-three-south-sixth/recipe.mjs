import { definePlace } from '../define.mjs'
import { surveyBlocks } from '../../library/high-rise.mjs'
import { landmarks } from '../../geography/building-plans.mjs'
import { tower } from '../../library/tower.mjs'
import { finishes } from '../../library/wall-finishes.js'

const { SLAB, METAL } = finishes

function sixth(context) {
  const block = surveyBlocks(context)
  const [path, base] = landmarks.get('sixth')
  const { trim } = tower(block, 375.78, 1094.83)
  block(path, base, 210.4, 50, 0xc49e91, SLAB)
  block(path, 210.4, 213.4, 1, 0xbb988c, METAL, true)
  trim(-1, 0, 33, 21.5, 213.4, 214.9, 0x715f5c)
  trim(-1, 0, 24.3, 13.7, 214.9, 219.5, 0x806c68)
  for (let i = -2; i <= 2; i++) {
    trim(4.3 * i, 0, 3.75, 3.5, 219.5, 220.6, 0x504d4b)
    trim(4.3 * i, 4.6, 0.29, 0.29, 219.5, 222.7 + 2.7 * Math.sin(i * 4), 0x655b52)
  }
}

export const site = definePlace({ id: 'thirty-three-south-sixth', origin: [375.78, 1094.83], floor: 15.5 }, { skin: sixth })
