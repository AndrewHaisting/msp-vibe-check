import { haze } from './haze.js'
import { surveyPatches } from './river/terrain.js'
import { atlas } from './atlas.js'
import { cityShadows } from './city-shadows.js'
import { streets } from './streets.js'
import { path } from './parkway/walk.js'
import { detailController } from './detail.js'
import { fittings } from './quality.js'
import { Group, ImageLoader, Scene, Texture } from 'three'
import { camera, constrain, nearPlane, farPlane } from './navigation.js'
import { materials } from './model.js'
import { bridge } from './bridge.js'
import { traffic } from './avenue/traffic.js'
import { landmark } from './sign.js'
import { landscape } from './landscape.js'
import { atmosphere } from './atmosphere.js'
import { film } from './film.js'

export async function createWorld(renderer) {
  const scene = new Scene()
  const draw = film(renderer)
  const { maps, skyReady, ready } = atlas(renderer)
  const local = new Group()
  scene.add(local)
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
  const structure = bridge(local, m)
  const sign = landmark(local, m, renderer)
  const shadows = cityShadows(renderer)
  const pavement = streets(renderer)
  maps.streetMap = pavement.map
  const phase = { value: 0 }
  const land = landscape(local, m, texture, maps, shadows, phase)
  const drive = traffic(local, maps, shadows, phase)
  // Project the canopy only after its leaf atlas has decoded.
  await Promise.all([skyReady, ...pending])
  const sky = atmosphere(scene, renderer, local, maps, shadows, phase)
  const cover = surveyPatches(local, maps, shadows, phase)
  const close = detailController(scene, renderer)
  const detail = fittings(scene, renderer, local)
  let night, elapsed = 0
  return {
    scene,
    ready,
    camera,
    metersPerUnit: 1,
    path,
    constrain,
    update(seconds, nextNight) {
      elapsed = seconds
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
      const height = Math.max(0, eye.position.y)
      const near = nearPlane(eye.position)
      const far = farPlane(height)
      if (eye.near !== near || eye.far !== far) {
        eye.near = near
        eye.far = far
        eye.updateProjectionMatrix()
      }
      scene.fog.density = haze(height, night)
      cover(height)
      const visible = sky.focus(eye)
      if (visible || renderer.shadowMap.needsUpdate) {
        // Restore all shared casters even on a context restore in space.
        local.visible = true
        const warming = renderer.shadowMap.needsUpdate
        detail(eye)
        close(eye)
        drive(eye, elapsed, warming)
      }
      local.visible = visible
      if (visible) sky.reflect(scene, eye)
      draw(scene, eye, night)
    },
  }
}
