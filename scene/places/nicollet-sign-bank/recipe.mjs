import { definePlace } from '../define.mjs'
import { islandGroves } from '../../geography/nicollet-groves.mjs'
import { bed, shore } from '../../river/shore.js'

const id = 'nicollet-sign-bank'

function riverfront(context) {
  islandGroves(context, id)
}

function understory({ landscape }) {
  let index = 20000
  for (const [x, z, h] of [
    [89, -49, 5.13],
    [91, -44, 3.2],
    [94, -49, 6.27],
    [98, -48, 4.96],
    [103, -52, 8.98],
    [107, -47.5, 8.56],
    [31, -47, 5.04],
    [28, -45, 4.24],
    [24, -49, 5.61],
    [35.8, -3, 1.72],
    [37, 2.6, 0.91],
    [84, -2, 1.52],
    [86, -3.3, 1.91],
  ]) {
    landscape.stand(x, bed(x, shore(x) - z) - 0.16, z, h, 2, index++)
  }
}

export const site = definePlace({
  id, origin: [-29, 11], floor: 3,
}, { skin: [riverfront, understory] })
