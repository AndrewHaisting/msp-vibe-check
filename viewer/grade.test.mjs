import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Matrix4, MeshBasicMaterial, Vector3 } from 'three'
import { districtGround, elevation, surveyFloor } from '../scene/engine/grade.js'
import { sampleGrade, sampleGround } from '../scene/engine/paving.mjs'
import { streetHeight, core } from '../scene/places/tyler/ground.js'
import { ringHeight } from '../scene/places/tyler/ring.js'
import { places } from '../scene/places/index.mjs'

const tyler = places.find(site => site.id === 'tyler')
const frame = new Matrix4().makeRotationY(tyler.heading).setPosition(tyler.origin[0], 0, tyler.origin[1])
const site = {
  ...tyler, frame, inverse: frame.clone().invert(),
  pavingGrid: sampleGround([], tyler, streetHeight),
}
const [left, top, right, bottom] = tyler.surround
const field = sampleGrade(ringHeight, site)
const point = (x, z) => new Vector3(x, 0, z).applyMatrix4(frame)

test('the street survey stays aligned to the original elevation samples through the full extent', () => {
  const { left: x, top: z, right, bottom } = core
  const w = right - x, h = bottom - z
  const center = { ...site, surround: [x, z, right, bottom] }
  const { at } = surveyFloor(center, sampleGrade(streetHeight, center))
  for (let i = 0; i <= w; i += .75) for (let j = 0; j <= h; j += 1.25) {
    assert.ok(Math.abs(at(i / w, j / h) - streetHeight(x + i, z + j)) < .001)
  }
  assert.throws(() => elevation([10, 10, ''], 4), /surface grid/)
  assert.throws(() => sampleGrade(() => NaN, site), /elevation/)
  assert.throws(() => sampleGrade(streetHeight, { ...site, coverage: [0, 0, 900, 900] }), /outside/)
})

test('one rotated rectangle controls the fallback, walking surface, transition and release', () => {
  const land = (x, z) => 12 + .001 * x + .0002 * z
  const material = new MeshBasicMaterial()
  const ground = districtGround(land, material)
  const floor = (x, z) => {
    const p = point(x, z)
    return ground.height(p.x, p.z) ?? land(p.x, p.z)
  }
  const visible = (x, z) => {
    const p = point(x, z)
    const m = ground.uniforms.surfaceCuts.value.image.data
    const uv = { x: m[4] * p.x + m[5] * p.z + m[6], y: m[8] * p.x + m[9] * p.z + m[10] }
    assert.equal(uv.x >= 0 && uv.x < 1 && uv.y >= 0 && uv.y < 1, ground.height(p.x, p.z) !== undefined)
    return ground.height(p.x, p.z) !== undefined
  }
  const view = ground.add(site)
  assert.equal(ground.uniforms.surfaceCount.value, 1)
  assert.equal(visible(0, 0), true)
  assert.equal(visible(180, 0), false)
  const survey = view.survey(field)
  const normals = survey.mesh.geometry.attributes.normal
  for (let i = 0; i < normals.count; i++) assert.ok(normals.getY(i) > 0)
  assert.equal(visible(180, 0), true)
  assert.ok(Math.abs(floor(-46.6, 10.7) - streetHeight(-46.6, 10.7)) < .001)
  assert.ok(Math.abs(floor(300, -40) - ringHeight(300, -40)) < .001)
  assert.ok(Math.abs(floor(151.99, 124) - floor(152.01, 124)) < .02)
  for (const side of [left, right, left - 12, right + 12])
    assert.ok(Math.abs(floor(side - .01, 0) - floor(side + .01, 0)) < .02)
  for (const side of [top, bottom, top - 12, bottom + 12])
    assert.ok(Math.abs(floor(60, side - .01) - floor(60, side + .01)) < .02)
  view.release()
  assert.equal(ground.uniforms.surfaceCount.value, 0)
  assert.equal(ground.height(...site.origin), undefined)
  survey.mesh.geometry.dispose()
  material.dispose()
})
