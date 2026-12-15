import * as T from 'three'
import { V, canvasMap } from './model.js'
import { skyDome, toSun } from './sky.js'
import { river } from './water.js'
import { signCenter } from './sign.js'

export async function atmosphere(scene, renderer, m, fixtures) {
  const sun = new T.DirectionalLight(0xffe2b4, 4.2)
  const ambient = new T.HemisphereLight(0xcfe5ff, 0x9b8e7a, 1.7)
  sun.target.position.set(24, 6, 28)
  sun.position.copy(sun.target.position).addScaledVector(toSun, 204)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -133, right: 133, bottom: -66, top: 66, near: 3, far: 457 })
  sun.shadow.mapSize.set(4096, 2048)
  sun.shadow.bias = -0.000085
  sun.shadow.normalBias = 0.046
  sun.shadow.radius = 2.6
  scene.add(sun, sun.target, ambient)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const night = { value: 0 },
    time = { value: 0 }
  const switchSky = await skyDome(scene, renderer, night, time)
  river(scene, night, time)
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
  const glowMat = new T.SpriteMaterial({
    map: glow,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  for (const xyz of fixtures) {
    const s = new T.Sprite(glowMat)
    s.position.set(...xyz)
    s.scale.setScalar(1.28)
    lamps.add(s)
  }
  const accent = new T.PointLight(0xff9743, 80, 23)
  accent.position.set(1.5, 16, 5.6)
  lamps.add(accent)
  for (const x of [39, 60, 81]) {
    const flood = new T.PointLight(0xffc176, 340, 34)
    flood.position.set(x, 15, -16)
    lamps.add(flood)
  }
  scene.add(lamps)
  return (t, n) => {
    time.value = t
    if (n === lighting) return
    lighting = n
    night.value = Number(n)
    switchSky(n)
    lamps.visible = n
    m.light.color.setScalar(n ? 4 : 1)
    sun.intensity = n ? 0.115 : 5.85
    sun.color.set(n ? 0xa1beff : 0xffc489)
    ambient.intensity = n ? 0.28 : 0.74
    ambient.color.set(n ? 0x96bfff : 0xcaddff)
    scene.fog = new T.FogExp2(n ? 0x414965 : 0xcbc5ba, n ? 0.00119 : 0.00109)
  }
}
