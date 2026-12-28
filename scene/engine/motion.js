import { Quaternion, Vector3, Vector4 } from 'three'

export function positionAt(path, station, target) {
  let a = 0, b = path.length - 1
  while (a < b) {
    const mid = (a + b) >> 1
    if (station > path[mid][1]) a = mid + 1
    else b = mid
  }
  const row = path[a]
  const t = (station - row[0]) / (row[1] - row[0])
  for (let i = 0, j = 2; i < 3; i++, j += 4)
    target.setComponent(i, row[j] + t * (row[j + 1] + t * (row[j + 2] + t * row[j + 3])))
  return target
}

export function follow(mesh, frame, motion, offset) {
  const { speed, phase, period, start, path, base, clip, margin } = motion
  const origin = new Vector3().setFromMatrixPosition(frame)
  const axis = new Vector3().setFromMatrixColumn(frame, 2)
  const level = new Quaternion().setFromRotationMatrix(frame)
  const a = new Vector3(), b = new Vector3()
  mesh.userData.moving = mesh.userData.changingView = true
  mesh.userData.route = new Vector4(origin.x, origin.z, axis.x, axis.z)
  mesh.userData.clip = clip
  const raycast = mesh.raycast
  mesh.raycast = function (ray, hits) {
    const first = hits.length
    raycast.call(this, ray, hits)
    for (let i = hits.length - 1; i >= first; i--) {
      const p = hits[i].point
      const z = (p.x - origin.x) * axis.x + (p.z - origin.z) * axis.z
      if (z < clip[0] || z > clip[1]) hits.splice(i, 1)
    }
  }
  return seconds => {
    const s = ((seconds * speed + phase) % period) + start + offset
    const z = positionAt(path, s, a).z
    mesh.visible = z > clip[0] - margin && z < clip[1] + margin
    if (!mesh.visible) return
    positionAt(path, s - base, a)
    positionAt(path, s + base, b)
    mesh.position.addVectors(a, b).multiplyScalar(.5).applyMatrix4(frame)
    mesh.quaternion.copy(level)
    mesh.rotateY(Math.atan2(b.x - a.x, b.z - a.z))
    mesh.rotateX(Math.atan2(a.y - b.y, Math.hypot(b.x - a.x, b.z - a.z)))
  }
}
