import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'

const id = 'marshall-south'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 8.225,
}, { skin: street })
