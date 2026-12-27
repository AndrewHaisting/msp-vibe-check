import { openGround, pavement, lotMarks, frontMarks } from '../districts/tyler/ground.js'
import { livefront, passage, northRow } from '../districts/tyler/front.js'
import { shed } from '../districts/tyler/shed.js'
import { taproom } from '../districts/tyler/taproom.js'
import { bauhaus, patio, wingLoft } from '../districts/tyler/bauhaus.js'
import { lotLight, planting, alley } from '../districts/tyler/yard.js'
import { frost, westSheds, stacks, stacksYard } from '../districts/tyler/row.js'
import { avenue, avenueMarks, avenueShops, avenueFurniture, avenueTrees } from '../districts/tyler/central.js'
import { yards, streets, homes, grove, sectors } from '../districts/tyler/around.js'
import { utilities, signs, rearFence, tracks, wildEdge, lawns } from '../districts/tyler/works.js'

export default function tyler(group) {
  const part = (file, surface, ...builders) => group(surface, 'scene/districts/tyler/' + file + '.js', ...builders)
  part('ground', 'skin', openGround, pavement)
  part('central', 'skin', avenue)
  part('ground', 'paint', lotMarks, frontMarks)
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
