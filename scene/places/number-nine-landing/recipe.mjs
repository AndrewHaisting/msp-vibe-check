import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1626.7554341299, -830.3307429257)
  path.lamp(1655.0860365913, -873.1480846167)
  path.lamp(1681.6752147644, -894.4872208007)
  path.lamp(1803.2801952823, -693.339790197, true)
  path.lamp(1791.4964259088, -710.4807285101, true)
  path.lamp(1749.3423452775, -746.6225611355)
  path.lamp(1769.5698802773, -845.150408784)
  path.lamp(1766.4869286355, -810.1703564426)
  path.lamp(1759.2553900214, -777.063171465)
  path.lamp(1815.4771390773, -711.1306179864, true)
  path.lamp(1847.9795527093, -731.5672079922, true)
  path.lamp(1722.7136491529, -735.3069588533)
  path.lamp(1698.0450443529, -712.1963326717)
  path.lamp(1635.166566353, -818.82569706, true)
  path.lamp(1655.6699811107, -855.4047051812, true)
  path.lamp(1722.8805692209, -901.0739755663, true)
  path.fixture('picnic_table', 1716.8, -736.4, 5.2424412743)
  path.fixture('bench', 1823.5, -689.4, 1.9161359713)
  path.fixture('bench', 1847.7, -690, 1.9161359713)
  path.fixture('bench', 1621, -840, -1.0906212972)
  path.fixture('recycling', 1749.5, -746.5, 0.8046265625)
  path.fixture('waste_basket', 1748.7, -747.5, 0.8046265625)
  path.fence(1616.1, -841.5, 1633.3, -860)
  path.fence(1633.3, -860, 1657.2, -889.5)
  path.fence(1657.2, -889.5, 1666.7, -897.2)
  path.fence(1666.7, -897.2, 1682.1, -904.2)
  path.fence(1734.8, -754.7, 1731.9, -759.2)
  path.fence(1731.9, -759.2, 1697.7, -784.3)
  path.fence(1697.7, -784.3, 1692.5, -786.3)
  path.fence(1692.5, -786.3, 1662.5, -791.5)
  path.fence(1662.5, -791.5, 1652.5, -793.1)
  path.fence(1652.5, -793.1, 1636.6, -790.5)
  path.fence(1713.2, -725.4, 1709.1, -721.3)
  path.fence(1709.1, -721.3, 1699, -715)
  path.fence(1699, -715, 1689.6, -706.4)
  path.fence(1689.6, -706.4, 1683.9, -698.1)
}

const id = 'number-nine-landing'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: -0.219,
}, { skin: [street, alongPath] })
