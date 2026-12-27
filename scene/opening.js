import { MathUtils, Vector3 } from 'three'
import { climb, fieldOfView } from './ascent.js'
import { launch, travelGlobe } from './globe.js'

const { clamp } = MathUtils

export const opening = {
  climb, travelGlobe,
  position: launch,
  up: new Vector3(0, 1, 0),
  frame(aspect) {
    const pan = clamp((1.68 - aspect) / (1.68 - 1.08), 0, 1)
    const tall = clamp((0.79 - aspect) / 0.27, 0, 1)
    const bearing = 0.094 - pan * 0.036
    const pitch = 0.052 - tall * 0.028
    const direction = new Vector3(Math.sin(bearing), Math.tan(pitch), -Math.cos(bearing))
    return { target: direction.add(this.position), fov: fieldOfView(aspect) }
  },
}
