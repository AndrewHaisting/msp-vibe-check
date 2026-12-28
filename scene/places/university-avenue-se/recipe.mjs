import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1798.5, -1477.8)
  path.lamp(1783.8802608404, -1455.2436083994)
  path.lamp(1815.2551702806, -1472.8962302334)
  path.fixture('bicycle_parking', 1911.8, -1400.4, 4.1981892396)
  path.fixture('bicycle_parking', 1862.0941325811, -1395.5912530637, 4.2410949614)
  path.fixture('bicycle_parking', 1873.2, -1479.5, 0.5214344398)
  path.fixture('bicycle_parking', 1895.8, -1463.6, 0.2515240242)
  path.fixture('bicycle_parking', 1894.2, -1432.8, 4.1924628351)
  path.fixture('bicycle_parking', 1859.6, -1509.2, -0.4516959869)
  path.fixture('bicycle_parking', 1849.8, -1510, -0.4516959869)
  path.fixture('bicycle_parking', 1804.1115792722, -1466.4458303147, -0.5124919981)
  path.fixture('bench', 1869.6, -1388.3, 1.0995023078)
  path.fixture('bench', 1867.2, -1391.8, 1.0995023078)
  path.fixture('bench', 1867.3, -1481.2, 0.3947911197)
  path.fixture('bench', 1865.2, -1480.1, 0.3947911197)
  path.fixture('bench', 1869.5, -1482.6, 0.3947911197)
  path.fixture('bench', 1814.1115792722, -1471.8458303147, -0.5124919981)
  path.fixture('recycling', 1886.2, -1459.1, 3.3931166778)
  path.fixture('recycling', 1815.5665615876, -1472.4926371783, -0.5124919981)
  path.fixture('waste_basket', 1892.3, -1364.2, 0.0259681872)
  path.fixture('waste_basket', 1886.7, -1459.4, 3.3931166778)
  path.fixture('waste_basket', 1885.5, -1458.7, 1.0468769791)
  path.fixture('waste_basket', 1815.397754884, -1472.8036064825, -0.5124919981)
  path.fixture('bus_stop', 1881.7390380879, -1455.3003331174, 4.1884696327)
  path.fixture('bus_stop', 1872.2973996194, -1388.095969016, 4.1987829757)
  path.fence(1747.1, -1425.6, 1825.9, -1468.5)
  path.fence(1863.7, -1478.1, 1861.5, -1481.7)
  path.fence(1861.5, -1481.7, 1862.7, -1482.8)
  path.fence(1862.7, -1482.8, 1864, -1484.6)
  path.fence(1864, -1484.6, 1864.6, -1486.2)
  path.fence(1864.6, -1486.2, 1864.4, -1488)
  path.fence(1864.4, -1488, 1863.9, -1489.8)
  path.fence(1863.9, -1489.8, 1870.3, -1493.6)
  path.fence(1870.3, -1493.6, 1869.7, -1494.7)
  path.fence(1869.7, -1494.7, 1917.9, -1521.5)
}

const id = 'university-avenue-se'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 11.297,
}, { skin: [street, alongPath] })
