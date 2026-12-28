import * as T from 'three'
import { suspension } from './suspension.js'

import { streetLighting } from './streetlights.js'
import { lamps, channelLights } from './lamps.js'
import { supports } from './supports.js'
import { towers } from './towers.js'
import { underDeck } from './parkway/underpass.js'
import { backSpans } from './parkway/back-spans.js'
import { approach } from './island-approach.js'
import { girders } from './girders.js'
import { walkway } from './walkway.js'
import { origin, skew } from './geography/hennepin.js'

export function bridge(scene, m) {
  const root = new T.Group()
  root.position.x = origin
  root.rotation.y = skew
  scene.add(root)
  const night = { value: 0 },
    time = { value: 0 }
  const bulbs = lamps(root)
  channelLights(bulbs, m)
  streetLighting(bulbs, night)
  walkway(root, m, night)
  girders(root, m, night, time)
  const rock = supports(root, m, night, time, bulbs)
  underDeck(bulbs, m)
  approach(root, m, rock, bulbs)
  backSpans(root, m, rock)
  const lightCaps = towers(root, m, bulbs, night)
  suspension(root, m, bulbs, night)
  const switchLamps = bulbs.finish()
  return {
    update(t) {
      time.value = t
    },
    setNight(n) {
      night.value = Number(n)
      switchLamps(n)
      lightCaps(n)
    },
  }
}
