import { definePlace } from '../define.mjs'
import { railroad } from '../../library/railroad.mjs'

function bnsfNorth({ make }) {
  railroad(make.sections(), true)
}

export const site = definePlace({
  id: 'bnsf-north-bridge', origin: [-2169, -342], heading: Math.atan2(-0.52, 0.854), floor: 9.18,
}, { skin: bnsfNorth })
