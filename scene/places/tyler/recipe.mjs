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

export default function tyler(group) {
  const part = (file, surface, ...builders) => group(surface, 'scene/places/tyler/' + file + '.js', ...builders)
  part('pavement', 'skin', openGround, pavement)
  part('central', 'skin', avenue)
  part('pavement', 'paint', lotMarks, frontMarks)
  part('bauhaus', 'paint', wingLoft)
  part('central', 'paint', avenueMarks)
  part('front', 'skin', livefront, passage, northRow)
  part('shed', 'skin', shed)
  part('bauhaus', 'skin', bauhaus, patio)
  part('taproom', 'skin', taproom)
  part('yard', 'skin', lotLight, alley)
  part('row', 'skin', frost, westSheds, stacks)
  part('works', 'skin', utilities, signs, tracks, rearFence)
  part('central', 'skin', avenueShops, avenueFurniture)
  part('yard', 'foliage', planting)
  part('row', 'foliage', stacksYard)
  part('central', 'foliage', avenueTrees)
  part('works', 'foliage', wildEdge, lawns)
  part('around', 'skin', yards, streets)
  for (let i = 0; i < sectors; i++) {
    part('around', 'skin', homes(i))
    part('around', 'foliage', grove(i))
  }
}
