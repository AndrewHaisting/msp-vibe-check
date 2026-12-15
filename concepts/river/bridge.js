import * as T from 'three'
import { batch, mesh, tube, surface } from './model.js'

import { lamps, channelLights } from './lamps.js'
import { girders } from './girders.js'
import { walkway } from './walkway.js'
import { origin, skew, span, start } from './alignment.js'
const deck = 12.4
export function bridge(scene, m) {
  const { box, beam, sphere, finish } = batch(scene)
  const { girder, stone, mortar, dark, light } = m
  const buttress = surface(0x51483c)
  const concrete = surface(0x70695d)
  const trim = surface(0x998368)
  const cable = surface(0x214346, { roughness: 0.53 })
  const jewel = surface(0x437e71)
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
  for (const z of [start, start + span]) {
    box(stone, 60, 1.08, z, 53, 3.1, 10.6, 0x958773)
    // Recessed retaining wall and battered footings behind the pier.
    const front = z < 0 ? 1 : -1
    box(mortar, 60, 4.5, z - 13 * front, 46, 9, 2, 0x443733)
    box(stone, 60, 0.85, z + 5 * front, 52, 0.76, 2, 0x977756)
    box(stone, 60, 2.14, z + 5 * front, 53, 0.36, 1.1, 0x654f39)
    for (let i = -24; i <= 24; i += 3) {
      box(buttress, 60 + i, 1.5, z + 5.32 * front, 0.042, 1.65, 0.06)
      box(buttress, 60 + i, 4.4, z - 11.92 * front, 0.18, 5.1, 0.22)
    }
    for (const x of [40, 60, 80]) {
      box(buttress, x, 3.1, z, 6.45, 0.68, 7.35)
      box(mortar, x, 6.6, z, 6.35, 0.6, 7.35, 0x867667)
      for (const s of [-1, 1]) {
        beam(buttress, [x + s * 2, 4.3, z + front * 2.22], [x + s * 3.5, 7.6, z + front * 2.22], 0.87)
      }
    }
    box(stone, 60, 2.59, z, 54, 0.4, 11.7)
    box(mortar, 60, 7.98, z, 47, 2.5, 6.2)
    for (const x of [39.8, 58.94, 61.06, 80.2]) {
      box(stone, x, 5.2, z, 4.3, 6, 5.6, 0xaa937d)
      box(stone, x, 21.85, z, 2.47, 25.9, 3.55)
      for (const d of [-1, 1]) {
        box(stone, x + d * 1.2, 21.85, z, 0.36, 25.9, 3.95)
        box(trim, x + d * 0.78, 23.3, z, 0.12, 20, 3.62)
      }
      for (const y of [10.3, 12.6, 30.1, 33.7, 34.5]) {
        box(trim, x, y, z, 2.94, 0.25, 4.13)
        box(stone, x, y + 0.18, z, 3.09, 0.16, 4.23)
      }
      box(stone, x, 35.2, z, 2.52, 1.1, 3.6)
      for (let layer = 0; layer < 6; layer++)
        box(trim, x, 35.8 + layer * 0.115, z, 2.6 - layer * 0.34, 0.14, 3.55 - layer * 0.45)
      box(jewel, x, 36.63, z, 0.87, 0.55, 1.14)
      sphere(light, x, 36.99, z, 0.32)
      fixtures.push([x, 36.95, z])
    }
    for (const x of [39.8, 61.06]) {
      const width = 18.94
      const arch = new T.Shape()
      arch.moveTo(0, 0)
      arch.quadraticCurveTo(width / 2, 2.55, width, 0)
      arch.lineTo(width, 3.15)
      arch.lineTo(0, 3.15)
      arch.closePath()
      const geo = new T.ExtrudeGeometry(arch, {
        depth: 1.65,
        bevelSegments: 1,
        bevelSize: 0.04,
        bevelThickness: 0.04,
      })
      mesh(scene, geo, concrete, x, 29.7, z - 0.83)
      box(stone, x + width / 2, 32.95, z, width, 0.3, 2.1)
      for (let i = 1; i < 18; i++) box(stone, x + (i * width) / 18, 32, z, 0.64, 1.64, 1.77)
    }
  }
  for (const x of [39.8, 58.94, 61.06, 80.2]) {
    const points = []
    for (let j = 0; j <= 25; j++) {
      const t = j / 25,
        z = start + span * t,
        y = deck + 3.9 + 18.65 * (t * 2 - 1) ** 2
      points.push([x, y, z])
      if (j === 0 || j === 25) continue
      beam(dark, [x, deck - 1, z], [x, y, z], 0.065, true)
      box(girder, x, y, z, 0.47, 0.5, 0.36)
      if (x < 50 || x > 70) {
        sphere(light, x, y + 0.36, z, 0.22)
        fixtures.push([x, y + 0.36, z])
      }
    }
    tube(scene, cable, points, 0.185)
    for (const [a, b] of [
      [-21, -51.5],
      [169.5, 213.7],
    ])
      beam(cable, [x, 34.95, a], [x, deck, b], 0.35, true)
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
      jewel.emissive.set(n ? 0x2affaa : 0)
      trim.emissive.set(n ? 0x251608 : 0)
      concrete.emissive.set(n ? 0x35200e : 0)
    },
  }
}
