import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.fixture('bus_stop', 341.8, 244.7, 2.6572047174)
  path.fence(368.7, 15.1, 350.5, 15.4)
  path.fence(350.5, 15.4, 335.2, 12.8)
  path.fence(335.2, 12.8, 334.4, 12.5)
  path.fence(334.4, 12.5, 333.5, 12.5)
  path.fence(333.5, 12.5, 317.6, 9.5)
  path.fence(317.6, 9.5, 300.4, 6.6)
  path.fence(300.4, 6.6, 299.5, 6.4)
  path.fence(299.5, 6.4, 298.7, 6.4)
  path.fence(298.7, 6.4, 283, -17.3)
}

const id = 'post-office-plaza'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: -1,
}, { skin: [street, alongPath] })
