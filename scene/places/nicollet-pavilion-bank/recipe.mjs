import { definePlace } from '../define.mjs'
import { islandGroves } from '../../geography/nicollet-groves.mjs'

const id = 'nicollet-pavilion-bank'

function riverfront(context) {
  islandGroves(context, id)
}

export const site = definePlace({
  id, origin: [151, -39], floor: 3,
}, { skin: riverfront })
