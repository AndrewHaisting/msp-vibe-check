import { numberNine } from './nine-steel.js'
import { washington } from './washington.js'
import { universityFrame, westEnd, transitEnd, approachLevel, trainAt, transitLane, onCampus } from '../trails/campus.js'
import { letters } from './type.js'
import { sides, signals, approaches } from './spans.js'
import { web, shaft, sections, pavement, arcade } from './profiles.js'

const pearl = 0xd2d1ca,
  stone = 0xb3a994
function saintAnthony(site) {
  const { box, loft, shadow, finish, water, lamp } = site
  const y = 13.03,
    main = [-100, 53.62]
  for (const side of sides) {
    const mid = side * 14.31 - 1.14
    pavement(site, -228, 154, y, 27.53, {
      lanes: 5,
      walk: 0,
      curb: 1.13,
      lamps: 39,
      bulbs: 0xe0eeff,
      x: () => mid,
      border: pearl,
    })
    for (const t of [-228, 154]) {
      box(0x918a7b, mid, -4, t, 28, 34, 4.53, 0.77, 0, 0.53)
      box(pearl, mid, y - 1.28, t, 28.1, 1.62, 5.21)
    }
    for (const off of [-7.03, 7.03]) {
      const x = mid + off
      const depth = (t) =>
        3.42 + 4.27 * Math.max(0, 1 - Math.min(...main.map((c) => Math.abs(t - c))) / 76.82) ** 2
      const shape = (t) => {
        const h = depth(t)
        return web(t, x, y - h, y - 0.43, 7.65 - 0.39 * h, 8.46)
      }
      const wing = (q) => -(side * off > 0 ? 1 : 0.18) * (0.33 + 0.28 * Math.cos(q * 19.1) ** 4)
      loft(pearl, sections(-228, 154, 96, shape), 0.78, wing)
      for (const s of sides) {
        loft(
          0xb1b3b3,
          sections(-228, 154, 96, (t) =>
            web(t, x + s * (7.65 - 0.39 * depth(t)) * 0.49, y - depth(t) - 0.081, y - depth(t) + 0.1, 0.216),
          ),
          0.65,
          -0.36,
        )
        box(pearl, x + 4.54 * s, y - 0.68, -37, 0.61, 0.19, 382, 0.85, -0.61)
      }
      for (let t = -220; t < 154; t += 5.12) {
        const h = depth(t)
        box(0x747d86, x, y - h - 0.014, t, 7.65 - 0.39 * h, 0.057, 0.044, 0.43)
      }
      for (const t of main) {
        const base = water + 3.6
        box(0x8c8678, x, water + 1.65, t, 9.04, 6.3, 11.5, 0.78)
        box(pearl, x, base, t, 9.18, 1.08, 11.73, 0.92, -0.33)
        const neck = y - 17.01,
          head = y - 7.56
        loft(
          pearl,
          [
            ...sections(base, neck, 10, (h, k) => shaft(h, x, t, 4.9, 2.44 + (1 - k) ** 2 * 5.51)),
            ...sections(neck, head, 15, (h, k) =>
              shaft(h, x, t, 4.9 + k ** 4 * 1.74, 2.44 + 13.68 * (1 - Math.sqrt(1 - 0.999 * k * k))),
            ),
          ],
          0.89,
          (q) => -(side * off > 0 ? 1 : 0.39) * (0.14 + 1.34 * (1 - q) ** 3 + 0.32 * q ** 4),
        )
        for (const s of sides) {
          box(0x5a626c, x + s * 2.91, base + 0.65, t, 1.04, 0.44, 1.11)
          lamp(x + s * 2.94, base + 0.9, t, 0x4f95ff, 0.48, 11)
          loft(
            pearl,
            sections(-7.9, 7.9, 14, (v) =>
              web(t + v, x + s * 3.21, head - 0.62, head + 1.11 + 2.32 * (v / 7.9) ** 2, 0.73, 0.88),
            ),
            0.83,
            -1.34,
          )
        }
      }
      for (const t of [-183, 141]) {
        box(pearl, x, -4.16, t, 3.75, 28.65, 2.34, 0.81, -0.14)
        box(pearl, x, y - 3.84, t, 7.49, 1.16, 2.8, 0.73)
      }
    }
  }
  for (const s of sides) {
    box(pearl, 28 * s - 1.14, y - 0.58, -37, 0.51, 0.82, 382, 0.96, -0.62)
    for (let t = -189; t < 115; t += 56)
      box(0x8ec5ff, 28.37 * s - 1.14, y - 0.68, t, 0.23, 0.15, 3.97, 0.67, 3.58)
  }
  approaches(site, -228, 154, y, 56, () => -1.14)
  signals(site, y - 3.15, 57, -23, 66)
  shadow(57.1, y)
  finish()
}

function tenth(site) {
  const { box, loft, shadow, finish, water } = site
  const y = 11.36,
    w = 21.07
  const x = (t) =>
    -7.5 - 0.042 * t + 0.28 * Math.max(-130 - t, 0) ** 1.04 - 0.226 * Math.max(t - 103, 0) ** 1.04
  const axes = [-155.6, -124.8, -94, -9.3, 75.4, 106.2, 137, 167.8]
  pavement(site, -266, 350, y, w, { x, lamps: 27, curb: 0.62, walk: 3.75, border: 0xccc0ac })
  arcade(site, axes, y, {
    halfWidth: 9.72,
    ribs: [-7.64, -2.55, 2.55, 7.64],
    offset: x,
    paint: stone,
    cap: 0xd7c9ac,
    foot: 5.23,
    rise: 21.27,
  })
  for (const [a, b, n] of [
    [-266, axes[0], 5],
    [axes.at(-1), 350, 9],
  ]) {
    for (let j = 0; j <= n; j++) {
      const t = a + ((b - a) * j) / n
      for (const u of [-6.7, 0, 6.7]) {
        box(stone, x(t) + u, (water + y) / 2, t, 1.85, y - water, 2.35, 0.78)
        box(stone, x(t) + u, y - 3.75, t, 3.59, 1.79, 2.81, 0.71)
      }
      box(0xb5ac9a, x(t), y - 2.88, t, w, 1.84, 2.88)
    }
    for (let u = -9; u <= 9; u += 3)
      loft(
        0x5d665f,
        sections(a, b, n * 2, (t) => web(t, x(t) + u, y - 2.51, y - 0.56, 0.42)),
        0.7,
      )
  }
  for (const t of axes) {
    const u = x(t)
    for (const s of sides) {
      box(0xcabea5, u + 10.19 * s, y + 0.57, t, 0.77, 1.61, 2.44)
      box(0xab9d87, u + 10.19 * s, y + 1.39, t, 0.96, 0.26, 2.75)
    }
  }
  approaches(site, -266, 350, y, w, x)
  signals(site, y - 1.35, w, -51.6, 39.8)
  shadow(w, y)
  finish()
}

export function university(works,scene,signs) {
  const { site } = works
  numberNine(scene,works,signs,fender)
  washington(scene,works,signs)
  greenLine(works)
  saintAnthony(site('I-35W · St. Anthony Falls', 1458, -810, 0.68, 0.733))
  tenth(site('Tenth Avenue', 1518, -884, 0.76, 0.65))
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
