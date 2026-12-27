import { floorHeight } from '../../river/ground.js'
import { onStrip } from '../../trails/lines.js'

const observation = id => `iNaturalist observation ${id}, https://www.inaturalist.org/observations/${id}`

export const sightings = [
  ['blackEyedSusan', 705.5, -496.3, 384777217],
  ['blackEyedSusan', 979.5, -570.6, 384706319],
  ['purpleConeflower', 850.3, -533.1, 384775727],
  ['purpleConeflower', 739.4, -514.8, 384717900],
  ['wildBergamot', 805, -488.7, 384280371],
  ['wildBergamot', 856.9, -536.9, 381374722],
  ['wildBergamot', 848.3, -529.5, 379967308],
]

export const crowds = ({ x, z }, room) => sightings.some(([, u, w]) => Math.hypot(x - u, z - w) < room)

export function plantSightings({ grow }) {
  for (const [kind, x, z, id] of sightings) {
    const spots = Array.from({ length: 60 }, (_, i) => [x + Math.cos(i * 2.4) * .34 * Math.sqrt(i), z + Math.sin(i * 2.4) * .34 * Math.sqrt(i)]).filter(([u, w]) => !onStrip(u, w)).slice(0, 26)
    spots.forEach(([u, w], i) => {
      const tone = (i * .618 + id % 7 / 7) % 1
      grow(kind, u, floorHeight(u, w), w, kind === 'blackEyedSusan' ? .5 + tone * .35 : .75 + tone * .4, { yaw: i * 2.4, tone, observed: i ? false : observation(id) })
    })
  }
}
