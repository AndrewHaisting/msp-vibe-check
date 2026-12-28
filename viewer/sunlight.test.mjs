import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Vector2, Vector3 } from 'three'
import { broadShadows, sunlightAreas } from '../scene/library/sunlight.js'
import { skyRegion } from '../scene/library/light.js'
import { publish } from '../scene/engine/world.mjs'
import { definePlace } from '../scene/places/define.mjs'
import { CONCRETE } from '../scene/library/mason.js'

const toSun = new Vector3(-.44534, .43101, .78475).normalize()

function rendererLog() {
  const calls = []
  return {
    calls, capabilities: { maxTextureSize: 4096 },
    clear() { calls.push('clear') },
    setRenderTarget() {},
    render(scene) { calls.push(scene.children.map(caster => caster.name)) },
  }
}

function receiver(key, x) {
  const frame = new Matrix4().makeTranslation(x, 0, 0)
  const uniforms = { blockDepth: {}, blockSun: { value: new Matrix4() }, blockSpan: { value: new Vector2() } }
  return { key, floor: 10, frame, distance: 980, casters: [{ name: key }], light: { uniforms, offscreen: work => work() } }
}

test('separate frames on either side of a cut share a stable sunlight projection at any eye height', () => {
  const tiles = [
    { key: '0,0', lit: [[4, 0, 1, 128, 30, 50]] },
    { key: '1,0', lit: [[128, 2, 4, 207, 45, 97]] },
    { key: '9,-9', lit: [[1180, 13, -1140, 1210, 25, -1097]] },
    { key: '0,1' },
  ]
  const areas = sunlightAreas(tiles, toSun)
  assert.equal(areas.size, 3)
  assert.equal(areas.get('0,0'), areas.get('1,0'))
  assert.notEqual(areas.get('0,0'), areas.get('9,-9'))
  const renderer = rendererLog(), pass = broadShadows({ renderer, toSun }, tiles)
  const a = receiver('0,0', 0), b = receiver('1,0', 155)
  const eye = new Vector3(-31, 90, -600)
  pass.update(eye, [a])
  const lens = a.light.uniforms.blockSun.value.clone()
  const bytes = pass.bytes
  pass.update(eye, [b, a])
  pass.update(eye.set(721, 449, 200), [a, b])
  assert.equal(bytes, pass.bytes)
  assert.equal(a.light.uniforms.blockDepth.value, b.light.uniforms.blockDepth.value)
  assert.deepEqual(renderer.calls, ['clear', ['0,0'], ['1,0']])
  assert.deepEqual(lens, a.light.uniforms.blockSun.value)
  const point = new Vector3(128, 21, 37)
  const left = point.clone().applyMatrix4(lens)
  const right = point.clone().applyMatrix4(b.frame.clone().invert()).applyMatrix4(b.light.uniforms.blockSun.value)
  assert.ok(left.distanceTo(right) < 1e-10)
  assert.ok(new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1)).containsPoint(left))
  pass.update(eye, [a])
  assert.deepEqual(renderer.calls.slice(-2), ['clear', ['0,0']])
  pass.update(eye, [])
  assert.equal(pass.bytes, 0)
})

test('distant sets of tiles share the pixel budget and only mounted ones allocate textures', () => {
  const tiles = Array.from({ length: 9 }, (_, i) => ({ key: i + ',0', lit: [[i * 1300, 12, 0, 490]] }))
  const blocks = tiles.map(({ key }, i) => receiver(key, i * 1300))
  for (const compact of [true, false]) {
    const sun = broadShadows({ renderer: rendererLog(), compact, toSun }, tiles)
    assert.equal(sun.bytes, 0)
    sun.update(new Vector3(), blocks)
    assert.equal(new Set(blocks.map(block => block.light.uniforms.blockDepth.value)).size, 9)
    const capacity = (compact ? 4 : 16) * 1024 ** 2
    assert.ok(sun.bytes <= capacity && sun.bytes >= capacity * .97)
    sun.reset()
    assert.equal(sun.bytes, 0)
  }
})

test('an authored sunlight area keeps the distant trees out of the projection while measuring their full reach', () => {
  const site = definePlace({
    id: 'edge', origin: [23, 11], heading: Math.PI / 2, floor: 8, shadowArea: [-10, -10, 20, 30],
  }, {
    skin({ make }) {
      for (const x of [0, 250]) make.face(CONCRETE, [[x, 8, 1], [x, 8, 2], [x + 1, 8, 2]], 0xaa9988)
    },
  })
  for (const side of [96, 128, 192]) {
    const { sites, tiles } = publish(() => {}, [site], undefined, new Map(), side)
    assert.ok(sites[0].bounds[2] <= -240)
    assert.equal(tiles.length, 2)
    assert.ok(tiles.every(t => t.lit[0].map(Math.round).join() === '33,9,6,50'))
    const areas = sunlightAreas(tiles, toSun)
    assert.equal(new Set(areas.values()).size, 1)
    assert.equal(Math.round(areas.values().next().value.getSize(new Vector3()).x), 50)
  }
  assert.deepEqual(skyRegion([-8, 20, 52, 32], site.shadowArea), [-8, 20, 28, 10])
  assert.equal(skyRegion([90, 32, 16, 16], site.shadowArea)[2], 0)
  assert.throws(() => publish(() => {}, [{ ...site, shadowArea: [0, 0, -10, 1] }]), /Invalid coverage/)
})
