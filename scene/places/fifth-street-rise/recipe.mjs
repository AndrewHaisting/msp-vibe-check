import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(925.7396045889, -1270.5071540693, true)
  path.lamp(960.959269328, -1290.3177298315, true)
  path.lamp(998.2009012129, -1310.9207660172, true)
  path.lamp(1014.0188438827, -1319.3619333138)
  path.lamp(1000.1514766028, -1352.6004561532)
  path.lamp(1071.8593680008, -1399.9980645264)
  path.lamp(1093.1979768065, -1371.4035459821)
  path.lamp(993.4154990291, -1342.5427416447, true)
  path.lamp(1002.8454333082, -1319.4827083967, true)
  path.lamp(964.8830304514, -1265.1190847483, true)
  path.lamp(986.1670165591, -1227.7614431526, true)
  path.lamp(931.2076205887, -1324.9065189559, true)
}

const id = 'fifth-street-rise'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 8,
}, { skin: [street, alongPath] })
