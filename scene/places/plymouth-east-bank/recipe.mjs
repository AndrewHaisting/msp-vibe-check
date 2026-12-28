import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(-1100.4, -3.1)
  path.lamp(-1129.2, 5.7)
  path.lamp(-1125.7, -52.4)
  path.lamp(-1167.0246142468, -0.559881665)
  path.lamp(-1109.1855758488, 15.0632071206)
  path.lamp(-1078.7080763338, 26.0525928984)
  path.lamp(-1059.1165690718, 0.4519360915)
  path.lamp(-1046.514857894, -33.2408321927)
  path.lamp(-1067.1291763159, -64.2777552412, true)
  path.lamp(-1109.9549618012, -68.1445494647, true)
  path.lamp(-1077.1208139021, 41.4247590961)
  path.lamp(-1060.856566994, 68.1739466399)
  path.fixture('picnic_table', -1111.7, -29.9, 3.687952678)
  path.fixture('picnic_table', -1122.7, -23.8, -2.5872851574)
  path.fixture('picnic_table', -1126.9, -4.9, 3.6940115779)
  path.fixture('bicycle_parking', -1072, -25.2, 0.5677475471)
  path.fixture('drinking_water', -1089.5, -18.4, 2.1174501603)
  path.fixture('bench', -1122.9, -2.7, 3.6940115779)
  path.fixture('bench', -1128.8, -21.3, 2.1190896801)
  path.fixture('recycling', -1187.2, 4.1, 3.1319775653)
  path.fixture('recycling', -1064.4, 38.6, 1.8662371639)
  path.fixture('recycling', -1149.6, 0.1, 0.0931872618)
  path.fixture('recycling', -1111.4498571137, 19.1830951895, 3.6820121539)
  path.fixture('waste_basket', -1186, 2.7, 3.1319775653)
  path.fixture('waste_basket', -1148.8, 0.4, 0.0931872618)
  path.fixture('waste_basket', -1064.6, 40, 1.8662371639)
  path.fixture('waste_basket', -1112.2498571137, 18.7830951895, 3.6820121539)
}

const id = 'plymouth-east-bank'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 2.021,
}, { skin: [street, alongPath] })
