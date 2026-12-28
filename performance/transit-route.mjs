import { climb } from '../scene/ascent.js'
import { tylerFloor } from '../scene/places/tyler/ground.js'

export function transitRoute() {
  const x = -661.66, z = -1998.2
  const park = [-1137, .6510638297872341, 62, .02, -.24]
  const block = [x, tylerFloor(x, z), z, -.5388, .06]
  const heading = Math.atan2(x - park[0], park[2] - z)
  const distance = Math.hypot(x - park[0], z - park[2])
  const steps = Math.ceil(distance * 60 / 110)
  const path = []
  const mix = (a, b, t) => a + t * (b - a)
  const smooth = t => t * t * (3 - 2 * t)
  let night = false

  function add(name, site, height, yaw, pitch, through = 0) {
    const [x, ground, z] = site
    path.push({ name, x: x + through * 9, y: ground + height, z: z - through * 19, yaw, pitch, night })
  }

  function vertical(name, site, from, to, yaw, pitch, canopy = false) {
    const start = path.at(-1)
    const y0 = site[1] + from, y1 = site[1] + to
    let y = y0
    while (y !== y1) {
      const amount = smooth(Math.min(1, Math.max(0, (y - 32) / 218)))
      const next = climb.height(climb.seconds(y) + Math.sign(to - from) * (1 + 2 * amount) / 60)
      y = from < to ? Math.min(y1, next) : Math.max(y1, next)
      const t = smooth((y - y0) / (y1 - y0))
      const swing = canopy ? Math.sin(Math.PI * Math.min(1, (y - y0) / 14)) ** 2 : 0
      add(name, site, y - site[1], mix(start.yaw, yaw, t), mix(start.pitch, pitch, t), swing)
    }
  }

  function turn(name, site, height, yaw, pitch, count) {
    const start = path.at(-1)
    for (let i = 1; i <= count; i++) {
      const t = smooth(i / count)
      add(name, site, height, mix(start.yaw, yaw, t), mix(start.pitch, pitch, t))
    }
  }

  function cross(name, a, b, height, yaw, pitch) {
    for (let i = 1; i <= steps; i++) {
      const t = i / steps
      const pan = Math.max(0, Math.min(1, (t - .34) * 12))
      const glance = .5 - .5 * Math.cos(2 * Math.PI * pan)
      add(name, a.map((v, k) => mix(v, b[k], t)), height, yaw + Math.PI * glance, pitch)
    }
  }

  for (let i = 0; i < 240; i++) add('arrive', park, 1.65, park[3], park[4])
  vertical('canopy', park, 1.65, 40, heading, -.86, true)
  vertical('park 150', park, 40, 150, heading, -1.15)
  vertical('park 400', park, 150, 400, heading, -1.35)
  turn('north', park, 400, heading, -.43, 45)
  cross('high flight', park, block, 400, heading, -.43)
  turn('block 400', block, 400, block[3], -1.36, 45)
  vertical('block 150', block, 400, 150, block[3], -1.22)
  vertical('block 40', block, 150, 40, block[3], -.82)
  vertical('sidewalk', block, 40, 1.65, block[3], block[4])
  turn('street', block, 1.65, block[3], block[4], 90)
  path.at(-1).districts = { tyler: true }
  night = true
  turn('street turn', block, 1.65, heading - Math.PI, .12, 45)
  vertical('lights', block, 1.65, 40, heading - Math.PI, -.27)
  cross('low flight', block, park, 40, heading - Math.PI, -.27)
  turn('river turn', park, 40, park[3], -.86, 45)
  vertical('landing', park, 40, 1.65, park[3], park[4])
  turn('return', park, 1.65, park[3], park[4], 90)
  path.at(-1).districts = { tyler: false }
  return path
}
