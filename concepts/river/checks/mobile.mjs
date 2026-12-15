import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { Vector3 } from 'three'
import { recordPose, pose, settle } from './pose.mjs'

const source = pathToFileURL(resolve(process.argv[2] || 'concepts/river/index.html'))
const sizes = [
  [390, 844],
  [844, 390],
  [320, 568],
  [568, 320],
  [768, 1024],
  [1024, 768],
  [390, 844, true],
  [844, 390, true],
  [375, 812, true],
  [812, 375, true],
]
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.addInitScript(recordPose)
  await page.goto(source.href)
  await page.waitForFunction(() => document.querySelector('#status').hidden)
  const cdp = await page.context().newCDPSession(page)
  const tap = (sel) => page.locator(sel).tap({ timeout: 3000 })
  const view = (i) => 'button[data-view="' + i + '"]'
  const touch = (type, ...points) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y, id]) => ({ x, y, id, force: 1 })),
    })
  for (let i = 0; i < 3; i++) {
    await tap(view(i))
    const start = await pose(page)
    await tap('#hide')
    await touch('touchStart', [75, 300, 1], [115, 340, 2])
    await touch('touchMove', [61, 285, 1], [129, 353, 2])
    await touch('touchMove', [52, 266, 1], [152, 366, 2])
    const zoom = await pose(page)
    // Reproject a real point through the initial midpoint to check both
    // magnification and target drift as the two fingers slide apart.
    const point = new Vector3(95 / 195 - 1, 1 - 320 / 422, 0.995)
      .applyMatrix4(start.rays.clone().invert())
      .applyMatrix4(zoom.rays)
    const error = Math.hypot((point.x + 1) * 195 - 102, (1 - point.y) * 422 - 316)
    assert.ok(Math.abs(zoom.scale / start.scale - 2.5) < 1e-4, 'Wrong pinch magnification')
    assert.ok(error < 0.1, 'Pinch drift of ' + error + ' CSS pixels')
    assert.ok(start.eye.distanceTo(zoom.eye) < 0.001, 'Pinch moved the eye')
    const liftFirst = i !== 1
    await touch('touchEnd', liftFirst ? [52, 266, 1] : [152, 366, 2])
    await touch('touchMove', liftFirst ? [155, 367, 2] : [55, 267, 1])
    const resume = await pose(page)
    const turn = zoom.orientation.angleTo(resume.orientation)
    assert.ok(turn > 0.0001 && turn < 0.009, 'Jump or stuck pointer after lifting one finger')
    await touch('touchEnd')
    assert.ok(await page.locator('#hud').isHidden(), 'Drag restored hidden controls')
    for (const [width, height] of [
      [844, 390],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      const rotated = await pose(page)
      assert.ok(
        rotated.orientation.angleTo(resume.orientation) < 0.0001,
        'Rotation changed viewing direction',
      )
      if (width === 390) assert.equal(rotated.scale, resume.scale)
    }
    await page.touchscreen.tap(200, 260)
    await tap(view(i))
    const reset = await pose(page)
    assert.equal(reset.scale, start.scale)
    assert.ok(reset.orientation.angleTo(start.orientation) < 0.0001)
    await touch('touchStart', [100, 200, 1], [165, 200, 2])
    await touch('touchMove', [100, 172, 1], [165, 172, 2])
    await touch('touchMove', [100, 133, 1], [165, 133, 2])
    await touch('touchEnd')
    const step = await pose(page)
    const distance = step.eye.distanceTo(start.eye)
    assert.ok(distance > 0.5 && distance < 4.1, 'No movement or excessive travel')
    assert.equal(step.scale, start.scale, 'Slide zoomed the camera')
    await tap(view(i))
    await touch('touchStart', [137, 207, 1])
    await touch('touchCancel')
    await touch('touchStart', [89, 146, 1])
    await touch('touchMove', [167, 177, 1])
    await touch('touchEnd')
    const look = await pose(page)
    assert.ok(look.orientation.angleTo(start.orientation) > 0.05, 'Look failed after cancellation')
    assert.ok(look.eye.distanceTo(start.eye) < 0.001, 'Looking changed position')
    assert.equal(look.scale, start.scale)
    console.log(['Close', 'River', 'Underneath'][i], { errorPx: error, travelM: distance })
  }
  for (const [width, height, cutout] of sizes) {
    await page.setViewportSize({ width, height })
    const insets = cutout
      ? width > height
        ? { left: 46, right: 46, bottom: 22 }
        : { top: 56, bottom: 34 }
      : {}
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets })
    await settle(page)
    const boxes = async () =>
      page.evaluate(({ left = 0, right = 0, top = 0, bottom = 0 }) => {
        const canvas = document.querySelector('canvas')
        if (
          [canvas.clientWidth, innerWidth, document.documentElement.scrollWidth].some(
            (w) => w !== visualViewport.width,
          ) ||
          [canvas.clientHeight, innerHeight, document.documentElement.scrollHeight].some(
            (h) => h !== visualViewport.height,
          )
        )
          throw Error('Viewport overflow')
        const buttons = {}
        for (const b of document.querySelectorAll('button')) {
          if (!b.offsetWidth) continue
          const { x, y, width: w, height: h } = b.getBoundingClientRect()
          const id = b.id || b.textContent.trim()
          if (
            w < 43.9 ||
            h < 43.9 ||
            x < left - 0.1 ||
            y < top - 0.1 ||
            x + w > innerWidth - right + 0.1 ||
            y + h > innerHeight - bottom + 0.1 ||
            !b.contains(document.elementFromPoint(x + w / 2, y + h / 2))
          )
            throw Error('Target ' + id + ' failed at ' + [x, y, w, h])
          buttons[id] = [x, y, w, h]
        }
        return buttons
      }, insets)
    const positions = await boxes()
    assert.equal(Object.keys(positions).length, 7)
    for (const id of ['#day', '#night', view(0), view(1), view(2)]) {
      await tap(id)
      assert.equal(await page.locator(id).getAttribute('aria-pressed'), 'true')
    }
    for (const name of ['original', 'evening']) {
      await tap('#framing')
      await settle(page)
      assert.equal(await page.locator('body').getAttribute('data-framing'), name)
      assert.deepEqual(await boxes(), positions, 'Targets moved with camera choice')
    }
    console.log(width, height, cutout ? 'insets' : 'flat', 'pass')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
