import { definePlace } from '../define.mjs'
import { project } from '../../geography/alignment.js'
import { cutLine, cutLevel, plantFrame, schoolFrame } from '../../geography/energy-site.js'
import { architecture } from '../../library/architecture.js'
import { plane, rectangle } from '../../library/profiles.js'
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { orient } from '../../library/craft.js'
import { signFrame, lettering } from '../../library/ink.js'

const steel = 0x545353
const silver = 0xb9bbb5
const arms = [-1, 1]
function schoolWall(site, fine, landscape) {
  const { forward } = project(schoolFrame)
  for (let i = 1; i < cutLine.length; i++) {
    const [a, b] = cutLine[i - 1],
      [c, d] = cutLine[i]
    const n = Math.ceil(Math.hypot(c - a, d - b) / 2.4)
    const pt = (j, dy = 0) => {
      const v = b + ((d - b) * j) / n
      return [a + ((c - a) * j) / n, cutLevel(v) + dy, v]
    }
    site.beam(0x9c8871, pt(0, -3.957), pt(n, -3.957), 0.723, 8.55, 1, 0, 2.394)
    site.beam(0xd4c3a9, pt(0, 0.242), pt(n, 0.242), 0.819, 0.225)
    for (const y of [0.45, 0.869, 1.321]) site.beam(steel, pt(0, y), pt(n, y), 0.064)
    for (let j = 0; j <= n; j++) {
      const [u, y, v] = pt(j)
      site.box(steel, u, y + 0.825, v, 0.108, 1.107, 0.111)
      const [x, z] = forward(u, v)
      landscape.shade(x, z, 2.713, 0.67)
      const nx = i === 4 ? 0 : -0.419,
        nz = i === 4 ? 0.42 : 0
      fine.box(0x897763, u + nx, y - 3.424, v + nz, 0.25, 7.43, 0.246, 1, 0, 2.394)
    }
  }
}
function education(site, fine, landscape, signs) {
  schoolWall(site, fine, landscape)
  const { block, windows } = architecture(site, fine, 1123)
  const { forward } = project(schoolFrame)
  const cocoa = 0x774434,
    slates = 0x4a4a48,
    chalk = 0xc7b799
  block(9.19, 71.626, -20.836, 0.218, 2, 20.98, 0x825544, 0.084)
  block(-13.043, 9.709, -20.03, 0.076, 1, 21.128, 0x805442, 0.096)
  block(-10.015, -0.057, -4.071, 8.935, 2.211, 12.76, 0x935e43, 0.091)
  site.box(0x735346, -5.011, 4.031, 8.978, 10.104, 2.076, 0.122, 1, 0, 2.235)
  site.box(chalk, -5.011, 5.111, 9.022, 10.199, 0.152, 0.188)
  windows(plane(-10.037, 4.237, -1, 0), 7.879, 6.82, 3, 2, 3.386, {
    width: 0.571,
    height: 0.741,
    sills: true,
  })
  windows(plane(-7.345, -20.061, 0, -1), 9.996, 13.636, 3, 2, 4.512, {
    width: 0.482,
    height: 0.69,
    sills: true,
  })
  for (const v of [-20.171, 0.272]) {
    site.box(chalk, -7.345, 11.805, v, 11.436, 0.297, 0.344)
    for (const u of [-11.81, -9.21, -5.41, -2.704]) {
      site.box(0x775243, u, 16.475, v, 0.456, 8.674, 0.37, 1, 0.041, 2.082)
      fine.box(chalk, u, 20.767, v, 0.522, 0.316, 0.44)
    }
  }
  site.box(slates, -5.051, 12.819, 2.719, 10.42, 0.213, 12.746)
  site.box(chalk, 30.18, 20.916, -10.388, 84.421, 0.319, 21.439, 1, 0.025)
  const north = plane(40.39, -20.86, 0, -1),
    south = plane(40.415, 0.24, 0, 1)
  windows(north, 61.41, 13.742, 17, 2, 4.56, {
    width: 0.513,
    height: 0.724,
    lit: 0.25,
    tint: 0x3e4b50,
    sills: true,
  })
  windows(south, 61.59, 9.63, 17, 3, 4.399, {
    width: 0.53,
    height: 0.753,
    lit: 0.321,
    tint: 0x425154,
    sills: true,
  })
  windows(plane(-13.068, -9.993, -1, 0), 19.25, 9.116, 6, 3, 4.671, {
    width: 0.537,
    height: 0.635,
    sills: true,
  })
  windows(plane(71.668, -10.21, 1, 0), 19.146, 13.542, 5, 2, 4.667, { height: 0.713, sills: true })
  windows(plane(-5.035, 8.956, 0, 1), 9.8, 6.813, 4, 2, 3.4, { width: 0.663, height: 0.734, sills: true })
  for (const face of [north, south]) {
    for (let i = 0; i < 18; i++) {
      const u = (i - 8.5) * 3.621
      site.beam(0x855040, face(u, 11.325, 0.159), face(u, 20.859, 0.159), 0.605, 0.453, 1, 0.041, 2.094)
      fine.beam(chalk, face(u, 20.356, 0.45), face(u, 20.67, 0.45), 0.623, 0.254)
      for (const h of [13.765, 18.317])
        fine.beam(chalk, face(u + 1.8, h - 1.458, 0.213), face(u + 1.8, h + 1.45, 0.213), 0.074)
    }
    for (const h of [11.892, 20.311])
      site.beam(chalk, face(-31.079, h, 0.221), face(31.343, h, 0.221), 0.237, 0.226)
  }
  const crown = (site, fine, x0, x1, a, b, h, y) => {
    const mid = (a + b) / 2
    for (const [x, s] of [
      [x0, -1],
      [x1, 1],
    ]) {
      const gable = [
        [x, h, a],
        [x, y, mid],
        [x, h, b],
      ]
      site.panel(cocoa, s > 0 ? gable : gable.reverse(), 1, 0.031, 2.091)
      for (const v of [a, b]) {
        site.beam(chalk, [x, h + 0.05, v], [x, y + 0.05, mid], 0.416, 0.302)
        for (let j = 0; j < 27; j++) {
          const k = (j + 0.5) / 27
          fine.box(0xbaa789, x, h - 0.212 + (y - h) * k, v + (mid - v) * k, 0.37, 0.224, 0.17)
        }
      }
    }
    site.box(slates, (x0 + x1) / 2, y + 0.038, mid, x1 - x0 + 0.315, 0.271, 0.347)
    for (const v of [a, b]) {
      const panel = [
        [x0, h, v],
        [x1, h, v],
        [x1, y, mid],
        [x0, y, mid],
      ]
      site.panel(slates, v < mid ? panel.reverse() : panel, 0.913, 0.043)
      const count = Math.ceil((x1 - x0) / 2.612)
      for (let j = 0; j < count; j++) {
        const x = x0 + ((x1 - x0) * (j + 0.5)) / count
        fine.beam(0x575958, [x, h, v], [x, y, mid], 0.074, 0.047)
      }
    }
  }
  crown(site, fine, -12.991, 71.601, -20.818, 0.176, 20.964, 26.432)
  const wing = orient(site, 4.21, -10.336, -1, 0)
  const trimWing = orient(fine, 4.21, -10.336, -1, 0)
  wing.box(0x7c483a, 0, 14.839, 0, 22.715, 20.486, 12.136, 1, 0, 2.089)
  crown(wing, trimWing, -11.361, 11.359, -6.069, 6.069, 24.99, 29.884)
  for (const v of [1.063, -21.734]) {
    const face = plane(4.21, v, 0, Math.sign(v))
    for (const s of arms) {
      site.beam(
        cocoa,
        face(s * 5.887, 6.637, 0.137),
        face(s * 5.887, 24.942, 0.137),
        0.817,
        0.638,
        1,
        0.03,
        2.094,
      )
      rectangle(site, face, 0x334551, s * 3.67, 17.38, 1.76, 7.53, 0.014, 1, 0.147, -3)
      for (const h of [13.734, 17.743, 21.164])
        site.beam(chalk, face(2.581 * s, h, 0.126), face(4.551 * s, h, 0.126), 0.271, 0.169)
    }
    rectangle(site, face, steel, 0, 24.113, 1.583, 1.958, 0.031)
    for (let k = 0; k < 10; k++)
      fine.beam(
        0x928675,
        face(-0.773, 23.265 + 0.186 * k, 0.056),
        face(0.774, 23.265 + 0.186 * k, 0.056),
        0.071,
        0.053,
      )
    const level = v < 0 ? 10.935 : 4.034
    rectangle(site, face, 0x422f26, 0, level + 1.952, 3.562, 4.16, 0.083)
    for (const s of arms) {
      site.beam(chalk, face(1.953 * s, level, 0.212), face(1.953 * s, level + 4.218, 0.212), 0.463, 0.481)
      rectangle(site, face, 0x496068, s * 0.881, level + 2, 1.643, 2.958, 0.112, 1, 0.339, -6)
    }
    site.beam(chalk, face(-2.411, level + 4.233, 0.239), face(2.411, level + 4.233, 0.239), 0.928, 0.532)
  }
  const plaque = signs.stamp('education-sciences', 496, 110, (ctx, w, h) => {
    ctx.fillStyle = '#5e1c2e'
    ctx.fillRect(0, 0, w, h)
    lettering(ctx, 'UNIVERSITY  OF  MINNESOTA', 248, 29, 352, 24, '#ecc264', 650)
    lettering(ctx, 'Education Sciences', 248, 76, 456, 43, '#ece8dd', 630)
  })
  const locate = signFrame(...schoolFrame)
  for (const [s, y, v] of [
    [1, 4.033, 1.075],
    [-1, 10.924, -21.741],
  ]) {
    site.box(chalk, 4.39, y - 0.053, v + s * 0.491, 4.887, 0.349, 1.038)
    site.box(steel, 4.21, y + 5.091, v + s * 0.147, 3.658, 0.896, 0.238)
    locate(plaque, [4.21, y + 5.091, v + s * 0.278], 3.591, 0.799, 0, s, 0.207)
    landscape.pool(...forward(4.21, v + s * 1.78), 0.626)
    for (const q of arms) {
      fine.box(0xb4b2a1, 4.21 + q * 0.211, y + 1.324, v + s * 0.259, 0.046, 0.675, 0.043)
      for (const h of [1.045, 1.618])
        fine.box(0x989487, 4.21 + q * 0.211, y + h, v + s * 0.19, 0.05, 0.055, 0.18)
      fine.box(0xffdfb8, 4.21 + q * 1.096, y + 3.96, v + s * 0.612, 0.795, 0.081, 0.089, 1, 2.93)
    }
  }
  for (let k = 0; k < 10; k++) {
    const u = 12.414 + k * 0.812
    for (const s of arms) {
      fine.beam(steel, [u, 4, 1.91 + s * 0.423], [u, 5.084, 1.91 + s * 0.423], 0.058)
    }
    fine.box(steel, u, 5.098, 1.91, 0.06, 0.054, 0.885)
  }
  for (let k = 0; k < 6; k++) {
    const u = -9.6 + k * 0.859,
      v = -24.13
    const [x, z] = forward(u, v)
    const y = ground(x, z)
    for (const s of arms)
      fine.beam(0x8e9090, [u, y - 0.115, v + 0.379 * s], [u + 0.159, y + 0.811, v + 0.503 * s], 0.057)
    fine.box(silver, u + 0.159, y + 0.809, v, 0.066, 0.069, 1.017)
  }
  for (let k = 0; k < 36; k++) {
    const u = -11.96 + 2.35 * k
    const [x, z] = forward(u, u < 0.1 ? 8.946 : 0.39)
    landscape.shade(x, z, 2.415, 0.761)
    if (u > 22) {
      const [a, b] = forward(u, 1.358 + 0.361 * Math.sin(k * 17))
      landscape.garden(a, b, 0.743 + 0.143 * Math.sin(k * 1.34), 1.24)
    }
  }
  for (let k = 0; k < 6; k++) {
    const [x, z] = forward(9.7 + k * 6.174, 11.503)
    landscape.tree(x, ground(x, z) - 0.238, z, 8.834 + 2.016 * Math.sin(k * 1.71), 0.706, false)
  }
}

function sciences({ make, landscape, signs }) {
  const site = make.sections({ survey: plantFrame })
  const fine = make.sections({ survey: plantFrame, range: 199 })
  const base = project(plantFrame)
  const [u, v] = base.inverse(...schoolFrame)
  const [a, b] = base.inverse(...project(schoolFrame).forward(0, 1))
  const ed = orient(site, u, v, a - u, b - v)
  const detail = orient(fine, u, v, a - u, b - v)
  education(ed, detail, landscape, signs)
}

export const site = definePlace({
  plantingOrder: 18,
  id: 'education-sciences', origin: schoolFrame.slice(0, 2), heading: Math.atan2(schoolFrame[2], schoolFrame[3]), floor: 4.03,
}, { skin: sciences })
