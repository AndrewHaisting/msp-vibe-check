import * as T from 'three'
import { seedRandom, V } from './model.js'
import grove from './grove.json'

const { sin, cos, PI } = Math
const up = V(0, 1, 0)
const colors = {
  tall: [0x4a653c, 0x486139, 0x536e49],
  fan: [0x5c7843, 0x506432, 0x5d7736],
  arch: [0x69833d, 0x505d2b, 0x4c603b],
  trail: [0x6f8541, 0x617445, 0x69703a],
  bare: [0x777444],
}

// The first entry in a tree is the root in cm. Each 8-byte branch in
// tools/grove.py points back to an earlier node. Decode integer offsets
// before converting to meters so siblings meet at the same joint.
function branches(origin, encoded) {
  const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
  const data = new DataView(bytes.buffer)
  const coords = [V(...origin)]
  const nodes = [coords[0].clone().multiplyScalar(0.01)]
  const limbs = []
  for (let offset = 0; offset < data.byteLength; offset += 8) {
    const parent = data.getUint16(offset, true)
    const tip = coords[parent]
      .clone()
      .add(V(data.getInt8(offset + 2), data.getInt8(offset + 3), data.getInt8(offset + 4)))
    coords.push(tip)
    const p = tip.clone().multiplyScalar(0.01)
    nodes.push(p)
    limbs.push({
      a: nodes[parent],
      p,
      radius: data.getUint16(offset + 5, true) * 0.001,
      density: data.getUint8(offset + 7),
    })
  }
  return limbs
}

// Small dry forks remain visible above the living trees. Randomness here
// is independent of the spray sequence so changing these won't move leaves.
function twigs(stem, barkTint, p, towards, density, twist, n, random) {
  // A side shoot can start part way up its parent, or fail to form.
  function grow(here, axis, length, width, age) {
    const scale = 0.33 + random() * 0.29
    const noise = V(random() - 0.5, random() - 0.5, random() - 0.5)
    const dir = axis.clone().addScaledVector(noise, scale)
    dir.y += 0.031
    const end = here.clone().addScaledVector(dir.normalize(), length)
    const bark = barkTint
      .clone()
      .multiplyScalar((0.8 + 0.28 * random()) * (0.71 + 0.29 * Math.min(1, width / 0.018)))
    stem(here, end, width, bark)
    if (!age) return
    grow(end, dir, length * (0.68 + random() * 0.33), width * 0.71, age - 1)
    if (random() < 0.32) return
    const spin = random() * PI * 2
    const diverge = V(cos(spin), random() - 0.28, sin(spin))
    const fork = dir
      .clone()
      .addScaledVector(diverge, 0.48 + random() * 0.78)
      .normalize()
    grow(
      here.clone().lerp(end, 0.26 + 0.74 * random()),
      fork,
      length * (0.45 + 0.57 * random()),
      width * 0.56,
      age - 1,
    )
  }
  const extent = Math.min(1, Math.max(0, (p.y - 5) * 0.17))
  const count = Math.max(1, Math.floor(n * 0.446 + random()))
  for (let j = 0; j < count; j++) {
    const angle = twist + j * 2.4 + (random() - 0.5) * 0.7
    const outward = V(cos(angle), random() * 0.83 + 0.073, sin(angle))
    const axis = outward.addScaledVector(towards, 0.56 + random() * 0.58).normalize()
    const length = (0.132 + 0.422 * random()) * (0.69 + 0.31 * extent)
    const depth = (density > 95 ? 3 : 2) + (random() < 0.4 ? 1 : 0)
    grow(p, axis, length, 0.021 * (0.66 + 0.64 * random()), depth)
  }
}

export function fittedForest(stem, newStand) {
  for (let k = 0; k < grove.length; k++) {
    const [form, origin, encoded] = grove[k]
    const random = seedRandom(5814 + Math.imul(k, 17012007))
    const between = (a, b) => a + (b - a) * random()
    const palette = colors[form]
    const bare = form === 'bare',
      tall = form === 'tall',
      trailing = form === 'trail'
    const hue = new T.Color(palette[Math.floor(random() * palette.length)]).multiplyScalar(
      between(0.87, 1.18),
    )
    const leaves = newStand(origin[0] / 100, origin[2] / 100)
    // Light exposed wood compensates for the dark bark texture.
    const barkTint = bare ? new T.Color(16.3, 24.12, 46.46) : new T.Color(5.9, 7.7, 9.68)
    const limbs = branches(origin, encoded)
    for (let i = 0; i < limbs.length; i++) {
      const { a, p, radius, density } = limbs[i]
      stem(a, p, radius, barkTint, true)
      const towards = p.clone().sub(a).normalize()
      const n = Math.floor(random() + density * 0.064)
      const branch = hue.clone().multiplyScalar(between(0.82, 1.18))
      const twist = random() * 2 * PI
      if (bare) {
        if (density >= 26)
          twigs(stem, barkTint, p, towards, density, twist, n, seedRandom(k * 63811 + (i + 1) * 551))
        continue
      }
      for (let j = 0; j < n; j++) {
        const angle = twist + j * 2.4 + between(-0.28, 0.28)
        const lift = between(-1, 1.15) + (tall ? 0.35 : trailing ? -0.36 : 0.07)
        const dir = V(cos(angle), lift, sin(angle))
          .addScaledVector(towards, between(0.08, 1.19))
          .normalize()
        const axis = new T.Quaternion().setFromUnitVectors(up, dir)
        axis.multiply(new T.Quaternion().setFromAxisAngle(up, random() * PI * 2))
        const l = between(0.74, 1.49) * (trailing ? 1.21 : 1)
        const w = l * between(0.82, 1.16) * (trailing ? 0.77 : 1.08)
        const tile =
          (trailing ? 3 : Math.floor(random() * 3)) +
          (random() < 0.17 ? 0 : 4 + 4 * Math.floor(random() * 3))
        const base = p.clone().lerp(a, random() * 0.48)
        const matrix = new T.Matrix4().compose(base, axis, V(w, l, l * 0.79))
        const pigment = branch.clone().multiplyScalar(between(0.8, 1.21))
        leaves.push({ matrix, pigment, tile })
      }
    }
  }
}
