import { first, last, edgeZ } from './parkway.js'
import { MathUtils } from 'three'
import plan from './plan.json' with { type: 'json' }

export const west = [
  [-1420, 319],
  [-1240, 361],
  [-1040, 349],
  [-918, 341],
  [-830, 318],
  [-763, 292],
  [-692, 258],
  [-614, 229],
  [-555, 196],
  [-482, 154],
  [-431, 145],
  ...plan.west,
  [315, 103],
  [380, 98],
  [428, 93],
  [466, 86],
  [512, 70],
  [568, 46],
  [620, 32],
  [656, 12],
  [690, -11],
  [745, -76],
  [882, -137],
  [1050, -187],
]

export function wall(x) {
  if (x >= first && x <= last) return edgeZ(x) - 0.25
  let i = 1
  while (i < west.length - 1 && west[i][0] < x) i++
  const [a, z] = west[i - 1],
    [b, v] = west[i]
  return MathUtils.lerp(z, v, (x - a) / (b - a))
}
