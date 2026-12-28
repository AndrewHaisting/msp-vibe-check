import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'

const id = 'broadway-west-bank'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 3.49,
}, { skin: street })
