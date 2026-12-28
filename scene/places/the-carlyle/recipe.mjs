import { definePlace } from '../define.mjs'
import { surveyBlocks } from '../../library/high-rise.mjs'
import { landmarks } from '../../geography/building-plans.mjs'
import { tower } from '../../library/tower.mjs'
import { finishes } from '../../library/wall-finishes.js'

const { CONDO, LIT } = finishes

function carlyle(context) {
  const block = surveyBlocks(context)
  const [path, base] = landmarks.get('carlyle')
  block(...landmarks.get('carlyleBase'))
  const { trim, body } = tower(block, 425, 222.8)
  const color = 0xdec8a8
  block(path, base, 125.5, 33, color, CONDO)
  body(0, 0, 20, 35.5, 125.5, 134.7, 3, color, CONDO)
  body(0, 0, 25.3, 15, 125.5, 135.1, 3, color, CONDO)
  body(0, 0.5, 18.7, 24.5, 134.7, 141.2, 2, 0xe2d2b4, CONDO)
  body(0.12, 0.33, 13.5, 16.3, 141.2, 145.6, 1, 0xe2d7c0, CONDO)
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      trim(side * 6.1, end * 7.1, 0.8, 0.8, 143.3, 154.25, 0xcdbda1)
      trim(side * 6.1, end * 7.1, 0.88, 0.88, 153.8, 154.4, 0xefa065, LIT)
      trim(side * 9.5, end * 16.6, 1.38, 2.16, 119, 136.5, color)
      trim(side * 9.1, end * 9.2, 1.8, 1.75, 128, 142.8, color)
    }
    for (const v of [-12.9, 13.4]) {
      trim(10.6 * side, v, 1.7, 7.4, 29, 123.6, 0x5b534c)
      for (let floor = 0; floor < 29; floor++) {
        const y = 29 + 3.32 * floor
        trim(11.77 * side, v, 2.6, 7.3, y, y + 0.45, 0xcfbda2)
      }
    }
    for (const v of [-16.6, -8.6, 8.9, 17.35]) trim(11.6 * side, v, 1.15, 1.33, 28.6, 126.5, color)
    for (const u of [-6.95, 6.95]) trim(u, 19.4 * side, 1.21, 1.6, 28.5, 127.8, color)
  }
}

export const site = definePlace({ id: 'the-carlyle', origin: [425, 222.8], floor: 11.25 }, { skin: carlyle })
