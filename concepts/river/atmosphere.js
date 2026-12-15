import * as T from 'three'
import { V, canvasMap } from './model.js'
import { skyDome, toSun } from './sky.js'
import { river } from './water.js'
import { stableShadows } from './shadows.js'
import { signCenter } from './sign.js'

export async function atmosphere(scene, renderer) {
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
  const switchSky = await skyDome(scene, renderer, night, time)
  river(scene, renderer, night, time)
  stableShadows(scene)
  let lighting
  const glow = canvasMap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.1, '#ffedb67a')
    g.addColorStop(0.37, '#ffcb6938')
    g.addColorStop(1, '#ffbc6600')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const lamps = new T.Group()
  const aura = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: 0xff7022,
      opacity: 0.062,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  aura.position.copy(signCenter).add(V(0.42, 0, 1.55))
  aura.scale.set(26, 22, 1)
  lamps.add(aura)
  const accent = new T.PointLight(0xff9743, 80, 23)
  accent.position.set(1.5, 16, 5.6)
  lamps.add(accent)
  scene.add(lamps)
  return (t, n) => {
    time.value = t
    if (n === lighting) return
    lighting = n
    night.value = Number(n)
    switchSky(n)
    lamps.visible = n
    sun.intensity = n ? 0.115 : 6.46
    sun.color.set(n ? 0xa1beff : 0xffd6a4)
    ambient.intensity = n ? 0.28 : 0.52
    ambient.color.set(n ? 0x96bfff : 0xb5d4ff)
    scene.fog = new T.FogExp2(n ? 0x414965 : 0xa7b1bb, n ? 0.00119 : 0.00096)
  }
}
