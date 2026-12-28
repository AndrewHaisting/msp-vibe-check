import { compact } from './quality.js'
import * as T from 'three'
import { seedRandom, V } from './model.js'
import { signFinish, weather } from './enamel.js'
import { looks } from './library/finishes.js'

function socketRings(bulbs, ivory) {
  const scale = 96, width = 16 * scale, height = 6 * scale, data = new Uint8Array(width * height)
  const reach = Math.ceil(.06 * scale)
  for (const [x, y] of bulbs) {
    const u = x * scale + width / 2 - .5, v = y * scale + height / 2 - .5
    for (let j = Math.floor(v - reach); j <= v + reach; j++) for (let i = Math.floor(u - reach); i <= u + reach; i++) {
      if (i < 0 || j < 0 || i >= width || j >= height) continue
      const ring = 1 - T.MathUtils.smoothstep(Math.hypot(i - u, j - v) / scale, .021, .054)
      data[j * width + i] = Math.max(data[j * width + i], 255 * ring)
    }
  }
  weather(ivory, { textures: { rings: { width, height, channels: 1, data } }, coat: 'diffuseColor.rgb*=1.-vec3(.37,.46,.51)*texture2D(rings,.5+stationP.xy/vec2(16.,6.)).r;\n' })
}

function sockets() {
  const rings = [
    [0.031, -0.003, 0x2b2422],
    [0.03, 0.002, 0x635441],
    [0.024, 0.005, 0x40302a],
    [0.022, 0.015, 0x39291c],
    [0.021, 0.019, 0x9b805e],
    [0.012, 0.019, 0x473530],
  ]
  const collar = new T.LatheGeometry(
    rings.map(([r, h]) => new T.Vector2(r, h)),
    compact ? 4 : 8,
  ).rotateX(Math.PI / 2)
  const colors = new T.BufferAttribute(new Float32Array(collar.attributes.position.count * 3), 3)
  const tints = rings.map((row) => new T.Color(row[2]))
  for (let i = 0; i < colors.count; i++) {
    const { r, g, b } = tints[i % rings.length]
    colors.setXYZ(i, r, g, b)
  }
  collar.userData.inspectionRange = 52
  return collar.setAttribute('color', colors)
}

export function fitBulbs(group, rig, spill, bulbs, ivory, faces, faceZ) {
  const collar = sockets()
  const seat = signFinish(0xffffff, { roughness: 0.49, metalness: 0.26, vertexColors: true })
  const frost = signFinish(0xf4f4f2, { roughness: 0.36 })
  frost.userData.keepLights = true
  seat.userData.fitting = frost.userData.fitting = true
  const radius = 0.0226,
    arc = Math.PI - Math.asin(0.013 / radius)
  const dome = new T.SphereGeometry(radius, compact ? 5 : 9, compact ? 3 : 5, 0, 2 * Math.PI, 0, arc).rotateX(
    Math.PI / 2,
  )
  dome.userData.mirror = new T.SphereGeometry(radius * 1.08, 5, 2, 0, 2 * Math.PI, 0, arc).rotateX(Math.PI / 2)
  if (!compact) {
    dome.userData.proxy = new T.SphereGeometry(radius, 6, 3, 0, 2 * Math.PI, 0, arc).rotateX(Math.PI / 2)
    dome.userData.focus = 1 / 13
  }
  const height = 0.0185 - Math.cos(arc) * radius
  const one = V(1, 1, 1)
  frost.userData.look = looks.frosted + looks.quiet
  const random = seedRandom(9722),
    colorSample = seedRandom(17250)
  for (const [x, y] of bulbs) {
    const gain = (1 - 0.21 * random()) * (random() < 0.022 ? 0.033 : 1)
    const tone = 1 - 0.225 * random()
    const tint = new T.Color(1, tone, tone * tone)
    const hue = colorSample()
    if (hue < 0.011) tint.lerp(new T.Color(0.022, 0.87, 0.43), 0.86)
    else if (hue < 0.018) tint.lerp(new T.Color(0.97, 0.01, 0.26), 0.86)
    tint.multiplyScalar(gain)
    rig.place(collar, seat, V(x, y, faceZ), one)
    rig.place(dome, frost, V(x, y, faceZ + height), one, undefined, tint)
    spill.dot(x, y, tint)
  }
  socketRings(bulbs, ivory)
  return (night) => {
    frost.emissive.set(night ? 0xffce80 : 0).multiplyScalar(6.4)
  }
}
