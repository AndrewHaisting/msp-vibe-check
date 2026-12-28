import { surveyBlocks } from '../../library/high-rise.mjs'
import { landmarks } from '../../geography/building-plans.mjs'
import { rectangle } from '../../library/tower.mjs'

export function roofShadow(context) {
  const [path, base] = landmarks.get('post')
  const block = surveyBlocks(context, true)
  const limestone = 0xc8ac82
  const wing = (...bounds) => rectangle(238.23, 208.68, 0.888, -0.46, ...bounds)
  block(path, base, 30.6, 4, limestone, 1)
  block(wing(-64, 72, -1, 39), 30.6, 35.8, 1, 0xbe9f73, 1, true)
  block(wing(-65, -50, -50, -24), 30.6, 35.5, 1, limestone, 1, true)
  for (const x of [-42, 52]) block(wing(x - 8, x + 8, 12, 26), 35.8, 41, 1, 0x97826a, 1, true)
}
