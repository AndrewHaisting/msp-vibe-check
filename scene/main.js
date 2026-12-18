import { path } from './parkway/walk.js'
import { detailController } from './detail.js'
import { fittings } from './quality.js'
import { ImageLoader, Scene, Texture } from 'three'
import { camera, constrain, nearPlane } from './navigation.js'
import { materials } from './model.js'
import { bridge } from './bridge.js'
import { landmark } from './sign.js'
import { landscape } from './landscape.js'
import { atmosphere } from './atmosphere.js'
import { film } from './film.js'

export async function createWorld(renderer) {
  const scene = new Scene()
  const draw = film(renderer)
  // Image imports may resolve while the page is still streaming. Give
  // materials their final texture objects now. Never draw placeholders.
  const loader = new ImageLoader()
  const pending = []
  function texture(source) {
    const map = new Texture()
    pending.push(
      Promise.resolve(source)
        .then((url) => loader.loadAsync(url))
        .then((image) => {
          map.image = image
          map.needsUpdate = true
        }),
    )
    return map
  }
  const m = materials(texture)
  const structure = bridge(scene, m)
  const sign = landmark(scene, m, renderer)
  const land = landscape(scene, m, texture)
  const sky = await atmosphere(scene, renderer, Promise.all(pending))
  const close = detailController(scene, renderer)
  const detail = fittings(scene, renderer)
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
      // Restore the shared casters before the fixed park shadow bake.
      detail(eye)
      close(eye)
      draw(scene, eye, night)
    },
  }
}
