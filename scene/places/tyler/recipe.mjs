import { definePlace } from '../define.mjs'
import { openGround, pavement, lotMarks, frontMarks } from './pavement.js'
import { livefront, passage, northRow } from './front.js'
import { shed } from './shed.js'
import { taproom } from './taproom.js'
import { bauhaus, patio, wingLoft } from './bauhaus.js'
import { lotLight, planting, alley } from './yard.js'
import { frost, westSheds, stacks, stacksYard } from './row.js'
import { avenue, avenueMarks, avenueShops, avenueFurniture, avenueTrees } from './central.js'
import { yards, streets, homes, grove, sectors } from './around.js'
import { utilities, signs, rearFence, tracks, wildEdge, lawns } from './works.js'
import { ring, ringHeight } from './ring.js'
import { heading, origin } from './frame.js'

export const center = {
  skin: [openGround, pavement, avenue, livefront, passage, northRow, shed, bauhaus, patio, taproom, lotLight, alley,
    frost, westSheds, stacks, utilities, signs, tracks, rearFence, avenueShops, avenueFurniture],
  paint: [lotMarks, frontMarks, wingLoft, avenueMarks],
  foliage: [planting, stacksYard, avenueTrees, wildEdge, lawns],
}

const sector = draw => Array.from({ length: sectors }, (_, i) => draw(i))

export const site = definePlace({
  id: 'tyler', ground: ringHeight, origin, heading, floor: 14, hold: 2.25,
  shadowArea: [-232, -160, 152, 136],
  coverage: [-190, -112, 101, 100], surround: [ring.left, ring.top, ring.right, ring.bottom],
}, {
  skin: [...center.skin, yards, streets, ...sector(homes)],
  paint: center.paint,
  foliage: [...center.foliage, ...sector(grove)],
})

export default site.recipe
