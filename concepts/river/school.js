import * as T from 'three'
import { batch, mesh, surface, V } from './model.js'

// The long side of Grove Street Flats faces the bridge. Recess the slate
// mansard from the cornice and repeat the arched dormers in groups of three.
function groveStreet(scene, m, glass, room) {
  const { box, place, beam, finish } = batch(scene)
  const slate = surface(0x37474a, { metalness: 0.12, roughness: 0.65 })
  box(m.stone, -171.25, 12.27, -11, 16.08, 11.42, 43.6, 0xc8b198)
  box(slate, -171.25, 18.05, -11, 16.73, 0.43, 44.01)
  box(m.mortar, -171.25, 17.81, -11, 16.43, 0.27, 43.92, 0xbebba6)
  box(slate, -171.25, 20.02, -11, 13.96, 3.56, 43.53)
  const pitch = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.322)
  place(new T.BoxGeometry(), slate, V(-163.61, 20, -11), V(0.35, 3.92, 43.74), pitch)
  const round = new T.CylinderGeometry(0.52, 0.52, 1.48, 12).rotateZ(Math.PI * 0.5)
  for (let i = 0; i < 24; i++) {
    const z = -32.8 + ((i + 0.5) * 43.6) / 24
    const lit = i === 1 || i === 2 || i === 13 || i === 18 || i === 23
    for (const y of [11.94, 15.79, 19.27]) {
      const dormer = y > 18
      const height = dormer ? 1.87 : 2.22
      const trim = dormer ? 0.07 : 0.15
      // Split the reveals so glass and slate never occupy the same depth.
      for (const side of [-1, 1]) {
        box(slate, -163.23, y, z + side * 0.5175, 0.78, height + 2 * trim, 0.105)
        box(slate, -163.23, y + side * (height + trim) * 0.5, z, 0.78, trim, 0.93)
      }
      box(lit && y > 14 ? room : glass, -162.94, y, z, 0.062, height, 0.93)
      box(m.mortar, -162.77, y - 1.16, z, 0.18, 0.124, 1.21, 0xaaa18c)
    }
    place(round, slate, V(-163.57, 20.19, z), V(1, 1, 1))
    if (i % 3 === 1) {
      box(m.mortar, -163.01, 19.09, z + 1.19, 0.46, 1.13, 0.84, 0xb6b5a1)
      beam(slate, [-169, 21.12, z], [-169, 22.63, z], 0.32, true)
    }
  }
  finish()
}

// The old river-facing wing on Island Avenue. Only the upper storey and
// entrance crest clear the summer canopy from most places on the bridge.
export function school(scene, m) {
  const { box, beam, finish } = batch(scene)
  const glass = surface(0x26343b, { roughness: 0.26, metalness: 0.28 })
  const room = surface(0x41494d, { roughness: 0.32 })
  const casing = surface(0x291f1c)
  const brick = 0xe8d8cc,
    stone = 0xd8cdbb
  const center = -66.2
  box(m.brick, center, 12.35, -14.23, 45.68, 12.98, 12.14, brick)
  box(m.brick, center, 19.14, -8.29, 45.76, 1.65, 0.64, brick)
  box(m.stone, center, 19.97, -8.26, 45.91, 0.15, 0.77, stone)
  box(m.mortar, center, 18.25, -14.1, 45.91, 0.24, 12.69, 0xc1afa1)
  box(m.mortar, center, 18.52, -8.29, 45.78, 0.32, 0.89, stone)
  box(m.stone, center, 10.31, -8.09, 45.78, 0.19, 0.69, stone)
  function panes(x, y, count, width, lit = false) {
    const h = 2.78
    box(casing, x, y, -7.99, width + 0.22, h + 0.19, 0.14)
    for (let j = 0; j < count; j++) {
      const dx = x + ((j - (count - 1) / 2) * width) / count
      box(lit ? room : glass, dx, y, -7.92, width / count - 0.072, h, 0.079)
      box(casing, dx, y + 0.34, -7.866, width / count, 0.086, 0.052)
    }
    box(m.brick, x, y - 1.54, -7.93, width + 0.33, 0.18, 0.48, 0xd8b9a5)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        panes(
          center + side * (9.33 + i * 5.56),
          8.27 + 4.04 * j,
          4,
          4.05,
          (side < 0 && i === 1 && j === 2) || (side > 0 && i === 2 && j === 1),
        )
      }
    const x = center + side * 4.24
    for (let i = 0; i < 3; i++) panes(x, 8.27 + 4.04 * i, 2, 2.17)
    box(m.stone, center + side * 6.23, 13.13, -8.04, 0.51, 14.1, 0.59, stone)
    box(m.stone, center + side * 2.15, 13.61, -7.91, 0.48, 15.28, 0.79, stone)
    for (let j = 0; j < 12; j++) {
      box(m.stone, center + side * 6.23, 9.12 + j, -7.92, 0.88, 0.41, 0.37, stone)
    }
    for (const y of [14.3, 18.22, 20.71]) {
      box(m.stone, center + side * 2.15, y, -7.81, 0.78, 0.19, 1.17, stone)
    }
    box(m.brick, x, 20.03, -8.31, 4.14, 0.76, 0.67, brick)
    box(m.stone, x, 20.46, -8.31, 4.25, 0.21, 0.91, stone)
    box(casing, x, 19.63, -7.94, 2.31, 0.68, 0.18)
    for (let j = -3; j <= 3; j++) box(m.stone, x + 0.37 * j, 19.62, -7.78, 0.137, 0.73, 0.21, stone)
    box(m.stone, center + side * 1.56, 11.48, -7.77, 0.48, 5.48, 0.81, stone)
    box(m.stone, center + side * 2.16, 21.18, -7.87, 0.31, 0.79, 0.56, stone)
  }
  box(m.stone, center, 19.89, -8.21, 4.5, 2.42, 0.96, stone)
  box(m.stone, center, 21.04, -8.16, 4.97, 0.23, 1.14, stone)
  box(m.stone, center, 18.68, -8.06, 4.89, 0.29, 1.02, stone)
  box(m.stone, center, 14.34, -7.94, 4.76, 1.01, 1.14, stone)
  panes(center, 16.42, 3, 3.12)
  box(glass, center, 10.56, -7.81, 2.49, 3.61, 0.28)
  for (let i = 0; i < 12; i++) {
    for (const [y, r] of [
      [21.05, 0.72],
      [12.03, 1.27],
    ]) {
      const point = (t) => [
        center + r * Math.cos((t * Math.PI) / 12),
        y + r * Math.sin((t * Math.PI) / 12),
        -7.54,
      ]
      beam(m.stone, point(i), point(i + 1), 0.29)
    }
  }
  mesh(
    scene,
    new T.CylinderGeometry(0.72, 0.72, 0.51, 20).rotateX(Math.PI / 2),
    m.stone,
    center,
    21.04,
    -7.76,
  )
  box(m.stone, center, 22, -7.71, 0.14, 1.07, 0.24, stone)
  box(m.stone, center, 22.2, -7.71, 0.62, 0.14, 0.26, stone)

  // The side wing is visible through the trestle. Clerestory, downspouts
  // and ventilators break its roof line at the height of the lower tubes.
  box(m.brick, -65.08, 12.33, -35.05, 39.99, 12.97, 31.19, 0xf9d3b9)
  box(m.mortar, -65.08, 18.87, -35.05, 40.44, 0.21, 31.52, 0xcba989)
  for (let j = 0; j < 6; j++) {
    const z = -21.84 - j * 4.97
    for (const y of [12.18, 16.11]) {
      box(casing, -45.02, y, z, 0.22, 2.19, 4.33)
      for (let i = -1; i <= 1; i++)
        box((j === 2 || j === 3) && y > 14 ? room : glass, -44.88, y, z + 1.42 * i, 0.13, 2.01, 1.34)
    }
    box(m.mortar, -45.01, 13.76, z - 2.43, 0.45, 9.91, 0.33, 0x987455)
  }
  for (const [x, z, y, w] of [
    [-80, -15, 21.55, 4.67],
    [-52.53, -13.62, 20.97, 4.43],
    [-58.7, -26.18, 20.64, 3.24],
    [-48.43, -39.58, 20.08, 6.41],
  ]) {
    box(m.mortar, x, 18.72 + (y - 18.72) / 2, z, w, y - 18.72, 3.63, 0x908b81)
    box(m.dark, x, y + 0.04, z, w + 0.22, 0.131, 3.91)
    for (let j = 0; j < 4; j++) box(casing, x, y - 0.32 - 0.204 * j, z + 1.87, w * 0.83, 0.11, 0.13)
  }
  finish()
  groveStreet(scene, m, glass, room)
  return (n) => room.emissive.set(n ? 0xffbe73 : 0).multiplyScalar(0.57)
}
