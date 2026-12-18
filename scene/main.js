import { Scene, Group } from 'three'
import { camera, constrain, nearPlane, farPlane } from './navigation.js'
import { materials } from './model.js'
import { bridge } from './bridge.js'
import { landmark } from './sign.js'
import { streets } from './streets.js'
import { cityShadows } from './city-shadows.js'
import { landscape } from './landscape.js'
import { atmosphere } from './atmosphere.js'
import { atlas } from './atlas.js'
import { film } from './film.js'

export async function createWorld(renderer) {
  const scene = new Scene()
  const draw = film(renderer)
  const local = new Group()
  scene.add(local)
  const m = await materials()
  const { maps, skyReady, local: textures, ready } = atlas(renderer)
  const structure = bridge(local, m)
  const sign = landmark(local, m, renderer)
  const shadows = cityShadows(renderer)
  const pavement = streets(renderer)
  maps.streetMap = pavement.map
  const land = await landscape(local, m, maps, shadows)
  await skyReady
  const sky = atmosphere(scene, renderer, local, maps, shadows)
  await Promise.all(textures)
  let night
  return {
    scene,
    ready,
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
      sky.update(seconds, night)
    },
    render(eye) {
      pavement.bake()
      shadows.bake()
      const near = nearPlane(eye.position)
      const far = farPlane(eye.position.y)
      if (eye.near !== near || eye.far !== far) {
        eye.far = far
        eye.near = near
        eye.updateProjectionMatrix()
      }
      const amount = eye.position.y
      const density = (night ? .00119 : .00096) / (1 + (amount / 62) ** 2)
      scene.fog.density = density + .00006 / (1 + (amount / 2500) ** 2)
      local.visible = sky.focus(eye)
      draw(scene, eye, night)
    },
  }
}
