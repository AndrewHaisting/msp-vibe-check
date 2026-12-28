import { ashlar } from './library/ashlar.js'
import { masonry } from './library/masonry.js'
import { printMaterial } from './library/print.js'
import { aluminum, castPanel } from './library/aluminum.js'
import { tunnelLining } from './library/tunnel-lining.js'
import { glazing } from './library/glazing.js'
import { wearingCourse } from './library/deck-surface.js'
import { residentTiles } from './engine/resident.js'
import { avenueMaterials } from './library/avenue.js'
import { buildingMaterials } from './library/building.js'
import { promenade } from './library/promenade.js'
import { surfaceMaps } from './engine/material-maps.js'
import { lampLight } from './library/lamp-light.js'
import { frontageMaterial } from './library/frontage.js'
import { pathMaterial } from './library/paths.js'
import { curtain } from './library/curtain.js'
import { stainless } from './library/stainless.js'
import { netting } from './library/netting.js'
import { cascade } from './library/cascade.js'
import { amber } from './library/amber.js'
import { district } from './river/survey.js'
import { treeMaps } from './library/leaves.js'
import { treeCover } from './engine/groves.js'
import { programs, tiles, sites } from './engine/catalog.js'
import { primer } from './library/fabric.js'
import { stream } from './engine/stream.js'
import { walkways } from './geography/floors.js'
import { nearbyController } from './nearby.js'
import { toSun } from './environment/sky.js'
import { riverSun } from './environment/sun.js'
import { haze } from './environment/haze.js'
import { surveyPatches } from './river/terrain.js'
import { atlas } from './environment/atlas.js'
import { cityShadows } from './environment/city-shadows.js'
import { streets } from './environment/street-map.js'
import { detailController } from './detail.js'
import { compact, fittings } from './quality.js'
import { Group, PerspectiveCamera, Scene } from 'three'
import { camera, constrain, nearPlane, farPlane } from './navigation.js'
import { materials } from './model.js'
import { bridge } from './bridge.js'
import { landmark } from './sign.js'
import { landscape } from './landscape.js'
import { atmosphere } from './environment/atmosphere.js'
import { film } from './film.js'

export async function createWorld(renderer) {
  const scene = new Scene()
  const draw = film(renderer)
  const imagery = atlas(renderer)
  const { maps, skyReady, ready, approach, settle: prepareMaps } = imagery
  const local = new Group()
  scene.add(local)
  const surfaces = surfaceMaps(renderer)
  const { texture } = surfaces
  await new Promise(resolve => setTimeout(resolve, 0))
  const m = materials(texture)
  const structure = bridge(local, m)
  const sign = landmark(local, m, renderer)
  const shadows = cityShadows(renderer)
  const pavement = streets(renderer)
  maps.streetMap = pavement.map
  const phase = { value: 0 }, clock = { value: 0 }
  const sky = atmosphere(scene, renderer, maps, phase, await imagery.illumination)
  const sun = riverSun(renderer, toSun, sky.shadow)
  local.userData.sun = sun.uniforms
  const lens = new PerspectiveCamera()
  lens.layers.enable(1)
  sky.update(0, true)
  const { root, release, primeShapes, materials: finishes } = primer(scene, renderer, programs, { amber: amber(phase), cascade: cascade(phase, clock) })
  draw.compile(root, lens, scene)
  const foliage = treeMaps(texture)
  const resident = residentTiles(tiles, sites)
  const land = landscape(local, m, texture, maps, shadows, phase, foliage, resident)
  const trees = treeCover(local, tiles, foliage, clock, phase)
  const casting = castPanel()
  Object.assign(finishes, trees?.materials, masonry(local, phase), buildingMaterials(m, phase), avenueMaterials(m, phase),
    promenade(m, phase, clock), lampLight(phase), {
    frontage: frontageMaterial(m.stone.map, phase),
    paving: pathMaterial(local, phase), wearing: wearingCourse(local, phase, casting),
    aluminum: aluminum(local, phase, casting), lining: tunnelLining(local, phase),
    ashlar: ashlar(local, phase), print: printMaterial(local, phase), netting: netting(local, phase),
    glazing: glazing(phase), curtain: curtain(maps, phase), folded: stainless(local, maps, phase),
  })
  resident.mount(local, finishes)
  primeShapes()
  sun.gather(local)
  const reflect = sky.finish(local, shadows, finishes)
  const cover = surveyPatches(local, maps, shadows, phase)
  const nearby = nearbyController(scene)
  const floors = walkways(local.userData.ground)
  const districts = stream(local, { renderer, trees, resident, sun, cover, maps: surfaces, walkways: floors, materials: finishes, toSun, compact, night: phase, survey: district(maps, shadows, phase) })
  const close = detailController(scene, renderer)
  const detail = fittings(scene, renderer, local)
  draw.compile(scene, lens)
  await skyReady
  if (!renderer.getContext().isContextLost()) {
    shadows.bake()
    sun.bake()
    local.visible = false
    renderer.setRenderTarget(draw.target ?? null)
    renderer.render(scene, lens)
    renderer.setRenderTarget(null)
    renderer.shadowMap.needsUpdate = true
    local.visible = true
  }
  release()
  await surfaces.ready()
  let night, refreshing = false
  return {
    ready,
    districts,
    prepareMaps,
    get status() {
      return imagery.failed ? { state: 'failed' } : districts.status
    },
    retry() {
      districts.retry()
      imagery.retry()
    },
    get fogDensity() {
      return scene.fog.density
    },
    camera,
    metersPerUnit: 1,
    constrain: (point, previous) => constrain(point, previous, floors),
    update(seconds, nextNight) {
      if (night !== nextNight) {
        night = nextNight
        structure.setNight(night)
        sign(night)
      }
      clock.value = seconds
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
      const near = Math.min(nearPlane(eye.position), districts.near(eye.position))
      const far = farPlane(height)
      if (eye.near !== near || eye.far !== far) {
        eye.near = near
        eye.far = far
        eye.updateProjectionMatrix()
      }
      scene.fog.density = haze(height, night)
      cover(height)
      const globalMaps = approach(eye.position)
      const visible = sky.focus(eye)
      let view, planting
      if (visible || renderer.shadowMap.needsUpdate) {
        local.visible = true
        const baking = renderer.shadowMap.needsUpdate
        planting = detail(eye, settle)
        view = close(eye)
        if (baking && !renderer.shadowMap.needsUpdate) planting = detail(eye, settle) || planting
      }
      const loading = districts.update(eye)
      const pendingDetail = nearby(eye.position, visible ? eye.projectionMatrix.elements[5] * 0.6 : 0, view, settle)
      local.visible = visible
      const pending = Boolean(loading || pendingDetail || globalMaps || planting)
      if (visible) reflect(scene, eye, settle || (refreshing && !pending))
      refreshing = pending
      draw(scene, eye, night)
      return pending
    },
  }
}
