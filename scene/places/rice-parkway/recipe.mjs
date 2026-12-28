import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(-558.1366820099, 225.8297679213)
  path.lamp(-522.7961869227, 226.3438394287)
  path.lamp(-486.4249097289, 228.7056390078)
  path.lamp(-452.9755752809, 214.7216769494)
  path.lamp(-428.7217658957, 188.3522540864)
  path.lamp(-395.2278785243, 179.0381708913)
  path.lamp(-345.2427266719, 168.5010387468)
  path.lamp(-464.3298764318, 256.094743626, true)
  path.lamp(-532.5790220565, 235.4777249379, true)
  path.lamp(-489.4085419709, 239.7883325548, true)
  path.lamp(-440.1024985828, 228.2375040668, true)
  path.lamp(-402.4111548704, 205.434800166, true)
  path.lamp(-365.8217197426, 187.1678442054, true)
  path.fixture('information', -461.2, 213.6, -0.6747409422)
  path.fixture('drinking_water', -493, 201.6, 3.7400115471)
}

const id = 'rice-parkway'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 6.838,
}, { skin: [street, alongPath] })
