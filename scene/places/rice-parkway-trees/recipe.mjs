import { definePlace } from '../define.mjs'
import { islandGroves } from '../../geography/nicollet-groves.mjs'

const id = 'rice-parkway-trees'

function riverfront(context) {
  islandGroves(context, id)
}

export const site = definePlace({
  id, origin: [-189, 143], floor: 2,
}, { skin: riverfront })
