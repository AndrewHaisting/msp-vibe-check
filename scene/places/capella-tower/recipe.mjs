import { definePlace } from '../define.mjs'
import { surveyBlocks } from '../../library/high-rise.mjs'
import { landmarks } from '../../geography/building-plans.mjs'
import { tower } from '../../library/tower.mjs'
import { finishes } from '../../library/wall-finishes.js'

const { CAPELLA, METAL, LIT } = finishes

function capella(context) {
  const block = surveyBlocks(context)
  const [path, base] = landmarks.get('capella')
  const { place, body, trim, ring } = tower(block, 727.2, 913.6)
  block(path, base, 183.5, 41, 0x8e8781, 1)
  body(15.4, -10.5, 27.4, 25, base, 183.4, 41, 0x5d839a, CAPELLA)
  const arc = (r, a) => place(r * Math.sin(a), r * Math.cos(a))
  function shell(r, end, n) {
    return Array.from({ length: n + 1 }, (_, i) => arc(r, ((i / n) * 2 - 1) * end))
  }
  block(shell(22.7, 2.44, 36), base, 229.5, 52, 0x668fab, CAPELLA)
  block(shell(22.9, 2.44, 36), 229.5, 230.3, 1, 0x817d76, METAL, true)
  block(shell(17.72, 2.28, 30), 230, 246.1, 4, 0x6191b4, CAPELLA, true)
  block(shell(18, 2.28, 30), 246.1, 246.9, 1, 0x494747, METAL, true)
  for (const u of [-5.1, 5.1]) {
    trim(u, 1.3, 5.57, 18.1, 246.9, 247.95, 0xcac6ba)
    for (const v of [-4.8, 1.3, 7.4])
      block(ring(u, v, 2.24, 12), 247.95, 248.7, 1, 0x4e5253, METAL, true)
  }
  for (let k = 0; k <= 22; k++) {
    const a = (k / 11 - 1) * 2.21,
      u = 16.7 * Math.sin(a),
      v = 16.7 * Math.cos(a)
    trim(u, v, 0.39, 0.39, 246.9, 250.3, 0xbcc1bc)
    if (k % 3 === 0) trim(u, v, 0.14, 0.14, 250.1, 252.1, 0x8a847d)
  }
  const rim = shell(22.8, 2.21, 42).concat(shell(16.4, 2.21, 42).reverse())
  block(rim, 249.6, 250.35, 1, 0xcfecff, LIT, true)
  const inner = shell(20.8, 2.21, 42).concat(shell(17.2, 2.21, 42).reverse())
  block(inner, 249.15, 249.63, 1, 0xdcebff, LIT, true)
}

export const site = definePlace({ id: 'capella-tower', origin: [727.2, 913.6], floor: 13.75 }, { skin: capella })
