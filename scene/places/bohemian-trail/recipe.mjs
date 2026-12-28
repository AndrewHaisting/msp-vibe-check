import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1872.0113038061, -868.9574220924)
  path.lamp(1896.8877275253, -843.6874608605)
  path.lamp(1923.5953156256, -818.8511542553)
  path.lamp(1956.5881557671, -802.7315794877)
  path.lamp(1992.6277596966, -797.6088440306)
  path.lamp(1889.5033150212, -742.7267297197, true)
  path.lamp(1936.6957319557, -749.797645789, true)
  path.lamp(1804.3249469033, -896.8631459012, true)
  path.lamp(1842.3932458596, -879.8271735411, true)
  path.lamp(1875.4477968388, -853.4830341628, true)
  path.lamp(1904.659897448, -821.8779779662, true)
  path.lamp(1942.2691486508, -798.1245035057, true)
  path.lamp(1985.4028052575, -788.8317641629, true)
  path.lamp(1952.3761168375, -754.9867512911, true)
  path.fixture('picnic_table', 1893.6, -927.4, 0.4543020867)
  path.fixture('picnic_table', 1892.9, -944.5, -2.8288508645)
  path.fixture('picnic_table', 1910.2, -930.8, -2.8288508645)
  path.fixture('picnic_table', 2032.2, -889.7, -2.4874357507)
  path.fixture('picnic_table', 2036.6, -894, -2.4874357507)
  path.fixture('bicycle_parking', 1843.6, -894.4, 0.5280744484)
  path.fixture('drinking_water', 1969.9, -928, -2.8394671586)
  path.fixture('bench', 1830, -919.1, 4.0093727476)
  path.fixture('bench', 1827.9, -921.5, 4.1599700561)
  path.fixture('recycling', 1866.2, -889, 2.9194183046)
  path.fixture('waste_basket', 1828.9, -946, 3.1038747011)
  path.fixture('waste_basket', 1868.1, -890.2, 2.9194183046)
}

const id = 'bohemian-trail'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: -17.058,
}, { skin: [street, alongPath] })
