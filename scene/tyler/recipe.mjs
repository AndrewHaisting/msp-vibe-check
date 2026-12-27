import { openGround, pavement, lotMarks, frontMarks } from '../districts/tyler/ground.js'
import { livefront, passage, northRow } from '../districts/tyler/front.js'
import { shed } from '../districts/tyler/shed.js'
import { bauhaus, patio, wingLoft } from '../districts/tyler/bauhaus.js'
import { lotLight, planting, alley } from '../districts/tyler/yard.js'
import { frost, westSheds, stacks, stacksYard } from '../districts/tyler/row.js'
import { avenue, avenueMarks, avenueShops, avenueFurniture, avenueTrees } from '../districts/tyler/central.js'
import { yards, streets, homes, grove, sectors } from '../districts/tyler/around.js'
import { utilities, signs, rearFence, tracks, wildEdge, lawns } from '../districts/tyler/works.js'

export default function tyler(group) {
  const section = (...parts) => group('skin', ...parts)
  const garden = (...parts) => group('foliage', ...parts)
  const marking = part => group('paint', part)
  section(openGround, pavement, avenue)
  marking(lotMarks)
  marking(frontMarks)
  marking(wingLoft)
  marking(avenueMarks)
  section(livefront)
  section(passage)
  section(northRow)
  section(shed)
  section(bauhaus)
  section(patio, lotLight)
  section(alley)
  section(frost)
  section(westSheds)
  section(stacks)
  section(utilities, signs)
  section(tracks, rearFence)
  section(avenueShops)
  section(avenueFurniture)
  garden(planting)
  garden(stacksYard)
  garden(avenueTrees)
  garden(wildEdge, lawns)
  section(yards, streets)
  for (let i = 0; i < sectors; i++) {
    section(homes(i))
    garden(grove(i))
  }
}
