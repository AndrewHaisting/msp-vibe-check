import { streetHeight } from '../scene/places/tyler/ground.js'
import { heading } from '../scene/places/tyler/frame.js'
import { localGrid } from './scenarios.mjs'
import { focal } from './block.mjs'

const { x, y, z } = focal
const lens = Math.PI
const avenue = 10.7
const grade = streetHeight(x, avenue)
const air = (height, pitch) => [grade + height, avenue, lens - .11, pitch]
const wire = y - 1.65 + 3.905 - (.272 + .016 * Math.sin(x)) * 4 * .375 * .625
const stops = [
  ['Livefront 25 cm', [19.3, .4334, 0, 0], 0, true],
  ['Livefront 50 cm', [19.3, .6834, 0, 0], 24, true],
  ['walk back', [grade + 1.65, avenue, 0, .38], 90],
  ['street', [grade + 1.65, avenue, lens - 1.06, .052], 65, true],
  ['approach', [y, 18.44, lens, .24], 74],
  ['socket 25 cm', [wire - .116 - .235, 19.3 - .14, lens, Math.atan2(.235, .14)], 44, true],
  ['display 50 cm', [y, z - .5, lens, 0], 51, true],
  ['display 25 cm', [y, z - .25, lens, 0], 24, true],
  ['reverse', [grade + 1.65, avenue, lens + .89, .056], 90, true],
  ['40 m', air(40, -1.24), 108, true],
  ['150 m', air(150, -1.41), 112, true],
  ['400 m', air(400, -1.48), 144, true],
]

export function blockRoute(fast = false) {
  const poses = []
  const [east, south] = localGrid(x, avenue)
  let start = stops[0][1]
  function add(name, [height, offset, turn, pitch], night, sample = false) {
    const [u, v] = offset === avenue ? [east, south] : localGrid(x, offset)
    poses.push({ name: (night ? 'night ' : 'day ') + name, x: u, y: height, z: v, yaw: turn - heading, pitch, night,
      sample, districts: { tyler: true } })
  }
  for (const night of [false, true]) for (let k = 0; k < stops.length; k++) {
    const i = night ? stops.length - 1 - k : k
    const [name, end, frames, key] = stops[i]
    const count = Math.ceil((!k ? 0 : night ? stops[i + 1][2] : frames) / (fast ? 4 : 1))
    for (let j = 1; j <= count; j++) {
      const t = j / count, f = t * t * (3 - 2 * t)
      add('to ' + name, start.map((a, u) => a + (end[u] - a) * f), night)
    }
    if (key) {
      const steps = fast ? 10 : 36
      for (let j = 0; j < steps; j++) {
        const [height, offset, turn, pitch] = end
        const angle = j ? .062 * Math.sin(j * 2 * Math.PI / steps) : 0
        add(name, [height, offset, turn + angle, pitch], night, j === 0)
      }
    }
    start = end
  }
  return poses
}

export function adjacentRoute(fast = false) {
  const stations = [
    ['street', [-46.6, 10.7, grade + 1.65, .54, .04], 0, true],
    ['40 m', [-46.6, 10.7, grade + 40, .82, -.51], 68, true],
    ['150 m', [34, -45, 164, .85, -.88], 126, true],
    ['400 m', [152, -160, 414, .08, -1.536], 240, true],
    ['turn', [152, -160, 414, Math.PI, -1.51], 84],
    ['cross', [274, -224, 164, Math.PI + .36, -1.04], 240],
    ['approach', [337.4, -285.3, grade + 40, Math.PI + .76, -.48], 126],
    ['far street', [337.4, -285.3, grade + 1.65, Math.PI, .07], 68, true],
  ]
  const poses = []
  const all = { tyler: true, 'sample-1': true, 'sample-2': true, 'sample-3': true }
  function add(name, [u, v, y, angle, pitch], night, sample = false) {
    const [x, z] = localGrid(u, v)
    const districts = name === '400 m' ? all : name === 'street' ? { tyler: true }
      : name === 'far street' ? { 'sample-3': true } : undefined
    poses.push({ name: (night ? 'night ' : 'day ') + name, x, y, z, yaw: angle - heading, pitch, night, districts, sample })
  }
  let start = stations[0][1]
  for (const night of [false, true]) for (let k = 0; k < stations.length; k++) {
    const i = night ? stations.length - k - 1 : k
    const [name, end, frames, inspect] = stations[i]
    const count = Math.ceil((!k ? 0 : night ? stations[i + 1][2] : frames) / (fast ? 4 : 1))
    for (let j = 1; j <= count; j++) {
      const t = j / count, f = t * t * (3 - 2 * t)
      add('to ' + name, start.map((a, index) => a + (end[index] - a) * f), night)
    }
    if (inspect) {
      const hold = fast ? 10 : 36
      for (let j = 0; j < hold; j++) add(name, end, night, j === 0)
    }
    start = end
  }
  return poses
}
