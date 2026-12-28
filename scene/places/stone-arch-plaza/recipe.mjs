import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(765.7518343315, -16.9336552203, true)
  path.fixture('information', 913.3, -60.1, 2.6953695544)
  path.fixture('information', 909.5, -57.9, -0.4824797818)
  path.fixture('information', 806.40268216, -4.896756358, 5.4384959892)
  path.fixture('information', 865.2, -91, -0.5374381171)
  path.fixture('bicycle_parking', 781.2, 2.6, 1.0243786123)
  path.fixture('bench', 868.1, -93.2, -0.5374381171)
  path.fixture('bench', 882.4, -102, -0.5374381171)
  path.wall(925.1, -3.7, 920.1, -13.2)
  path.wall(920.1, -13.2, 915.7, -21.5)
  path.wall(915.7, -21.5, 913.5, -25.7)
  path.wall(913.5, -25.7, 907.6, -36.8)
  path.wall(907.6, -36.8, 920.7, -43.8)
  path.wall(920.7, -43.8, 933.9, -50.9)
  path.wall(933.9, -50.9, 939.6, -40.1)
  path.fence(816.1, -142.5, 826.3, -148.1)
  path.fence(826.3, -148.1, 828.6, -143.9)
  path.fence(828.6, -143.9, 839.1, -150.6)
  path.fence(839.1, -150.6, 844.8, -165.3)
  path.fence(844.8, -165.3, 843.9, -166.7)
  path.fence(843.9, -166.7, 842.6, -168.6)
  path.fence(732.2, -69.6, 725.4, -77.6)
}

const id = 'stone-arch-plaza'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: -0.655,
}, { skin: [street, alongPath] })
