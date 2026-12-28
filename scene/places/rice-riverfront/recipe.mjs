import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(-133.9259849649, 209.1095555882)
  path.lamp(-97.3231985165, 206.1314626627)
  path.lamp(-156.8497632342, 219.4298291296, true)
  path.lamp(-112.8606041706, 222.2976887756, true)
  path.fixture('bicycle_parking', -115.9, 201, -0.1513754437)
  path.fixture('drinking_water', -84.8, 197.6, 2.9291606331)
  path.fixture('bench', -109.1, 192.8, 2.9321494839)
  path.fixture('bench', -120, 190.5, 2.9321494839)
  path.fixture('bench', -104.9, 199.6, -0.2434794139)
  path.fixture('bench', -163.8, 189.5, 6.0993207212)
  path.fixture('bench', -143.2, 191.2, 2.9577280676)
  path.fixture('bench', -167.7, 190, 0.1834539132)
  path.fixture('bench', -125.6, 190.5, -3.1048444985)
  path.fixture('bench', -148.8, 192.1, 2.9577280676)
  path.fixture('bench', -109, 189.8, 2.9321494839)
  path.fixture('bench', -131.1, 190.6, -3.1048444985)
  path.fixture('bench', -105.5, 195.2, -1.7390030987)
  path.fixture('recycling', -108.2, 202.5, -0.1513754437)
  path.fixture('waste_basket', -106.2, 202.4, -0.1513754437)
  path.fixture('flagpole', -82.4, 192.8, 4.5149934205)
  path.fixture('flagpole', -83.8, 193.3, 1.3876855095)
  path.fixture('flagpole', -83.6907611108, 193.2649557613, 1.3876855095)
  path.fixture('flagpole', -87.7686317634, 194.0238206969, -1.7539071441)
  path.fixture('flagpole', -88.4, 194.3, 6.0747200888)
  path.fixture('flagpole', -89.020061594, 194.5814928878, 1.3876855095)
  path.fixture('flagpole', -95.5, 192, 1.3690339825)
  path.fixture('flagpole', -94.1243420813, 193.2595245166, 1.3690339825)
  path.fixture('flagpole', -94.733793846, 192.6637305594, 1.3690339825)
  path.wall(-39.9, 175, -77.9, 184.4)
  path.wall(-100.5, 187, -102.1, 179.8)
  path.wall(-102.1, 179.8, -110.3, 181.4)
}

const id = 'rice-riverfront'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 4.081,
}, { skin: [street, alongPath] })
