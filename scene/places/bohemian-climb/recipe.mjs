import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(2027.8356676573, -792.8772353692)
  path.lamp(2080.5073572991, -772.3101382504)
  path.lamp(2110.4948212797, -752.790391488)
  path.lamp(2140.9675275921, -733.2530787207)
  path.lamp(2030.4321053207, -754.5809063879, true)
  path.lamp(2070.2220214304, -736.9580775646, true)
  path.lamp(2109.8838429869, -741.7929161336, true)
  path.lamp(2027.310508227, -783.862227889, true)
  path.lamp(2066.4037070524, -769.8499743096, true)
  path.lamp(1995.2158715252, -756.4077194389, true)
  path.fixture('information', 2048.3, -805.3, 1.3825748215)
  path.fixture('drinking_water', 2048.3, -794.7, 1.7011996347)
  path.fixture('bench', 2050.7, -800.9, 1.3825748215)
  path.fixture('waste_basket', 2040.8268326669, -813.1748000133, -2.3361971562)
  path.fence(1954, -651.5, 1986.8, -704.4)
  path.fence(1986.8, -704.4, 2044.6, -668.7)
  path.fence(2044.6, -668.7, 2012.6, -615.9)
  path.fence(2141.5, -779.6, 2125.9, -775.1)
}

const id = 'bohemian-climb'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: -12.1,
}, { skin: [street, alongPath] })
