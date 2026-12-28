import { washington } from './washington.js'
import { universityFrame, westEnd, transitEnd, approachLevel, trainAt, transitLane, onCampus } from '../geography/campus.js'
import { sides } from '../library/spans.js'

export function university(works,scene,signs) {
  washington(scene,works,signs)
  greenLine(works)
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
