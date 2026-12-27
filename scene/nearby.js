import { Group } from 'three'

const registrations = new WeakMap()
const shared = new WeakSet()
const cellSize = 256
const capacity = 32
const maxScale = 3
const retention = 1.25

export function sharedGeometry(shape) {
  shared.add(shape)
  return shape
}

export function nearby(parent, bounds, range, build) {
  if (!Number.isFinite(range) || range <= 0 || bounds.isEmpty() ||
      ![...bounds.min, ...bounds.max].every(Number.isFinite)) throw Error('Invalid nearby model bounds or range')
  if (!registrations.has(parent)) registrations.set(parent, [])
  registrations.get(parent).push({ bounds: bounds.clone(), range, build })
}

function release(group) {
  group.removeFromParent()
  const shapes = new Set()
  group.traverse(obj => {
    if (obj.isInstancedMesh) obj.dispose()
    if (obj.geometry && !shared.has(obj.geometry)) shapes.add(obj.geometry)
  })
  for (const shape of shapes) shape.dispose()
}

const cell = value => Math.floor(value / cellSize)

export function nearbyController(scene) {
  const cells = new Map()
  const active = new Map()
  function mount(root) {
    const entries = []
    root.updateMatrixWorld(true)
    root.traverse(parent => {
      for (const model of registrations.get(parent) ?? []) {
        const bounds = model.bounds.clone().applyMatrix4(parent.matrixWorld)
        const entry = { ...model, parent, bounds, keys: [] }
        entries.push(entry)
        const reach = bounds.clone().expandByScalar(model.range * maxScale * retention)
        for (let x = cell(reach.min.x); x <= cell(reach.max.x); x++) {
          for (let z = cell(reach.min.z); z <= cell(reach.max.z); z++) {
            const key = x + ',' + z
            if (!cells.has(key)) cells.set(key, new Set())
            cells.get(key).add(entry)
            entry.keys.push(key)
          }
        }
      }
    })
    return () => {
      for (const entry of entries) {
        if (active.has(entry)) {
          release(active.get(entry))
          active.delete(entry)
        }
        for (const key of entry.keys) {
          const bucket = cells.get(key)
          bucket.delete(entry)
          if (!bucket.size) cells.delete(key)
        }
      }
      entries.length = 0
    }
  }
  mount(scene)

  function update(eye, lens, view, settle = false) {
    const scale = Math.min(maxScale, lens)
    const wanted = []
    const candidates = scale ? cells.get(cell(eye.x) + ',' + cell(eye.z)) : null
    if (!candidates && !active.size) return false
    for (const model of candidates ?? []) {
      const distance = model.bounds.distanceToPoint(eye)
      const range = model.range * scale
      const resident = active.has(model)
      if (distance > range * (resident ? retention : 1)) continue
      model.inRange = distance <= range
      model.inView = model.inRange && view.intersectsBox(model.bounds)
      model.rank = resident ? distance / retention : distance
      wanted.push(model)
    }
    wanted.sort((a, b) => b.inRange - a.inRange || b.inView - a.inView || a.rank - b.rank)
    const selected = new Set(wanted.slice(0, capacity))
    for (const [model, group] of active) {
      if (selected.has(model)) {
        group.visible = model.inRange
        continue
      }
      release(group)
      active.delete(model)
    }
    let built = 0
    for (const model of selected) {
      if (active.has(model)) continue
      if (!settle && built === 2) return true
      const group = new Group()
      model.build(group)
      group.traverse(obj => {
        obj.layers.set(1)
        obj.castShadow = false
      })
      model.parent.add(group)
      group.updateMatrixWorld(true)
      active.set(model, group)
      built++
    }
    return false
  }
  update.mount = mount
  return update
}
