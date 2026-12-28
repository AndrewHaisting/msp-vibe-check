import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1659.2, -594.8)
  path.lamp(1770.8470339973, -553.1851812476)
  path.lamp(1800.4000038123, -532.0927311189)
  path.lamp(1800.7728407309, -554.554283442, true)
  path.lamp(1767.6373933707, -580.5904850969, true)
  path.lamp(1758.907237591, -619.6425373815, true)
  path.lamp(1781.0894092489, -656.4793567412, true)
  path.lamp(1755.159291909, -552.8741498923, true)
  path.lamp(1788.212180444, -524.8987212878, true)
  path.lamp(1807.6175941696, -433.7650877799, true)
  path.lamp(1817.1321947337, -504.7725768462, true)
  path.fixture('bench', 1820, -556, 0.3879800795)
  path.fixture('bench', 1844.7, -559.8, 0.0782711405)
}

const id = 'riverside-avenue'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 10.417,
}, { skin: [street, alongPath] })
