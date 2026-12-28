import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(814.3765502583, 66.3996175834, true)
  path.fixture('stop', 840.3266873708, 103.6533747416, -0.463647609)
  path.fixture('stop', 818.3266873708, 115.0533747416, -0.463647609)
  path.fixture('bicycle_parking', 765.8109222301, 159.0396871812, 4.1893213176)
  path.wall(831.1, 89.6, 854.6, 77.4)
  path.wall(765.6, 28.3, 768.8, 30.4)
  path.wall(768.8, 30.4, 770.7, 32.9)
  path.wall(770.7, 32.9, 771.2, 33.8)
  path.wall(771.2, 33.8, 764.1, 37.7)
  path.wall(764.1, 37.7, 763.3, 36.9)
  path.wall(763.3, 36.9, 761.1, 34.8)
  path.wall(706.7, 120.9, 718.6, 144.3)
  path.wall(870.6, 46, 867.5, 47.5)
  path.wall(881.1, 60.3, 882.7, 63.3)
  path.wall(882.7, 63.3, 865.8, 72.3)
  path.wall(865.8, 72.3, 855.9, 53.5)
  path.wall(821.3, 59.6, 824.4, 65.1)
  path.wall(824.4, 65.1, 827, 70.3)
  path.wall(827, 70.3, 821.9, 73)
  path.wall(821.9, 73, 831.1, 89.6)
  path.fence(774.1, 28.3, 775, 30.6)
  path.fence(775, 30.6, 783.1, 45.4)
  path.fence(905.2, 104.7, 912.7, 100.1)
  path.fence(912.7, 100.1, 919.1, 96.5)
}

const id = 'portland-avenue'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 3.947,
}, { skin: [street, alongPath] })
