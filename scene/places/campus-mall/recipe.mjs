import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.fixture('information', 2194.2, -1284.3, 5.2531037272)
  path.fixture('bicycle_parking', 2079, -1381.9, 0.5461665634)
  path.fixture('bicycle_parking', 1975.3, -1312.2, 3.1284355181)
  path.fixture('bicycle_parking', 1982.7, -1317.3, 5.6741532994)
  path.fixture('bicycle_parking', 1998.6, -1326.7, 5.6741532994)
  path.fixture('bench', 2207, -1287.8, 0.546299125)
  path.fixture('bench', 2206.4, -1290.4, 0.546299125)
  path.fixture('bench', 2187.3, -1288.3, 5.2611021294)
  path.fixture('bench', 2192.9, -1297.9, 0.5441578006)
  path.fixture('bench', 2187.3, -1291.5, 3.6857504542)
  path.fixture('bench', 2190.3, -1297.4, 0.5441578006)
  path.fixture('bench', 2152.1, -1286.9, 2.1140189031)
  path.fixture('bench', 2147.4, -1279.3, 2.1140189031)
  path.fixture('bench', 2152.5, -1289.8, 2.1140189031)
  path.fixture('bench', 2145.4, -1278.1, 2.1140189031)
  path.fixture('waste_basket', 2205.5, -1288.8, 0.546299125)
  path.fixture('waste_basket', 2191.9, -1296.5, 0.5441578006)
  path.fixture('waste_basket', 2117.5, -1393.5, 0.5351336293)
  path.wall(2068.9, -1281.8, 2083.6, -1273)
}

const id = 'campus-mall'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 13,
}, { skin: [street, alongPath] })
