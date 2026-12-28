import { definePlace } from '../define.mjs'
import { railroad } from '../../library/railroad.mjs'

function camdenPlace({ make }) {
  railroad(make.sections(), false)
}

export const site = definePlace({
  id: 'camden-place-railroad-bridge', origin: [-4850, -1273], heading: Math.atan2(-0.522, 0.853), floor: 9.69,
}, { skin: camdenPlace })
