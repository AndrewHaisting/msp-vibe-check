import { definePlace } from '../define.mjs'
import survey from '../../geography/allee.json' with { type: 'json' }
import { walkY } from '../../geography/parkway.js'

function avenue({ make, local }) {
  survey.forEach(([form, origin, data], seed) => {
    const at = origin.map(value => value * .01)
    const section = Math.floor((at[0] - 83) / 27)
    make.tree(local(at), { form, seed, data, section })
  })
}

export const site = definePlace({
  id: 'promenade-trees', origin: [128, 128], floor: walkY(128),
}, { foliage: avenue })
