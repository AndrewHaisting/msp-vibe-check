import * as T from 'three'
import { definePlace } from '../define.mjs'
import { fixtures } from '../../library/fixtures.mjs'
import { inlandZ, slopeAt, walkY } from '../../geography/parkway.js'
import { castings } from './castings.mjs'

const V = (x, y, z) => new T.Vector3(x, y, z)

function sculptures(context) {
  const { turtle, frog, salamander, worm } = castings()
  const group = fixtures(context, {
    surface: 'seatBronze', shader: 'scene/library/bronze.js', texture: 'scene/assets/rusty_metal_02_diff.webp',
  })
  function seat(model, x, d, length, angle = 0, height = 1, trail = 0) {
    const origin = V(x, walkY(x) + .474, inlandZ(x) + d)
    const yaw = Math.PI - Math.atan(slopeAt(inlandZ, x)) + angle
    const tilt = Math.atan(slopeAt(walkY, x))
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(0, yaw, tilt, 'ZYX'))
    const scale = V(length, height * length, length)
    const variant = model.id + '-' + Math.floor(x / 5)
    for (const [i, shape] of model.shapes.entries()) {
      const range = model.ranges[i]
      const cast = range >= 56 ? 'directional' : false
      group.place(shape, { range, variant, cast }, origin, scale, rotation)
    }
    context.make.imprint(context.local(origin.toArray()), model.shapes[1], 'seatStone', {
      rotation: rotation.toArray(), scale: scale.toArray(), tip: model.tip?.toArray(), trail,
    })
  }
  const gaps = [91.85, 92.96, 93.99, 95.17, 96.17, 96.91, 97.97]
  gaps.forEach((x, i) => seat(frog, x, .232 + .021 * Math.sin(3.6 * i),
    .166 + .003 * i, Math.sin(i * 2.4) * .14))

  seat(turtle, 113.65, .252, .411, .061)
  seat(worm, 113.323, .268, .059)
  seat(turtle, 115.61, .323, .141, -.13, 1, -.057)
  seat(turtle, 116.4, .124, .155, .073, 1, .057)
  seat(turtle, 117.88, .337, .149, -.08, 1, -.023)
  seat(salamander, 129.5, .27, .232, .2, 1, .064)
  seat(frog, 147.85, .193, .128, -2.93, .61)
  seat(frog, 148.18, .38, .126, -1.65, .61)
  seat(frog, 148.52, .136, .133, .39, .61)
}

export const site = definePlace({
  id: 'bronze-water-creatures', origin: [116, 151], floor: walkY(116),
}, { skin: sculptures })
