import { heading, toRiver } from '../../tyler/frame.js'
import { openGround, pavement, lotMarks, frontMarks } from '../../districts/tyler/ground.js'
import { livefront, passage, northRow } from '../../districts/tyler/front.js'
import { shed } from '../../districts/tyler/shed.js'
import { bauhaus, patio, wingLoft } from '../../districts/tyler/bauhaus.js'
import { lotLight, planting, alley } from '../../districts/tyler/yard.js'
import { frost, westSheds, stacks, stacksYard } from '../../districts/tyler/row.js'
import { avenue, avenueMarks, avenueShops, avenueFurniture, avenueTrees } from '../../districts/tyler/central.js'
import { yards, streets, homes, grove, sectors } from '../../districts/tyler/around.js'
import { utilities, signs, rearFence, tracks, wildEdge, lawns } from '../../districts/tyler/works.js'

export const sections = {
  ground: [openGround, pavement, avenue, lotMarks, frontMarks, wingLoft, avenueMarks],
  front: [livefront, passage, northRow], shed: [shed], bauhaus: [bauhaus, patio, lotLight, alley],
  row: [frost, westSheds, stacks], works: [utilities, signs, tracks, rearFence],
  central: [avenueShops, avenueFurniture], garden: [planting, stacksYard, avenueTrees, wildEdge, lawns],
  around: [yards, streets, ...Array.from({ length: sectors }, (_, i) => [homes(i), grove(i)]).flat()],
}

export default function tylerStreet(city) {
  for (const [name, builders] of Object.entries(sections)) {
    const place = city.place('tyler-street/' + name, { origin: toRiver(0, 0), heading })
    const make = { ...place.make, grow: place.grow }
    for (const builder of builders) for (const _ of builder({ make, light: place.light, letters: place.letters }, place.shapes) ?? []);
  }
}
