import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { Vector3 } from 'three'
import { recordPose, pose, settle } from './pose.mjs'
import { evening, original } from '../views.js'

const url = pathToFileURL(resolve(process.argv[2] || 'concepts/river/index.html'))
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
const viewport = { width: 1920, height: 1080 }
const failures = []
const view = (i) => 'button[data-view="' + i + '"]'
function same(a, b) {
  assert.ok(a.eye.distanceTo(b.eye) < 0.0001, 'camera traveled')
  assert.ok(a.orientation.angleTo(b.orientation) < 0.00001, 'camera rotated')
  assert.equal(a.scale, b.scale)
}
try {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
    offline: true,
  })
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text())
  })
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) failures.push(r.url())
  })
  await page.addInitScript(recordPose)
  const key = (k) => page.keyboard.press(k)
  const click = (s) => page.locator(s).click({ timeout: 4000 })
  const selected = async (s) =>
    assert.equal(await page.locator(s).getAttribute('aria-pressed'), 'true', s)
  const controls = async (visible) =>
    assert.equal(await page.locator('#hud').isVisible(), visible, 'controls')
  const start = async (extra = '') => {
    await page.goto(url.href + extra)
    await page.waitForFunction(() => document.getElementById('status').hidden)
    assert.deepEqual(failures, [])
    assert.equal(await page.title(), 'Hennepin Avenue · 3D ready')
    assert.equal(await page.evaluate(() => document.characterSet), 'UTF-8')
    await settle(page)
  }
  const snap = () => page.screenshot({ type: 'png' })
  await start()
  await controls(true)
  await selected(view(1))
  await selected('#day')
  await key('h')
  await controls(false)
  const first = await snap()
  await page.waitForTimeout(350)
  assert.ok(!first.equals(await snap()), 'Expected live animation')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await settle(page)
  // A live reflection can trail the last frame by up to 190 ms.
  // Render both passes at the frozen time before comparing HUD pixels.
  await key('1')
  await settle(page)
  await key('2')
  await settle(page)
  const paused = await snap()
  await page.waitForTimeout(350)
  assert.ok(paused.equals(await snap()), 'Reduced motion changed without input')
  await page.mouse.click(910, 510)
  await controls(true)
  const focus = () =>
    page.evaluate(() => {
      const target = document.activeElement
      return [target.id || target.localName, getComputedStyle(target).outlineStyle]
    })
  await key('h')
  await controls(false)
  assert.deepEqual(await focus(), ['canvas', 'none'])
  await key('Tab')
  await controls(true)
  assert.deepEqual(await focus(), ['framing', 'solid'])
  await key('Shift+Tab')
  assert.deepEqual(await focus(), ['canvas', 'solid'])
  await key('h')
  await controls(false)
  await key('n')
  await key('n')
  await settle(page)
  assert.ok(paused.equals(await snap()), 'A shortcut left an overlay on the hidden view')
  await key('h')
  await controls(true)
  console.log('offline startup, animation, reduced motion, controls and keyboard focus passed')

  for (const [set, presets] of [
    ['evening', evening],
    ['original', original],
  ]) {
    if (set === 'original') await key('f')
    assert.equal(await page.locator('body').getAttribute('data-framing'), set)
    for (const [i, preset] of presets.entries()) {
      await key(String(i + 1))
      await selected(view(i))
      const home = await pose(page)
      assert.ok(home.eye.distanceTo(new Vector3(...preset.pos)) < 0.0001)
      await key('n')
      await selected('#night')
      same(home, await pose(page))
      await click('#day')
      await selected('#day')
      await click('#hide')
      await controls(false)
      await page.mouse.move(880, 480)
      await page.mouse.down()
      await page.mouse.move(1100, 560, { steps: 6 })
      await page.mouse.up()
      const look = await pose(page)
      assert.ok(look.orientation.angleTo(home.orientation) > 0.05)
      assert.ok(look.eye.distanceTo(home.eye) < 0.0001)
      await controls(false)
      await page.mouse.wheel(0, -245)
      const close = await pose(page)
      assert.ok(close.scale > home.scale * 1.1, 'Wheel did not zoom')
      await key('h')
      await click(view(i))
      same(home, await pose(page))
      const distances = []
      for (const k of ['a', 'd', 'w', 's']) {
        await page.keyboard.down(k)
        await page.waitForTimeout(180)
        await page.keyboard.up(k)
        const moved = await pose(page)
        const distance = moved.eye.distanceTo(home.eye)
        assert.ok(distance > 0.12 && distance < 3, 'Travel with ' + k + ' = ' + distance)
        assert.ok(moved.orientation.angleTo(home.orientation) < 0.00001)
        same(moved, await pose(page))
        distances.push(distance.toFixed(3))
        await key('Escape')
        same(home, await pose(page))
      }
      console.log(set, view(i), 'look, zoom, lights, reset, ADWS movement (metres)', distances)
    }
  }
  await click('#framing')
  assert.equal(await page.locator('body').getAttribute('data-framing'), 'evening')
  await key('h')
  await key('Escape')
  await controls(true)

  await start('?view=close&light=night&camera=original&hud=off')
  await controls(false)
  await selected(view(0))
  await selected('#night')
  assert.equal(await page.locator('body').getAttribute('data-framing'), 'original')
  for (const [width, height] of [
    [960, 540],
    [390, 844],
    [844, 390],
    [3440, 1440],
    [1024, 768],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    await settle(page)
    const [w, h, error] = await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      return [gl.drawingBufferWidth, gl.drawingBufferHeight, gl.getError()]
    })
    assert.ok(w * h <= 3000000 && Math.abs(w / h - width / height) < 0.003)
    assert.equal(error, 0)
    console.log(width, height, 'buffer', w, h)
  }
  await key('Escape')
  await controls(true)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const resumed = await snap()
  await page.waitForTimeout(350)
  assert.ok(!resumed.equals(await snap()), 'Animation did not resume')
  assert.deepEqual(failures, [])
  console.log('PASS')
} finally {
  await browser.close()
}
