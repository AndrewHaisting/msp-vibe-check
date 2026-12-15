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
// before shaping a crown so its siblings always meet at the same joint.
function branches(origin, encoded, bare) {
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
    // Keep the tube above the foliage. Let the pale snags break the
    // tree line in front of the school as in the July bridge photograph.
    if (origin[0] === -260) p.y -= Math.max(p.y - 6, 0) * 0.105
    if (bare) p.y += Math.max(0, p.y - 5) * 0.026
    if (origin[0] === -2410) p.y -= Math.max(0, p.y - 4) * 0.05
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
function twigs(stem, barkTint, p, towards, density, twist, n, frost) {
  function endFork(here, axis, length, width, depth) {
    const spin = Math.PI * 2 * frost()
    const dir = axis.clone()
    dir.y += 0.09
    dir.x += 0.55 * (frost() - 0.5)
    dir.z += 0.55 * (frost() - 0.5)
    dir.normalize()
    const mid = here.clone().addScaledVector(dir, length)
    stem(here, mid, width, barkTint)
    if (!depth) return
    const s = 0.41 + frost() * 0.48
    endFork(mid, dir, length * (0.64 + 0.28 * frost()), width * 0.71, depth - 1)
    const fork = dir
      .clone()
      .addScaledVector(V(Math.cos(spin), 0.38, Math.sin(spin)), s)
      .normalize()
    endFork(mid, fork, length * (0.54 + 0.23 * frost()), width * 0.58, depth - 1)
  }
  const extent = Math.min(1, Math.max(0, (p.y - 5) * 0.17))
  for (let j = 0; j < Math.max(2, n * 0.47); j++) {
    const az = twist + j * 2.4
    const t = V(cos(az), 0.13 + 0.86 * frost(), sin(az))
      .addScaledVector(towards, 0.85)
      .normalize()
    endFork(p, t, 1.06 * (0.23 + 0.39 * frost()) * (0.7 + 0.3 * extent), 0.022, density > 95 ? 3 : 2)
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
    const barkTint = bare ? new T.Color(17, 23.29, 40.63) : 0xebdfd3
    const limbs = branches(origin, encoded, bare)
    for (let i = 0; i < limbs.length; i++) {
      const { a, p, radius, density } = limbs[i]
      stem(a, p, radius, barkTint)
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
