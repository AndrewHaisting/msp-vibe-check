import * as T from 'three'
import { batch, tube, surface } from './model.js'

import { lamps, channelLights } from './lamps.js'
import { supports } from './supports.js'
import { towers } from './towers.js'
import { approach } from './island-approach.js'
import { girders } from './girders.js'
import { walkway } from './walkway.js'
import { origin, skew, span, start } from './alignment.js'
const deck = 12.4
export function bridge(scene, m) {
  const { box, beam, sphere, finish } = batch(scene)
  const { girder, dark, light } = m
  const cable = surface(0x214346, { roughness: 0.53 })
  const fixtures = []
  const root = new T.Group()
  root.position.x = origin
  root.rotation.y = skew
  scene.add(root)
  const night = { value: 0 },
    time = { value: 0 }
  const bulbs = lamps(root)
  channelLights(bulbs, m)
  walkway(root, m, night)
  girders(root, m, night, time)
  const rock = supports(root, m, night, time)
  approach(root, m, rock, bulbs)
  const lightCaps = towers(root, m, bulbs, night)
  for (const v of [-21.31, -1.067, 1.067, 21.31]) {
    const x = origin + v
    const points = []
    for (let j = 0; j <= 25; j++) {
      const t = j / 25,
        z = start + span * t,
        y = 15.74 + 0.002564 * (z - 74.38) ** 2
      points.push([x + skew * z, y, z])
      if (j === 0 || j === 25) continue
      const p = x + skew * z
      beam(dark, [p, deck - 1, z], [p, y, z], 0.065, true)
      box(girder, p, y, z, 0.47, 0.5, 0.36)
      if (x < 50 || x > 70) {
        sphere(light, p, y + 0.36, z, 0.22)
        fixtures.push([p, y + 0.36, z])
      }
    }
    tube(scene, cable, points, 0.185)
    for (const [a, b] of [
      [-21, -51.5],
      [169.5, 213.7],
    ])
      beam(cable, [x + skew * a, 38.78, a], [x + skew * b, deck, b], 0.35, true)
  }
  finish()
  const switchLamps = bulbs.finish()
  return {
    fixtures,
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
