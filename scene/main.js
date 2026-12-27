import { districtLayer } from './districts.js'
import tyler from './districts/tyler.js?district'
import { nearbyController, sharedGeometry } from './nearby.js'
import { toSun } from './sky.js'
import { riverSun } from './trails/sun.js'
import { haze } from './haze.js'
import { surveyPatches } from './river/terrain.js'
import { atlas } from './atlas.js'
import { cityShadows } from './city-shadows.js'
import { streets } from './streets.js'
import { detailController } from './detail.js'
import { fittings } from './quality.js'
import { Box3, Group, ImageLoader, Scene, Texture } from 'three'
import { camera, constrain, nearPlane, farPlane } from './navigation.js'
import { batch, canvasMap, materials, seedRandom, surface, V } from './model.js'
import { bridge } from './bridge.js'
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
  const sun = riverSun(renderer, toSun)
  local.userData.sun = sun.uniforms
  const land = landscape(local, m, texture, maps, shadows, phase)
  sun.gather(local)
  await Promise.all([skyReady, ...pending])
  const sky = atmosphere(scene, renderer, local, maps, shadows, phase)
  const cover = surveyPatches(local, maps, shadows, phase)
  const nearby = nearbyController(scene)
  const tools = { batch, canvasMap, materials: m, night: phase, seedRandom, sharedGeometry, surface, V }
  const corridor = new Box3(V(-1010, -10, -2290), V(-330, 75, -1650))
  const district = districtLayer(local, nearby, tools, corridor, tyler)
  const close = detailController(scene, renderer)
  const detail = fittings(scene, renderer, local)
  let night
  return {
    ready,
    district,
    get fogDensity() {
      return scene.fog.density
    },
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
    render(eye, settle = false) {
      scene.userData.trim()
      pavement.bake()
      shadows.bake()
      sun.bake()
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
      let view
      if (visible || renderer.shadowMap.needsUpdate) {
        local.visible = true
        detail(eye)
        view = close(eye)
      }
      const loading = district.update(eye.position)
      const pendingDetail = nearby(eye.position, visible ? eye.projectionMatrix.elements[5] * 0.6 : 0, view, settle)
      local.visible = visible
      if (visible) sky.reflect(scene, eye)
      draw(scene, eye, night)
      return loading || pendingDetail
    },
  }
}
