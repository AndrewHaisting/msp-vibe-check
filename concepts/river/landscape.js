import { banks } from './bank.js'
import { crossings } from './reach.js'
import { riparianForest } from './trees.js'
import { batch, surface, rand } from './model.js'
import plan from './plan.json'

function buildings(scene, m) {
  const { box, finish } = batch(scene)
  const lit = surface(0x414347)
  const colors = [0xd9c5ae, 0xa5a59b, 0x968578, 0xa99c86]
  for (const { id, levels, outline } of plan.buildings) {
    if (outline.length < 3) continue
    const floors = Number(levels) || 2
    const school = id === 65863411
    const base = 2.85,
      h = floors * (school ? 4.4 : 3.35) + 1
    const wall = school ? m.brick : m.stone
    const tint = school ? 0xffffff : colors[Math.floor(rand() * colors.length)]
    for (let i = 0; i < outline.length; i++) {
      const [x, z] = outline[i],
        [u, v] = outline[(i + 1) % outline.length]
      const w = Math.hypot(u - x, v - z)
      if (w < 0.25) continue
      const a = Math.atan2(z - v, u - x)
      box(wall, (x + u) / 2, base + h / 2, (z + v) / 2, w + 0.2, h, 0.43, tint, a)
      box(m.mortar, (x + u) / 2, base + h, (z + v) / 2, w + 0.35, 0.44, 0.75, 0xf6ebd8, a)
      if (w < 3 || (!levels && !school)) continue
      const count = Math.max(1, Math.floor(w / 3.3))
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count,
          px = x + (u - x) * t,
          pz = z + (v - z) * t
        for (let f = 0; f < floors; f++) {
          box(
            rand() < 0.25 ? lit : m.glass,
            px,
            base + ((f + 0.56) * (h - 1)) / floors,
            pz,
            school ? 1.66 : 2,
            school ? 2.5 : 1.8,
            0.48,
            0xffffff,
            a,
          )
        }
        if (school)
          box(
            m.stone,
            x + ((u - x) * j) / count,
            base + h / 2,
            z + ((v - z) * j) / count,
            0.58,
            h + 0.6,
            1,
            0xddc49f,
            a,
          )
      }
    }
  }
  finish()
  return (n) => lit.emissive.set(n ? 0xc78043 : 0)
}

export async function landscape(scene, m) {
  const lights = buildings(scene, m)
  const lanterns = crossings(scene, m)
  const [animate] = await Promise.all([riparianForest(scene), banks(scene, m)])
  return (t, n) => {
    animate(t, n)
    lights(n)
    lanterns(n)
  }
}
