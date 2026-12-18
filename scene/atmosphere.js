import * as T from 'three'
import { skyDome, toSun } from './sky.js'
import { terrain } from './terrain.js'
import { river } from './water.js'
import { stableShadows } from './shadows.js'

export function atmosphere(scene, renderer, local, maps, shadows) {
  const sun = new T.DirectionalLight(0xffe2b4, 4.2)
  const ambient = new T.HemisphereLight(0xcfe5ff, 0x9b8e7a, 1.7)
  sun.target.position.set(18, 6, 45)
  sun.position.copy(sun.target.position).addScaledVector(toSun, 204)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -150, right: 150, bottom: -83, top: 74, near: 3, far: 457 })
  sun.shadow.mapSize.set(4096, 2048)
  sun.shadow.bias = -0.000085
  sun.shadow.normalBias = 0.046
  scene.add(sun, sun.target, ambient)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const night = { value: 0 },
    time = { value: 0 }
  const { focus, light } = skyDome(scene, renderer, night, time, maps)
  river(local, renderer, night, time, terrain(local, maps, night, shadows), shadows)
  stableShadows(scene)
  let lighting
  const accent = new T.PointLight(0xff9743, 80, 23)
  accent.position.set(1.5, 16, 5.6)
  scene.add(accent)
  // The mirror takes a second view of this same scene. Keep all lights
  // but leave subpixel trim and fasteners in the main view and shadows.
  scene.traverse(obj => {
    if (!obj.geometry?.userData.fine && !obj.material?.userData?.fitting) obj.layers.enable(1)
  })
  function update(t, n) {
    time.value = t
    if (n === lighting) return
    lighting = n
    night.value = Number(n)
    light(n)
    // The number of lights is part of the shader key. Dip the light
    // without changing the programs needed by the rest of the city.
    accent.intensity = n ? 80 : 0
    sun.intensity = n ? 0.115 : 6.46
    sun.color.set(n ? 0xa1beff : 0xffd6a4)
    ambient.intensity = n ? 0.28 : 0.52
    ambient.color.set(n ? 0x96bfff : 0xb5d4ff)
    scene.fog = new T.FogExp2(n ? 0x414965 : 0xa7b1bb, n ? 0.00119 : 0.00096)
  }
  return { update, focus }
}
