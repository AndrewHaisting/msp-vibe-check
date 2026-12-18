import * as T from 'three'
import { nearDetail } from '../detail.js'
import { seedRandom, V, batch } from '../model.js'
import { branches } from '../grove.js'
import { walkY, edgeZ, inlandZ } from './profile.js'
import { lights } from './lighting.js'
import { trunks } from './trunks.js'
import trees from './allee.json'

const palettes = {
  trail: [0x627945, 0x738452, 0x476955],
  fan: [0x52673f, 0x556c3c, 0x647347],
  arch: [0x55623a, 0x63723f, 0x5a7041, 0x6e7c50],
  tall: [0x6b814a, 0x717f49, 0x788352, 0x547441],
}

const up = V(0, 1, 0)

// Only the nearest lamp contributes to a shoot. Bake the relative
// intensity once and retain a cool shadow inside the crown.
function lampAt(base) {
  for (const { x, y, z, height } of lights) {
    const dx = x - base.x
    if (Math.abs(dx) > 7) continue
    const r2 = dx * dx + (base.z - z) ** 2 + (base.y - y - height + 0.36) ** 2
    if (r2 < 49) return 2.1 / (4 + r2) * (1 - r2 / 49)
  }
  return 0
}

// Treat a few metres of the river wall as one stand. This keeps fine
// twigs and fluttering individual leaves local to the passing walker.
export function parkTrees(scene, bark, time) {
  const roots = trunks(scene, bark.map, time)
  const wood = new Map(), stands = new Map()
  const far = new T.CylinderGeometry(0.76, 1, 1, 3, 1, true)
  const taper = nearDetail(new T.CylinderGeometry(0.83, 1, 1, 8, 1, true), 32, far)
  const shoot = nearDetail(new T.CylinderGeometry(0.42, 1, 1, 3, 1, true), 18)
  const twig = nearDetail(new T.CylinderGeometry(0.66, 1, 1, 4, 1, true), 49)
  trees.forEach(([form, origin, data], i) => {
    const random = seedRandom(7631 + i * 7927)
    const range = (min, max) => min + random() * (max - min)
    const palette = palettes[form]
    const hue = new T.Color(palette[Math.floor(random() * palette.length)])
    const trunk = new T.Color(6.5, 7.4, 8.4).multiplyScalar(range(0.61, 1.18))
    const section = Math.floor((origin[0] / 100 - 83) / 27)
    if (!stands.has(section)) {
      stands.set(section, [])
      wood.set(section, batch(scene))
    }
    const leaves = stands.get(section)
    const limbs = wood.get(section)
    const hanging = form === 'trail'
    const tall = form === 'tall'
    const span = tall ? 1.11 : hanging ? 1.06 : 0.89
    const tileGroup = hanging ? 3 : Math.floor(random() * 3)
    const forks = branches(origin, data)
    const stem = roots.add(forks, trunk, i)
    for (const fork of forks) {
      const { a, p, radius, density } = fork
      const dir = p.clone().sub(a)
      const len = dir.length()
      const q = new T.Quaternion().setFromUnitVectors(up, dir.normalize())
      const mid = a.clone().lerp(p, 0.5)
      const scale = V(radius, len + 0.93 * radius, radius)
      const tint = trunk.clone().multiplyScalar(range(0.8, 1.11))
      if (!stem.has(fork)) limbs.place(radius < 0.034 ? twig : taper, bark, mid, scale, q, tint)
      const count = Math.floor(random() + density * 0.071)
      const shade = hue.clone().multiplyScalar(range(0.74, 1.24))
      const twist = range(0, 6.28)
      for (let j = 0; j < count; j++) {
        const spin = twist + j * 2.4 + range(-0.37, 0.37)
        const lift = range(-1.1, 1.27) + (hanging ? -0.28 : tall ? 0.21 : 0.14)
        const out = V(Math.cos(spin), lift, Math.sin(spin))
          .addScaledVector(dir, range(0.17, 1.18)).normalize()
        const base = p.clone().lerp(a, range(0, 0.44))
        const x = base.x, y = base.y - walkY(x)
        const river = edgeZ(x) - base.z
        const land = base.z - inlandZ(x)
        // Prune only the lower tips that would grow across a walking face.
        if (y < 3.25 && Math.max(river, land) < 1.08) {
          if (y < 2.36 && river < 0.5 && land < 0.41) continue
          if (river > land && out.z > 0) out.z *= 0.24
          else if (land >= river && out.z < 0) out.z *= 0.36
          if (out.y < 0) out.y *= 0.41
          out.normalize()
        }
        const axis = new T.Quaternion().setFromUnitVectors(up, out)
        axis.multiply(new T.Quaternion().setFromAxisAngle(up, range(0, 6.28)))
        const l = span * range(0.63, 1.2)
        const w = l * range(0.81, 1.25) * (hanging ? 0.86 : 1.1)
        const tile = tileGroup + (random() < 0.25 ? 0 : 4 + 4 * Math.floor(random() * 3))
        const matrix = new T.Matrix4().compose(base, axis, V(w, l, l * 0.8))
        const pigment = shade.clone().multiplyScalar(range(0.76, 1.28))
        const near = y < 5.5 && y > -1.5 && river < 3.4 && land < 2
        const individual = near && random() < 0.13
        if (near && !individual) {
          const tip = V(0, 0.58, 0.22).applyMatrix4(matrix)
          const axis = tip.clone().sub(base)
          const length = axis.length()
          const rotation = new T.Quaternion().setFromUnitVectors(up, axis.normalize())
          limbs.place(shoot, bark, tip.lerp(base, 0.5), V(0.006, length, 0.006), rotation, tint)
        }
        leaves.push({ matrix, pigment, tile, individual, light: lampAt(base) })
      }
    }
  })
  for (const section of wood.values()) section.finish(() => false)
  roots.finish()
  return stands
}
