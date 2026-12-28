import { roofShadow } from './roof.mjs'
import * as T from 'three'
import { definePlace } from '../define.mjs'
import { facades, finishes } from '../../library/frontage.mjs'
import { roadY } from '../../geography/parkway.js'
import { lampGlass } from '../../library/lamp-glass.mjs'

const pitch = 5.08
const limestone = 0xe3bf90, trim = 0xd0ac7e, crest = 0xb89160
const granite = 0x878482, iron = 0x3e3937, cope = 0xaca8a1
const base = 11.74

function slot({ block }, { solid, pane, carving }, x, depth, w, floor, head, relief = false) {
  const l = x - w/2, r = l + w
  block(solid, l - .085, r + .085, floor - .08, head + .083, depth, depth + .18, iron)
  block(pane, l, r, floor, head, depth - .04, depth + .02, 0xf9f9fb)
  if (relief) {
    block(carving, l - .048, r + .048, head + .085, head + 1.71, depth - .21, depth + .17, crest)
    block(solid, l - .086, r + .086, head, head + .082, depth - .287, depth + .083, 0x81643e)
    block(solid, l - .065, r + .065, head + 1.68, head + 1.81, depth - .234, depth + .115, trim)
  }
}

function elevation(road, m) {
  const { block } = road
  const { stone, base: gray, solid } = m
  block(stone, -8.4, 120, 24.7, 31.05, 11.23, 12.37, limestone)
  block(solid, -8.47, 120.08, 30.98, 31.14, 11.12, 12.4, trim)
  block(gray, -7.55, 116.21, 2, base, 2.19, 12.19, 0x656364)
  block(stone, -7.54, 116.22, base, 24.97, 3.26, 12.13, 0xcba878)
  for (let j = 0; j < 22; j++) {
    const x = 1.03 + pitch*j
    slot(road, m, x, 2.711, 2.116, base + .095, 23.51, true)
    for (const k of [-1, 1]) slot(road, m, x + k*.776, 11.11, 1.12, 25.9, 28.66)
    block(solid, x - 1.16, x + 1.16, 25.32, 25.45, 2.45, 3.36, cope)
    for (const offset of [3.94, 7.67])
      block(solid, x - 1.073, x + 1.073, base + offset, base + offset + .47, 2.652, 2.74, 0x242329)
  }
  for (let j = 0; j <= 22; j++) {
    const x = 1.03 + (j - .5)*pitch
    const l = j === 0 ? -7.53 : x - 1.41
    const r = j === 22 ? 116.21 : x + 1.41
    block(stone, l, r, base, 25.94, 2.255, 3.43, limestone)
    block(solid, l - .025, r + .025, 25.9, 26.02, 2.18, 3.48, cope)
  }
}

function arcade(road, m, bulbs) {
  const { solid, base: gray, pane } = m
  const { block, place, point } = road
  const { lens, flare } = bulbs
  const spacing = 2*pitch
  const width = 6.12
  const curve = new T.Shape()
  curve.moveTo(-width/2, 0)
  curve.quadraticCurveTo(0, 1.21, width/2, 0)
  curve.lineTo(width/2, 1.64)
  curve.lineTo(-width/2, 1.64)
  curve.closePath()
  const arch = new T.ExtrudeGeometry(curve, { bevelEnabled: false, depth: 1.06, curveSegments: 9 })
  const housing = new T.CylinderGeometry(.35, .35, .138, 12).rotateX(Math.PI/2)
  block(gray, -9.05, 128, 8.04, 8.61, -2.646, 2.33, granite)
  block(solid, -9.06, 128, 8.72, 9.97, -2.12, -1.97, iron)
  block(solid, -9.18, 128, 9.94, 10.071, -2.19, -1.91, 0x5d5a57)
  block(gray, -9.32, 128, 8.54, 8.94, -2.78, -2.28, granite)
  for (let j = 0; j <= 13; j++) {
    const x = 3.32 + (j - 1)*spacing
    const d = x - spacing/2
    const half = (spacing - width)/2
    block(gray, x - half, x + half, .44, 8.6, -2.67, 2.37, granite)
    block(gray, x - 1.29, x + 1.29, 1, 10.15, -2.964, -2.387, 0x868583)
    block(gray, x - 1.344, x + 1.344, 10.15, 10.236, -3.018, -2.349, 0x99978e)
    block(gray, x - 1.325, x + 1.325, 1, 4.19, -3.021, -2.493, 0x535458)
    const light = point(x, 7.02, -3.057)
    place(housing, solid, x, 7.02, -2.987, iron)
    lens(light, .271, 0xfce1a7)
    flare(light.x, light.y, light.z - .2, 2.42, 0xffcc7a, .58)
    block(solid, x - .36, x + .36, 6.99, 7.05, -3.34, -2.97, iron)
    block(solid, x - .027, x + .027, 6.691, 7.358, -3.34, -2.97, iron)
    if (j === 0) continue
    place(arch, gray, d, 6.895, -2.669, granite)
    block(solid, d - 3.17, d + 3.17, 1, 7.68, -.37, .08, 0x191b22)
    block(pane, d - 2.97, d + 2.97, 2.6, 7.525, -.421, -.287, 0x898078)
    block(solid, d - 3.14, d + 3.14, 8.43, 8.58, -2.81, -2.39, cope)
    for (let k = -5; k <= 5; k++) {
      const u = d + .604*k
      block(solid, u - .047, u + .049, 8.89, 10.02, -2.269, -1.92, 0x716d64)
    }
  }
  block(gray, 126.91, 140.49, .53, 8.56, -2.68, 14, granite)
}

function cornerStair(city, m, make) {
  const { base: gray, solid } = m
  const { block, place } = city
  const apron = [-8.5, -9, -4.36, -2.91]
  const height = (x, z) => roadY(city.point(x, 0, z).x) + .22
  make.floor(apron, [height(apron[0], apron[1]), height(apron[2], apron[1]),
    height(apron[0], apron[3]), height(apron[2], apron[3])])
  block(gray, -4.07, 20.6, 1, 8.63, -2.91, 10.2, granite)
  block(gray, -4.11, 2.12, 8.62, 10.18, -2.91, -2.39, granite)
  block(gray, -3.06, 1.12, 1, 10.21, 9.31, 41.39, 0x767475)
  block(gray, 8.8, 20, 1, 8.63, -7.09, -2.72, granite)
  for (const [a, b, y, z, steps] of [[-4.36, 2.06, 3.31, 6.65, 20], [4.94, 8.81, 6.65, 8.63, 12]]) {
    for (let i = 0; i < steps; i++) {
      const dx = (b-a)/steps, top = y + (z-y)*(i+1)/steps
      make.floor([a + dx*i, -6.63, a + dx*(i+1), -3.1], top)
      block(gray, a + dx*i, a + dx*(i+1), 1, top, -6.91, -2.895, 0x979594)
    }
    const profile = new T.Shape()
    profile.moveTo(a, 1)
    profile.lineTo(b, 1)
    profile.lineTo(b, z + .96)
    profile.lineTo(a, y + .96)
    profile.closePath()
    const parapet = new T.ExtrudeGeometry(profile, { depth: .356, bevelEnabled: false })
    place(parapet, gray, 0, 0, -7.129, granite)
    for (const h of [0, 4.14]) {
      block(gray, b - .21, b + .22, 1, z + 1.52, -7.28 + h, -6.63 + h, granite)
    }
  }
  make.floor([2.06, -6.63, 4.94, -3.1], 6.65)
  make.floor([8.81, -6.63, 20, -3.1], 8.63)
  block(gray, 2.06, 4.94, 1, 6.65, -7.04, -2.9, granite)
  block(gray, 2, 4.95, 6.64, 8.16, -7.22, -6.724, granite)
  block(gray, 8.79, 11.07, 8.59, 10.17, -7.26, -6.8, granite)
  block(solid, 10.89, 20.06, 8.56, 9.96, -6.96, -6.71, iron)
  block(gray, 11.07, 20.14, 8.59, 8.92, -7.12, -6.68, granite)
  block(gray, 12.24, 16.25, 1, 6.79, -7.21, -7.08, 0x494c4a)
  block(m.pane, 12.48, 16.01, 2.54, 6.64, -7.28, -7.19, 0x72786f)
  for (const x of [8.83, 16.84]) {
    block(gray, x, x + 2.35, 1.5, 10.16, -7.31, -6.96, granite)
    block(gray, x - .04, x + 2.39, 10.16, 10.26, -7.34, -6.92, cope)
  }
}

function endWalls(site, city, m) {
  const { block } = city
  const { stone, base: gray, solid } = m
  for (const k of [-1, 1]) {
    const west = k < 0
    const { x, z } = city.point(west ? -2.29 : 160.65, 0, 0)
    const side = site.frame(x, z, .478 - k*Math.PI/2)
    const start = west ? -31.72 : 51.93, n = west ? 4 : 9
    const a = west ? -39.12 : 44.86, b = west ? -9.39 : 100.08
    side.block(stone, a, b, 10.14, 31.01, .61, 4.29, trim)
    side.block(solid, a, b, 31, 31.16, -.06, 4.34, cope)
    side.block(gray, a, b, .29, 11.38, -.026, 4.39, 0x726e6b)
    for (let j = 0; j <= n; j++) {
      const s = start + j*pitch
      const left = j === 0 ? a : s - pitch + 1.203
      const right = j < n ? s - 1.203 : b
      side.block(stone, left, right, 11.39, 31, 0, .67, limestone)
      if (j === n) break
      slot(side, m, s, .452, 2.29, 11.51, 28.49, true)
      for (const y of [15.25, 20.11, 25.15])
        side.block(solid, s - 1.17, s + 1.17, y, y + .45, .36, .55, 0x28292b)
    }
  }
  block(stone, -1.2, .77, 10.1, 25.27, 2.23, 9.41, limestone)
  block(stone, -.52, 9.4, 25.19, 27.42, 2.7, 10.58, 0xd7b88f)
  block(stone, -1.05, .23, 10.2, 25.21, 38.88, 51, limestone)
  block(gray, 145.13, 159.12, .24, 12.28, 45.08, 106.8, 0x716c65)
  block(stone, 144.21, 159.09, 12, 25.29, 35.03, 45.61, limestone)
  block(solid, 158.88, 159.3, 12.08, 16.92, 36.57, 43.69, 0x5e3b29)
}

function olderBlock(road, city, m) {
  const { stone, base: gray, solid } = m
  const { block } = city
  road.footprint(stone, [[-24.44, 13.46], [-18, 11.87], [135.5, 11.87],
    [141.36, 26.56], [156.85, 71.02], [4.6, 114.44]], 10.15, 30.63, limestone)
  block(gray, -.22, 158.5, -.58, 11.76, 45, 108.42, granite)
  block(stone, 10.4, 148, 30.41, 35.22, 63.14, 107.52, limestone)
  for (let j = 0; j < 26; ++j) {
    const x = 14 + j*5.2
    for (const k of [-1, 1]) slot(city, m, x + k*.92, 62.99, .93, 31.48, 33.89)
  }
  for (const [a, b] of [[22, 44.33], [97.5, 104.76], [114.65, 140.37]]) {
    block(stone, a, b, 35.16, 41.02, 72.53, 90.32, 0xc9a777)
    block(solid, a - .06, b + .06, 40.98, 41.26, 72.43, 90.41, cope)
    for (let x = a + 1.64; x < b - .7; x += 3.125)
      slot(city, m, x, 72.4, 1.286, 36.49, 38.69)
  }
  for (const end of [0, 1]) {
    const l = end ? 134.85 : 9.45
    const d = end ? 34.07 : 1.13
    const fl = end ? 148.07 : -.15
    const fr = end ? 158.48 : 9.62
    block(gray, fl, fr, .08, 11.81, d - .21, 65.66, 0x69676a)
    block(stone, fl, fr, 11.81, 25.23, d, 25.73 + d, limestone)
    block(stone, fl + .1, fr - .11, 23.86, 30.83, d + 8.69, 44.67 + d, limestone)
    for (const dx of [2.68, 7.19]) {
      const x = fl + dx
      slot(city, m, x, d - .149, 1.7, 11.94, 18.39)
      slot(city, m, x, d - .149, 1.7, 20.34, 23.24)
      block(solid, x - .97, x + .97, 18.52, 20.24, d - .13, d + .23, 0xd9b783)
    }
    block(gray, l, l + 13.24, 1.08, base, d - .3, d + 14.18, 0x666362)
    block(stone, l, l + 13.24, base, 31.99, d + .27, d + 14.04, limestone)
    for (const step of [0, 8.33]) {
      block(stone, l + step, l + step + 4.91, base, 31.97, d - .222, d + 2.3, limestone)
    }
    for (const k of [-1, 1])
      slot(city, m, l + 6.62 + k*.913, d + .112, 1.56, base + .02, 28.97)
    block(m.carving, l + 4.83, l + 8.42, 29.04, 31.06, d - .02, d + .58, crest)
    const steps = end ? 10.53 : 8.39
    const wall = end ? 21.67 : 37.82
    block(stone, l - .02, l + 13.21, 30.84, 35.63, d + steps, d + wall, limestone)
    block(solid, l - .115, l + 13.32, 35.62, 35.86, d + steps - .105, d + wall + .101, cope)
    for (const dx of [2.4, 4.2, 9.05, 10.86])
      slot(city, m, l + dx, d + steps - .102, 1.06, 32.54, 34.12)
  }
}

function serviceWing(site, road, m) {
  const { stone, solid, base: gray } = m
  const edge = [[328.78,146.68], [345.04,142.26], [364.43,139.74],
    [384.12,139.26], [409.2,142.65], [418.75,160.67]]
  const annex = edge.concat([[416.49,165.39], [355.64,197.44]])
  const world = site.frame(0, 0, 0)
  world.footprint(gray, annex, .36, 11.85, granite)
  world.footprint(stone, annex, 11.85, 24.34, 0xd5b588)
  world.footprint(solid, annex, 24.29, 24.58, cope)
  world.footprint(stone, [[325.96,191.65],[345.54,178.38],[343.07,173.7],[323.68,187.44]], 18.19, 23.06, trim)
  for (let i = 0; i < edge.length - 1; i++) {
    const side = site.line(edge[i], edge[i + 1])
    const n = Math.round(side.length/5.05)
    for (let j = 0; j < n; j++) {
      const x = (j + .5)*side.length/n
      const high = i === 1 && j < 3
      slot(side, m, x, -.154, high ? 1.68 : 2.03, high ? 20.5 : 12.82, 23.03)
      if (!high) {
        side.block(solid, x - 1.046, x + 1.046, 16.33, 17.42, -.224, .06, 0x665d4b)
        side.block(solid, x - 1.046, x + 1.046, 19.12, 20.21, -.224, .06, 0x464335)
      }
    }
    side.block(stone, 0, side.length, 23.64, 24.92, -.28, .028, trim)
    side.block(gray, 0, side.length, 10.32, 12, -.73, .12, 0x8d8783)
  }
  const stack = new T.CylinderGeometry(1.467, 1.648, 31.03, 26)
  world.place(stack, stone, 331.42, 26.49, 147.36, 0xce904e)
  world.place(new T.CylinderGeometry(1.51, 1.51, .163, 26), solid, 331.42, 42, 147.36, iron)
  road.footprint(gray, [[139.9,-2.8], [159.2,.1], [174.9,.08], [198.86,3.2],
    [240,10.8], [254,21.32], [236.76,35.87], [144,57]], .18, 8.13, granite)
}

const origin = [144.48, 185.39]
const heading = .478

function riverFront(builder) {
  const site = facades(builder)
  const road = site.frame(167, 170, Math.atan(.202))
  elevation(road, finishes)
  arcade(road, finishes, lampGlass(builder, heading))
}

function firstStreet(builder) {
  const site = facades(builder)
  const road = site.frame(167, 170, Math.atan(.202))
  const city = site.frame(...origin, heading)
  olderBlock(road, city, finishes)
  cornerStair(city, finishes, builder.make)
  endWalls(site, city, finishes)
}

function delivery(builder) {
  const site = facades(builder)
  serviceWing(site, site.frame(167, 170, Math.atan(.202)), finishes)
}

export const site = definePlace({ id: 'main-post-office', origin, heading, floor: 3.31, hold: 1.8 }, {
  skin: [riverFront, firstStreet, delivery, roofShadow],
})
