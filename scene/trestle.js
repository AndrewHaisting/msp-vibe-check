import { nearby } from './nearby.js'
import * as T from 'three'
import { nearDetail } from './detail.js'
import { batch, surface, V, mesh } from './model.js'

export function trestle(parent, materials) {
  const { box, beam, place, finish } = batch(parent)
  const iron = surface(0x403735, { roughness: 0.72, metalness: 0.38 })
  const edge = surface(0x665144, { roughness: 0.75, metalness: 0.48 })
  const cabinet = surface(0x8a8d83)
  const zFront = -0.62,
    zBack = -3.46
  const columns = [-6.18, -2.06, 2.06, 6.18]
  const joint = new T.CylinderGeometry(0.032, 0.032, 0.032, 6).rotateX(Math.PI / 2)
  nearDetail(joint, 71)
  const size = V(1, 1, 1)
  function gusset(x, y, z) {
    box(iron, x, y, z, 0.26, 0.28, 0.02)
    for (let s of [-1, 1])
      for (let d of [-1, 1]) place(joint, edge, V(x + 0.085 * s, y + 0.092 * d, z + 0.019), size)
  }
  for (const x of columns) {
    box(iron, x, -13.7, -1.93, 0.22, 13.4, 0.22)
    box(materials.mortar, x, -20.2, -1.93, 0.84, 2.8, 0.87)
    for (const z of [zBack, zFront]) {
      const top = z === zBack ? 3.25 : 8.25
      const base = -20.5
      box(iron, x, (base + top) / 2, z, 0.122, top - base, 0.13)
      box(edge, x - 0.049, (base + top) / 2, z + 0.058, 0.044, top - base, 0.047)
      box(iron, x, base + 0.59, z, 0.45, 0.05, 0.48)
      box(materials.mortar, x, base - 0.24, z, 0.76, 1.67, 0.78)
    }
    beam(iron, [x, 3.25, zBack], [x, 8.25, zFront], 0.075)
    for (let j = 0; j < 8; j++) {
      const y = -19.8 + 2.88 * j
      for (const flip of [true, false])
        beam(iron, [x, y, flip ? zBack : zFront], [x, y + 2.88, flip ? zFront : zBack], 0.062)
      box(iron, x, y, -2.04, 0.128, 0.128, 2.93)
    }
  }
  for (const z of [zFront, zBack]) {
    for (let j = 0; j < 9; j++) {
      const y = -19.8 + 2.88 * j
      box(iron, 0, y, z, 12.56, j % 3 === 0 ? 0.19 : 0.094, 0.115)
      for (const x of columns) gusset(x, y, z + 0.083)
      if (j === 8) continue
      for (let k = 0; k < 3; k++) {
        const a = columns[k],
          b = columns[k + 1]
        const dz = (j + k) % 2 ? 0.043 : -0.043
        beam(iron, [a, y, z + dz], [b, y + 2.88, z + dz], 0.048)
        if (k !== 1 || j % 2 === 0) beam(iron, [b, y, z - dz], [a, y + 2.88, z - dz], 0.042)
      }
    }
  }
  for (const y of [-7.12, 2.86, 5.46, 8.34]) {
    const depth = y === 8.34 ? 0.62 : 1.17
    const width = y === 8.34 ? 19.6 : 18.25
    for (const z of [-0.43, -depth]) box(iron, 0, y, z, width, 0.071, 0.061)
    for (let x = -9; x <= 9; x += 1.5) box(edge, x, y, -(depth + 0.43) * 0.5, 0.052, 0.061, depth - 0.43)
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * 2.97
    box(iron, x, 0.24, -0.441, 0.063, 16.23, 0.066)
    beam(iron, [x, 2.8, -1.11], [x, 5.47, -0.17], 0.045)
    if (j < 3)
      for (let s = 0; s < 2; s++)
        beam(iron, [x + 2.97 * s, 2.9, -0.91], [x + 2.97 * (1 - s), 5.46, -0.91], 0.05)
  }
  for (let j = 0; j < 13; j++) box(iron, 0, -7.47 + j * 1.28, -0.4, 19.17, 0.038, 0.046)
  for (const side of [-1, 1]) {
    for (let y = -6.72; y < 7; y += 1.92) box(iron, side * 9.43, y, -0.25, 0.084, 0.084, 0.42)
    for (let x = -8.24; x < 8.8; x += 2.06) box(iron, x, side * 7.78, -0.25, 0.084, 0.084, 0.44)
    for (let i = 0; i < 3; i++)
      beam(iron, [side * 9.36, -5.91 + i * 3.24, -0.42], [side * 6.18, -2.85 + i * 3.24, -0.44], 0.046)
    box(iron, 4.46 + side * 0.29, -6.5, -3.53, 0.049, 26, 0.06)
    beam(iron, [side * 9.32, 8.34, -0.3], [side * 9.32, 5.04, -0.29], 0.043)
  }
  for (let y = -19.4; y < 6.42; y += 0.365) box(edge, 4.46, y, -3.53, 0.61, 0.032, 0.042)
  for (let x = -4; x <= 4; x += 4) {
    box(iron, x, -13.89, -1.6, 3.9, 0.16, 3.5)
    box(cabinet, x, -13, -1.6, 1.13, 1.56, 0.66)
    box(materials.dark, x + 0.4, -13, -1.25, 0.083, 0.3, 0.05)
    box(iron, x, -12.18, -1.6, 1.2, 0.07, 0.78)
    box(cabinet, x + 0.38, -9.67, -1.64, 0.065, 5.46, 0.081)
  }
  for (const x of [-6.26, 6.26]) box(edge, x, -5.3, -0.38, 0.051, 20, 0.054)
  nearby(parent, new T.Box3(V(-9.2, 6, -0.6), V(9.2, 6.7, 0)), 81, group => {
    for (const [a, b] of [
      [-9.13, -6.24],
      [-6.24, -2.06],
      [2.06, 6.24],
      [6.24, 9.13],
    ]) {
      const cable = new T.QuadraticBezierCurve3(
        V(a, 6.61, -0.153),
        V((a + b) / 2, 6.07, -0.53),
        V(b, 6.53, -0.19),
      )
      mesh(group, new T.TubeGeometry(cable, 10, 0.017, 5), materials.dark)
    }
  })
  finish(() => false)
}
