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

export const site = {
  id: 'tyler', recipe: tyler, ground: ringHeight, origin, heading, extent: [-232, -160, 384, 296], floor: 14,
  coverage: [-190, -112, 101, 100], surround: [ring.left, ring.top, ring.right, ring.bottom],
}

export function tylerCore(group) {
  group('skin', openGround, pavement)
  group('skin', avenue)
  group('paint', lotMarks, frontMarks)
  group('paint', wingLoft)
  group('paint', avenueMarks)
  group('skin', livefront, passage, northRow)
  group('skin', shed)
  group('skin', bauhaus, patio)
  group('skin', taproom)
  group('skin', lotLight, alley)
  group('skin', frost, westSheds, stacks)
  group('skin', utilities, signs, tracks, rearFence)
  group('skin', avenueShops, avenueFurniture)
  group('foliage', planting)
  group('foliage', stacksYard)
  group('foliage', avenueTrees)
  group('foliage', wildEdge, lawns)
}

export default function tyler(group) {
  tylerCore(group)
  group('skin', yards, streets)
  for (let i = 0; i < sectors; i++) {
    group('skin', homes(i))
    group('foliage', grove(i))
  }
}
