import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1902.0660224554, -470.614926575, true)
  path.lamp(1892.2004011483, -456.7977627637, true)
  path.lamp(1874.3113897658, -490.3109230909, true)
  path.lamp(1864.2698147753, -476.6083274081, true)
  path.lamp(1886.2837527649, -544.2356583293, true)
  path.lamp(1905.9446593869, -580.0092024355, true)
  path.fixture('bollard', 1949.6, -639.9, 3.6882065266)
  path.fixture('bollard', 1948.6, -638.2, 0.5439697812)
  path.fixture('bicycle_parking', 2026.9, -587.2, 2.8921794297)
  path.fixture('bicycle_parking', 1987, -577.5, 0.5385676505)
  path.fixture('bicycle_parking', 2013.7, -571.7, 2.1310282937)
  path.fixture('bicycle_parking', 1951.6, -546.8, 2.1289787439)
  path.fixture('bench', 1959.8, -505.9, 1.0427218784)
  path.fixture('bench', 1961.3365346811, -503.4046452306, 1.0427218784)
  path.fixture('bench', 1962.7980045096, -499.6908705456, 1.3567356432)
  path.fixture('bench', 1993.0534622875, -620.3809168713, 0.546613873)
  path.fixture('bus_stop', 1875.8, -491.1, -2.5726094955)
  path.fence(2012.6, -615.9, 1954, -651.5)
}

const id = 'west-bank-plaza'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 7.804,
}, { skin: [street, alongPath] })
