import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.fixture('picnic_table', -630.7, 21.2, 3.5363837733)
  path.fixture('picnic_table', -658.3, -7.9, 2.2396084847)
  path.fixture('picnic_table', -601.3, 8.8, 2.9094888155)
  path.fixture('bollard', -673.4, -81.2, -0.6500799612)
  path.fixture('bench', -567.2, -7.1, 1.9919858071)
  path.fixture('bench', -600.1283211836, -48.39394545, 1.7273982038)
  path.fixture('bench', -608.7485281374, -45.9514718626, -2.3561944902)
  path.fixture('bench', -608.0710670465, -55.5706452675, -0.4324077756)
  path.fixture('recycling', -624.9, -148.1, 1.9426524006)
}

const id = 'boom-island-trail'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 3.823,
}, { skin: [street, alongPath] })
