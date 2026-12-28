import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(972.6567703259, -90.280346174)
  path.lamp(1040.6402628979, -114.7965255143)
  path.lamp(1078.2247627994, -156.4232510339)
  path.lamp(1102.8845237051, -182.5494332729)
  path.lamp(1090.4813641031, -143.8218449137, true)
  path.lamp(1050.5205409562, -181.1661699281)
  path.lamp(1082.3424510197, -198.3042595186)
  path.lamp(992.1578946678, -94.8541189543, true)
  path.lamp(1036.2611523888, -101.190826088, true)
  path.fixture('bollard', 1002.2, -182.3, 0.8430265909)
  path.fixture('bollard', 1012.4, -75.9, 2.6364941465)
  path.fixture('information', 939.3065934565, -162.6743782586, 4.6075120417)
  path.fixture('information', 997.2, -100.7, -0.2355449807)
  path.fixture('bicycle_parking', 1010.7, -189.8, 2.8813944655)
  path.fixture('bicycle_parking', 1057.4, -105.3, 4.1825399109)
  path.fixture('bench', 956, -85.8, 5.836962208)
  path.fixture('bench', 1065.6, -140.1, 2.275290391)
  path.fixture('bench', 1055.6, -127.7, 2.3462938236)
  path.fixture('bench', 1091.4, -168, 2.3135374554)
  path.fixture('bench', 1078, -155.1, 2.3135374554)
  path.fixture('recycling', 971.9, -89.2, -0.477202566)
  path.fixture('waste_basket', 973.3, -89.7, -0.477202566)
  path.wall(970.2, -108, 971.3, -120.1)
  path.wall(971.3, -120.1, 968.9, -126.2)
  path.wall(1006.9, -111.6, 1012.4, -104.5)
  path.wall(1012.4, -104.5, 1034.5, -116.5)
  path.wall(1100.2, -208.4, 1090.7, -202)
  path.wall(1090.7, -202, 1081.7, -196)
  path.fence(933.4, -170.2, 934.1, -171.9)
  path.fence(934.1, -171.9, 936.3, -177.4)
  path.fence(936.3, -177.4, 937.9, -181.3)
}

const id = 'guthrie-riverwalk'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 0.088,
}, { skin: [street, alongPath] })
