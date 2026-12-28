import test from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { DataTexture, RGFormat, Vector3 } from 'three'
import { definePlace } from '../scene/places/define.mjs'
import { site as mills } from '../scene/places/mills/recipe.mjs'
import { brushes, width, height } from '../scene/geography/path-light.js'
import { frame } from '../scene/engine/grid.mjs'
import { groundLight } from '../scene/engine/ground-light.js'
import { readTile } from '../scene/engine/packet.js'
import { primitive } from '../scene/engine/primitives.mjs'
import { readShape, shapeSource } from '../scene/engine/shapes.js'
import { publish } from '../scene/engine/world.mjs'
import { readDistant } from '../scene/engine/range.js'

function city(sites, width) {
  const assets = new Map()
  const catalog = publish((key, bytes) => assets.set(key, bytes), sites, undefined, undefined, width)
  const load = page => {
    if (page.data) return page.data
    const bytes = assets.get(page.url.slice(2))
    assert.equal(page.bytes, bytes.length)
    return gunzipSync(bytes)
  }
  return { ...catalog, load, read: tile => readTile(load(tile)) }
}

test('cut a rotated facing through seams and keep the beam whole with its exact finish', () => {
  const site = definePlace({ id: 'return', floor: 0, heading: .65, origin: [128, -128] }, {
    skin: [
      function facing({ make }) {
        const steel = make.sections()
        steel.panel(0x4f4794, [[-50, 2, 0], [50, 2, 0], [50, 11, 0], [-50, 11, 0]], .75, 3)
      },
      function beam({ make }) {
        const bolts = make.sections({ range: 72, water: -4 })
        bolts.beam(0xfafbee, [-6, 2, 0], [6, 2, 0], .04, .15, .5, .7, 1)
      },
    ],
  })
  const { world } = frame(site)
  for (const side of [16, 128]) {
    const { tiles, read, load } = city([site], side)
    let area = 0, beams = 0
    for (const tile of tiles) {
      const [x, z, u, v] = tile.clip
      const [part] = read(tile)
      assert.equal(tile.shadows, part.pages.reduce((n, p) => n + p.triangles, 0))
      for (const page of part.pages) {
        const bytes = load(page)
        const mesh = readShape(page, bytes)
        if (page.instance) {
          beams += page.count
          assert.equal(page.tier, 1)
          assert.deepEqual([...mesh.attributes.finish.array], [Math.fround(.7), .5, 1, -4])
          assert.equal(mesh.userData.instanceMatrix.array[13], 2)
          assert.equal(shapeSource(page, { point: new Vector3(), instanceId: 0 }, site).source, 'beam')
          assert.throws(() => readShape(page, bytes.subarray(1)), /Truncated/)
          continue
        }
        const { position, finish, panelAt } = mesh.attributes
        assert.deepEqual(page.sources, ['facing'])
        for (let i = 0; i < position.count; i++) {
          const [a, b] = world(position.getX(i), position.getZ(i))
          assert.ok(a >= x - 1e-5 && a <= u + 1e-5 && b >= z - 1e-5 && b <= v + 1e-5)
          assert.equal(finish.getX(i), 3)
          assert.ok(Math.abs(panelAt.getX(i) - (position.getX(i) + 50) / 100) < 1e-6)
          assert.ok(Math.abs(panelAt.getY(i) - (position.getY(i) - 2) / 9) < 1e-6)
        }
        const point = i => new Vector3().fromBufferAttribute(position, mesh.index.getX(i))
        for (let i = 0; i < mesh.index.count; i += 3) {
          const a = point(i)
          area += point(i + 1).sub(a).cross(point(i + 2).sub(a)).length() / 2
        }
      }
    }
    assert.ok(Math.abs(area - 900) < .001)
    assert.equal(beams, 1)
  }
  assert.throws(() => primitive({ surface: 'test', attributes: { normal: 3, position: 3 } }), /first/)
})

test('a path lamp and shade from two places restore the original pixels across four receivers', () => {
  const a = definePlace({ id: 'lamp', origin: [0, 0], floor: 1 }, {
    skin({ landscape }) {
      landscape.pool(128, -.05)
      landscape.shade(128, -.05, 9, .89)
    },
  })
  const b = definePlace({ id: 'path', origin: [128, 0], floor: 4 }, {
    skin({ landscape }) {
      landscape.shade(126.5, 0, 7, .9)
      landscape.pool(129.7, 1)
    },
  })
  const { tiles, read } = city([a, b])
  assert.equal(tiles.length, 4)
  const pixels = new Uint8Array(width * height * 2).fill(7)
  const expected = pixels.slice()
  const single = brushes((x, z, c, v) => {
    const k = 2 * (z * width + x) + c
    expected[k] = Math.min(255, expected[k] + v)
  })
  single.pool(128, -.05)
  single.dab(128, -.05, 9, .89)
  single.dab(126.5, 0, 7, .9)
  single.pool(129.7, 1)
  const texture = new DataTexture(pixels, width, height, RGFormat)
  let copies = 0
  let lost = false
  const replace = groundLight({
    getContext: () => ({ isContextLost: () => lost }),
    copyTextureToTexture(source, target, region, destination) {
      assert.notEqual(source, texture)
      assert.equal(target, texture)
      assert.equal(source.image.data, target.image.data)
      assert.equal(region.min, destination)
      assert.ok(region.max.x - region.min.x <= 128 && region.max.y - region.min.y <= 128)
      copies++
    },
  }, texture, tiles)
  for (const tile of tiles) {
    assert.equal(tile.land, undefined)
    assert.ok(tile.onlyGround)
    assert.equal(read(tile).length, 2)
  }
  assert.equal(copies, 0)
  assert.ok(Buffer.compare(pixels, expected) === 0)
  replace(structuredClone(tiles))
  assert.equal(copies, 0)
  replace([])
  assert.equal(copies, 4)
  assert.ok(pixels.every(v => v === 7))
  replace(tiles)
  assert.equal(copies, 8)
  assert.ok(Buffer.compare(pixels, expected) === 0)
  const partial = tiles.slice(1)
  replace(partial)
  assert.equal(copies, 9)
  assert.ok(Buffer.compare(pixels, expected) !== 0)
  lost = true
  replace(tiles)
  assert.equal(copies, 9)
  assert.ok(Buffer.compare(pixels, expected) === 0)
  assert.throws(() => replace([{ light: { area: [-1, 0, 1, 1] } }]), /light patch/)
  assert.throws(() => replace([{ light: { area: [0, 0, 1, 1], strokes: [[1, NaN, 1]] } }]), /light stroke/)
  assert.ok(Buffer.compare(pixels, expected) === 0)
  pixels.fill(7)
  assert.equal(groundLight(null, texture, tiles, false), undefined)
  assert.ok(Buffer.compare(pixels, expected) === 0)
})

test('a distant Gold Medal sign still has luminous returns with traceable builders', () => {
  const { tiles, read, distant, load } = city([mills])
  const close = tiles.flatMap(tile => read(tile)[0].pages)
  assert.ok(close.some(p => p.tier === 1))
  assert.ok(close.every(p => p.sources.every(s => /^scene\/places\/mills\/recipe.mjs:\d+ · mills$/.test(s))))
  let high = 0, structural = 0, trim = 0
  for (const page of distant) {
    const mesh = readDistant(page, load(page))
    const cast = page.shadows ?? 0
    const ranges = mesh.userData.ranges
    assert.equal(page.triangles, mesh.index.count / 3)
    assert.ok(cast === page.triangles || ranges.some(range => range.first === cast))
    structural += cast
    trim += page.triangles - cast
    for (const range of mesh.userData.ranges) {
      assert.equal(range.explicit, true)
      assert.ok(range.sources.every(s => /recipe.mjs:\d+ · skyline$/.test(s)))
    }
    const { position, pigment } = mesh.attributes
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) > 60 && pigment.getW(i) > 0) high++
    }
  }
  assert.ok(structural > 0 && trim > 0)
  assert.ok(high > 100)
})
