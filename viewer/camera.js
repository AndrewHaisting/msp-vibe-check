import { MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three'

export function createCamera({ camera: opening, metersPerUnit }) {
  if (!Number.isFinite(metersPerUnit) || metersPerUnit <= 0) throw Error('Expected positive metersPerUnit')
  const camera = new PerspectiveCamera(50, 1, 0.08 / metersPerUnit, (opening.climb ? 18000 : 1700) / metersPerUnit)
  camera.position.copy(opening.position)
  camera.up.copy(opening.up).normalize()
  const basis = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), camera.up)
  const inverse = basis.clone().invert()

  function resize(aspect, eye = camera.position) {
    camera.aspect = aspect
    const frame = opening.frame(aspect, eye)
    if (!frame.target) return frame
    const { target, fov } = frame
    const direction = target.clone().sub(opening.position).normalize().applyQuaternion(inverse)
    return {
      yaw: Math.atan2(direction.x, -direction.z),
      pitch: Math.asin(MathUtils.clamp(direction.y, -1, 1)),
      fov,
    }
  }

  function look(yaw, pitch, fov) {
    camera.fov = fov
    camera.rotation.set(pitch, -yaw, 0, 'YXZ')
    camera.quaternion.premultiply(basis)
    camera.updateProjectionMatrix()
  }

  return { camera, resize, look }
}
