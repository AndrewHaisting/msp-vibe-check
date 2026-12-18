import { camera, constrain } from './navigation.js'
import { Scene } from 'three'
import { materials } from './model.js'
import { bridge } from './bridge.js'
import { landmark } from './sign.js'
import { landscape } from './landscape.js'
import { atmosphere } from './atmosphere.js'

export async function createWorld(renderer) {
  const scene = new Scene()
  const m = await materials()
  const structure = bridge(scene, m)
  const sign = landmark(scene, m)
  const land = landscape(scene, m)
  const sky = await atmosphere(scene, renderer, m, structure.fixtures)
  let night
  return {
    scene,
    camera,
    metersPerUnit: 1,
    constrain,
    update(seconds, nextNight) {
      if (night !== nextNight) {
        night = nextNight
        structure.setNight(night)
        sign(night)
      }
      land(seconds, night)
      sky(seconds, night)
    },
  }
}
