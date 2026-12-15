import * as T from 'three'
import { directions, grade, outer, start, end, rail, firstPost, postSpacing } from './alignment.js'
import { surface, V } from './model.js'

// Two poles, one on each side of the median slot. The head elevations
// track the road crown. Offsets and heights refer to the mounting point.
const stations = [-43.79, 2.08, 50.87, 97.64, 146.36, 192.42]
const pivot = V(0, 1, 0)
const up = V(1, 1, 1)

function mast(height) {
  const profile = [
    [0.159, -0.011],
    [0.179, 0.066],
    [0.143, 0.115],
    [0.123, 0.744],
    [0.092, 1.22],
    [0.059, height],
  ]
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    10,
  )
}

function streets({ details, lens, flare }, bronze) {
  const { place, box } = details
  // The recessed plate shines down. A narrow edge visible over the
  // railing picks up far less direct light than the underside.
  const plate = lens.clone()
  plate.emissive = lens.emissive
  plate.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
        float facing=abs(dot(normal,normalize(vViewPosition)));
        float down=max(0.,-inverseTransformDirection(normal,viewMatrix).y);
        totalEmissiveRadiance*=vColor.rgb*(.048+down*smoothstep(.04,.53,facing));`,
    )
  }
  const pole = mast(8.186)
  const bracket = new T.TubeGeometry(
    new T.CubicBezierCurve3(V(0, 8.169, 0), V(0, 8.952, 0), V(0.283, 9.596, 0), V(1.234, 9.596, 0)),
    14,
    0.046,
    8,
  )
  const center = 2.248
  for (const side of directions) {
    const q = new T.Quaternion().setFromAxisAngle(pivot, side === 1 ? 0 : Math.PI)
    for (const z of stations) {
      const base = grade(z) + 0.509
      const x = side * center
      const at = V(x, base, z)
      place(pole, bronze, at, up)
      place(bracket, bronze, at, up, q)
      const p = x + side * 1.151
      const y = base + 9.64
      box(bronze, p, y, z, 0.865, 0.162, 0.449)
      box(bronze, p, y - 0.084, z, 0.79, 0.036, 0.41, 0x69675e)
      box(plate, p + side * 0.068, y - 0.116, z, 0.514, 0.038, 0.303, 0xffb664)
      flare(p + side * 0.068, y - 0.166, z, 3.72, 0xff8c34, 3.29)
    }
  }
}

function floodlights({ details, lens, flare }, metal) {
  const { place, box, beam } = details
  const pole = mast(6.69)
  const zinc = surface(0xa6a9a8, { roughness: 0.286, metalness: 0.64 })
  const hood = new T.LatheGeometry(
    [
      [0.01, -0.158],
      [0.095, -0.127],
      [0.172, -0.054],
      [0.211, 0.041],
      [0.222, 0.15],
      [0.219, 0.179],
      [0.198, 0.18],
    ].map(([r, y]) => new T.Vector2(r, y)),
    12,
  )
  const face = new T.CylinderGeometry(0.192, 0.199, 0.014, 12)
  function spot(x, h, z, to, tall) {
    const p = V(x, h, z)
    const dir = to.sub(p).normalize()
    const q = new T.Quaternion().setFromUnitVectors(pivot, dir)
    place(hood, zinc, p, up, q)
    const glass = p.addScaledVector(dir, 0.166)
    place(face, lens, glass, up, q, 0xffecdc)
    box(metal, x, h - 0.19, z, 0.175, 0.142, 0.192)
    if (tall) flare(glass.x, glass.y, glass.z, 0.864, 0xffddc1, 0.42)
  }
  for (const side of directions) {
    for (const tower of [start, end])
      for (const d of directions) {
        const z = tower + d * 14.33
        const x = side * 2.26
        const y = grade(z) + 0.498
        place(pole, metal, V(x, y, z), up)
        spot(x, y + 6.907, z, V(side * outer, 28.3, tower), true)
        const a = z + d * 1.08
        beam(metal, [x, y - 0.03, a], [x, y + 0.32, a], 0.068, true)
        spot(x, y + 0.48, a, V(0, 32, tower), false)
      }
  }
}

export function streetLighting(bulbs, night) {
  const bronze = surface(0x463f38, { roughness: 0.49, metalness: 0.46 })
  streets(bulbs, bronze)
  floodlights(bulbs, bronze)
  const shield = surface(0x574844, { metalness: 0.57, roughness: 0.38 })
  shield.onBeforeCompile = (s) => {
    s.uniforms.isDark = night
    s.fragmentShader =
      'uniform float isDark;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       vec3 n=inverseTransformDirection(normal,viewMatrix);
       outgoingLight+=vec3(.73,.55,.371)*isDark*(.012+.29*max(0.,-n.y)+.087*max(.0,n.y));
       #include <opaque_fragment>
    `,
      )
  }
  postLamps(bulbs, bronze, shield)
}

// Shielded post lights throw short scallops onto the walk. Three louvres
// hide the source from eye level. The beam itself is evaluated on the slab.
function postLamps({ details, lens }, metal, shield) {
  const { box, place } = details
  const fin = new T.BoxGeometry()
  for (const side of directions)
    for (let i = 0; i <= 20; i++) {
      const x = side * (rail - 0.219)
      const z = firstPost + i * postSpacing
      const y = grade(z) + 0.394
      box(metal, x, y, z, 0.027, 0.228, 0.237)
      box(metal, x - side * 0.02, y, z, 0.016, 0.203, 0.212, 0x757574)
      const tilt = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), side * 0.529)
      for (let j = -1; j <= 1; j++) {
        const h = y + j * 0.052
        box(lens, x - side * 0.031, h - 0.004, z, 0.012, 0.023, 0.162, 0xc9ad92)
        place(fin, shield, V(x - side * 0.046, h + 0.01, z), V(0.038, 0.009, 0.187), tilt)
      }
      box(metal, x - side * 0.044, y + 0.089, z, 0.059, 0.019, 0.221)
      for (const k of directions) box(metal, x - side * 0.038, y, z + k * 0.099, 0.044, 0.18, 0.014)
    }
}
