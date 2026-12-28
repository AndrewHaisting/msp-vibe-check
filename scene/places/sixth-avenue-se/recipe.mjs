import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(943.3210123182, -700.7552534214, true)
  path.lamp(963.9878767045, -729.6081158611, true)
  path.lamp(921.7349103061, -804.572066985, true)
  path.lamp(900.4785882749, -841.9424242785, true)
  path.lamp(981.7453860929, -685.4169284355)
  path.lamp(995.0129043607, -729.2970579726, true)
  path.lamp(929.2653384115, -837.8981461943, true)
  path.lamp(966.6707776033, -859.1074158392, true)
  path.lamp(899.7392488088, -810.5676135631, true)
  path.lamp(862.1865758333, -789.6201375243, true)
  path.lamp(824.6339028578, -768.6726614855, true)
  path.lamp(993.9588289877, -705.3612187947)
  path.fixture('bicycle_parking', 942, -755.4, 4.2023611545)
  path.fixture('bicycle_parking', 876.6, -793.6, -0.5126444063)
  path.fixture('bicycle_parking', 950.2284754658, -694.1045977256, 2.6374554583)
  path.fixture('bench', 905.1, -751.8, 5.7601669954)
}

const id = 'sixth-avenue-se'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 4,
}, { skin: [street, alongPath] })
