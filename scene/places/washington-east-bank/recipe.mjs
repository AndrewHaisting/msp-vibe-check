import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(2293.3, -1167.8)
  path.lamp(2272, -1181.1)
  path.lamp(2298, -1225.1)
  path.lamp(2253.2, -1192.5)
  path.lamp(2232.3, -1204.9)
  path.lamp(2213.9, -1215.6)
  path.lamp(2179.4, -1236.8)
  path.lamp(2136.5600038839, -1068.8555647954, true)
  path.lamp(2173.0804953488, -1046.1563642993, true)
  path.lamp(2229.7298999672, -1105.6385618115)
  path.lamp(2170.8065649964, -1145.2043980404)
  path.lamp(2182.2196625803, -1128.119001127, true)
  path.lamp(2218.743166612, -1106.1295241892, true)
  path.lamp(2249.3973643162, -1123.5686045492)
  path.lamp(2267.8944768087, -1154.4531772261)
  path.fixture('information', 2267.7, -1240, 5.2548205504)
  path.fixture('information', 2243.4, -1199.8, 5.237184752)
  path.fixture('information', 2170.1, -1244.3, 5.2531037272)
  path.fixture('bicycle_parking', 2261.7, -1148.4, -1.0311778944)
  path.fixture('bicycle_parking', 2295.1, -1151, 3.6836816014)
  path.fixture('bicycle_parking', 2281.2, -1158.6, 3.6836816014)
  path.fixture('bicycle_parking', 2166.2, -1080.1, 5.4738682613)
  path.fixture('bicycle_parking', 2181.3, -1103.5, 5.2845826244)
  path.fixture('bench', 2280.4, -1242.9, 0.5365518788)
  path.fixture('bench', 2246.9, -1187.9, 3.6857904734)
  path.fixture('bench', 2280.1, -1245.5, 0.5365518788)
  path.fixture('bench', 2244.8, -1187.4, 3.6857904734)
  path.fixture('bench', 2231, -1195.5, 3.6866571105)
  path.fixture('bench', 2266.4, -1254.2, 0.5404195003)
  path.fixture('bench', 2230, -1198.2, 3.6866571105)
  path.fixture('bench', 2263.4, -1253.2, 0.5404195003)
  path.fixture('bench', 2177.1, -1237.9, 0.5435712233)
  path.fixture('bench', 2173.6, -1232.1, 3.6851638769)
  path.fixture('bench', 2170.9, -1231.7, 3.6851638769)
  path.fixture('bench', 2160.6, -1238.6, 3.6765477274)
  path.fixture('bench', 2160.2, -1242, 3.6862434403)
  path.fixture('bench', 2251, -1193.4, 0.5441978198)
  path.fixture('bench', 2250.1, -1196.8, 2.0955920984)
  path.fixture('bench', 2236.6, -1204.2, 5.2660703026)
  path.fixture('bench', 2233.6, -1203.8, 0.5450644569)
  path.fixture('waste_basket', 2245.6, -1188.7, 3.6857904734)
  path.fixture('waste_basket', 2279, -1244, 0.5365518788)
  path.fixture('waste_basket', 2231.8, -1197.2, 3.6866571105)
  path.fixture('waste_basket', 2265.2, -1252.3, 0.5404195003)
  path.fixture('waste_basket', 2171.8, -1233.1, 3.6851638769)
  path.fixture('waste_basket', 2161.9, -1240.8, 3.6765477274)
  path.fixture('bus_stop', 2203.7, -1106.3, 0.5289497217)
  path.wall(2306.2, -1155.8, 2336, -1205.9)
  path.fence(2245.9, -1105.2, 2282.8, -1167)
  path.fence(2370.4, -1226.4, 2389.8, -1262.1)
}

const id = 'washington-east-bank'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 12.612,
}, { skin: [street, alongPath] })
