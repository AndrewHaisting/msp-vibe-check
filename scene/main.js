import { Scene } from 'three'
import { camera, constrain, nearPlane, farPlane } from './navigation.js'
import { materials } from './model.js'
import { bridge } from './bridge.js'
import { landmark } from './sign.js'
import { landscape } from './landscape.js'
import { atmosphere } from './atmosphere.js'
import { film } from './film.js'

export async function createWorld(renderer) {
  const scene = new Scene()
  const draw = film(renderer)
  const m = await materials()
  const structure = bridge(scene, m)
  const sign = landmark(scene, m, renderer)
  const land = await landscape(scene, m)
  const sky = await atmosphere(scene, renderer)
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
      structure.update(seconds)
      sky(seconds, night)
    },
    render(eye) {
      const near = nearPlane(eye.position)
      const far = farPlane(eye.position.y)
      if (eye.near !== near || eye.far !== far) {
        eye.far = far
        eye.near = near
        eye.updateProjectionMatrix()
      }
      draw(scene, eye, night)
    },
  }
}
