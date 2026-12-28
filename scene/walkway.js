import * as T from 'three'
import { surface, seedRandom } from './model.js'
import { directions, rail, start, end, pitch, firstPost, postSpacing } from './geography/hennepin.js'
import { assembly, cast } from './deck.js'
import { nearDetail } from './detail.js'
import { scrollwork } from './ironwork.js'
import { concrete, railPaint, roadPaint } from './finishes.js'

function pavement(parent, m, castStone, night) {
  const { run, finish } = assembly(parent)
  const paint = roadPaint(m, night)
  const random = seedRandom(1444)
  for (let j = 32; j < 37; j++)
    run(castStone, 0, -.365, start + (j + .5) * pitch, 4.19, .256, pitch + .008, 0xb3b4ad)
  for (const side of directions) {
    for (let j = -4; j < 37; j++) {
      const a = start + j * pitch,
        z = a + pitch * 0.5
      run(castStone, side * 8.98, -0.353, z, 13.78, 0.235, pitch + 0.004, 0xc3c4c0)
      run(castStone, side * 2.31, 0.12, z, 0.44, 0.77, pitch + 0.003)
      run(castStone, side * 2.35, -0.108, z, 0.55, 0.25, pitch + 0.003)
      for (const [lane, width] of [
        [2.82, 0.1],
        [6.56, 0.085],
        [10.18, 0.085],
        [14.57, 0.11],
      ]) {
        run(paint, side * lane, -0.232, z, width, 0.006, lane < 3 || lane > 14 ? pitch + 0.003 : 3.05)
      }
      run(castStone, side * 18.08, -0.3, z, 4.47, 0.375, pitch + 0.004)
      run(castStone, side * 20.31, -0.24, z, 0.22, 0.296, pitch + 0.004)
      for (let i = 0; i < 3; i++) {
        const p = a + ((i + 0.5) * pitch) / 3
        const tone = new T.Color(0xf1f2ed).multiplyScalar(0.93 + random() * 0.11)
        run(castStone, side * 18.135, -0.068, p, 4.57, 0.136, pitch / 3 - 0.009, tone)
        run(m.dark, side * 18.135, -0.02, p - pitch / 6, 4.53, 0.022, 0.028)
      }
      if (j % 2 === 0) {
        run(m.dark, side * 15.66, -0.229, z, 0.33, 0.017, 0.75)
        for (let n = -5; n <= 5; n++)
          run(m.girder, side * 15.66, -0.218, z + n * 0.066, 0.32, 0.018, 0.03, 0x85837d)
      }
    }
    for (const z of [firstPost, firstPost + postSpacing * 10, firstPost + postSpacing * 20]) {
      run(m.dark, side * 18.13, 0.003, z, 4.57, 0.009, 0.155)
      for (const d of directions) {
        run(m.girder, side * 18.13, 0.01, z + 0.05 * d, 4.57, 0.015, 0.069, 0xafac9c)
        for (let k = 0; k < 19; k++)
          run(m.dark, side * (15.97 + k * 0.232), 0.018, z + 0.05 * d, 0.02, 0.006, 0.019)
      }
    }
  }
  finish(mat => mat === castStone)
}

export function walkway(parent, m, night) {
  const castStone = concrete(m, night)
  castStone.userData.sunCaster = true
  const enamel = railPaint(m, night)
  const zinc = surface(0x8f8979, { metalness: 0.78, roughness: 0.44 })
  pavement(parent, m, castStone, night)
  const detail = scrollwork(14)
  const distant = scrollwork(2)
  const pier = cast([
    [-0.25, 0.438, 0.486, 0.042],
    [0.685, 0.438, 0.486, 0.042],
    [0.72, 0.42, 0.466, 0.042],
    [1.47, 0.42, 0.466, 0.042],
    [1.507, 0.361, 0.404, 0.037],
    [1.531, 0.237, 0.282, 0.026],
  ])
  const rubRail = new T.CylinderGeometry(0.5, 0.5, 1, 24).rotateX(Math.PI / 2)
  const lock = new T.CylinderGeometry(0.013, 0.013, 0.016, 6).rotateX(Math.PI / 2)
  const bolt = new T.CylinderGeometry(0.5, 0.5, 1, 6)
  const plate = new T.CylinderGeometry(0.5, 0.5, 1, 14)
  nearDetail(rubRail, 46, new T.CylinderGeometry(0.5, 0.5, 1, 6).rotateX(Math.PI / 2))
  for (const shape of [lock, bolt, plate]) nearDetail(shape, 30)
  const random = seedRandom(3171)
  const barrier = cast([
    [0, 0.345, 1, 0.006],
    [0.655, 0.345, 1, 0.006],
    [0.686, 0.286, 1, 0.006],
  ])
  const parapet = assembly(parent)
  function section({ run }, { member }, side, a, b, near) {
    const x = side * rail
    const spacing = b - a
    const z = (a + b) * 0.5
    const interval = spacing - 0.474
    const count = 16
    const step = (interval - 0.064) / count
    const tint = new T.Color(0xfffefa).multiplyScalar(0.85 + 0.15 * random())
    parapet.member(pier, castStone, x, 0, a, 1, 1, 1, tint)
    parapet.member(barrier, castStone, x, 0, z, 1, 1, spacing - 0.47, tint)
    member(rubRail, enamel, x, 1.424, z, 0.104, 0.104, interval + 0.02)
    run(enamel, x, 1.366, z, 0.075, 0.029, interval + 0.015, 0xb2bec1)
    run(enamel, x, 0.762, z, 0.075, 0.04, interval + 0.02, 0xc8d1cd)
    for (let i = 0; i < count; i++) {
      const p = z + (i + 0.5 - count / 2) * step
      member(near ? detail : distant, enamel, x, 0.78, p, 1, 0.574, step)
      if (near) {
        run(enamel, x, 0.79, p, 0.084, 0.035, 0.039, 0xa2b5b9)
        run(enamel, x, 0.786, p - step * 0.5, 0.072, 0.018, 0.036, 0x8d9e97)
      }
    }
    for (let n = -2; n <= 2; n++) {
      const p = z + 4 * n * step
      run(enamel, x, 1.046, p, 0.082, 0.69, 0.047)
      run(enamel, x, 0.713, p, 0.151, 0.036, 0.211, 0xb9b9ad)
      run(m.rust, x, 0.691, p, 0.162, 0.01, 0.217)
      if (!near) continue
      for (const d of directions) {
        member(plate, zinc, x, 0.734, p + 0.079 * d, 0.04, 0.009, 0.04)
        member(bolt, zinc, x, 0.747, p + 0.079 * d, 0.029, 0.02, 0.026)
      }
      if (Math.abs(n) === 2) {
        const h = p + Math.sign(n) * 0.032
        run(zinc, x, 1.41, h, 0.166, 0.14, 0.045, 0xb8b6b1)
        for (const d of directions)
          for (const v of directions)
            member(
              lock,
              zinc,
              x + 0.066 * d,
              1.414 + v * 0.048,
              h - 0.029 * Math.sign(n),
              1,
              1,
              1,
              0x817364,
            )
      }
    }
    if (near) {
      for (const s of directions) run(enamel, x + 0.027 * s, 1.378, z, 0.01, 0.011, interval, 0x87949a)
      run(zinc, x + side * 0.185, 0.35, z, 0.011, 0.011, spacing)
    }
  }
  for (const side of directions) {
    const supports = assembly(parent)
    for (let i = 0; i < 20; i += 5) {
      const panel = assembly(parent)
      for (let n = i; n < i + 5; n++) {
        const a = firstPost + postSpacing * n
        section(supports, panel, side, a, a + postSpacing, side < 0 && a < 88)
      }
      panel.finish(() => false)
    }
    supports.finish(() => false)
    const { member, run, finish } = assembly(parent)
    member(pier, castStone, rail * side, 0, firstPost + postSpacing * 20, 1, 1, 1)
    for (const [a, b] of [
      [start - 30.48, start - 5.92],
      [end + 5.92, end + 90],
    ]) {
      const units = Math.ceil((b - a) / postSpacing)
      for (let i = 0; i < units; i++) {
        const t = (b - a) / units,
          p = a + t * i
        member(pier, castStone, rail * side, 0, p, 1, 1, 1)
        member(barrier, castStone, rail * side, 0, p + t * 0.5, 1, 1, t - 0.45)
        member(rubRail, enamel, rail * side, 1.426, p + t * 0.5, 0.103, 0.103, t)
        for (let j = 1; j < 16; j++)
          run(enamel, rail * side, 1.042, p + (t * j) / 16, 0.058, 0.72, 0.048)
      }
    }
    finish(mat => mat === castStone)
  }
  parapet.finish()
}
