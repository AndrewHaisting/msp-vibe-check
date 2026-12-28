import { definePlace } from '../define.mjs'
import { surveyBlocks } from '../../library/high-rise.mjs'
import { landmarks } from '../../geography/building-plans.mjs'
import { rectangle } from '../../library/tower.mjs'

function reserve(context) {
  const block = surveyBlocks(context)
  const [path, base] = landmarks.get('fed')
  block(...landmarks.get('fedGlass'))
  block(...landmarks.get('fedWall'))
  const wing = (...bounds) => rectangle(-80.17, 288.02, 0.24, 0.971, ...bounds)
  block(path, base, 16.9, 2, 0xab9d87)
  block(wing(-49, 14, -2, 55), 16.9, 26.4, 2, 0xb59f83, 1, true)
  block(wing(-18, 48, -60, -2), 16.9, 21, 1, 0xada28f, 1, true)
}

export const site = definePlace({ id: 'federal-reserve', origin: [-80.17, 288.02], floor: 9 }, { skin: reserve })
