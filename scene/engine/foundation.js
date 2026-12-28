import { Matrix4 } from 'three'

export function drawingFrames(sites) {
  const result = new Map()
  for (const site of sites) {
    const [x, z] = site.origin
    const frame = new Matrix4().makeRotationY(site.heading).setPosition(x, 0, z)
    result.set(site.id, { ...site, frame, inverse: frame.clone().invert() })
  }
  return result
}

export function foundations(parent) {
  const users = new Map()
  function mount(site, grade) {
    const { id, clip } = site
    const mass = parent.userData.standins?.[id]
    if (!users.has(id)) users.set(id, { count: 0, surveys: 0 })
    const entry = users.get(id)
    entry.count++
    if (mass) mass.visible = false
    let uncover
    if (grade) {
      if (!entry.surveys++) {
        entry.patch = parent.userData.ground.survey(site, grade)
        if (entry.patch.mesh) parent.add(entry.patch.mesh)
        const apron = mass?.userData.apron?.(site)
        if (apron) {
          apron.userData.lower(entry.patch, site.bottom)
          parent.add(apron)
          entry.apron = apron
        }
      }
      uncover = entry.patch.claim(clip)
    }
    return () => {
      uncover?.()
      if (grade && !--entry.surveys) {
        for (const mesh of [entry.patch.mesh, entry.apron]) {
          mesh?.removeFromParent()
          mesh?.geometry.dispose()
        }
        entry.patch = entry.apron = null
      }
      if (--entry.count) return
      if (mass) mass.visible = true
      users.delete(id)
    }
  }
  return { mount }
}
