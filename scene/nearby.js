import { Group } from 'three'

const registrations = new WeakMap()
const cellSize = 256
const capacity = 32
const maxScale = 3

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
    if (obj.geometry) shapes.add(obj.geometry)
  })
  for (const shape of shapes) shape.dispose()
}

const cell = value => Math.floor(value / cellSize)

export function nearbyController(scene) {
  const cells = new Map()
  const active = new Map()
  scene.updateMatrixWorld()
  scene.traverse(parent => {
    for (const model of registrations.get(parent) ?? []) {
      const bounds = model.bounds.clone().applyMatrix4(parent.matrixWorld)
      const entry = { ...model, parent, bounds }
      const reach = bounds.clone().expandByScalar(model.range * maxScale)
      for (let x = cell(reach.min.x); x <= cell(reach.max.x); x++) {
        for (let z = cell(reach.min.z); z <= cell(reach.max.z); z++) {
          const key = x + ',' + z
          if (!cells.has(key)) cells.set(key, [])
          cells.get(key).push(entry)
        }
      }
    }
  })

  return (eye, lens, settle = false) => {
    const scale = Math.min(maxScale, lens)
    const wanted = []
    const candidates = scale ? cells.get(cell(eye.x) + ',' + cell(eye.z)) : null
    if (!candidates && !active.size) return false
    for (const model of candidates ?? []) {
      const distance = model.bounds.distanceToPoint(eye)
      if (distance <= model.range * scale) {
        model.distance = distance
        wanted.push(model)
      }
    }
    wanted.sort((a, b) => a.distance - b.distance)
    const selected = new Set(wanted.slice(0, capacity))
    let spare = capacity - selected.size
    for (const [model, group] of active) {
      group.visible = selected.has(model)
      if (group.visible) continue
      if (scale && spare && model.bounds.distanceToPoint(eye) <= model.range * scale * 1.25) {
        spare--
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
}
