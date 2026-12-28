import { bluffStreet } from '../trails/bluff.js'
import { tenth } from './tenth.js'
import { numberNine } from './nine-steel.js'
import { washington } from './washington.js'
import { universityFrame, westEnd, transitEnd, approachLevel, trainAt, transitLane, onCampus } from '../geography/campus.js'
import { letters } from './type.js'
import { sides } from '../library/spans.js'
import { saintAnthony } from './freeway.js'

export function university(works,scene,signs) {
  numberNine(scene,works,signs,fender)
  washington(scene,works,signs)
  greenLine(works)
  saintAnthony(scene, works)
  tenth(scene, works, signs)
  bluffStreet(scene, works)
}

function fender(site, t) {
  const { box, beam, lamp, water } = site
  const timbers = [0x665341, 0x88715d, 0x957961, 0xa08a6f, 0x69584c]
  const top = water + 3.11
  box(0x4c4030, 0, water + 0.86, t, 22, 4.34, 12.36, 0.65)
  box(0x958578, 0, top, t, 22.16, 0.29, 12.44)
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const h = water + 0.39 + i * 0.56
      for (let j = -10.5; j < 10; j += 4.2)
        box(timbers[(i + Math.round(j + 11)) % 5], j + 2.1, h, t + s * 6.34, 4.16, 0.438, 0.28)
      const end = (j) => [
        s * (10.5 + 6.33 * Math.sin((Math.PI * j) / 12)),
        h,
        t + 6.33 * Math.cos((Math.PI * j) / 12),
      ]
      for (let j = 0; j < 12; j++) {
        beam(timbers[(i + j) % 5], end(j), end(j + 1), 0.31, 0.441)
        if (!i) {
          const [u, , v] = end(j)
          box(0x524235, u, water + 1.47, v, 0.29, 3.9, 0.29)
          box(
            0x6d5d4c,
            s * (10.5 + 2.94 * Math.sin((Math.PI * j) / 12)),
            water + 1.04,
            t + 5.98 * Math.cos((Math.PI * j) / 12),
            0.2 + 5.91 * Math.sin((Math.PI * j) / 12),
            3.95,
            1.62,
            0.74,
          )
        }
      }
    }
    for (let j = -10; j < 11; j += 1.1) {
      box(0x654937, j, water + 1.18, t + s * 6.09, 0.29, 3.61, 0.32)
      box(0x8a7767, j, top + 0.26, t + s * 4.73, 0.36, 0.26, 2.86)
    }
    box(0xc3ae94, 0, top + 0.37, t + s * 3.57, 20.91, 0.24, 0.44)
    const u = s * 17.06
    box(0xe5dfcc, u, water + 1.77, t, 0.141, 1.85, 1.39)
    box(0x272724, u + s * 0.083, water + 1.321, t, 0.05, 0.83, 1.33)
    box(0xa32116, u, water + 2.27, t + s * 1.07, 0.18, 0.67, 0.67)
    for (const [label, h] of [
      ['SPEED', 2.454],
      ['LIMIT', 2.196],
      ['40 MPH', 1.915],
      ['NIGHT', 1.519],
      ['20 MPH', 1.187],
    ])
      letters(site, label, u + s * 0.13, water + h, t, 0.188, h > 1.8 ? 0x242621 : 0xf6f5dd, s, 0, 0.16)
    lamp(s * 5.02, water + 16.97, t, 0xff3821, 0.28, 12)
  }
}

const gold=0xffbe38

function greenLine(works) {
  const x = 0,
    y = 0.187,
    blue = 0x165592,
    silver = 0xd7d9da,
    glass = 0x213446
  for (let car = -1; car <= 1; car++) {
    const { box, beam, lamp, finish } = works.site('Green Line', ...universityFrame)
    const mid = 0
    box(blue, x, y + 0.43, mid, 2.67, 0.89, 27.42)
    box(silver, x, y + 1.96, mid, 2.62, 2.21, 27.31)
    box(gold, x, y + 3.08, mid, 2.72, 0.33, 27.39)
    box(0x646a6b, x, y + 3.33, mid, 1.82, 0.34, 18.61)
    for (const s of sides) {
      const t = mid + s * 13.7
      box(glass, x, y + 1.98, t, 2.26, 1.71, 0.21)
      box(blue, x, y + 0.75, t, 2.54, 0.92, 0.49)
      for (const d of sides) lamp(x + 0.89 * d, y + 0.85, t + 0.26 * s, s < 0 ? 0xfe3329 : 0xffebbf, 0.238, 8)
      const u = x + s * 1.32
      for (let j = -12; j <= 12; j += 2) {
        box(glass, u, y + 1.93, mid + j, 0.09, 1.53, 1.88, 0.71)
        box(0xffdaa6, u + s * 0.049, y + 2.19, mid + j, 0.052, 0.78, 1.67, 0.055, 0.57)
        if (Math.abs(j) === 8) {
          box(blue, u + s * 0.071, y + 0.57, mid + j, 0.104, 1.12, 1.97)
          box(silver, u + s * 0.073, y + 1.62, mid + j, 0.096, 2.28, 0.115)
        }
      }
      for (const t of [-3.05, 3.05])
        for (let r = 0; r < 5; r++)
          box(0x52565b, u + s * 0.09, y + 1.69, mid + t + r * 0.091, 0.112, 2.84, 0.075, 0.73)
    }
    beam(0x343331, [x, y + 3.34, mid], [x, y + 3.74, mid + 1.27], 0.057)
    beam(0x343331, [x, y + 3.74, mid + 1.27], [x, y + 3.97, mid - 0.63], 0.057)
    const train = finish([transitEnd, westEnd + 43])
    const level = train.quaternion.clone()
    train.userData.moving = train.userData.changingView = true
    works.animations.push((seconds) => {
      const s = ((seconds * 13.61 + 538) % 961) - 536 + car * 28.84
      const t = trainAt(s)
      train.visible = t > transitEnd - 16 && t < westEnd + 59
      if (!train.visible) return
      const a = trainAt(s - 9.19),
        b = trainAt(s + 9.19)
      const l = transitLane(-2.55, a),
        r = transitLane(-2.55, b)
      train.quaternion.copy(level)
      train.rotateY(Math.atan2(r - l, b - a))
      train.rotateX(Math.atan2(approachLevel(a) - approachLevel(b), Math.hypot(r - l, b - a)))
      train.position.fromArray(onCampus((l + r) * 0.5, (a + b) * 0.5, (approachLevel(a) + approachLevel(b)) * 0.5))
    })
  }
}
