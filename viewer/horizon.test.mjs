import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { Scene, Vector3 } from 'three'
import { focusIndex } from '../scene/engine/space.js'
import { horizon } from '../scene/engine/horizon.js'
import { riverSun } from '../scene/environment/sun.js'
import { chromium } from 'playwright-core'
import { serve } from './server.mjs'
import { publish } from '../scene/engine/world.mjs'
import { readDistant, exposeRanges, rangeLimit } from '../scene/engine/range.js'
import { definePlace } from '../scene/places/define.mjs'
import { BRICK, GLOW, STEEL } from '../scene/library/mason.js'

function beacon({ make }) {
  make.box(BRICK, -15, 15, 170, 210, -5, 5, 0x855136)
  make.box(GLOW, -13, 13, 180, 200, 5, 5.25, 0xff7221, 1, 10, 45)
  make.detail(.08, () => make.box(STEEL, -3, 3, 188, 188.07, 5.25, 5.35, 0x28292a))
}

function lamp({ make }) {
  make.box(GLOW, -15, 15, 170, 210, -5, 5, 0xff7221, 1, 10, 45)
}

const a = definePlace({ id: 'brick-yard', floor: 170, origin: [-4000, -3000], distant: lamp, hold: 1.65 }, { skin: beacon })
const b = definePlace({ id: 'factory', floor: 170, origin: [-3940, -3000] }, { skin: beacon })

function catalog(sources = [a, b]) {
  const packets = new Map()
  return { ...publish((name, data) => packets.set(name, data), sources), packets }
}

test('a distant page merges generated and hand-drawn shapes with separate visibility, night color and source ranges', () => {
  const { distant, packets, tiles } = catalog()
  assert.equal(distant.length, 1)
  assert.equal(tiles.length, 2)
  assert.equal(tiles.find(tile => tile.layers.includes(a.id)).hold, 1.65)
  assert.equal(tiles.find(tile => tile.layers.includes(b.id)).hold, undefined)
  const page = distant[0], body = gunzipSync(packets.get(page.url.slice(2)))
  const shape = readDistant(page, body)
  const ranges = shape.userData.ranges
  assert.equal(shape.index.count, page.triangles * 3)
  assert.ok(shape.attributes.position.count < shape.index.count)
  assert.ok(shape.attributes.position.count === page.vertices)
  assert.ok(page.memory >= page.vertices * 17 + page.triangles * 6 + rangeLimit * 8)
  assert.ok(ranges.find(r => r.site === a.id && r.explicit && r.sources.includes('lamp')))
  assert.ok(ranges.find(r => r.site === b.id && !r.explicit && r.sources.includes('beacon')))
  assert.ok(ranges.every(row => row.ends.at(-1) * 3 === row.count))
  for (const row of ranges) {
    const pigment = shape.attributes.pigment
    const colors = pigment.array.subarray(row.start * 4, (row.start + row.size) * 4)
    assert.ok(colors.some((v, i) => i % 4 === 3 && v > 1))
    for (let i = row.first * 3; i < row.first * 3 + row.count; i++)
      assert.ok(shape.index.array[i] >= row.start && shape.index.array[i] < row.start + row.size)
  }
  assert.throws(() => readDistant(page, body.subarray(0, 5)), /Truncated/)
  assert.throws(() => readDistant({ ...page, vertices: page.vertices + 1 }, body), /length/)
  assert.throws(() => catalog([{ ...b, hold: .7 }]), /Invalid frame/)
})

test('a dense skyline bounds vertex uniforms without limiting the number of places', () => {
  const sites = Array.from({ length: rangeLimit + 9 }, (_, i) => ({ ...a, id: 'stack-' + i }))
  const { distant, packets } = catalog(sites)
  assert.equal(distant.length, 2)
  const owners = new Set()
  for (const page of distant) {
    const mesh = readDistant(page, gunzipSync(packets.get(page.url.slice(2))))
    const { ranges, exposure } = mesh.userData
    assert.ok(ranges.length <= rangeLimit)
    assert.equal(exposure.length, 2 * rangeLimit)
    assert.equal(mesh.attributes.groupIndex.count, page.vertices)
    for (const row of ranges) {
      assert.equal(mesh.attributes.groupIndex.getX(row.start + row.size - 1), row.group)
      owners.add(row.site)
    }
    mesh.dispose()
  }
  assert.deepEqual(owners, new Set(sites.map(s => s.id)))
})

test('distant concrete keeps blue uplighting separate from bright lamps and painted walls', () => {
  const pier = definePlace({ id: 'floodlights', origin: [-4000, -3000], floor: 170 }, {
    skin({ make }) {
      const site = make.sections()
      site.box(0xeeeeee, -10, 175, 0, 3, 9, 4, 1, -.6)
      site.box(0xffffff, -6, 175, 0, 3, 9, 4, 1, -3)
      site.box(0xeeeeee, -2, 175, 0, 3, 9, 4, 1, 25)
      site.box(0xeeeeee, 2, 175, 0, 3, 9, 4, 1, 1, 6)
    },
  })
  const { distant, packets } = catalog([pier])
  const codes = new Set()
  for (const page of distant) {
    const shape = readDistant(page, gunzipSync(packets.get(page.url.slice(2))))
    const tint = shape.attributes.pigment.array
    for (let i = 3; i < tint.length; i += 4) codes.add(tint[i])
    shape.dispose()
  }
  assert.deepEqual(codes, new Set([180, 197, 173, 210]))
})

test('a page partitions screen samples between an arriving tile, its distant model and the roof survey', () => {
  const { distant, packets } = catalog([a, b].map(site => ({ ...site, coverage: [-20, -20, 20, 20] })))
  const page = distant[0]
  assert.deepEqual(new Set(page.survey), new Set([a.id, b.id]))
  const shape = readDistant(page, gunzipSync(packets.get(page.url.slice(2))))
  const { ranges } = shape.userData
  const groups = shape.attributes.groupIndex
  const exposure = shape.userData.exposure
  const sample = (v, edge) => exposure[groups.getX(v) * 2 + edge]
  const first = ranges.find(r => r.site === a.id)
  const other = ranges.find(r => r.site === b.id)
  const piece = { part: { id: a.id }, block: { opacity: 51 / 255 } }
  const active = new Map([[first.key, { pieces: [piece] }]])
  const covered = new Map(), limits = new Map([[a.id, 173 / 255]])
  assert.ok(exposeRanges(shape, active, covered, limits, 1))
  assert.equal(covered.get(a.id), 173 / 255)
  assert.equal(sample(first.start, 0), Math.fround(51 / 255))
  assert.equal(sample(first.start + first.size - 1, 1), Math.fround(173 / 255))
  assert.equal(sample(other.start, 0), 0)
  assert.equal(sample(other.start + other.size - 1, 1), 1)
  const initial = exposure.slice()
  exposeRanges(shape, active, covered, limits, 1)
  assert.deepEqual(exposure, initial)
  piece.block.opacity = 1
  exposeRanges(shape, active, covered, limits, 1)
  assert.equal(first.exposure, false)
  assert.equal(other.exposure, true)
  assert.equal(sample(first.start, 0), 1)
  assert.equal(sample(other.start, 0), 0)
  assert.equal(groups.version, 0)
  assert.deepEqual(groups.updateRanges, [])
  covered.clear()
  assert.ok(!exposeRanges(shape, active, covered, limits, 0))
  assert.equal(covered.get(a.id), 0)
})

test('distant shadow casters keep small offsets across a tile boundary and a long span still fits', () => {
  for (const [width, scale] of [[4, 500], [100, 256], [160, 128], [635, 64], [1147, 32]]) {
    const source = definePlace({ id: 'abutment', floor: 0, origin: [125, 62] }, {
      skin({ make }) {
        make.sections().box(0x936d4e, .008, 7.008, 0, width, 5, 4)
      },
    })
    const { packets, distant } = catalog([source])
    const [page] = distant
    assert.equal(page.shadows, 12)
    const mesh = readDistant(page, gunzipSync(packets.get(page.url.slice(2))))
    const { position } = mesh.attributes
    const x = Array.from({ length: position.count }, (_, i) => position.getX(i))
    assert.equal(mesh.userData.ranges[0].scale ?? 32, scale)
    assert.ok(Math.abs(Math.max(...x) - 125.008 - width / 2) < .5 / scale)
    assert.ok(Math.abs(Math.min(...x) - 125.008 + width / 2) < .5 / scale)
    assert.equal(Math.max(...x) - Math.min(...x), width)
  }
})

test('thin rails keep their distant outline without casting a second coarse shadow', () => {
  const crossing = definePlace({ id: 'handrail', floor: 0, origin: [62, 62] }, {
    skin({ make }) {
      const sections = make.sections()
      sections.beam(0x888877, [-6, 4, 4], [6, 4, -4], .09, .08)
      sections.panel(0xf6f0df, [[0, 5, 0], [0, 5.096, 0], [4, 5.096, .055], [4, 5, .055]], 1, .4)
      sections.box(0x333366, 0, 2, 0, 24, 2, 8)
    },
  })
  const { distant, tiles } = catalog([crossing])
  assert.equal(distant[0].triangles, 26)
  assert.equal(distant[0].shadows, 12)
  assert.equal(tiles[0].shadows, 26)
})

test('a glass panel cannot suppress shadows from the walls in its tile', () => {
  const theater = definePlace({ id: 'theater', floor: 0, origin: [62, 62] }, {
    skin({ make }) {
      make.sections({ cast: false }).box(0xffee44, 0, 35, 0, 12, 6, 1)
      make.sections().box(0x333366, 0, 15, 0, 24, 30, 24)
    },
  })
  const { packets, distant } = catalog([theater])
  const [page] = distant
  assert.equal(page.triangles, 24)
  assert.equal(page.shadows, 12)
  const shape = readDistant(page, gunzipSync(packets.get(page.url.slice(2))))
  const [walls, pane] = shape.userData.ranges
  assert.equal(walls.first, 0)
  assert.equal(pane.first, page.shadows)
  assert.equal(walls.key, pane.key)
  const paint = shape.attributes.pigment
  assert.ok(paint.getZ(walls.start) > paint.getX(walls.start))
  assert.ok(paint.getZ(pane.start) < paint.getX(pane.start))
})

test('only unwritten shadows compete for a frame until the distant map resets', () => {
  const places = [62, 830].map(x => definePlace({ id: 'river-' + x, floor: 0, origin: [x, 62] }, {
    skin({ make }) {
      make.sections().box(0xcccccc, 0, 7, 0, 12, 5, 6)
    },
  }))
  const { distant, packets } = catalog(places)
  assert.deepEqual(distant.map(page => page.shadows), [12, 12])
  const entries = new Map(distant.map(page => [
    page, { value: readDistant(page, gunzipSync(packets.get(page.url.slice(2)))) },
  ]))
  const cache = { want: page => entries.get(page) }
  const passes = []
  const renderer = {
    getContext: () => ({}), capabilities: { maxTextureSize: 256 },
    domElement: { addEventListener() {} }, shadowMap: { needsUpdate: false },
    getRenderTarget() { return null }, setRenderTarget() {}, autoClear: true,
    render(scene) {
      for (const mesh of scene.children) passes.push(mesh.geometry.drawRange.count)
    },
  }
  const sun = riverSun(renderer, new Vector3(.3, .5, .6).normalize())
  const city = horizon(new Scene(), { renderer, survey: {}, sun }, distant)
  function render() {
    const { shadows, draws } = city.select(cache, new Vector3(62, 3, 62), null,
      { shadows: 48, memory: 1e6, draws: 40 }, true, new Map())
    const { writes } = city.update(new Map(), new Map(), true, new Map())
    return [draws, shadows, writes]
  }
  assert.deepEqual(render(), [1, 12, 1])
  assert.deepEqual(render(), [2, 12, 1])
  assert.deepEqual(render(), [2, 0, 0])
  city.reset()
  assert.deepEqual(render(), [2, 0, 0])
  sun.reset()
  assert.deepEqual(render(), [1, 12, 1])
  assert.deepEqual(render(), [2, 12, 1])
  assert.deepEqual(passes, [36, 36, 36, 36])
})

test('close views can extend beyond measured masonry without enlarging tile bounds', () => {
  const site = { ...a, heading: Math.PI / 2, extent: [-2, -2, 4, 4], closeArea: [-10, -30, 10, 30] }
  const p = new Vector3(site.origin[0] + 25, site.floor, site.origin[1])
  const index = focusIndex([site, { ...b, extent: site.extent }])
  const places = index(p)
  assert.deepEqual(places.map(record => record.id), [a.id])
  assert.ok(places[0].box.containsPoint(p))
  assert.deepEqual(site.extent, [-2, -2, 4, 4])
  assert.throws(() => catalog([{ ...a, closeArea: [4, 3, 2, 1] }]), /Invalid coverage/)
})

test('a diagonal enclosure includes every lamp even when the builder only supplies light in those tiles', () => {
  const lights = definePlace({ id: 'promenade', floor: 0, origin: [128, 128] }, {
    skin({ light }) {
      for (let i = 0; i < 19; i++) light.lamp([i * 30, 3, i * 30], 0xffbf88, 7, 6)
    },
  })
  const { distant, packets } = catalog([lights])
  assert.equal(distant.length, 1)
  const page = distant[0]
  const [i, x, z, w, h] = page.enclosure
  const c = Math.cos(i * Math.PI / 48), s = Math.sin(i * Math.PI / 48)
  const body = gunzipSync(packets.get(page.url.slice(2)))
  const { position } = readDistant(page, body).attributes
  assert.equal(position.count, 19 * 6)
  for (let j = 0; j < position.count; j++) {
    const a = position.getX(j) - x, b = position.getZ(j) - z
    assert.ok(Math.abs(c * a - s * b) <= w / 2 + .75)
    assert.ok(Math.abs(s * a + c * b) <= h / 2 + .75)
  }
})

async function tour() {
  const { world, renderer, view } = window.riverBench
  const { camera } = view
  const gl = renderer.getContext()
  const { width, height } = renderer.domElement
  renderer.setAnimationLoop(null)
  async function look(x, distance, yaw, night) {
    camera.position.set(x, 190, -3000 + distance)
    view.look(yaw, 0, 56)
    const start = performance.now()
    while (true) {
      if (performance.now() - start > 10000) throw Error('Visibility never settled')
      await new Promise(requestAnimationFrame)
      world.update(0, night)
      if (!world.render(camera)) break
    }
    const sample = new Uint8Array(4)
    gl.readPixels(Math.floor(width / 2), Math.floor(height / 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample)
    const { site, source, finish, surface, tile } = window.riverInspect.pick() ?? {}
    const { distant, sites } = world.districts.snapshot()
    return { site, source, finish, surface, tile, sample: [...sample], distant,
      refined: sites.filter(s => s.resources.some(p => p.tier)).map(s => s.id) }
  }
  const away = await look(-4000, 720, Math.PI, false)
  const day = await look(-4000, 1000, 0, false)
  const night = await look(-4000, 1000, 0, true)
  const other = await look(-3940, 720, 0, true)
  const held = await look(-4000, 720, 0, true)
  const near = await look(-4000, 44, 0, false)
  const reuse = []
  function shift(step, yaw, fov) {
    camera.position.x += step
    view.look(yaw, 0, fov)
    world.render(camera)
    reuse.push(world.districts.stats.reused)
  }
  shift(.1, 0, 56)
  shift(0, 0, 45)
  shift(0, Math.PI, 45)
  shift(3, Math.PI, 45)
  const leave = await look(-4000, 1000, 0, false)
  return { away, day, night, other, held, near, leave, reuse, error: gl.getError() }
}

test('turning reveals the skyline, hold keeps only the chosen trim and leaving restores the original distant source', async t => {
  const server = await serve({ journal: true, preview: true, catalog: catalog() })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 640, height: 400 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(server.url)
  await page.waitForFunction(() => Boolean(window.riverBench))
  const { away, day, night, other, held, near, leave, reuse, error } = await page.evaluate(tour)
  assert.deepEqual(reuse, [true, false, false, false])
  assert.deepEqual(errors, [])
  assert.equal(error, 0)
  assert.equal(away.distant.draws, 0)
  assert.equal(day.distant.draws, 1)
  assert.equal(day.site, a.id)
  assert.equal(day.source, 'lamp')
  assert.equal(day.finish, 'authored')
  assert.equal(day.surface, 'distant')
  assert.ok(night.sample[0] > night.sample[2] + 20)
  assert.notDeepEqual(night.sample, day.sample)
  assert.equal(other.site, b.id)
  assert.equal(other.finish, 'simplified')
  assert.equal(held.source, 'beacon')
  assert.equal(held.site, a.id)
  assert.equal(near.distant.draws, 0)
  assert.equal(near.source, 'beacon')
  assert.ok(near.tile)
  assert.equal(near.tile, day.tile)
  assert.deepEqual(near.refined, [a.id])
  assert.equal(leave.source, day.source)
  assert.deepEqual(leave.sample, day.sample)
})
