import * as M from '../../library/mason.js'

const zinc = 0x999fa2,
  red = 0xbd3026,
  dark = 0x342629

export function landing({ make }) {
  make.box(M.CONCRETE, -4.31, -2.39, 9.62, 11.2, -0.28, 1.44, 0x988c7b, 33, 64)
  for (let i = 0; i < 8; i++) {
    const z = 1.44 + i * 0.295,
      y = 11.2 - i * 0.175
    make.detail(0.012, () => {
      for (let j = 0; j < 6; j++) {
        const v = z + 0.035 + j * 0.044
        make.box(M.STEEL, -4.23, -2.47, y, y + 0.004, v, v + 0.008, 0x646666, i, 15)
      }
    })
    make.box(M.GALVANIZED, -4.25, -2.45, y - 0.043, y, z, z + 0.298, zinc, i, 46)
    make.box(M.STEEL, -4.25, -2.45, y - 0.051, y - 0.003, z + 0.286, z + 0.302, 0x74797b, i, 53)
  }
  for (const x of [-4.22, -2.48]) {
    make.beam(M.GALVANIZED, [x, 11.06, 1.34], [x, 9.69, 3.82], 0.08, 0.25, zinc)
    for (const [y, z] of [
      [11.2, 0.12],
      [11.2, 1.52],
      [10.5, 2.76],
      [9.94, 3.79],
    ])
      make.box(M.GALVANIZED, x - 0.024, x + 0.024, y - 0.23, y + 1.04, z - 0.024, z + 0.024, zinc, 32, 29)
    for (let i = 0; i < 7; i++) {
      const y = 11.34 + i * 0.15
      make.tube(
        M.GALVANIZED,
        [
          [x, y, 0.11],
          [x, y, 1.52],
          [x, y - 1.25, 3.79],
        ],
        i === 6 ? 0.032 : 0.016,
        zinc,
        8,
        i,
        22,
      )
    }
  }
  make.tube(
    M.STAINLESS,
    [
      [-3.79, 12, -0.15],
      [-3.79, 12, -0.065],
      [-3.79, 12.58, -0.065],
      [-3.79, 12.58, -0.15],
    ],
    0.019,
    zinc,
    10,
  )
}

export function signs({ make, light, letters }) {
  const across = [1, 0, 0],
    up = [0, 1, 0]
  make.box(M.RIBBED, -38.43, 0, 14.6, 15.18, 0, 0.21, red, 8, 23, 200)
  make.box(M.STEEL, -38.45, 0.02, 15.18, 15.22, -0.02, 0.247, 0xd15c47, 6, 26)
  make.box(M.STEEL, -6.7, -3.64, 14.52, 15.16, 0.22, 0.31, dark)
  letters.write('Five Watt', [-5.17, 14.88, 0.327], across, up, 2.97, 0.56, 0xfff8ea, {
    depth: 0.07,
    weight: 700,
    family: '"Brush Script MT", "Snell Roundhand", cursive',
    glow: 34,
  })
  letters.write('COFFEE', [-4.21, 14.43, 0.34], across, up, 0.93, 0.14, 0xffffff, { depth: 0.025, glow: 40 })
  letters.write('861', [-1.28, 13.67, 0.053], across, up, 1.34, 0.66, 0xfaf6e9, { depth: 0.095 })
  letters.write('OPEN', [-3.35, 13.75, -0.125], across, up, 0.73, 0.21, 0xff4524, { glow: 90 })
  for (const x of [-6.42, -3.85]) {
    make.tube(
      M.STEEL,
      [
        [x, 14.03, 0.03],
        [x, 14.03, 0.58],
        [x, 14.13, 0.69],
      ],
      0.024,
      dark,
      8,
    )
    make.beam(M.STEEL, [x, 14.08, 0.72], [x, 14.28, 0.55], 0.126, 0.13, dark)
    light.lamp([x, 14.25, 0.57], 0xffe1ba, 1.2, 2.45, [0, 0.72, -0.69], 0.32)
  }
  make.box(M.STEEL, -0.31, -0.084, 15.67, 22.59, 0.11, 1.27, red, 6, 21)
  for (const dir of [-1, 1]) {
    const x = dir < 0 ? -0.321 : -0.073
    make.box(M.STEEL, x - 0.009, x + 0.009, 15.81, 22.45, 0.16, 1.21, dark)
    letters.write('MILLER', [x + 0.017 * dir, 20.83, 0.69], [0, -1, 0], [0, 0, -dir], 2.93, 0.71, 0xdd4424, {
      depth: 0.023,
      glow: 30,
    })
    letters.write('TEXTILE', [x + 0.017 * dir, 17.6, 0.69], [0, -1, 0], [0, 0, -dir], 3.29, 0.71, 0xc39c65, {
      depth: 0.023,
      glow: 27,
    })
  }
  for (const y of [16, 19, 22]) make.box(M.STEEL, -0.28, -0.112, y, y + 0.13, 0, 0.19, dark)
  light.lamp([-3.34, 14.36, 0.35], 0xffdfad, 10, 6, [0, -1, 0.31], 0.18)
}

export function escape({ make }) {
  for (let i = 0; i < 3; i++) {
    const y = 15.84 + i * 3.17
    const z = i % 2 ? 0.6 : 1.24
    for (const [a, b] of [
      [-24.41, -23.93],
      [-19.3, -18.83],
    ]) {
      make.box(M.STEEL, a, b, y - 0.11, y, -0.02, 1.75, red, 11, 54)
      make.beam(M.STEEL, [a + 0.2, y - 1, 0], [a + 0.2, y - 0.09, 1.59], 0.068, 0.081, red)
    }
    for (const [a, b] of i
      ? [
          [0, z - 0.37],
          [z + 0.37, 1.75],
        ]
      : [[0, 1.75]])
      make.box(M.STEEL, -23.93, -19.3, y - 0.11, y, a, b, red, 11, 54)
    for (let j = 0; j <= 19; j++) {
      const x = -24.35 + j * 0.286
      make.box(M.STEEL, x - 0.014, x + 0.014, y, y + 1.08, 1.66, 1.7, red)
    }
    for (const h of [0.38, 1.08]) make.box(M.STEEL, -24.41, -18.83, y + h - 0.025, y + h, 1.66, 1.71, red)
    if (!i) continue
    const x = i % 2 ? -23.87 : -19.37,
      dx = i % 2 ? 0.247 : -0.247
    for (let j = 0; j < 18; j++) {
      const u = x + dx * j
      make.box(M.STEEL, u - 0.126, u + 0.126, y - 0.04 - j * 0.176, y - j * 0.176, z - 0.34, z + 0.34, red, j, 42)
    }
    for (const side of [-0.36, 0.36]) {
      for (let j = 0; j <= 18; j += 3) {
        const u = x + dx * j,
          step = y - (j * 3.17) / 18
        make.box(M.STEEL, u - 0.014, u + 0.014, step - 0.06, step + 0.94, z + side - 0.014, z + side + 0.014, red)
      }
      for (const h of [-0.06, 0.94])
        make.beam(M.STEEL, [x, y + h, z + side], [x + dx * 18, y + h - 3.17, z + side], 0.04, h > 0 ? 0.04 : 0.14, red)
    }
  }
}
