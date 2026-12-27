import { PLAIN, STEEL, STAINLESS } from './mason.js'
import { turned, wire } from './turning.mjs'

const silver = 0xc7cdd1, satin = 0x787980, iron = 0x323438, red = 0xb84831

function manway(make, y) {
  const turn = (kind, profile, tint) => turned(make, kind, [0, y, 0], profile, tint, 40)
  turn(STAINLESS, [[.307, 1.16], [.307, 1.324], [.328, 1.325], [.33, 1.36]], silver)
  turn(PLAIN, [[.322, 1.344], [.322, 1.378]], iron)
  turn(STAINLESS, [[.328, 1.366], [.33, 1.4], [.303, 1.421], [.269, 1.424],
    [.253, 1.442], [.138, 1.475], [.002, 1.491]], silver)
  for (const side of [-1, 1]) for (const h of [-.109, .109]) {
    const x = side * .341
    const strap = (low, high, start, end) => {
      make.box(STEEL, Math.min(start, end), Math.max(start, end), y + h + low, y + h + high, 1.344, 1.428, satin, 2, 13)
      make.drum(STAINLESS, x, y + h + low, y + h + high, 1.39, .041, silver, 14)
    }
    strap(-.021, .021, .286 * side, x)
    strap(-.05, -.023, x, .404 * side)
    strap(.023, .05, x, .404 * side)
    make.drum(STEEL, x, y + h - .064, y + h + .064, 1.39, .019, iron)
    for (const level of [-.07, .052]) {
      make.drum(STAINLESS, x, y + h + level, y + h + level + .018, 1.39, .027, silver, 6)
      make.disk(STAINLESS, [x, y + h + level, 1.39], .027, silver, 6, 1, -1)
    }
    make.box(STEEL, x + .046 * side - .018, x + .046 * side + .018, y + h - .052, y + h + .052, 1.154, 1.37, satin, 4, 20)
  }
  wire(make, STAINLESS, [[-.107, y, 1.45], [-.107, y, 1.54], [-.09, y, 1.56], [.09, y, 1.56], [.107, y, 1.54], [.107, y, 1.45]], .012, [0, 1, 0], silver)
  make.detail(.01, () => {
    for (let k = 0; k < 12; k++) {
      const a = (k + .5) * Math.PI / 6
      const x = Math.cos(a) * .298, h = y + Math.sin(a) * .298
      turned(make, STEEL, [x, h, 0], [[.012, 1.41], [.012, 1.428], [.01, 1.43], [.00001, 1.43]], satin, 6)
    }
  })
}

export function drainLoop() {
  const loop = Array.from({ length: 39 }, (_, i) => {
    const angle = i * Math.PI / 18
    return [.71 * Math.sin(angle), 1.87 + .81 * Math.cos(angle), 1.572 + .124 * i / 38]
  })
  return [[-.35, 2.895, 1.473], [-.35, 2.8, 1.487], [-.31, 2.755, 1.517], [-.178, 2.71, 1.548],
    ...loop, [.439, 2.529, 1.697], [.572, 2.371, 1.692], [.72, 2.08, 1.678], [.844, 1.682, 1.631],
    [.918, 1.32, 1.599], [.958, .937, 1.556], [.96, .726, 1.55]]
}

function coupling(make, x, y, z) {
  turned(make, STAINLESS, [x, y, z], [[.026, -.062], [.047, -.062], [.052, -.057], [.052, -.008],
    [.046, -.008], [.046, .023], [.057, .024], [.057, .048], [.036, .048]], silver, 18, 4, 1, true)
  turned(make, STEEL, [x, y, z], [[.048, -.044], [.054, -.041], [.054, -.031], [.049, -.03]], satin, 16, 2, 14, true)
}

function pipework(make) {
  wire(make, PLAIN, drainLoop(), .036, [0, 0, 1], 0x414b55, 9, 4, 12)
  coupling(make, -.35, 2.907, 1.473)
  coupling(make, .96, .687, 1.55)
  make.drum(PLAIN, .96, .611, .655, 1.55, .043, iron)
  turned(make, STAINLESS, [-.35, 3.08, 0], [[.087, 1.11], [.087, 1.218], [.074, 1.23],
    [.055, 1.23], [.055, 1.434], [.069, 1.435], [.07, 1.516], [.055, 1.538], [.001, 1.54]], silver, 24)
  make.drum(STAINLESS, -.35, 2.938, 3.06, 1.473, .046, silver, 16)
  make.drum(STEEL, -.35, 3.106, 3.227, 1.473, .024, satin, 10)
  make.drum(STEEL, -.35, 3.145, 3.179, 1.473, .04, 0xa18a57, 6)
  make.box(STEEL, -.403, -.179, 3.186, 3.216, 1.442, 1.504, red, 5, 24)
  make.drum(STAINLESS, -.35, 3.215, 3.234, 1.473, .028, silver, 6)
  make.drum(STEEL, -.35, 3.235, 3.24, 1.473, .017, satin, 10)
  for (const x of [-.132, .132]) {
    make.box(STEEL, x - .024, x + .024, 2.601, 2.63, 1.218, 1.76, satin, 7, 11)
    make.box(STEEL, x - .024, x + .024, 2.63, 2.723, 1.742, 1.76, satin, 7, 11)
  }
  wire(make, STAINLESS, [[0, .47, 0], [0, .328, 0], [0, .262, .03], [0, .237, .13],
    [0, .237, 1.23]], .052, [1, 0, 0], silver, 3, 0, 16)
  turned(make, STAINLESS, [0, .237, 0], [[.054, 1.18], [.081, 1.19], [.081, 1.23],
    [.066, 1.24], [.066, 1.38], [.048, 1.382], [.048, 1.433], [.075, 1.44], [.075, 1.489],
    [.069, 1.501], [.044, 1.501], [.044, 1.41]], silver, 24)
  turned(make, PLAIN, [0, .237, 0], [[.0439, 1.423], [.0001, 1.424]], iron, 24)
  make.drum(STEEL, 0, .24, .365, 1.32, .024, satin)
  make.box(STEEL, -.138, .138, .36, .395, 1.294, 1.346, red, 4, 18)
  make.drum(STAINLESS, 0, .395, .418, 1.32, .028, silver, 6)
}

export function fermenter(make) {
  const body = [[.041, .36], [.098, .382], [.131, .411], [1.203, 1.461], [1.246, 1.506],
    [1.25, 1.561], [1.25, 5.076], [1.236, 5.184], [1.178, 5.244], [.943, 5.363],
    [.65, 5.461], [.284, 5.535], [.233, 5.536], [.233, 5.662], [.002, 5.662]]
  turned(make, STAINLESS, [0, 0, 0], body, silver, 48, 4, 3, true)
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const x = i * .739, z = j * .739
    make.drum(STAINLESS, x, 0, 1.57, z, .075, silver)
    make.box(STEEL, x - .121, x + .121, 0, .022, z - .121, z + .121, satin, 1, 35)
    if (j === 1) make.tube(STAINLESS, [[x, .33, z], [x, .33, -z]], .033, silver)
  }
  make.detail(.09, () => {
    for (const y of [1.57, 3.35, 5.081]) {
      turned(make, STAINLESS, [0, y, 0], [[1.236, -.024], [1.268, -.017], [1.268, .016], [1.236, .024]], satin, 48, 9, 6, true)
    }
    manway(make, 2.09)
    pipework(make)
  })
}
