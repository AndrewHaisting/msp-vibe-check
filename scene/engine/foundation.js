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
  const patches = new WeakMap()

  function* prepare(site, grade) {
    if (!grade) return
    if (!patches.has(grade)) patches.set(grade, new WeakMap())
    const cached = patches.get(grade)
    if (!cached.has(site.frame)) cached.set(site.frame, { job: parent.userData.ground.prepare(site, grade) })
    const entry = cached.get(site.frame)
    while (!entry.patch) {
      const step = entry.job.next()
      if (step.done) {
        entry.patch = step.value
        entry.job = null
      } else yield
    }
    return entry.patch
  }

  function mount(site, patch) {
    const { id, clip } = site
    const mass = parent.userData.standins?.[id]
    if (!users.has(id)) users.set(id, { count: 0, surveys: 0 })
    const entry = users.get(id)
    entry.count++
    if (mass) mass.visible = false
    let uncover
    if (patch) {
      if (!entry.surveys++) {
        entry.patch = patch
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
      if (patch && !--entry.surveys) {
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
  return { prepare, mount }
}
