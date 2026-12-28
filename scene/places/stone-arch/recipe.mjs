import { definePlace } from '../define.mjs'
import { atStone, bays, lamps, railSection } from '../../river/stone-track.js'
import { PAINTED_STEEL } from '../../library/mason.js'

function ironwork({ make, local }) {
  for (let i = 1; i < bays.length; i++) {
    const a = bays[i - 1], b = bays[i]
    const { center, h, count } = railSection(a, b)
    for (const side of [-1, 1]) {
      const ends = [a, b].map(atStone).map(row => local(row.point(side * (row.width - center), h)))
      const at = (j, y) => ends[0].map((v, k) => v + (ends[1][k] - v) * j / count + (k === 1 ? y : 0))
      make.beam(PAINTED_STEEL, at(0, .017), at(count, .017), .126, .019, 0xa65b43, i, undefined, 78)
      make.beam(PAINTED_STEEL, at(0, -.066), at(count, -.066), .097, .149, 0x95432e, i, undefined, 31)
      make.beam(PAINTED_STEEL, at(0, .007), at(count, .007), .127, .006, 0x773825, i, undefined, 35)
      const posts = count + Number(i === bays.length - 1)
      for (let j = 0; j < posts; j++)
        make.place('postCap', at(j, .061), .038, j, 1, { yaw: 0 })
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
  id: 'stone-arch', origin: [850, -284], floor: 1.2, extent: [-164, -290, 328, 580],
}, { skin: [ironwork, standards] })
