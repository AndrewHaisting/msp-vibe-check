import * as T from 'three'
import { cx, cz, across, along, millPoint } from './raceway.js'
import { markStrip } from './lines.js'
import { architecture } from './factory.js'
import { plane, drum, rectangle } from './fabrication.js'
import { trim } from './craft.js'
import { lettering } from './type.js'

const panel = 0x17254a,
  navy = 0x13204a,
  black = 0x141524,
  tin = 0x757e88,
  frame = 0x353444,
  steel = 0x43454b
const blue = 0x3357a1,
  warm = 0xffcd84,
  ice = 0xa0ccf2
const sides = [-1, 1]
const stairMetal = 0x67686c
const cantilever = 295.82

function overlook(site, fine, parts) {
  const x = cantilever,
    edge = 6.01
  const floor = (l, r, a, b, y, t, color = panel) => parts.block(x + l, x + r, a, b, y, t, color, 0)
  const box = (c, u, y, z, w, h, d, light = 1, glow = 0) => site.box(c, x + u, y, z, w, h, d, light, glow, 4)
  const deck = -13.88
  floor(-5.91, 5.91, deck, 41, 19.07, 20.64, frame)
  floor(-5.86, 5.86, -1.03, 42, 20.62, 24.38, navy)
  floor(-5.92, 5.92, -1.16, 42, 30.76, 31.32, panel)
  floor(-5.33, 5.33, -0.73, 38, 31.31, 31.36, 0x41434d)
  floor(-5.92, 5.92, deck, -9.5, 20.49, 20.84, 0x535461)
  for (let j = 0; j < 8; j++)
    floor(-5.81, 5.81, -9.54 + j * 0.98, -8.54 + j * 0.98, 20.48, 21.21 + j * 0.452, 0x444656)
  for (const d of sides) {
    const u = x + d * 5.45
    box(navy, d * 5.45, 18.76, 11.89, 1.22, 0.67, 51.64)
    box(black, d * 5.38, 19.2, 12.46, 0.28, 0.38, 52, 0.61)
    box(panel, d * 5.79, 22.77, 17.48, 0.47, 7.62, 40.05, 1.05)
    box(panel, d * 5.79, 29.05, 18.63, 0.47, 3.76, 39.92)
    const side = plane(x + d * edge, 0, d, 0)
    const wall = (z, y, w, h, color = black, intensity = 0, dist = 0.06, lit = 1) => {
      rectangle(site, side, color, -z * d, y, w, h, dist, lit, intensity)
    }
    wall(17.9, 26.86, 39.82, 0.82, black, 0, 0.021, 0.26)
    const slit = (z, dy) => side(-d * z, 26.38 + 0.0167 * (z + 1.3) + dy, 0.041)
    for (let j = 0; j < 23; j++) {
      const z = -1.28 + 1.68 * j,
        a = z + 1.64
      const corners = [slit(z, 0), slit(a, 0), slit(a, 0.41), slit(z, 0.41)]
      site.panel(
        j % 8 === 2 ? 0xcce1dc : 0x7d97ad,
        d < 0 ? corners : corners.reverse(),
        0.58,
        j % 6 < 2 ? 0.17 : 0.053,
      )
    }
    box(0x778593, d * 5.37, 21.44, -12.26, 0.086, 1.21, 2.99, 0.82)
    box(tin, d * 5.37, 22.08, -12.26, 0.15, 0.083, 3.04)
    for (let z = -13.52; z < -10.7; z += 1.28) box(black, d * 5.37, 21.41, z, 0.111, 1.24, 0.065)
    const z0 = -11.59
    for (let i = 0; i < 5; i++) {
      const a = z0 + 2 * i,
        b = a + 2
      const y = (q) => (q < -2.4 ? 21.29 + (q - z0) * 0.586 : 26.73)
      const end = (z) => [
        [u - 0.65, 18.81, z],
        [u + 0.65, 18.81, z],
        [u + 0.65, y(z), z],
        [u - 0.65, y(z), z],
      ]
      site.loft(panel, [end(a), end(b)], 0.86)
    }
    const pane = (z, y, w, h, lit) => {
      site.box(black, x + 6.12 * d, y, z, 0.52, h + 0.34, w + 0.38)
      wall(z, y, w + 0.12, h + 0.12, 0x626779, 0, 0.384, 1.18)
      wall(z, y, w, h, lit ? 0xd64927 : 0x416086, lit ? 0.74 : 0.078, 0.4, 0.24)
      wall(z, y, w * 0.88, h * 0.83, lit ? 0xa13321 : 0x334463, lit ? 1.08 : 0.06, 0.412, 0.17)
    }
    for (const [z, w, h] of [
      [5.46, 3.61, 2.88],
      [15.54, 1.85, 0.93],
      [24, 1.21, 2.59],
      [34.33, 2.31, 1.24],
    ]) {
      pane(z, 26.86, w, h, z > 9)
    }
    for (const [z, y, w] of [
      [10, 24.67, 1.72],
      [17.11, 28.96, 0.79],
      [18.6, 24.59, 1.4],
      [27.32, 24.33, 2.49],
      [35.32, 25.03, 0.82],
    ])
      pane(z, y, w, 1.39, z > 26)
    for (let i = 0; i < 9; i++) {
      const y = 21.74 + Math.min(7, i) * 0.405
      const z = -9.53 + i * 0.97
      fine.box(stairMetal, x + 4.53 * d, y, z, 0.065, 1.38, 0.064)
      if (i !== 8)
        fine.beam(
          stairMetal,
          [x + 4.53 * d, y + 0.62, z],
          [x + 4.53 * d, y + 0.62 + (i === 7 ? 0 : 0.405), z + 0.97],
          0.085,
        )
    }
  }
  for (let j = 0; j < 8; j++) {
    const z = -9.51 + j * 0.98
    const y = 21.18 + j * 0.452
    site.box(tin, x, y, z, 11.14, 0.05, 0.06, 0.93, 0.16)
    for (const d of sides) {
      fine.box(0xffb459, x + d * 4.51, y - 0.12, z - 0.04, 0.32, 0.035, 0.064, 1, 1.14)
      for (let k = 0; k < 3; k++)
        fine.box(tin, x + d * (2.24 + 0.31 * k), y + 0.054, z + 0.21, 0.055, 0.022, 0.42)
    }
  }
  for (const u of [-4.71, -2.56, 2.56, 4.71]) box(black, u, 26.85, -1.38, 0.18, 8.01, 0.26)
  floor(-5.48, 5.48, -0.31, 0.07, 24.21, 31, 0x101936)
  const end = plane(x, -0.33, 0, -1)
  for (let i = -2; i <= 2; i++) rectangle(site, end, blue, i * 2.13, 27.56, 2.01, 6.23, 0.11, 0.92, 0.28, -2)
  floor(-5.44, 5.44, 37.36, 38.1, 24.33, 31.24, frame)
  box(tin, 0, 21.87, deck + 0.23, 11.69, 0.075, 0.094)
  box(0x7494a3, 0, 21.34, deck + 0.3, 11.63, 0.98, 0.074, 0.57, 0.06)
  for (let i = -3; i <= 3; i++) box(steel, i * 1.82, 21.37, deck + 0.23, 0.075, 1.08, 0.085)
  for (const d of sides) {
    const w = d * 2.06
    site.box(steel, x + w, 18.33, 11.91, 0.22, 0.25, 30.6)
    for (let i = 0; i <= 12; i++) {
      const z = i * 2.53 - 3.35
      site.beam(frame, [x + 5.27 * d, 18.88, z], [x + w, 18.36, z], 0.163, 0.19)
      site.beam(frame, [x + 5.27 * d, 18.87, z], [x + w, 18.36, z + 2.53], 0.12, 0.14)
      site.beam(steel, [x + w, 18.12, z], [x, 18.12, z + 1.39], 0.104)
    }
    for (let i = 0; i < 9; i++) {
      const z = -13.24 + 5.91 * i
      if (d === 1) site.box(frame, x, 18.88, z, 10.7, 0.27, 0.21)
      site.beam(steel, [x, 18.86, z], [x + 4.85 * d, 18.85, z + 5.91], 0.16)
    }
  }
  for (let i = 0; i < 121; i++) fine.box(0x85858a, x, 18.27, -3.31 + i * 0.254, 4.11, 0.093, 0.134, 0.78)
  for (const u of [-5.19, 5.19])
    for (let z = 2; z < 34; z += 6) fine.lamp(x + u, 18.33, z, 0xd4e6ff, 0.155, 4.7)
}

function amberRoom(scene, site, works) {
  const x = 307.73,
    z = 65.33
  const a = 299.16,
    b = 316.31,
    c = 63.11,
    d = 67.81
  const y = 46.31,
    h = 51.94
  const gold = 0xfb960a
  const slab = (l, r, v, w) =>
    site.box(0x5b4535, (l + r) * 0.5, y, (v + w) * 0.5, r - l, 0.36, w - v, 0.91, 0.14)
  slab(a, x - 1.4, c, d)
  slab(x + 1.4, b, c, d)
  slab(x - 1.4, x + 1.4, c, z - 1.43)
  slab(x - 1.4, x + 1.4, z + 1.43, d)
  site.box(navy, x, h + 0.1, z + 0.13, b - a + 0.32, 0.37, d - c + 0.17)
  site.box(0xc78a26, x, h - 0.14, z + 0.13, b - a, 0.14, d - c, 0.75, 0.43)
  for (const v of [c, d]) {
    for (let i = 0; i <= 9; i++) {
      const u = a + ((b - a) / 9) * i
      site.box(0x593612, u, (h + y) / 2, v, 0.057, h - y, 0.081)
    }
    for (const j of [y + 0.23, h - 0.23]) site.box(gold, x, j, v, b - a, 0.131, 0.113, 1.06, 2.21)
  }
  for (const u of [a, b])
    for (const j of [y + 0.23, h - 0.23]) site.box(gold, u, j, z + 0.11, 0.094, 0.13, d - c, 1, 2.32)
  site.box(0x734728, x, 47.1, d - 0.22, b - a - 0.18, 0.61, 0.54, 1, 0.48)
  for (const u of [x - 1.46, x + 1.46]) site.box(0x8c6a3a, u, y + 0.211, z, 0.084, 0.037, 2.93)
  for (const v of [z - 1.46, z + 1.46]) site.box(0x8c6a3a, x, y + 0.211, v, 2.96, 0.037, 0.082)
  site.box(0x372825, 307.5, 49.1, 67.43, 17.68, 5.92, 0.41, 0.74, 0.31)
  for (const u of [301.63, 312.77]) site.box(0x664137, u, 48.49, 67.17, 2.81, 4.31, 0.25, 0.85, 0.13)
  const positions = [],
    indices = []
  function pane(p, q, r, s) {
    const j = positions.length / 3
    positions.push(...p, ...q, ...r, ...s)
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  pane([a, y, c], [a, h, c], [b, h, c], [b, y, c])
  for (const u of [a, b]) pane([u, y, c], [u, h, c], [u, h, d], [u, y, d])
  pane(
    [x - 1.4, y + 0.14, z - 1.43],
    [x + 1.4, y + 0.14, z - 1.43],
    [x + 1.4, y + 0.14, z + 1.43],
    [x - 1.4, y + 0.14, z + 1.43],
  )
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.SrcColorFactor,
    blendEquation: T.AddEquation,
    uniforms: { night: works.night },
    vertexShader: `
      varying vec3 local;
      varying float inside;
      void main() {
        local=position;
        vec3 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        vec3 q=abs(eye-vec3(307.73,49.12,65.35))-vec3(8.58,2.99,2.6);
        inside=1.-smoothstep(.0,1.86,max(max(q.x,q.y),q.z));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 local;
      varying float inside;
      uniform float night;
      void main() {
        float band=smoothstep(.53,.85,abs(local.y-49.1));
        vec3 color=vec3(1.,mix(.342,.552,inside),mix(.007,.022,inside));
        float light=mix(.32,1.,band)*(.74+.92*night);
        gl_FragColor=vec4(color*mix(1.42,1.,inside),mix(light,mix(.113,.012,night),inside));
      }`,
  })
  const glass = new T.Mesh(geometry, material)
  glass.name = 'Guthrie · Amber Box'
  glass.userData.skipReflection = true
  glass.position.set(cx, 0, cz)
  glass.rotation.y = Math.atan2(across, along)
  scene.add(glass)
}

function theater(site, fine, { block, windows, random }) {
  const skin = (l, r, a, b, y, h, tint = panel, lit = 0.023) =>
    site.box(tint, (l + r) / 2, (y + h) / 2, (a + b) / 2, r - l, h - y, b - a, 1, lit, 4)
  skin(272, 290.72, 37.22, 89.64, 4.34, 42.34)
  skin(301.83, 336.64, 37.41, 67.98, 4.62, 34.14, 0x16234a)
  skin(301.83, 336.64, 67.48, 89.51, 4.63, 58.34, 0x1b2543)
  skin(290.48, 302.23, 37.29, 89.51, 4.14, 30.44, navy)
  skin(290.24, 301.67, 89.2, 117.81, 16.99, 26.68, navy)
  skin(271.66, 336.81, 117.28, 151, 5.09, 26.81, 0x2f385f)
  skin(290.55, 301.6, 42.98, 87.29, 29.83, 31.67)
  for (const [a, b, c, d, y] of [
    [272, 290.7, 37.22, 89.63, 42.39],
    [301.83, 336.64, 37.41, 67.97, 34.17],
    [301.83, 336.64, 67.48, 89.5, 58.39],
    [271.66, 336.81, 117.29, 151, 26.91],
  ]) {
    block(a + 0.19, b - 0.19, c + 0.22, d - 0.21, y - 0.2, y + 0.11, 0x60616a, 0, 0.87)
    for (const z of [c, d]) skin(a, b, z - 0.12, z + 0.12, y - 0.16, y + 0.27, navy)
    for (const x of [a, b]) skin(x - 0.12, x + 0.12, c, d, y - 0.13, y + 0.29, navy)
    for (let j = 0; j < 4; j++) {
      const x = a + (b - a) * (0.14 + j * 0.12),
        z = d - 3.18
      site.box(0x85848b, x, y + 0.59, z, 1.5, 0.97, 2.79)
      site.box(steel, x, y + 1.02, z, 0.98, 0.16, 1.78)
    }
  }
  for (const d of sides) {
    windows(plane(296, d < 0 ? 37.23 : 89.54, 0, d), 10.88, 8.97, 5, d < 0 ? 3 : 2, 4.39, {
      width: 0.997,
      height: 0.988,
      lit: 0.69,
      glow: 1.15,
    })
    if (d === 1) for (const x of [291.43, 300.7]) skin(x - 0.31, x + 0.31, 34.46, 37.93, 5.23, 21.42, black)
    const u = d < 0 ? 290.23 : 301.69
    const side = plane(u, 103.49, d, 0)
    for (const z of [-6.8, 6.76]) rectangle(site, side, ice, z, 21.93, 1.12, 4.82, 0.23, 0.58, 0.64, -3)
  }
  for (const z of [37.05, 89.82]) {
    const dir = z < 50 ? -1 : 1
    const doors = plane(296.06, z, 0, dir)
    for (let j = -2; j <= 2; j++) {
      const u = 1.92 * j
      rectangle(site, doors, black, u, 8.58, 1.94, 3.05, 0.04)
      for (const d of sides) {
        const a = u + d * 0.46
        rectangle(site, doors, 0x33404b, a, 8.52, 0.876, 2.59, 0.074, 1, 0.74, -2)
        fine.beam(tin, doors(a, 8.36, 0.14), doors(a, 8.99, 0.14), 0.036)
        fine.beam(steel, doors(a - 0.41, 8.26, 0.14), doors(a + 0.41, 8.26, 0.14), 0.057)
      }
      fine.lamp(...doors(u, 10.21, 0.65), warm, 0.129, 5.9)
    }
    skin(290.69, 301.64, z - 1.42, z + 1.42, 10.32, 10.59, black)
  }
  const shop = (x, z, d) =>
    windows(plane(x, z, 0, d), 30.91, 9.3, 9, 3, 3.18, { width: 0.923, height: 0.891, lit: 0.19, panes: 2 })
  shop(320.5, 117.26, -1)
  shop(320.5, 151.02, 1)
  const windowStrip = (map, rows) => {
    for (const [u, y, w, h = 0.39, glow = 0.89] of rows) {
      rectangle(site, map, black, u, y, w + 0.18, h + 0.25, 0.07)
      rectangle(site, map, warm, u, y, w, h, 0.11, 0.41, glow)
      for (let i = 0.88; i < w; i += 0.92) rectangle(site, map, steel, u - w / 2 + i, y, 0.042, h, 0.14)
    }
  }
  windowStrip(plane(0, 67.43, 0, -1), [
    [-306.2, 54.84, 6.5, 0.28],
    [-307.61, 55.59, 3.67, 0.29],
    [-325.72, 43.28, 12.75],
    [-329.48, 44.21, 7.21],
    [-321.44, 42.28, 7.23],
    [-309.25, 43.3, 11.3, 0.56],
    [-311.53, 44.27, 7.61],
    [-312.3, 45.28, 6.1],
  ])
  windowStrip(plane(0, 89.59, 0, 1), [
    [313.64, 54.5, 4.22, 6.41, 1.38],
    [324.1, 42.22, 11.9],
    [312.46, 31.69, 11.87],
    [333.12, 38.28, 5.77],
    [327.5, 22.74, 11.65],
    [325.16, 18.32, 3.52],
    [309.51, 14.91, 12.63],
    [318.13, 9.11, 6.6],
    [280.71, 34.65, 10.59],
    [277.6, 35.37, 4.68],
  ])
  windowStrip(plane(336.66, 0, 1, 0), [
    [-76.16, 51.62, 8.56],
    [-79.07, 49.84, 3.14],
    [-71.23, 41.98, 6.45],
    [-82.78, 43.02, 8.67],
    [-72.33, 37.59, 7.69],
    [-64.81, 12.55, 5.45],
    [-44.21, 16.22, 9.61],
    [-51.46, 17.08, 7.81],
    [-51.46, 17.96, 7.81],
  ])
  windowStrip(plane(0, 37.1, 0, -1), [
    [-280.2, 11.23, 8.65],
    [-276.38, 13.6, 6.31],
    [-281.34, 19.61, 11.42],
    [-282.09, 25.78, 3.16],
    [-277.3, 31.3, 6.92],
    [-277.69, 32.19, 7.92],
    [-312.11, 14.27, 17.57],
    [-331.18, 12.46, 7.64],
    [-322.81, 16.24, 9.72],
    [-319.75, 17.1, 3.68],
  ])
  for (const x of [308.97, 328.11]) {
    skin(x - 5.86, x + 5.86, 37.06, 37.58, 5.18, 11.55, 0x354167)
    for (let i = 0; i < 26; i++) fine.box(navy, x, 5.6 + 0.222 * i, 37.03, 11.71, 0.075, 0.093)
  }
  const cx = 266.27,
    cz = 63.36,
    r = 25.93
  drum(site, cx, cz, r, 15.08, 34.18, 0x152759, 1, 64, 0x575866, 4)
  drum(site, cx, cz, r - 0.41, 14.86, 15.22, black, 0.78, 56, navy)
  drum(site, cx, cz, r - 2.7, 5.26, 15.02, 0x181e38, 0.83, 48, navy)
  skin(266, 273.14, 37.64, 89.16, 15.12, 34.1)
  const edge = (a, r, h) => [cx + r * Math.sin(a), h, cz - r * Math.cos(a)]
  const middle = (a, r) => plane(cx + r * Math.sin(a), cz - r * Math.cos(a), Math.sin(a), -Math.cos(a))
  for (let i = -26; i < 2; i++) {
    const a = i * 0.123
    const base = middle(a, r - 2.56)
    rectangle(
      site,
      base,
      i % 4 ? 0x405276 : 0x729abb,
      0,
      10.69,
      2.83,
      8.17,
      0.067,
      0.82,
      i % 6 ? 0.114 : 0.71,
      -3,
    )
    if (i % 3 === 0) site.box(black, ...edge(a, r - 1.6, 10.39), 0.71, 9.32, 0.84)
    const t = middle(a, r)
    if (i % 7 !== 0) {
      rectangle(site, t, black, 0, 17.19, 3.22, 1.33, 0.042)
      for (const d of sides)
        rectangle(
          site,
          t,
          random() < 0.13 ? warm : 0x54719b,
          d * 0.8,
          17.19,
          1.5,
          1.14,
          0.088,
          0.75,
          0.13 + random() * 0.78,
          -2,
        )
    }
    if (i % 4 === 0) {
      const v = middle(a, r - 1.98)
      const p = 0x426fc2
      for (let j = 0; j < 3; j++)
        rectangle(
          site,
          v,
          j === 1 ? 0x6186bc : p,
          (j - 1) * 0.91,
          10.68,
          0.8,
          7.46,
          0.12,
          0.39,
          0.53 - j * 0.128,
        )
    }
  }
  for (const [angle, w, h, y] of [
    [-0.198, 4.89, 2.82, 23.3],
    [-0.744, 2.57, 4.96, 26.94],
    [-1.51, 7.86, 1.61, 22.03],
    [-2.2, 4.64, 3.11, 23.47],
    [-2.68, 3.08, 3.51, 29.69],
  ]) {
    const t = middle(angle, r + 0.02)
    rectangle(site, t, black, 0, y, w + 0.79, h + 0.79, 0.11)
    const count = Math.ceil(w / 2)
    for (let j = 0; j < count; j++)
      rectangle(
        site,
        t,
        0x65718b,
        w * ((j + 0.5) / count - 0.5),
        y,
        w / count - 0.13,
        h,
        0.14,
        0.63,
        0.057,
        -2,
      )
  }
  for (let i = 0; i < 6; i++) {
    const a = -0.68 - i * 0.398
    fine.lamp(...edge(a, r - 0.26, 14.67), ice, 0.29, 6)
  }
  skin(270.65, 273.25, 77.82, 89.91, 5.54, 29.21, 0xa02b23, 0.46)
  const face = plane(271.95, 90.01, 0, 1)
  for (let i = 0; i < 7; i++)
    lettering(site, face, 'GUTHRIE'[i], 26.51 - i * 2.33, 1.51, 1.69, 0xf9e9ba, 1.6, 0.068)
  for (const x of [263.9, 266.3, 268.69]) drum(site, x, 56.45, 0.31, 34, 39.33, 0x575962, 0.97, 8)
}

function lights(site, fine) {
  for (const [x, z, y, h] of [
    [320, 82.8, 58.42, 22.19],
    [276.89, 84.72, 42.42, 18.43],
    [295.65, 121.26, 26.79, 15.69],
  ]) {
    site.box(black, x, y + h / 2, z, 1.73, h, 1.77)
    for (const dir of sides) {
      const plane1 = plane(x, z + dir * 0.891, 0, dir)
      const plane2 = plane(x + 0.871 * dir, z, dir, 0)
      const leds = dir > 0 ? 0xff551b : 0xff7943
      for (let i = 0; i < 7; i++) {
        const level = y + h * (0.875 - i * 0.124)
        lettering(site, plane1, (z < 83 ? 'GUTHRIE' : 'THEATER')[i], level, 1.15, 1.56, leds, 3.49, 0.05)
        for (const d of [-1, 0, 1])
          rectangle(site, plane2, leds, d * 0.19, level, 0.11, h * 0.114, 0.03, 0.61, 1.28)
      }
      for (let j = 0; j < Math.floor(h / 1.73); j++) {
        const b = y + j * 1.73
        fine.box(steel, x, b, z + dir * 0.92, 1.94, 0.072, 0.136)
        fine.beam(steel, [x - 0.91, b, z + dir * 0.92], [x + 0.91, b + 1.73, z + dir * 0.92], 0.048)
      }
    }
    site.lamp(x, y + h + 0.14, z, 0xff2711, 0.23, 6)
  }
}

function plaza(site, fine, { block }) {
  function flight(x, a, b, w, y, h, n) {
    const step = (b - a) / n
    for (let j = 0; j < n; j++) {
      const top = y + ((h - y) * (j + 1)) / n
      block(x - w / 2, x + w / 2, a + j * step, a + (j + 1) * step + 0.019, y - 1, top, 0xa49581, 0)
      fine.box(0x56483c, x, top - 0.091, a + j * step, w, 0.046, 0.021)
    }
    for (const d of [-0.47, 0, 0.47]) {
      const u = x + w * d
      site.beam(stairMetal, [u, y + 0.946, a], [u, h + 0.946, b], 0.071)
      for (let j = 0; j <= n; j += 3)
        fine.box(stairMetal, u, y + ((h - y) * j) / n + 0.44, a + j * step, 0.059, 0.99, 0.059)
    }
  }
  flight(231.62, 15.68, 27.45, 10.38, 2.18, 6.89, 30)
  flight(267.38, 28.46, 36.34, 4.98, 4.89, 7.19, 15)
  flight(296.36, 31.24, 36.16, 9.46, 5.75, 7.28, 10)
  block(226.43, 237, 27.41, 66, 3, 6.88, 0xafa292, 0)
  block(236.87, 265.03, 34.11, 59.46, 4.78, 7.16, 0xab9d90, 0)
  block(291.52, 301.14, 36.14, 38.97, 5.12, 7.29, 0xada18f, 0)
  block(265.02, 290.99, 36.3, 49, 5.22, 7.14, 0xaa9b85, 0)
  for (let i = 0; i < 12; i++) {
    const x = 245.16 + 1.42 * i
    for (let j = 0; j < 4; j++) {
      const z = 31.53 + j * 0.66
      fine.box(steel, x, 6.96, z, 0.97, 0.144, 0.51)
      for (const d of sides) fine.box(steel, x + d * 0.32, 6.5, z, 0.063, 0.88, 0.061)
      fine.box(steel, x, 7.31, z + 0.24, 1, 0.55, 0.083)
    }
  }
  block(244, 262.2, 30.58, 34.13, 4.24, 6.48, 0x7a7165, 0.32)
  for (const d of sides) {
    const x = 231.62 + d * 5.13
    site.box(tin, x, 7.41, 35, 0.079, 0.072, 14.87)
    for (let z = 28; z <= 42; z += 1.44) fine.box(steel, x, 7.16, z, 0.072, 0.79, 0.066)
  }
}

export function guthrieBlock(s, v) {
  return s > 239 && s < 337 && v > 3 && v < 152
}

export function guthrie(scene, works, field) {
  const site = works.site('Guthrie · blue theaters and Endless Bridge', cx, cz, across, along)
  const fine = works.site('Guthrie · grate, hardware and plaza', cx, cz, across, along)
  const parts = architecture(site, fine, 174)
  const point = (u, v) => {
    const [x, z] = millPoint(u, -v)
    return { x, z }
  }
  markStrip(point(233, 39), point(320, 39), 13.5)
  markStrip(point(295, 38), point(296, -15), 8.41)
  markStrip(point(231, 19), point(231, 49), 5.6)
  for (let s = 238; s <= 335; s += 7) field.dab(...millPoint(s, -38), 9.5, 0.62)
  for (let z = -10; z < 38; z += 9) field.pool(...millPoint(296, -z), 1.48)
  for (let s = 240; s < 290; s += 11) field.pool(...millPoint(s, -34), 1.45)
  theater(site, fine, parts)
  lights(site, fine)
  plaza(site, fine, parts)
  overlook(site, fine, parts)
  amberRoom(scene, site, works)
  site.finish()
  trim(fine, 244)
}
