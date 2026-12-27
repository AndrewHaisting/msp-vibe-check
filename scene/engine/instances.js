import { Box3, Color, Matrix4, Vector3 } from 'three'

const matrix = new Matrix4()
const scale = new Vector3()
const color = new Color()

function transform(mesh, i, item, size) {
  const { at, height, width, seed, yaw } = item
  const y = height / size
  matrix.makeRotationY(yaw ?? seed * 2.399963)
  matrix.scale(scale.set(width * y, y, width * y))
  matrix.setPosition(...at)
  mesh.setMatrixAt(i, matrix)
  if (mesh.instanceColor) mesh.setColorAt(i, color.setHex(item.disk ?? 0xffffff))
}

export function instanceGroups(placements) {
  const models = new Map()
  for (const item of placements) {
    if (!models.has(item.model)) models.set(item.model, { cells: new Map(), bounds: new Box3(), scale: 0 })
    const group = models.get(item.model)
    const [x, y, z] = item.at
    const key = Math.floor(x / 128) + ':' + Math.floor(z / 128)
    if (!group.cells.has(key)) group.cells.set(key, [])
    group.cells.get(key).push(item)
    const radius = item.height * Math.max(item.width, 1)
    group.bounds.expandByPoint(scale.set(x - radius, y - radius, z - radius))
    group.bounds.expandByPoint(scale.set(x + radius, y + radius, z + radius))
    group.scale = Math.max(group.scale, radius)
  }
  return models
}

export function placeInstances(mesh, items, { size, error, surface }) {
  if (surface === 'plant') mesh.setColorAt(0, color.setHex(0xffffff))
  for (let i = 0; i < items.length; i++) transform(mesh, i, items[i], size)
  mesh.computeBoundingBox()
  mesh.computeBoundingSphere()
  if (!error) return
  const active = new Uint8Array(items.length)
  const visible = []
  mesh.userData.filter = (eye, pixels) => {
    const range = pixels * error / size + 1
    let count = 0, changed = false
    if (mesh.boundingBox.distanceToPoint(eye) <= range * 1.5 * mesh.userData.radius) {
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        const dx = item.at[0] - eye.x, dy = item.at[1] - eye.y, dz = item.at[2] - eye.z
        const reach = range * item.height * Math.max(1, item.width) * (active[i] ? 1.3 : 1)
        if (dx * dx + dy * dy + dz * dz > reach * reach) {
          active[i] = 0
          continue
        }
        active[i] = 1
        if (visible[count] !== item) {
          transform(mesh, count, item, size)
          visible[count] = item
          changed = true
        }
        count++
      }
    }
    if (changed) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    mesh.count = count
    mesh.visible = count > 0
    mesh.userData.source.items = visible
  }
  mesh.userData.radius = items.reduce((r, item) => Math.max(r, item.height * Math.max(item.width, 1)), 0)
}
