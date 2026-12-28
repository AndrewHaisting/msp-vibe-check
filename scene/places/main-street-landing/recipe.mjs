import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(426.2, -357.9)
  path.lamp(416.5, -375.5)
  path.lamp(372, -446.5)
  path.lamp(405.3, -393.8)
  path.lamp(347.5, -491.4)
  path.lamp(223.4149663345, -333.7775661269, true)
  path.lamp(306.927500663, -351.6691745655, true)
  path.lamp(344.5716403719, -370.1352104791, true)
  path.lamp(365.4533505665, -463.1033376826, true)
  path.lamp(229.6497665009, -307.6293476904)
  path.lamp(264.8553145911, -309.2202532619)
  path.lamp(297.537806752, -322.2601391215)
  path.lamp(329.4591469505, -337.7645606233)
  path.lamp(359.5015895596, -357.8229365207)
  path.lamp(388.4734716076, -377.8224596124)
  path.lamp(347.6415855004, -534.929930153, true)
  path.fixture('bicycle_parking', 403.4, -385.7, 2.4805494847)
  path.fixture('bench', 408.1, -379.3, 2.6393789673)
  path.fixture('bench', 405.2, -377.7, 2.4858970273)
  path.fixture('bench', 401.7, -376.9, 2.4858970273)
  path.fixture('bench', 265.5, -328, -1.7561442768)
  path.fixture('bench', 273.2, -329.9, 1.3854483768)
}

const id = 'main-street-landing'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 4.84,
}, { skin: [street, alongPath] })
