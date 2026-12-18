import { Scene } from 'three'
import { camera, constrain, nearPlane } from './navigation.js'
import { textureQueue } from './textures.js'
import { backdrop } from './sky.js'
import { materials } from './model.js'
import { bridge } from './bridge.js'
import { landmark } from './sign.js'
import { landscape } from './landscape.js'
import { atmosphere } from './atmosphere.js'
import { film } from './film.js'
import { path } from './parkway/walk.js'
import { detailController } from './detail.js'

export async function createWorld(renderer) {
  const scene = new Scene()
  const draw = film(renderer)
  const { load, ready } = textureQueue()
  const m = materials(load)
  const structure = bridge(scene, m)
  const sign = landmark(scene, m, renderer)
  const land = landscape(scene, m, load)
  const skyMap = backdrop(renderer, load)
  await ready()
  const sky = atmosphere(scene, renderer, skyMap)
  const setDetail = detailController(scene, renderer)
  let night
  return {
    scene,
    camera,
    metersPerUnit: 1,
    path,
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
      if (eye.near !== near) {
        eye.near = near
        eye.updateProjectionMatrix()
      }
      setDetail(eye)
      draw(scene, eye, night)
    },
  }
}
