import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1125.9259195916, -210.586571133)
  path.lamp(1254.8143079735, -319.1743855062)
  path.lamp(1116.6502345287, -178.586306516, true)
  path.lamp(1140.6308862474, -214.2784393067, true)
  path.lamp(1165.5893486858, -248.7114561408, true)
  path.lamp(1196.0486288596, -277.2347862533, true)
  path.lamp(1231.666494786, -300.0153073027, true)
  path.lamp(1112.1952613595, -219.410044169)
  path.lamp(1138.7905068008, -243.4912600562)
  path.lamp(1166.4423442872, -266.6154640993)
  path.fixture('waste_basket', 1265.1026856073, -307.1143034655, -1.9874985875)
  path.fixture('waste_basket', 1138, -196.9, -2.018738421)
  path.wall(1148.5, -251.6, 1113.2, -218.9)
  path.wall(1113.2, -218.9, 1100.2, -208.4)
  path.fence(1217.7, -263.8, 1208.1, -268.9)
  path.fence(1208.1, -268.9, 1213.8, -279.7)
  path.fence(1213.8, -279.7, 1223.4, -274.6)
  path.fence(1223.4, -274.6, 1217.7, -263.8)
  path.fence(1222.1, -343.6, 1218.1, -332.7)
  path.fence(1218.1, -332.7, 1236.3, -320.3)
  path.fence(1223.8, -309.7, 1211.6, -302.5)
  path.fence(1211.6, -302.5, 1201.4, -296.2)
  path.fence(1201.4, -296.2, 1191.7, -289.2)
  path.fence(1191.7, -289.2, 1177.9, -277.7)
  path.fence(1177.9, -277.7, 1162.4, -262.2)
  path.fence(1162.4, -262.2, 1153.7, -252.4)
  path.fence(1153.7, -252.4, 1146.3, -242.5)
  path.fence(1179.6, -284.3, 1195.6, -296.8)
}

const id = 'gold-medal-trail'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 4.215,
}, { skin: [street, alongPath] })
