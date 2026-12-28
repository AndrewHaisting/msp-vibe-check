import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'

const id = 'saint-anthony-parkway'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 10.24,
}, { skin: street })
