import * as T from 'three'
import { fixtures } from './fixtures.mjs'

export function surveyBlocks({ make }, shadowOnly = false) {
  return (path, base, top, floors, tint, kind, raised, shadow = shadowOnly) =>
    make.block(path, base, top, floors, tint, kind, raised, { survey: true, shadowOnly: shadow })
}

export function highRise(context) {
  const { box, place } = fixtures(context, {
    resident: true, reflect: true, shader: 'scene/library/building.js', texture: 'Precast panels and painted metal',
  })
  const cladding = 'towerPanel'
  const recess = 'towerPorch'
  const rail = 'towerRail'
  const crownWindow = 'towerWindow'
  const mortar = { surface: 'mortarBand', texture: 'Concrete' }
  function balconies(a, b, bottom, top, floors, sections) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    const length = Math.hypot(dx, dz)
    const heading = Math.atan2(-dz, dx)
    const floor = (top - bottom) / floors
    for (const [start, end] of sections) {
      const mid = (start + end) * 0.5
      const x = a[0] + dx * mid,
        z = a[1] + dz * mid
      const w = (end - start) * length
      const part = (mat, along, y, d, width, h, depth, tint) =>
        box(
          mat,
          x + (along * dx) / length - (d * dz) / length,
          y,
          z + (along * dz) / length + (d * dx) / length,
          width,
          h,
          depth,
          tint,
          heading,
        )
      for (const side of [-1, 1])
        part(cladding, side * w * 0.5, (bottom + top) * 0.5, 0.93, 0.52, top - bottom, 2.1)
      for (let i = 0; i < floors; i++) {
        const y = bottom + floor * i
        part(recess, 0, y + floor - 0.25, 0.93, w + 0.16, 0.47, 1.96)
        part(cladding, 0, y + 0.25, 1.85, w + 0.18, 0.53, 0.28)
        part(rail, 0, y + 1.02, 1.88, w, 0.11, 0.12)
      }
    }
  }

  function crown(x, y, z, w, h, d) {
    const arch = new T.Shape()
    arch.moveTo(-w / 2, 0)
    arch.lineTo(-w / 2, h * 0.66)
    arch.quadraticCurveTo(0, h * 1.31, w / 2, h * 0.66)
    arch.lineTo(w / 2, 0)
    arch.closePath()
    for (let i = -1; i <= 1; i++) {
      const width = w * 0.147,
        height = h * (i === 0 ? 0.49 : 0.38)
      const dx = i * w * 0.204,
        dy = h * 0.476
      const cut = new T.Path()
      cut.moveTo(dx - width / 2, dy - height / 2)
      cut.lineTo(dx + width / 2, dy - height / 2)
      cut.lineTo(dx + width / 2, dy + height / 2)
      cut.lineTo(dx - width / 2, dy + height / 2)
      cut.closePath()
      arch.holes.push(cut)
      box(crownWindow, x + dx, y + dy, z + d / 2 - 0.4, width + 0.04, height + 0.04, 0.25)
    }
    const cutout = new T.ExtrudeGeometry(arch, { depth: d, bevelEnabled: false })
    place(cutout, cladding, new T.Vector3(x, y, z - d / 2), new T.Vector3(1, 1, 1))
  }
  return { block: surveyBlocks(context), box, cladding, mortar, crown, balconies }
}
