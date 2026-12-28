import { definePlace } from '../define.mjs'
import { hardware } from '../../library/suspension/deck.mjs'
import { lampGlass } from '../../library/lamp-glass.mjs'
import { origin, skew } from '../../geography/hennepin.js'
import { coatings } from './coatings.mjs'
import { channelLights } from './channel.mjs'
import { streetLighting } from './streetlights.mjs'
import { walkway } from './walkway.mjs'
import { girders } from './girders.mjs'
import { supports } from './supports.mjs'
import { underDeck } from './underpass.mjs'
import { approach } from './island-approach.mjs'
import { backSpans } from './back-spans.mjs'
import { towers } from './towers.mjs'
import { suspension } from './suspension.mjs'
import { sidewalks } from './floors.mjs'
import { skyline } from './skyline.mjs'

function crossing(context) {
  const { flare } = lampGlass({ make: context.make })
  const { lens, plate, column } = coatings
  const lights = { details: hardware(context), lens, plate, flare }
  channelLights(lights, coatings)
  streetLighting(lights, coatings)
  walkway(context, coatings)
  girders(context, coatings.framing)
  supports(context, coatings, lights)
  underDeck(lights, coatings)
  approach(context, coatings, column, lights)
  backSpans(context, coatings, { ...column, reflect: false })
  towers(context, coatings, lights)
  suspension(context, coatings, lights)
}

export const site = definePlace({
  id: 'hennepin-avenue-bridge', origin: [origin, 0], heading: skew, floor: 0, hold: 1.8, distant: skyline,
}, { skin: [crossing, sidewalks] })
