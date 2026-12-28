import { AdditiveBlending, BoxGeometry, MeshBasicMaterial, Mesh, DoubleSide, Vector3, Quaternion } from 'three'

export function visibility(parent, renderer) {
  const gl = renderer.getContext()
  const shape = new BoxGeometry()
  const material = new MeshBasicMaterial({
    color: 0, opacity: 0, fog: false, blending: AdditiveBlending, transparent: true,
    depthWrite: false, side: DoubleSide, forceSinglePass: true,
  })
  const measuring = new Set()
  let budget = 0, waiting = 0

  function stop(region) {
    const test = region.sight
    if (!test) return
    if (test.query) gl.deleteQuery(test.query)
    test.mesh.removeFromParent()
    measuring.delete(test)
    region.sight = null
  }

  function create(region) {
    const mesh = new Mesh(shape, material)
    const test = { mesh, position: new Vector3(), rotation: new Quaternion() }
    region.box.getCenter(mesh.position)
    region.box.getSize(mesh.scale)
    if (region.page.enclosure) {
      const [i, x, z, w, h] = region.page.enclosure
      mesh.rotation.y = i * Math.PI / 48
      mesh.position.set(x, mesh.position.y, z)
      mesh.scale.set(w, mesh.scale.y, h)
    }
    mesh.scale.addScalar(1.5)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
    mesh.layers.set(1)
    mesh.renderOrder = 10000
    mesh.frustumCulled = false
    mesh.onBeforeRender = (renderer, scene, camera) => {
      if (camera !== test.camera || !test.queued) return
      test.query = gl.createQuery()
      if (test.query) gl.beginQuery(gl.ANY_SAMPLES_PASSED, test.query)
    }
    mesh.onAfterRender = (renderer, scene, camera) => {
      if (camera !== test.camera || !test.queued) return
      if (test.query) gl.endQuery(gl.ANY_SAMPLES_PASSED)
      else test.seen = true
      mesh.visible = test.queued = false
    }
    return test
  }

  function begin(allowance) {
    budget = allowance
    waiting = 0
    for (const test of measuring) {
      if (test.queued) {
        test.mesh.visible = test.queued = false
        test.seen = true
      }
      if (test.query) {
        if (!gl.getQueryParameter(test.query, gl.QUERY_RESULT_AVAILABLE)) continue
        test.seen = Boolean(gl.getQueryParameter(test.query, gl.QUERY_RESULT))
        gl.deleteQuery(test.query)
        test.query = null
      }
      test.mesh.removeFromParent()
      measuring.delete(test)
    }
  }

  function check(region, camera) {
    if (!camera || region.distance < 520) return true
    const keep = Boolean(region.entry)
    const state = region.sight ??= create(region)
    if (measuring.has(state)) {
      waiting++
      return keep
    }
    if (state.seen !== undefined && state.position.distanceToSquared(camera.position) < (state.seen ? 256 : 16) &&
        Math.abs(state.rotation.dot(camera.quaternion)) > (state.seen ? .998 : .9995) && state.fov === camera.fov &&
        state.aspect === camera.aspect) return state.seen
    waiting++
    if (budget <= 0) return keep
    budget--
    state.position.copy(camera.position)
    state.rotation.copy(camera.quaternion)
    state.camera = camera
    state.fov = camera.fov
    state.aspect = camera.aspect
    state.mesh.visible = state.queued = true
    measuring.add(state)
    parent.add(state.mesh)
    state.mesh.updateMatrixWorld(true)
    return keep
  }
  return { check, begin, stop, get waiting() { return waiting } }
}
