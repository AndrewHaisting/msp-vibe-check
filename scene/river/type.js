// A simple square-ended sign painter's alphabet. Each digit pair is a pen
// position on a four by six grid; spaces lift the pen between strokes.
const glyphs = {
  A: '0602204246 0343',
  B: '06003041423303 3344453606',
  C: '4130100105163645',
  D: '06002041452606',
  E: '40000646 0333',
  F: '400006 0333',
  G: '41301001051636454323',
  H: '0006 4046 0343',
  I: '0040 2026 0646',
  J: '004045361605',
  K: '0006 400346',
  L: '000646',
  M: '0600234046',
  N: '06004640',
  O: '103041453616050110',
  P: '06003041423303',
  Q: '103041453616050110 3446',
  R: '06003041423303 2346',
  S: '413010010213334445361605',
  T: '0040 2026',
  U: '000516364540',
  V: '002640',
  W: '0006234640',
  X: '0046 4006',
  Y: '002340 2326',
  Z: '00400646',
  0: '103041453616050110',
  2: '0110304142230646',
  4: '36300444',
}
export function letters({ beam }, str, u, y, t, height, color, side = 1, glow = 0, weight = 0.135) {
  const k = height / 6
  for (let i = 0; i < str.length; i++) {
    const p = (x, z) => [
      u,
      y + (3 - Number(z)) * k,
      t - side * ((i - (str.length - 1) * 0.5) * 6.1 + Number(x) - 2) * k,
    ]
    for (const path of (glyphs[str[i]] || '').split(' ')) {
      for (let j = 2; j < path.length; j += 2)
        beam(
          color,
          p(path[j - 2], path[j - 1]),
          p(path[j], path[j + 1]),
          height * weight,
          height * weight,
          1.17,
          glow,
        )
    }
  }
}
