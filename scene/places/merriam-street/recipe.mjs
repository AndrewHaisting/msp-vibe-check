import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(44.2982670539, -221.3933837543, true)
  path.lamp(87.3931783843, -221.2733435617, true)
  path.lamp(130.6959176663, -214.6223483252, true)
  path.lamp(193.9051261908, -307.2533969659, true)
  path.lamp(169.6558676371, -325.8779363889, true)
  path.lamp(174.74887405, -310.0308295053)
  path.lamp(139.798728003, -315.4023875446)
  path.fixture('bicycle_parking', 126.2316325736, -392.732862184, 2.9467855263)
  path.fixture('bicycle_parking', 107.3, -422.6, -0.1948071273)
  path.fixture('bicycle_parking', 106.3, -411.4, -0.1948071273)
  path.fixture('bus_stop', -40.5300285773, -353.5763904198, 0.1030816085)
  path.fixture('bus_stop', -33.3, -331.2, 0.217731739)
  path.fixture('flagpole', 144.3, -331.9, 0.0879269747)
  path.fixture('flagpole', 146.9, -331.3, 0.0879269747)
  path.fixture('flagpole', 149.3, -330.9, 0.0879269747)
}

const id = 'merriam-street'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 6.104,
}, { skin: [street, alongPath] })
