import { definePlace } from '../define.mjs'
import { surveyBlocks } from '../../library/high-rise.mjs'
import { landmarks } from '../../geography/building-plans.mjs'
import { tower } from '../../library/tower.mjs'
import { finishes } from '../../library/wall-finishes.js'

const { GRILLE } = finishes

function washington(context) {
  const block = surveyBlocks(context)
  const [path, base] = landmarks.get('washington')
  const { trim } = tower(block, 373, 438.5)
  block(path, base, 104.4, 22, 0x65879d, 3)
  block(path, 104.4, 107.1, 1, 0x696869, GRILLE, true)
  trim(2, 0, 39, 15, 107.1, 115.8, 0x727272)
  trim(2, 0, 34, 13, 115.8, 116.3, 0xb5b2ac)
}

export const site = definePlace({ id: 'washington-avenue-tower', origin: [373, 438.5], floor: 11.75 }, { skin: washington })
