import * as T from 'three'
import { skyDome, toSun } from './sky.js'
import { river } from './water.js'
import { stableShadows } from './shadows.js'
import { canopyLight } from './parkway/dapple.js'

export async function atmosphere(scene, renderer, textures) {
  const sun = new T.DirectionalLight(0xffe2b4, 4.2)
  const ambient = new T.HemisphereLight(0xcfe5ff, 0x9b8e7a, 1.7)
  sun.target.position.set(186, 6, 101)
  sun.position.copy(sun.target.position).addScaledVector(toSun, 304)
  sun.castShadow = true
  // Layer 3 renders just the sun, with both sets of scene casters.
  sun.layers.enable(3)
  sun.shadow.camera.layers.enable(1)
  Object.assign(sun.shadow.camera, { left: -232, right: 310, bottom: -121, top: 127, near: 3, far: 637 })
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
  // The one-time leaf projection samples the actual alpha atlas.
  const [switchSky] = await Promise.all([skyDome(scene, renderer, night, time), textures])
  canopyLight(scene, renderer, time, night)
  river(scene, renderer, night, time)
  stableShadows(scene)
  let lighting
  const accent = new T.PointLight(0xff9743, 80, 23)
  accent.position.set(1.5, 16, 5.6)
  scene.add(accent)
  return (t, n) => {
    time.value = t
    if (n === lighting) return
    lighting = n
    night.value = Number(n)
    switchSky(n)
    // Keep a single shader variant through both lighting states.
    accent.intensity = n ? 80 : 0
    sun.intensity = n ? 0.115 : 6.46
    sun.color.set(n ? 0xa1beff : 0xffd6a4)
    ambient.intensity = n ? 0.28 : 0.52
    ambient.color.set(n ? 0x96bfff : 0xb5d4ff)
    scene.fog = new T.FogExp2(n ? 0x414965 : 0xa7b1bb, n ? 0.00119 : 0.00096)
  }
}
