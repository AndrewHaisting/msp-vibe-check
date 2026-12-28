import { definePlace } from '../define.mjs'
import island from '../../geography/island.json' with { type: 'json' }
import { terrainHeight } from '../../geography/heights.mjs'

function schoolGrove({ landscape }) {
  let index = 10000
  for (const [x, z, top] of [
    [-161, 12, 24],
    [-154, 7, 21],
    [-146, -15, 19],
    [-141, -4, 18],
    [-121, 5, 23],
    [-114, 6, 22],
    [-105, 4, 23],
    [-98, -1, 22],
    [-92, 2, 20],
  ]) {
    landscape.stand(x, 7.15, z, top - 7.15, 1, index++)
  }
}

function interiorTrees({ landscape }) {
  let index = 30000
  for (const [x, z, top] of island.wood) {
    const y = terrainHeight(x, z)
    landscape.stand(x, y - 0.26, z, Math.max(3, top - y), 2, index++)
  }
}

export const site = definePlace({
  id: 'nicollet-island-grove', origin: [-52, -125], floor: 9,
}, { skin: [schoolGrove, interiorTrees] })
