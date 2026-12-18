// Extra materials for the downtown silhouette, all in the district batch.
// The same names become camera-independent style constants in facade.glsl.
export const finishes = {
  METAL: 5,
  LIMESTONE: 6,
  IDS: 7,
  CAPELLA: 8,
  SLAB: 9,
  CONDO: 10,
  LIT: 11,
  DOTS: 12,
  GRILLE: 13,
}
const { METAL, LIMESTONE, IDS, CAPELLA, SLAB, CONDO, LIT, DOTS, GRILLE } = finishes

// Work on each tower's own grid. Positive v goes away from the river.
function site(block, x, z, dx = 0.8826, dz = -0.47) {
  const place = (u, v) => [x + dx * u - dz * v, z + dz * u + dx * v]
  const rect = (u, v, w, d) => [
    place(u - w / 2, v - d / 2),
    place(u - w / 2, v + d / 2),
    place(u + w / 2, v + d / 2),
    place(u + w / 2, v - d / 2),
  ]
  function body(u, v, w, d, base, top, floors, color, style) {
    block(rect(u, v, w, d), base, top, floors, color, style, true)
  }
  function trim(u, v, w, d, base, top, color, style = METAL) {
    body(u, v, w, d, base, top, 1, color, style)
  }
  function ring(u, v, r, count = 40) {
    return Array.from({ length: count }, (_, i) => {
      const a = (i * 2 * Math.PI) / count
      return place(u + r * Math.cos(a), v + r * Math.sin(a))
    })
  }
  return { place, body, trim, ring }
}

// The end terraces fall away toward the river. The narrow, pale octagonal
// bays carry on past the two big shoulders into the lit crown.
function wells(block, path, base) {
  const { place, body, trim } = site(block, 578, 1038.2)
  const gold = 0xe5b17f,
    cream = 0xf4dbb3,
    chalk = 0xe4dcce
  block(path, base, 111, 23, gold, LIMESTONE)
  body(0, -3.7, 33.8, 64.6, 111, 162, 12, gold, LIMESTONE)
  body(0, 0, 33.3, 47.4, 162, 214, 12, gold, LIMESTONE)
  body(0, 0, 27.1, 42.3, 214, 229, 3, cream, LIMESTONE)
  body(0, 0, 20.8, 38.2, 229, 238, 2, chalk, LIMESTONE)
  body(0, 0, 14.3, 35.8, 238, 244, 1, chalk, LIMESTONE)
  body(0, 0, 10.9, 33.5, 244, 251.5, 1, chalk, LIMESTONE)
  for (const end of [-1, 1]) {
    const bay = (w, z, d) => [
      place(-w, z * end),
      place(-w, (z + d * 0.57) * end),
      place(-w * 0.62, (z + d) * end),
      place(w * 0.62, (z + d) * end),
      place(w, (z + d * 0.57) * end),
      place(w, z * end),
    ]
    block(bay(5, 22.8, 5.3), 162, 216, 13, cream, LIMESTONE, true)
    block(bay(7.4, 17.7, 5.45), 215.8, 238.3, 5, chalk, LIMESTONE, true)
    block(bay(5.47, 14.3, 7.3), 238, 251.5, 3, chalk, LIMESTONE, true)
    const low = end < 0 ? 162 : 111
    block(
      bay(5.5, 34.8, 3),
      base + 8,
      low + 4,
      Math.round((low - base - 4) / 4.1),
      cream,
      LIMESTONE,
      true,
    )
    for (const side of [-1, 1]) {
      body(side * 12.15, end * 22.6, 2.6, 4.3, 162, 219.3, 13, gold, LIMESTONE)
      body(side * 8.4, end * 20.8, 1.95, 2.1, 218, 234, 4, chalk, LIMESTONE)
    }
    for (let j = -2; j <= 2; j++) {
      trim(j * 1.7, end * 20.9, 0.19, 0.19, 250.7, j === 0 ? 254.6 : 253.4, 0x9d9a90)
    }
    trim(3.5, end * 20.9, 0.92, 0.92, 252.8, 253.65, 0xff3312, LIT)
  }
}

function ids(block, path, base) {
  const { trim } = site(block, 601.24, 1185.15, 0.881, -0.473)
  // The often cited 792 ft reaches the penthouse. Avoid extending
  // the whole curtain wall up to that height, let alone to the aerials.
  block(path, base, 235.4, 52, 0x3f5666, IDS)
  block(path, 235.4, 238.2, 1, 0x414145, METAL, true)
  block(path, 238.2, 249.4, 1, 0x322e30, GRILLE, true)
  block(path, 249.4, 251.7, 1, 0x725d4c, DOTS, true)
  trim(4, 2, 14.7, 9.6, 251.7, 256.9, 0x4a4c4e)
  for (const side of [-1, 1]) {
    const u = side * 14.7,
      v = -side * 4.7
    const tip = side > 0 ? 292.8 : 290.6
    trim(u, v, 1.18, 1.18, 251.7, 261, 0x665d5a)
    trim(u, v, 0.57, 0.57, 261, tip, 0x776b64)
    for (let i = 0; i < 8; i++) {
      const y = 268 + i * 2.45
      trim(u + side * 0.65, v, 1.43, 0.43, y, y + 0.55, 0x453d3d)
      trim(u + side * 1.5, v, 0.42, 0.42, y - 0.52, y + 0.67, 0x95594a)
    }
    trim(u, v, 1.05, 1.05, tip - 0.26, tip + 0.63, side > 0 ? 0xfbffff : 0xff3720, LIT)
    for (let j = -2; j <= 2; j++) {
      const x = side * (24 + j * 3.4)
      trim(x, j * 2, 1.26, 1.73, 251.7, 254.6, 0x8a8a81)
      trim(x, j * 2, 0.32, 0.32, 254.6, 258.8 + 2.6 * Math.cos(j * 4.3), 0x616162)
    }
  }
}

function capella(block, path, base) {
  const { place, body, trim, ring } = site(block, 727.2, 913.6)
  block(path, base, 183.5, 41, 0x8e8781, 1)
  body(15.4, -10.5, 27.4, 25, base, 183.4, 41, 0x5d839a, CAPELLA)
  // A glass drum emerges from the rectangular lower floors. Its crown
  // is a curved canopy above the fan deck, open on the flat side.
  const arc = (r, a) => place(r * Math.sin(a), r * Math.cos(a))
  function shell(r, end, n) {
    return Array.from({ length: n + 1 }, (_, i) => arc(r, ((i / n) * 2 - 1) * end))
  }
  block(shell(22.7, 2.44, 36), base, 229.5, 52, 0x668fab, CAPELLA)
  block(shell(22.9, 2.44, 36), 229.5, 230.3, 1, 0x817d76, METAL, true)
  block(shell(17.72, 2.28, 30), 230, 246.1, 4, 0x6191b4, CAPELLA, true)
  block(shell(18, 2.28, 30), 246.1, 246.9, 1, 0x494747, METAL, true)
  for (const u of [-5.1, 5.1]) {
    trim(u, 1.3, 5.57, 18.1, 246.9, 247.95, 0xcac6ba)
    for (const v of [-4.8, 1.3, 7.4])
      block(ring(u, v, 2.24, 12), 247.95, 248.7, 1, 0x4e5253, METAL, true)
  }
  for (let k = 0; k <= 22; k++) {
    const a = (k / 11 - 1) * 2.21,
      u = 16.7 * Math.sin(a),
      v = 16.7 * Math.cos(a)
    trim(u, v, 0.39, 0.39, 246.9, 250.3, 0xbcc1bc)
    if (k % 3 === 0) trim(u, v, 0.14, 0.14, 250.1, 252.1, 0x8a847d)
  }
  const rim = shell(22.8, 2.21, 42).concat(shell(16.4, 2.21, 42).reverse())
  block(rim, 249.6, 250.35, 1, 0xcfecff, LIT, true)
  const inner = shell(20.8, 2.21, 42).concat(shell(17.2, 2.21, 42).reverse())
  block(inner, 249.15, 249.63, 1, 0xdcebff, LIT, true)
}

function sixth(block, path, base) {
  const { trim } = site(block, 375.78, 1094.83)
  block(path, base, 210.4, 50, 0xc49e91, SLAB)
  block(path, 210.4, 213.4, 1, 0xbb988c, METAL, true)
  trim(-1, 0, 33, 21.5, 213.4, 214.9, 0x715f5c)
  trim(-1, 0, 24.3, 13.7, 214.9, 219.5, 0x806c68)
  for (let i = -2; i <= 2; i++) {
    trim(4.3 * i, 0, 3.75, 3.5, 219.5, 220.6, 0x504d4b)
    trim(4.3 * i, 4.6, 0.29, 0.29, 219.5, 222.7 + 2.7 * Math.sin(i * 4), 0x655b52)
  }
}

function carlyle(block, path, base) {
  const { trim, body } = site(block, 425, 222.8)
  const color = 0xdec8a8
  block(path, base, 125.5, 33, color, CONDO)
  body(0, 0, 20, 35.5, 125.5, 134.7, 3, color, CONDO)
  body(0, 0, 25.3, 15, 125.5, 135.1, 3, color, CONDO)
  body(0, 0.5, 18.7, 24.5, 134.7, 141.2, 2, 0xe2d2b4, CONDO)
  body(0.12, 0.33, 13.5, 16.3, 141.2, 145.6, 1, 0xe2d7c0, CONDO)
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      trim(side * 6.1, end * 7.1, 0.8, 0.8, 143.3, 154.25, 0xcdbda1)
      trim(side * 6.1, end * 7.1, 0.88, 0.88, 153.8, 154.4, 0xefa065, LIT)
      trim(side * 9.5, end * 16.6, 1.38, 2.16, 119, 136.5, color)
      trim(side * 9.1, end * 9.2, 1.8, 1.75, 128, 142.8, color)
    }
    // Recessed side balconies between the pale vertical piers.
    for (const v of [-12.9, 13.4]) {
      trim(10.6 * side, v, 1.7, 7.4, 29, 123.6, 0x5b534c)
      for (let floor = 0; floor < 29; floor++) {
        const y = 29 + 3.32 * floor
        trim(11.77 * side, v, 2.6, 7.3, y, y + 0.45, 0xcfbda2)
      }
    }
    for (const v of [-16.6, -8.6, 8.9, 17.35]) trim(11.6 * side, v, 1.15, 1.33, 28.6, 126.5, color)
    for (const u of [-6.95, 6.95]) trim(u, 19.4 * side, 1.21, 1.6, 28.5, 127.8, color)
  }
}

function washington(block, path, base) {
  const { trim } = site(block, 373, 438.5)
  block(path, base, 104.4, 22, 0x65879d, 3)
  block(path, 104.4, 107.1, 1, 0x696869, GRILLE, true)
  trim(2, 0, 39, 15, 107.1, 115.8, 0x727272)
  trim(2, 0, 34, 13, 115.8, 116.3, 0xb5b2ac)
}

export const towers = { wells, ids, capella, sixth, carlyle, washington }
