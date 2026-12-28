import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(-951.7661250364, -30.1461515007)
  path.lamp(-1017.807510736, 46.4324871222)
  path.lamp(-1013.5641290004, 10.6834492129)
  path.fixture('picnic_table', -873, 74.5, 1.247327561)
  path.fixture('picnic_table', -885.1, 31.2, 1.247327561)
  path.fixture('picnic_table', -866.8, 113.6, -2.7776136971)
  path.fixture('bicycle_parking', -945.6, 77.7, 1.2657456811)
  path.fixture('bicycle_parking', -916, 96.1, -2.0587552544)
  path.fixture('bicycle_parking', -903.1, 92, 1.0828373992)
  path.fixture('drinking_water', -949.9, 90, 0.3451576498)
  path.fixture('drinking_water', -897.4820855001, 7.3283420003, -2.8966139905)
  path.fixture('bench', -902.7, 124.5, 3.4319945961)
  path.fixture('recycling', -908.2, 89.3, 2.8220994317)
  path.fixture('recycling', -906.7, 26.1, 2.811712197)
  path.fixture('waste_basket', -906.8, 88.9, 2.8220994317)
}

const id = 'boom-docks'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 2.283,
}, { skin: [street, alongPath] })
