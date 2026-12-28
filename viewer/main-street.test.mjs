import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { serve } from './server.mjs'
import { author } from '../scene/engine/author.mjs'
import { publish } from '../scene/engine/world.mjs'
import { surveyDecks, crossingHeight } from '../scene/geography/floors.js'
import { mainPoint } from '../scene/geography/main-street.js'
import { site as stairs } from '../scene/places/main-stairs/recipe.mjs'
import { site as theater } from '../scene/places/st-anthony-main/recipe.mjs'

test('Main Street has four climbs, three rounded turns and an exit before any render, independent of tile width', () => {
  const { decks } = author(stairs.recipe, stairs)
  assert.deepEqual(decks.map(d => d.length), [2, 2, 2, 2, 19, 19, 19, 2])
  const middle = (a, b) => a.map((n, i) => (n + b[i]) / 2)
  for (const width of [64, 128, 192]) {
    const { tiles } = publish(() => {}, [stairs], undefined, undefined, width)
    surveyDecks(tiles)
    for (const rows of decks) for (let i = 1; i < rows.length; i++) {
      const [x, y, z] = middle(middle(...rows[i - 1]), middle(...rows[i]))
      assert.ok(Math.abs(crossingHeight(x, z, y) - y) < 1e-6)
      assert.ok(crossingHeight(x, z, y - 1) < y)
    }
    surveyDecks([])
    const [x, y, z] = decks[0][0][0]
    assert.equal(crossingHeight(x, z, y), -Infinity)
  }
  assert.throws(() => author(group => group('skin', ({ make }) => make.deck([]))), /Invalid deck/)
})

async function poster([eye, target]) {
  const { world, view: { camera }, renderer } = window.riverBench
  renderer.setAnimationLoop(null)
  camera.position.fromArray(eye)
  camera.lookAt(...target)
  await world.districts.prepare(camera.position, undefined, undefined, camera)
  const gl = renderer.getContext()
  function sample() {
    world.update(0, false)
    world.render(camera, true)
    const data = new Uint8Array(80 * 128 * 4)
    gl.readPixels(gl.drawingBufferWidth / 2 - 40, gl.drawingBufferHeight / 2 - 64, 80, 128, gl.RGBA, gl.UNSIGNED_BYTE, data)
    return data
  }
  const first = sample()
  const hit = window.riverInspect.pick()
  const render = renderer.render
  renderer.render = function (scene, view, ...args) {
    const hidden = []
    if (view === camera) scene.traverseVisible(mesh => {
      if (mesh.userData.source?.page?.surface === 'print') {
        hidden.push(mesh)
        mesh.visible = false
      }
    })
    const result = render.call(this, scene, view, ...args)
    for (const mesh of hidden) mesh.visible = true
    return result
  }
  const second = sample()
  renderer.render = render
  let changed = 0
  for (let k = 0; k < first.length; k += 4)
    if ([0, 1, 2].some(i => Math.abs(first[k + i] - second[k + i]) > 20)) changed++
  return { hit, changed, error: gl.getError() }
}

test('the cinema bill has ink over its frame and a tap returns the placing line', async t => {
  const packets = new Map()
  const catalog = { ...publish((name, data) => packets.set(name, data), [theater]), packets }
  const server = await serve({ journal: true, preview: true, catalog })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 640, height: 400 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(server.url)
  await page.waitForFunction(() => Boolean(window.riverBench))
  const poses = [5.386, 2.686].map(v => {
    const { x, z } = mainPoint(-229.4785, v)
    return [x, 6.41, z]
  })
  const { hit, changed, error } = await page.evaluate(poster, poses)
  assert.deepEqual(errors, [])
  assert.equal(error, 0)
  assert.equal(hit.site, theater.id)
  assert.match(hit.source, /st-anthony-main\/cinema.js:\d+ · stAnthony/)
  assert.equal(hit.shader, 'scene/library/print.js')
  assert.match(hit.texture, /river-poster-2/)
  assert.ok(changed > 7000, changed + ' visible poster pixels')
})
