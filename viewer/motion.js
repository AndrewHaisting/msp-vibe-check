export function cameraMotion(scene, camera, canvas) {
  const mobile = matchMedia('(pointer: coarse), (max-width: 900px)')
  const swaps = []
  scene.traverse(mesh => {
    const moving = mesh.geometry?.userData.moving
    if (!moving) return
    const { geometry } = mesh
    swaps.push(active => {
      mesh.geometry = active ? moving.geometry : geometry
    })
  })

  const position = camera.position.clone()
  const rotation = camera.quaternion.clone()
  let fov, lighting, lastMove, active = false
  function reset() {
    // A preset, resize or restored context needs a fresh full-detail frame.
    lastMove = -Infinity
    fov = undefined
  }
  canvas.addEventListener('webglcontextrestored', reset)
  reset()

  function update(now, night, draw) {
    if (!draw && !active) return false
    const ready = fov !== undefined && lighting === night && mobile.matches
    const turned = !rotation.equals(camera.quaternion)
    const stationary = position.equals(camera.position) && fov === camera.fov
    if (!ready) lastMove = -Infinity
    else if (turned || !stationary) lastMove = now
    const moving = ready && now - lastMove < 120
    const changed = moving !== active
    // Only advance the reflection cadence on frames that actually draw.
    if (!draw && !changed) return false
    if (changed) {
      for (const swap of swaps) swap(moving)
      active = moving
    }
    // The cached projection is still valid for small turns about one eye.
    // Never reuse twice in a row or across travel, a zoom, or a fast swipe.
    const state = camera.userData
    state.reuseReflection = moving && !changed && turned && stationary &&
      !state.reuseReflection && rotation.angleTo(camera.quaternion) < 0.05
    state.refreshReflection = changed || fov === undefined
    position.copy(camera.position)
    rotation.copy(camera.quaternion)
    fov = camera.fov
    lighting = night
    return true
  }
  return { reset, update }
}
