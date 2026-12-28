import test from 'node:test'
import assert from 'node:assert/strict'
import { Frustum, HalfFloatType, Matrix4, PerspectiveCamera, RGBAFormat, RGBFormat, UnsignedByteType, UnsignedInt101111Type, Vector3 } from 'three'
import { pools } from '../scene/river/pools.js'
import { planes, reflection, seesPool } from '../scene/reflection.js'
import { level } from '../scene/river/course.js'
import { colorTarget, film } from '../scene/film.js'

test('packed HDR keeps coverage, matching depth and a path for standard color buffers', () => {
  const gl = {
    DEPTH_COMPONENT24: [4, 2], RGBA16F: [4, 2], RGBA8: [4], R11F_G11F_B10F: [2],
    getInternalformatParameter: (_, values) => new Int32Array(values),
  }
  const renderer = { getContext: () => gl, extensions: { has: () => true } }
  assert.deepEqual(colorTarget(renderer, true), { type: HalfFloatType, format: RGBAFormat, samples: 4 })
  assert.deepEqual(colorTarget(renderer, false), { type: UnsignedInt101111Type, format: RGBFormat, samples: 0 })
  gl.DEPTH_COMPONENT24 = [2]
  assert.deepEqual(colorTarget(renderer, true), { type: UnsignedInt101111Type, format: RGBFormat, samples: 2 })
  renderer.extensions.has = () => false
  assert.deepEqual(colorTarget(renderer, true), { type: UnsignedByteType, format: RGBAFormat, samples: 0 })
})

test('resolve the inputs of hidden shaders before first paint and again after context restoration', () => {
  const order = []
  const renderer = {
    domElement: new EventTarget(),
    extensions: { has: () => false },
    info: { programs: [] },
    compile() {
      order.push('compile')
      this.info.programs = ['visible', 'hidden'].map(name => ({ getUniforms: () => order.push(name) }))
    },
    render() { order.push('paint') },
  }
  const draw = film(renderer)
  const scene = { traverseVisible() {} }
  draw(scene, {})
  draw(scene, {})
  assert.deepEqual(order, ['compile', 'visible', 'hidden', 'paint', 'paint'])
  order.length = 0
  renderer.domElement.dispatchEvent(new Event('webglcontextrestored'))
  draw(scene, {})
  assert.deepEqual(order, ['compile', 'visible', 'hidden', 'paint'])
})

function reflectionAt(x, y, z) {
  return planes(x, y, z, new Vector3())
}

test('an independent mirror pass restores the eye mask, water and target before drawing the main view', () => {
  const eye = new PerspectiveCamera(50, 1, 0.64, 1700)
  eye.position.set(13.2, 1.85, 141)
  eye.updateMatrixWorld()
  const water = { visible: true }
  const screen = {}
  let active = screen, mask = eye, calls = 0
  let coarse = false
  const scene = { userData: {
    trim: c => { mask = c },
    coarseWater() { coarse = true },
    restoreDetail() { coarse = false },
  } }
  const renderer = {
    domElement: new EventTarget(),
    extensions: { has: () => true },
    getContext: () => ({ getInternalformatParameter: () => [] }),
    getDrawingBufferSize: size => size.set(1260, 720),
    getRenderTarget: () => active,
    setRenderTarget(target) { active = target },
    render(root, mirror) {
      calls++
      assert.equal(root, scene)
      assert.ok(coarse)
      assert.notEqual(mirror, eye)
      assert.equal(mirror, mask)
      assert.equal(water.visible, false)
      assert.notEqual(active, screen)
    },
  }
  const night = { value: 0 }
  const { paint } = reflection(renderer, { value: 1 }, night)
  paint(scene, eye, water)
  assert.equal(mask, eye)
  assert.equal(coarse, false)
  assert.equal(water.visible, true)
  assert.equal(active, screen)
  paint(scene, eye, water)
  assert.equal(calls, 1)
  night.value = 1
  paint(scene, eye, water)
  assert.equal(calls, 2)
})

test('the pilot sees both surfaces on either side of each spillway', () => {
  for (const { head, tail, near, clear } of [
    { head: 0, tail: -3.9, near: [[404, -79], [437, -94]], clear: [455, -103] },
    { head: -3.9, tail: -15.93, near: [[604, -151], [636, -167]], clear: [653, -177] },
    { head: -15.93, tail: -21.03, near: [[1295, -661], [1317, -689]], clear: [1329, -705] },
    { head: -22.03, tail: -30.53, near: [[9255, -127], [9290, -131]], clear: [9309, -138] },
  ]) {
    for (const [x, z] of near) {
      const [first, second, weight] = reflectionAt(x, head + 4, z).toArray()
      assert.deepEqual(
        [first, second].sort((a, b) => b - a),
        [head, tail],
      )
      assert.equal(weight, 1)
    }
    const { x: surface, z: weight } = reflectionAt(clear[0], tail + 1.8, clear[1])
    assert.equal(surface, tail)
    assert.equal(weight, 0)
  }
})

test('a single local mirror follows the grade away from the drops', () => {
  for (const [x, z] of [
    [-4400, -1300],
    [13, 141],
    [2290, -910],
    [8370, -630],
    [9480, -101],
  ]) {
    const h = level(x, z)
    assert.deepEqual(reflectionAt(x, h + 2, z).toArray(), [h, 0, 0])
  }
})

test('looking away from the drop saves a pass and turning back restores it', () => {
  const { patches } = pools().userData
  const camera = new PerspectiveCamera(53.4, 0.5, 0.64, 1700)
  const frustum = new Frustum()
  function facing(x, y, z, yaw) {
    camera.position.set(x, y, z)
    camera.rotation.y = -yaw
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    const levels = reflectionAt(x, y, z)
    assert.ok(levels.z > 0)
    return seesPool(patches, levels, frustum)
  }
  for (const [x, y, z, yaw] of [
    [289, 3.65, -10, Math.PI - 2.1],
    [600, 5, -154, 0.9],
    [9190, -16, -154, 1.84],
  ]) {
    assert.equal(facing(x, y, z, yaw), true)
    assert.equal(facing(x, y, z, yaw + Math.PI), false)
    assert.equal(facing(x, y, z, yaw), true)
  }
})
