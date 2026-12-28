import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(2091.8, -511.9)
  path.lamp(2083.3, -488.6)
  path.lamp(2115.6, -499.6)
  path.lamp(2179.9792635626, -591.6170732201)
  path.lamp(2214.5471103329, -583.8030969767)
  path.lamp(2243.9477500325, -566.1852447094)
  path.lamp(2101.212182113, -616.1854144198)
  path.lamp(2132.7844126304, -562.0427410094, true)
  path.fixture('bicycle_parking', 2178.8, -606.4, 0.3392926145)
  path.fixture('bicycle_parking', 2194.2, -598.7, 0.2632094622)
  path.fixture('bicycle_parking', 2210.9, -590.7, 0.1759396255)
  path.fixture('bicycle_parking', 2230.0531274549, -582.5311311208, 0.3814280358)
  path.fixture('bicycle_parking', 2168.7, -562.1, -3.0432561495)
  path.fixture('bicycle_parking', 2160.2, -555.3, -2.6358986427)
  path.fixture('bicycle_parking', 2153.5, -555.7, 2.0647376957)
  path.fixture('bicycle_parking', 2145.7, -561.2, 5.2063303493)
  path.fixture('bicycle_parking', 2108.3, -588.3, 5.0038457749)
  path.fixture('bicycle_parking', 2108.9, -597.8, 2.1148389996)
  path.fixture('bicycle_parking', 2090.7, -611.8, 6.0382066441)
  path.fixture('bicycle_parking', 2083.7, -613.7, 6.0382066441)
  path.fixture('bicycle_parking', 2288.7, -574.7, 0.4348307546)
  path.fixture('bicycle_parking', 2279.8, -579.5, 3.6122331556)
  path.fixture('bicycle_parking', 2227.4, -525.9, 0.5531962092)
  path.fixture('bicycle_parking', 2217.8, -520.9, -1.0303768265)
  path.fixture('bicycle_parking', 2220.6, -493.9, 2.1112158271)
  path.fixture('bicycle_parking', 2220.1, -482, 2.1112158271)
  path.fixture('bicycle_parking', 2197.6, -491.9, -2.5875328661)
  path.fixture('bicycle_parking', 2210.2, -486.9, 2.1112158271)
  path.fixture('bicycle_parking', 2194.6, -505.1, 0.5540597875)
  path.fixture('bicycle_parking', 2241.5, -552.7, 0.5330341102)
  path.fixture('bicycle_parking', 2164.9, -617, 0.6000502134)
  path.fixture('bicycle_parking', 2150.8, -559.7, 5.2063303493)
  path.fixture('bus_stop', 2102.5522372878, -548.6068899917, 5.0215399725)
  path.fence(2246.5, -583.9, 2248.8, -582.5)
  path.fence(2248.8, -582.5, 2250.9, -581.3)
  path.fence(2166.2, -622.3, 2168.3, -621.2)
  path.fence(2168.3, -621.2, 2170.7, -620)
  path.fence(2084.1, -467.5, 2120.7, -578.2)
  path.fence(2130.4, -572.2, 2097, -461.4)
  path.fence(2078.3, -426.3, 2093.6, -475.8)
  path.fence(2160.1, -616.6, 2164.2, -614.1)
}

const id = 'west-bank-campus'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 7.157,
}, { skin: [street, alongPath] })
