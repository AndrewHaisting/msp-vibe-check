import { walkSurvey } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { islandSpan } from '../../library/island-trusses.mjs'
import { definePlace } from '../define.mjs'

const id = 'merriam-street-bridge'
const [{ bridge }] = walkSurvey(id)
const [start] = bridge.line

function truss(context) {
  pave(context, id, { buildBridge: islandSpan })
}

export const site = definePlace({
  id, origin: [start.x, start.z], floor: start.y,
}, { skin: truss })
