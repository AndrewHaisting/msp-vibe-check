import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.pool(73.23, -31, 1.4)
  path.pool(85.93, -37.9, 0.95)
  path.lamp(171.6919437949, -215.5770855369, true)
  path.lamp(79.2948997287, -96.7236701756)
  path.lamp(91.8600720501, -128.7412163838, true)
  path.lamp(64.418182211, -152.0925218915, true)
  path.lamp(162.1798829264, -143.7507333592, true)
  path.lamp(166.5129001481, -186.4132839694, true)
  path.lamp(140.1323890675, -44.2865449429, true)
  path.lamp(99.0333197015, -27.7823085703, true)
  path.fixture('information', 185, -202.7, -2.8674252025)
  path.fixture('information', 189.6, -76.2, 2.5860989183)
  path.fixture('drinking_water', 192.6739467997, -202.7905301671, 1.4372672777)
  path.fixture('bus_stop', 84.2, -158.8, -1.4696929551)
  path.wall(63.1, -114.7, 70, -195.8)
  path.fence(283, -17.3, 260.5, -52.8)
  path.fence(260.5, -52.8, 240.4, -85.9)
}

const id = 'nicollet-island-park'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 3.152,
}, { skin: [street, alongPath] })
