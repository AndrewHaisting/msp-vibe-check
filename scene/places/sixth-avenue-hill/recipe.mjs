import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(879.4938416801, -879.4742828836, true)
  path.lamp(858.0459274016, -916.6522380762, true)
  path.lamp(825.3502626637, -979.3339966439, true)
  path.lamp(804.1951066539, -1016.7177106262, true)
  path.lamp(782.0708487324, -1055.6489554818, true)
  path.lamp(845.9338682121, -1067.0110149497, true)
  path.lamp(808.4706290091, -1045.9040088045, true)
  path.lamp(761.7020925723, -889.2086927759, true)
  path.lamp(799.3843171517, -909.9222137404, true)
  path.lamp(836.8479715937, -930.8910293664, true)
  path.lamp(864.6148904095, -946.5261446756, true)
  path.lamp(902.1193567468, -967.7403824892, true)
  path.lamp(786.8520814598, -1033.7500462055, true)
  path.fixture('bicycle_parking', 983.2, -939.7, -2.0950105003)
}

const id = 'sixth-avenue-hill'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 9,
}, { skin: [street, alongPath] })
