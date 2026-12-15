import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { recordPose, pose, settle } from './pose.mjs'

const source = pathToFileURL(resolve(process.argv[2] || 'concepts/river/index.html'))
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })

// Exercise the browser's real context events. A synthetic Event would leave
// all textures intact and miss the stale reflection and shadow maps.
async function interrupt(page) {
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const extension = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
    if (!extension) throw Error('Chrome needs WEBGL_lose_context for this check')
    window.recover = () => extension.restoreContext()
    extension.loseContext()
  })
  const status = page.locator('#status')
  await status.waitFor({ state: 'visible', timeout: 5000 })
  assert.match(await status.textContent(), /paused/i)
  await settle(page)
  await page.evaluate(() => window.recover())
  await status.waitFor({ state: 'hidden', timeout: 15000 })
  assert.equal(await page.title(), 'Hennepin Avenue · 3D ready')
  await settle(page)
}

async function check(view, light, width, height, mobile, live = false) {
  const page = await browser.newPage({
    offline: true,
    isMobile: mobile,
    hasTouch: mobile,
    viewport: { width, height },
    deviceScaleFactor: mobile ? 1.5 : 1,
    reducedMotion: live ? 'no-preference' : 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(recordPose)
  source.search = new URLSearchParams({ view, light, hud: 'off' })
  await page.goto(source.href)
  await page.locator('#status').waitFor({ state: 'hidden' })
  // A reload or reset to the preset would lose this composition.
  await page.mouse.move(136, 141)
  await page.mouse.down()
  await page.mouse.move(152, 154, { steps: 3 })
  await page.mouse.up()
  await page.mouse.wheel(0, -120)
  await settle(page)
  await page.evaluate(() => document.activeElement.blur())
  const start = await pose(page)
  const frame = await page.screenshot()
  for (let pass = 1; pass <= 2; pass++) {
    // Discard any stale pose so the next sample requires new WebGL calls.
    await page.evaluate(() => {
      delete window.actualPose
    })
    await interrupt(page)
    const now = await pose(page)
    assert.ok(start.eye.distanceTo(now.eye) < 0.0001)
    assert.ok(start.orientation.angleTo(now.orientation) < 0.00001)
    assert.equal(start.scale, now.scale)
    assert.equal(await page.locator('#hud').isVisible(), false)
    const after = await page.screenshot()
    if (live) {
      await page.waitForTimeout(200)
      assert.ok(!after.equals(await page.screenshot()), 'Animation did not resume')
    } else {
      assert.ok(frame.equals(after), view + ' changed on restore ' + pass)
      // Force a second draw and a different set of lights.
      await page.keyboard.press('n')
      await settle(page)
      assert.ok(!frame.equals(await page.screenshot()), 'Lights did not switch')
      await page.keyboard.press('n')
      await settle(page)
      assert.ok(frame.equals(await page.screenshot()), view + ' changed after switching back')
    }
    assert.deepEqual(errors, [])
  }
  console.log(view, light, width, height, live ? 'animation resumed' : 'frames matched', 'twice')
  await page.close()
}
// Lose the context during the first asynchronous load. Hold it until
// setup finishes, when capability queries would otherwise return null.
async function opening(interrupted) {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1.5,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  if (interrupted)
    await page.addInitScript(() => {
      const proto = HTMLCanvasElement.prototype
      const get = proto.getContext
      proto.getContext = function (type, ...args) {
        const gl = get.call(this, type, ...args)
        if (type === 'webgl2' && gl) {
          proto.getContext = get
          const extension = gl.getExtension('WEBGL_lose_context')
          window.recover = () => extension.restoreContext()
          queueMicrotask(() => extension.loseContext())
        }
        return gl
      }
    })
  source.search = 'view=river&hud=off'
  await page.goto(source.href)
  if (interrupted) {
    await page.waitForFunction(() => /paused/i.test(document.title), null, { timeout: 15000 })
    await settle(page)
    await page.evaluate(() => window.recover())
  }
  await page.locator('#status').waitFor({ state: 'hidden', timeout: 15000 })
  assert.equal(await page.title(), 'Hennepin Avenue · 3D ready')
  await settle(page)
  const frame = await page.screenshot()
  assert.deepEqual(errors, [])
  await page.close()
  return frame
}

try {
  const clean = await opening(false)
  assert.ok(clean.equals(await opening(true)), 'Interrupted startup changed the opening frame')
  console.log('Interrupted startup matched the clean opening frame')
  await check('underneath', 'afternoon', 844, 390, true)
  await check('river', 'night', 390, 844, true)
  await check('close', 'afternoon', 1440, 810, false)
  await check('river', 'afternoon', 1280, 720, false, true)
} finally {
  await browser.close()
}
