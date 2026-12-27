import { primer, surfaces } from './library/fabric.js'
import { districtController } from './districts.js'
import { catalog } from './districts/catalog.js'
import { nearbyController, sharedGeometry } from './nearby.js'
import { toSun } from './sky.js'
import { riverSun } from './trails/sun.js'
import { haze } from './haze.js'
import { surveyPatches } from './river/terrain.js'
import { atlas } from './atlas.js'
import { cityShadows } from './city-shadows.js'
import { streets } from './streets.js'
import { detailController } from './detail.js'
import { compact, fittings } from './quality.js'
import * as shapes from './district-shapes.js'
import { Group, ImageLoader, PerspectiveCamera, Scene, Texture } from 'three'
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
  const lens = new PerspectiveCamera()
  lens.layers.enable(1)
  function warm(root) {
    root.updateMatrixWorld(true)
    const bound = renderer.getRenderTarget()
    if (draw.target) renderer.setRenderTarget(draw.target)
    const compiled = renderer.compileAsync(root, lens, scene)
    renderer.setRenderTarget(bound)
    return compiled
  }
  let primed = primer(shapes, scene, renderer)
  const tools = { surfaces, T: shapes, renderer, warm, budget: 4, toSun, compact, batch, canvasMap, materials: m, night: phase, seedRandom, sharedGeometry, surface, V }
  const districts = districtController(local, nearby, tools, catalog)
  const close = detailController(scene, renderer)
  const detail = fittings(scene, renderer, local)
  let night
  return {
    ready,
    districts,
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
      const loading = districts.update(eye.position, settle)
      const pendingDetail = nearby(eye.position, visible ? eye.projectionMatrix.elements[5] * 0.6 : 0, view, settle)
      local.visible = visible
      if (visible) sky.reflect(scene, eye)
      draw(scene, eye, night)
      primed?.()
      primed = null
      return loading || pendingDetail
    },
  }
}
