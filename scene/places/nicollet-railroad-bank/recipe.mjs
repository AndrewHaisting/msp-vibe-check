import { definePlace } from '../define.mjs'
import { islandGroves } from '../../geography/nicollet-groves.mjs'

const id = 'nicollet-railroad-bank'

function riverfront(context) {
  islandGroves(context, id)
}

export const site = definePlace({
  id, origin: [-234, 30], floor: 2,
}, { skin: riverfront })
