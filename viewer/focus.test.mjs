import test from 'node:test'
import assert from 'node:assert/strict'
import { DirectionalLight, RedFormat, UnsignedIntType, Vector3 } from 'three'
import { prepareShadow } from '../scene/library/depth.js'
import { focusShadows, focusUniforms } from '../scene/library/focus.js'

test('a preallocated directional target preserves the configured sun projection', () => {
  const { shadow } = new DirectionalLight()
  Object.assign(shadow.camera, { left: -230, right: 310, near: 3, far: 640 })
  prepareShadow(shadow, 2048, 1024)
  assert.deepEqual(shadow.mapSize.toArray(), [2048, 1024])
  assert.equal(shadow.map.texture.format, RedFormat)
  assert.equal(shadow.map.depthTexture.type, UnsignedIntType)
  const right = new Vector3(310, 0, -640).applyMatrix4(shadow.camera.projectionMatrix)
  assert.ok(Math.abs(right.x - 1) < 1e-6 && Math.abs(right.z - 1) < 1e-6)
  shadow.dispose()
})

function block(x = 0) {
  const map = {}
  return {
    distance: x, floor: 13, casters: [{}],
    light: {
      offscreen: task => task(),
      uniforms: { ...focusUniforms(map), blockDepth: { value: map } },
    },
  }
}

test('adjacent blocks share one sun projection and it moves in whole texels', () => {
  const calls = []
  let releases = 0
  const renderer = {
    capabilities: { maxTextureSize: 4096 },
    setRenderTarget(target) {
      if (!calls.length) target.addEventListener('dispose', () => releases++)
    },
    clear() {},
    render(scene) { calls.push(scene.children.slice()) },
  }
  const focus = focusShadows({ renderer, toSun: new Vector3(.3, .5, .6).normalize() })
  const a = block(), b = block(15)
  const p = new Vector3(-626.21, 17, 12.7)
  const light = a.light.uniforms
  const marker = new Vector3(-619, 14, 11)
  const projected = () => marker.clone().applyMatrix4(light.focusSun.value)
  focus.update(p, [a, b])
  const first = projected()
  assert.deepEqual(calls, [[...a.casters, ...b.casters]])
  assert.equal(light.focusDepth.value, b.light.uniforms.focusDepth.value)
  const { width, height } = light.focusDepth.value.image
  assert.equal(focus.bytes, width * height * 3)
  p.z -= 14
  focus.update(p, [a, b])
  assert.equal(calls.length, 1)
  p.z -= 9.41
  focus.update(p, [a, b])
  const delta = projected().sub(first)
  assert.equal(calls.length, 2)
  for (const v of [delta.x * width / 2, delta.y * height / 2]) assert.ok(Math.abs(v - Math.round(v)) < 1e-7)
  focus.update(p, [a])
  assert.equal(calls.length, 3)
  p.y = 113
  focus.update(p, [a])
  assert.equal(light.focusMix.value, .5)
  p.y = 414
  focus.update(p, [a])
  assert.equal(releases, 1)
  assert.equal(light.focusDepth.value, light.blockDepth.value)
  assert.equal(light.focusMix.value, 0)
  assert.equal(focus.bytes, 0)
})
