import { stone } from './spans.mjs'
import { definePlace } from '../define.mjs'
import { atStone, bays, lamps, railSection } from '../../geography/stone-track.js'
import { PAINTED_STEEL } from '../../library/mason.js'

function ironwork({ make, local }) {
  for (let i = 1; i < bays.length; i++) {
    const a = bays[i - 1], b = bays[i]
    const { center, h, count, base } = railSection(a, b)
    for (const side of [-1, 1]) {
      const ends = [a, b].map(atStone).map(row => local(row.point(side * (row.width - center), h)))
      const at = (j, y) => ends[0].map((v, k) => v + (ends[1][k] - v) * j / count + (k === 1 ? y : 0))
      const [dx, , dz] = ends[1].map((v, k) => v - ends[0][k])
      const yaw = Math.atan2(dx, dz)
      const length = Math.hypot(dx, dz)
      const edge = (j, u, y) => {
        const [x, h, z] = at(j, y)
        return [x + u * dz / length, h, z - u * dx / length]
      }
      const rolled = [[-.064, .006], [-.064, .019], [-.061, .025], [-.054, .028], [.054, .028], [.061, .025], [.064, .019], [.064, .006]]
      for (let k = 1; k < rolled.length; k++) {
        const a = rolled[k - 1], b = rolled[k]
        const points = [edge(0, ...a), edge(0, ...b), edge(count, ...b), edge(count, ...a)]
        make.face(PAINTED_STEEL, points.reverse(), k === 4 ? 0xa85a42 : 0xb4674d, i, k === 4 ? 76 : 93, 100)
      }
      make.beam(PAINTED_STEEL, at(0, -.066), at(count, -.066), .097, .149, 0x95432e, i, undefined, 31)
      make.beam(PAINTED_STEEL, at(0, .007), at(count, .007), .127, .006, 0x773825, i, undefined, 35)
      const posts = count + Number(i === bays.length - 1)
      for (let j = 0; j < posts; j++) {
        make.place('postCap', at(j, .033), .038, j, 1, { yaw })
        make.place('postShoe', at(j, base - h), .084, j, 1, { yaw: 0 })
      }
    }
  }
}

function standards({ make, light, local }) {
  for (const [i, s] of lamps.entries()) {
    const { point, width } = atStone(s)
    const side = i % 2 ? -1 : 1
    make.place('lampStandard', local(point((width - .719) * side)), 4.124, i, 1, { yaw: 0 })
    light.lamp(local(point((width - 1.761) * side, 3.76)), 0xffcd86, 7, 10, [0, -1, 0], -.2)
  }
}

export const site = definePlace({
  id: 'stone-arch', origin: [850, -284], floor: 1.2, closeArea: [-164, -290, 164, 290],
}, { skin: [stone, ironwork, standards] })
