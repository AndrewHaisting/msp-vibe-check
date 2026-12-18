import * as T from 'three'
import { nearDetail } from '../detail.js'
import { V, seedRandom } from '../model.js'

// Small, original interpretations of the castings on the seat.
// Local +X points towards the snout. One unit is about a body length.
const skin = 0x66847a, recess = 0x364b47, worn = 0x946c49
const edge = 0x80ac9e, dark = 0x182420, brow = 0x755d46
const sides = [-1, 1]
const { sin, cos, PI, sqrt } = Math

function casting(model, detail) {
  const fine = detail === 0, far = detail === 2
  const positions = [], colors = [], indices = []
  const random = seedRandom(101)
  const paint = new T.Color()
  function point(p, shade) {
    positions.push(p.x, p.y, p.z)
    const shadeY = Math.min(1, .49 + p.y * 3.6)
    paint.set(shade).multiplyScalar(shadeY * (.87 + .26 * random()))
    colors.push(paint.r, paint.g, paint.b)
  }

  // Stitch successive closed contours, either around a limb or along
  // the concentric ridges of an individual shield on the turtle's back.
  function connect(n) {
    const start = positions.length / 3 - 2 * n
    for (let j = 0; j < n; j++) {
      const a = start + j, b = start + (j + 1) % n
      indices.push(a, b, b + n, a, b + n, a + n)
    }
  }
  function tube(rows, shade = skin, n = fine ? 11 : far ? 4 : 6) {
    const centers = rows.map(([x, y, z]) => V(x, y, z))
    let up = V(0, 1, 0)
    rows.forEach(([, , , height, width = height, color = shade], i) => {
      const tangent = centers[Math.min(i + 1, rows.length - 1)].clone()
        .sub(centers[Math.max(0, i - 1)]).normalize()
      if (Math.abs(up.dot(tangent)) > .998) up = V(0, 0, 1)
      const side = tangent.clone().cross(up).normalize()
      up = side.clone().cross(tangent)
      for (let j = 0; j < n; j++) {
        const angle = j * 2 * PI / n
        point(centers[i].clone().addScaledVector(up, height * cos(angle))
          .addScaledVector(side, width * sin(angle)), color)
      }
      if (i) connect(n)
    })
  }
  const round = fine ? 10 : far ? 4 : 6
  function oval(x, y, z, rx, ry, rz, color, pitch = 0, n = round) {
    const rings = Math.max(3, Math.ceil(n * .61))
    for (let i = 0; i <= rings; i++) {
      const t = PI * (i / rings - .5)
      const dx = rx * sin(t)
      for (let j = 0; j < n; j++) {
        const a = j * 2 * PI / n
        const dy = ry * cos(t) * cos(a)
        point(V(x + dx * cos(pitch) - dy * sin(pitch), y + dx * sin(pitch) + dy * cos(pitch),
          z + rz * cos(t) * sin(a)), color)
      }
      if (i) connect(n)
    }
  }

  model({ fine, far, tube, oval, point, connect })
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return shape
}

// Sweep rows of adjoining kites over a rounded rectangle. The rim
// droops below the outer plates, with a small notch at the tail.
function shell({ fine, far, point, connect, oval }) {
  oval(-.056, .142, 0, .367, .118, .293, recess, 0, fine ? 20 : 9)
  if (far) {
    oval(-.055, .198, 0, .395, .124, .313, skin, 0, 7)
    return
  }
  function surface(u, v, relief) {
    const x = u * sqrt(1 - .48 * v * v), z = v * sqrt(1 - .48 * u * u)
    const arch = Math.max(0, 1 - x * x - z * z)
    return V(-.055 + x * .387, .142 + .15 * Math.pow(arch, .84) + relief,
      z * (.31 - .018 * u))
  }
  function shield(poly, rim = false) {
    const n = poly.length
    let x = 0, z = 0
    for (const [u, v] of poly) { x += u / n; z += v / n }
    const rows = rim
      ? [[1, -.028, recess], [1, -.004, skin], [.87, .004, edge], [0, .014, skin]]
      : fine
        ? [[1, -.016, dark], [.991, -.005, recess], [.91, .008, edge], [.83, .004, skin],
          [.71, .015, edge], [.66, .009, skin], [.48, .021, edge], [.44, .017, skin],
          [.17, .033, skin], [0, .039, worn]]
        : [[1, -.009, recess], [.86, .011, skin], [0, .038, edge]]
    for (let i = 0; i < rows.length; ++i) {
      const [s, h, color] = rows[i]
      for (const [a, b] of poly) {
        const u = x + (a - x) * s, v = z + (b - z) * s
        const tip = Math.abs(v) < .23 && h > .026
        point(surface(u, v, h), tip ? worn : color)
      }
      if (i) connect(n)
    }
  }
  // Increasing X, then decreasing Z, for upward-facing normals.
  const dx = .36
  for (let i = 0; i < 5; i++) {
    const a = -.9 + i * dx, b = a + dx, mid = a + dx * .5
    shield([[a, .195], [mid, .373], [b, .195], [b, -.195], [mid, -.373], [a, -.195]])
    for (const k of sides) {
      const p = [[a, .195], [a, .85], [b, .85], [b, .195], [mid, .373]]
      shield(k > 0 ? p : p.reverse().map(([x, z]) => [x, -z]))
      for (const r of [a, mid]) {
        const u = r + dx / 2
        const q = [[r, .85], [r, 1], [u, 1], [u, .85]]
        shield(k > 0 ? q : q.reverse().map(([x, z]) => [x, -z]), true)
      }
    }
  }
  for (const k of sides) {
    for (let i = 0; i < 7; i++) {
      const z = i * 2 / 7 - 1, w = z + 2 / 7
      const p = [[.9, z], [.9, w], [1, w], [1, z]]
      shield(k > 0 ? p : p.reverse().map(([x, z]) => [-x, z]), true)
    }
  }
}

function turtle(tools) {
  const { tube, oval, fine, far } = tools
  shell(tools)
  tube([[.08, .121, 0, .026], [.19, .103, 0, .08, .148],
    [.32, .081, 0, .078, .114], [.382, .117, 0, .064, .093],
    [.442, .127, 0, .075, .102, brow], [.51, .142, 0, .069, .086, brow],
    [.562, .145, 0, .04, .049, worn], [.572, .151, 0, 0]])
  for (const k of sides) {
    // Folded hind foot, elbow and broad paddle sweeping back.
    oval(-.274, .066, k * .19, .117, .078, .103, skin)
    oval(.206, .084, k * .157, .106, .077, .106, skin)
    tube([[.24, .09, k * .164, .02], [.232, .086, k * .23, .072],
      [.18, .07, k * .296, .073, .082], [.101, .052, k * .333, .047, .063],
      [.063, .035, k * .351, 0]])
    if (far) continue
    oval(.486, .164, k * .082, .027, .024, .014, dark)
    oval(.496, .167, k * .092, .014, .014, .008, brow)
    oval(.475, .184, k * .067, .048, .014, .022, worn, -.13)
    oval(.493, .117, k * .065, .066, .005, .024, recess, .046)
    if (!fine) continue
    oval(.55, .173, k * .035, .008, .006, .008, recess, -.2, 6)
    for (let j = -1; j <= 2; ++j) {
      const z = .338 + j * .024
      tube([[.123, .048, k * (z - .03), .012], [.094, .043, k * z, .019],
        [.058, .027, k * (z + .009), .012, .015, brow],
        [.045, .017, k * (z + .011), 0]], skin, 6)
      oval(-.365, .036, k * (z - .135), .043, .025, .02, brow, .39, 6)
    }
    for (let j = 0; j < 7; j++) {
      const t = j / 6
      for (let i = 0; i < 4; i++) {
        const a = (i + (j % 2) * .35) * .48
        const r = .077 - .013 * t
        oval(.22 - .114 * t + .044 * sin(a), .082 - .031 * t + r * cos(a),
          k * (.249 + .081 * t + .045 * sin(a)), .019, .012, .018, skin, 0, 6)
      }
    }
  }
  tube([[-.319, .078, 0, 0], [-.383, .044, 0, .038], [-.422, .026, .02, .021],
    [-.483, .015, .008, 0]], recess, 6)
}

function frog({ tube, oval, fine, far }) {
  oval(-.062, .344, 0, .419, .258, .291, skin, .63)
  oval(.214, .542, 0, .281, .178, .32, skin, .23)
  for (const k of sides) {
    oval(.263, .666, .193 * k, .122, .132, .123, skin)
    oval(.322, .681, .245 * k, .087, .087, .101, brow, .32)
    oval(-.173, .204, .272 * k, .302, .194, .163, skin, .25)
    oval(-.243, .08, .348 * k, .239, .084, .095, recess, .071)
    oval(-.045, .048, .341 * k, .15, .052, .11, skin)
    tube([[.049, .417, .126 * k, 0], [.052, .347, .246 * k, .116],
      [.047, .232, k * .315, .081], [.173, .159, k * .337, .071],
      [.246, .065, k * .372, .053], [.286, .033, k * .402, .016]])
    if (far) continue
    oval(.385, .704, k * .294, .034, .049, .043, dark)
    oval(.303, .738, k * .217, .088, .059, .093, brow, -.14)
    oval(.442, .63, k * .074, .026, .019, .023, dark)
    tube([[.104, .521, .285 * k, 0], [.26, .5, k * .298, .014],
      [.391, .492, .185 * k, .015], [.48, .533, 0, .008]], recess, 6)
    tube([[-.433, .25, k * .077, 0], [-.322, .453, k * .124, .023],
      [-.157, .564, k * .124, .028], [.086, .69, k * .123, .009]], edge, 6)
    if (!fine) continue
    for (let j = -1; j <= 2; j++) {
      const z = k * (.355 + j * .041)
      tube([[.223, .063, k * .361, .009], [.312, .029, z, .022],
        [.411 - .017 * j * j, .017, z + .016 * k, .012],
        [.425 - .017 * j * j, .011, z + .03 * k, 0]], skin, 6)
      oval(-.028 + .041 * cos(j), .033, z, .135, .026, .024, skin, -.04, 7)
      for (let i = 0; i < 6; ++i) {
        const a = .445 * i + .094 * sin(7 * j + i)
        const t = -.29 + .304 * j + .073 * cos(i * 4 + j)
        const u = sqrt(1 - t * t)
        const r = .032 + .009 * sin(3 * i + 7 * j)
        oval(-.173 + .287 * t - .053 * u * cos(a), .204 + .067 * t + .174 * u * cos(a),
          k * (.272 + .151 * u * sin(a)), 1.22 * r, r, r, skin, 0, 5)
      }
    }
  }
}

function salamander({ tube, oval, far }) {
  tube([[-.334, .026, .38, 0], [-.443, .012, .266, .015],
    [-.43, .021, .154, .026], [-.354, .04, .036, .042],
    [-.327, .052, -.061, .054], [-.262, .062, -.19, .062],
    [-.156, .068, -.224, .071], [-.021, .069, -.201, .076],
    [.09, .075, -.107, .085], [.167, .086, .08, .087],
    [.244, .079, .129, .079], [.367, .091, .129, .084, .116, brow],
    [.443, .096, .119, .072, .103, brow], [.494, .11, .103, .045, .061, brow],
    [.519, .114, .096, 0]])
  for (const k of sides) {
    oval(.403, .143, .123 + k * .073, .043, .048, .042, worn)
    for (const [x, z] of [[-.141, -.223], [.142, .026]]) {
      const s = x > 0 ? 1 : -1
      tube([[x, .069, z, .023], [x - .057 * s, .045, z + .111 * k, .038],
        [x - .025 * s, .021, z + .184 * k, .025], [x, .014, z + .209 * k, 0]])
      if (!far) for (let i = -1; i <= 1; i++) {
        oval(x - .023 * s + i * .023, .014, z + .218 * k, .012, .012, .036, skin, 0, 6)
      }
    }
  }
}

function worm({ tube }) {
  const rows = []
  for (let j = 0; j <= 24; ++j) {
    const t = j / 24, r = .45 - .37 * t, a = 11.7 * t
    rows.push([r * cos(a), .074 + .4 * Math.pow(2 * t - 1, 12), r * sin(a),
      j === 0 || j === 24 ? 0 : .071])
  }
  tube(rows, brow, 6)
}

export function castings() {
  function levels(model, range = 1, tip) {
    const silhouette = nearDetail(casting(model, 2), 45 * range, null)
    const medium = nearDetail(casting(model, 1), 10 * range, silhouette)
    return {
      tip, shadow: medium,
      geometry: nearDetail(casting(model, 0), 3.7 * range, medium, 5, 'x'),
    }
  }
  return {
    turtle: levels(turtle, 1.27, V(-.421, .026, .02)), frog: levels(frog),
    salamander: levels(salamander, 1, V(-.334, .026, .38)), worm: levels(worm, .43),
  }
}
