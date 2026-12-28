import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1155.3751746092, -1400.64725033, true)
  path.lamp(1188.0404152953, -1415.1776503133, true)
  path.lamp(1225.4895114981, -1436.3305817452, true)
  path.lamp(1262.9772547586, -1457.400908654, true)
  path.lamp(1300.442085435, -1478.4808471077, true)
  path.lamp(1305.2150345792, -1409.4008122798, true)
  path.lamp(1284.1175425231, -1446.8694101845, true)
  path.lamp(1262.6883692738, -1484.0236505986, true)
  path.lamp(1217.2951319965, -1302.7672258114, true)
  path.lamp(1196.8460383297, -1340.392780565, true)
  path.lamp(1175.6116936081, -1377.8457384686, true)
  path.lamp(1154.8329501329, -1415.5626871811, true)
  path.lamp(1133.9766410926, -1453.1660696515, true)
  path.lamp(1209.9158573078, -1270.7616315791, true)
  path.lamp(1279.7906680227, -1311.2767549404, true)
}

const id = 'fifth-street-greenway'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 9.417,
}, { skin: [street, alongPath] })
