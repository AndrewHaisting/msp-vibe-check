// Sample once per load so attaching a mouse cannot change geometry mid-flight.
export const compact = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false

// Layer 1 holds fine fittings that dissolve in the filtered water reflection.
// Cull each local batch only once its nearest point is beyond inspection range.
export function fittings(scene) {
  const batches = []
  scene.updateMatrixWorld()
  scene.traverse((obj) => {
    const reach = obj.geometry?.userData.inspectionRange
    if (!reach || !obj.isInstancedMesh) return
    obj.computeBoundingSphere()
    const sphere = obj.boundingSphere.clone().applyMatrix4(obj.matrixWorld)
    obj.layers.set(1)
    batches.push({ obj, sphere, reach })
  })
  return (camera) => {
    camera.layers.enable(1)
    const scale = Math.min(6, Math.abs(camera.projectionMatrix.elements[5]) * 0.42)
    for (const { obj, sphere, reach } of batches)
      obj.visible = sphere.distanceToPoint(camera.position) < reach * scale
  }
}
