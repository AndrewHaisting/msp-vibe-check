import test from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { publish } from '../scene/engine/world.mjs'
import { patterns } from '../scene/engine/patterns.mjs'
import { readTile } from '../scene/engine/packet.js'
import { drawShape, readShape, showShape } from '../scene/engine/shapes.js'
import { fixtures } from '../scene/library/fixtures.mjs'
import { spillLight } from '../scene/library/lamp-row.js'
import { definePlace } from '../scene/places/define.mjs'
import { site as railing } from '../scene/places/promenade-railing/recipe.mjs'
import { lights } from '../scene/places/promenade-railing/lights.mjs'
import { site as anchors } from '../scene/places/suspension-bridge-remains/recipe.mjs'

function compile(sites, width) {
  const packets = new Map()
  const { tiles } = publish((key, data) => packets.set(key, data), sites, undefined, new Map(), width)
  const read = page => page.data ?? gunzipSync(packets.get(page.url.slice(2)))
  const pages = tiles.flatMap(tile => readTile(read(tile)).flatMap(part => part.pages))
  return { tiles, pages, packets, read }
}

test('rotated places share model vertices across tiles and retain independent transforms, picking and reveal', () => {
  const shape = new T.TorusGeometry(3, .25, 4, 16)
  function rails(context) {
    const parts = fixtures(context, { reflect: true })
    for (const x of [126, 129]) parts.place(shape, 'metal', new T.Vector3(x, 4, 9), new T.Vector3(1, 1, 1))
  }
  const site = definePlace({ id: 'across', origin: [128, 5], heading: .81, floor: 1 }, { skin: rails })
  const { pages, packets, read, tiles } = compile([site], 128)
  assert.equal(tiles.length, 2)
  assert.equal(pages.length, 2)
  assert.equal([...packets.keys()].filter(k => k.endsWith('-pattern.bin')).length, 1)
  const unit = pages[0].pattern
  assert.equal(unit.url, pages[1].pattern.url)
  for (const tile of tiles) assert.deepEqual(tile.shared, [[unit.url.slice(2, 18), unit.memory]])
  const pattern = readShape(unit, read(unit))
  const material = new T.MeshStandardMaterial()
  material.userData.tileFade = true
  const meshes = pages.map(page => drawShape(page, readShape(page, read(page)), material, pattern))
  const [left, right] = meshes
  assert.equal(left.geometry.attributes.position, right.geometry.attributes.position)
  showShape(left, .75, .25)
  showShape(right, .25)
  assert.deepEqual([...left.geometry.attributes.tileOpacity.array], [.25, .75])
  assert.deepEqual([...right.geometry.attributes.tileOpacity.array], [0, .25])
  const centers = []
  for (const mesh of meshes) {
    assert.equal(mesh.count, 1)
    const pose = new T.Matrix4()
    mesh.getMatrixAt(0, pose)
    pose.premultiply(new T.Matrix4().makeRotationY(site.heading).setPosition(128, 0, 5))
    centers.push(Math.round(pose.elements[12]))
    assert.ok(Math.abs(pose.elements[0] - 1) < 1e-6)
    assert.ok(mesh.layers.isEnabled(1) && mesh.layers.isEnabled(0))
  }
  assert.deepEqual(centers.sort(), [126, 129])
  const released = []
  left.geometry.addEventListener('dispose', ({ target }) => released.push(target.getAttribute('position')))
  left.onBeforeRender()
  left.dispose()
  assert.equal(released.length, 0)
  assert.ok(right.geometry.getAttribute('position'))
  assert.equal(pattern.userData.references, 1)
  right.dispose()
  assert.equal(pattern.userData.references, 0)
  assert.deepEqual(released, [pattern.getAttribute('position')])
  left.dispose()
  assert.equal(released.length, 1)
})

test('indexed and flat custom shapes preserve high vertices, color and normals', () => {
  const { model, packets } = patterns()
  const flat = new T.DodecahedronGeometry()
  const large = new T.BufferGeometry()
  const points = new Float32Array(3 * 65540)
  points[3 * 65538 + 1] = 9
  large.setAttribute('position', new T.BufferAttribute(points, 3))
  large.setAttribute('color', new T.BufferAttribute(new Uint8Array(points.length).fill(123), 3, true))
  large.setIndex([0, 3, 65538])
  const restore = shape => {
    const { pattern } = model(shape)
    const bytes = gunzipSync(packets.get(pattern.url.slice(2)))
    assert.throws(() => readShape(pattern, bytes.slice(4)), /Truncated/)
    return readShape(pattern, bytes)
  }
  const detail = restore(large)
  assert.equal(detail.index.getX(2), 65538)
  assert.equal(detail.attributes.position.getY(65538), 9)
  assert.equal(detail.attributes.color.getY(2), Math.fround(123 / 255))
  const rock = restore(flat)
  assert.equal(rock.index, null)
  assert.equal(rock.attributes.normal.getX(8), flat.attributes.normal.getX(8))
})

test('the excavation and the walk share rail models and a continuous light row after repartition or refresh', () => {
  const { lit, update } = spillLight()
  const shader = { uniforms: {}, fragmentShader: '#include <emissivemap_fragment>' }
  lit(new T.MeshStandardMaterial()).onBeforeCompile(shader)
  const data = shader.uniforms.lampRow.value.image.data
  const reference = new Float32Array(4096)
  for (const { x, y, z, height } of lights) {
    for (let col = Math.round(x) - 7; col <= Math.round(x) + 7; col++)
      reference.set([x, y + height - .36, z, 1], (col + 128) * 4)
  }
  for (const width of [96, 128, 192]) {
    const { tiles, pages } = compile([anchors, railing], width)
    update(tiles.slice().reverse())
    assert.deepEqual(data, reference)
    assert.equal(tiles.flatMap(tile => tile.rowLights ?? []).length, 30)
    const count = list => list.reduce((n, page) => n + page.count, 0)
    assert.equal(count(pages.filter(p => p.surface === 'pitRock')), 4479)
    assert.equal(count(pages.filter(p => p.surface === 'railContact')), 374)
    assert.equal(count(pages.filter(p => p.surface === 'anchorIron')), 124)
    for (const range of [14, 47, 249]) {
      const panels = pages.filter(p => p.surface === 'quayRail' && p.range === range)
      assert.equal(count(panels), 394)
      assert.equal(new Set(panels.map(p => p.pattern.url)).size, 1)
      assert.ok(panels.every(p => p.variant && p.sources.every(s => /recipe\.mjs:\d+/.test(s))))
    }
    update([])
    assert.ok(data.every(n => !n))
  }
})
