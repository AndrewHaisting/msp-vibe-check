import { chromium } from 'playwright-core'
import { Euler, Matrix3, Matrix4 } from 'three'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { evening, original } from '../views.js'
import { measure } from './track.js'

const [
  out = 'concepts/river/checks/results/flicker',
  selection = '123',
  run = 'both',
  target = 'concepts/river/index.html',
] = process.argv.slice(2)
const source = pathToFileURL(resolve(target))
const classic = selection.includes('original')
if (classic) source.searchParams.set('camera', 'original')
const width = 1920,
  height = 1080
const count = Number(process.env.STEPS || 27)
const step = Number(process.env.STEP || 0.64)
const tilt = Number(process.env.TILT || 0.16)
const names = ['close', 'river', 'underneath']
const pin = process.env.PATCH?.split(',').map(Number)
assert.ok(Number.isInteger(count) && count >= 3 && Number.isFinite(step) && Number.isFinite(tilt))
if (pin)
  assert.ok(
    pin.length === 3 &&
      pin.every(Number.isInteger) &&
      pin[0] >= 0 &&
      pin[0] < width &&
      pin[1] >= 0 &&
      pin[1] < height &&
      pin[2] > 0 &&
      pin[2] < count - 1,
    'PATCH requires x,y,frame in the interior of the capture',
  )
const reports = {}
const rotate = (pitch, yaw) =>
  new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromEuler(new Euler(pitch, yaw, 0, 'YXZ')))
function path(view, still) {
  const { pitch, fov } = view
  const scale = (fov * Math.PI) / 180 / height
  const focal = (0.5 * height) / Math.tan(0.5 * height * scale)
  const pixels = new Matrix3().set(1, 0, 0.5 - width / 2, 0, -1, height / 2 - 0.5, 0, 0, -focal)
  // The base bearing cancels when the eye stays fixed. Project a
  // reference ray into the exact yaw and pitch set by the pointer.
  const rays = rotate(pitch, 0).multiply(pixels)
  return Array.from({ length: count }, (_, i) => {
    const d = still ? 0 : i - (count - 1) / 2,
      x = step * d,
      y = tilt * d
    const m = pixels
      .clone()
      .invert()
      .multiply(rotate(pitch + y * scale, x * scale).transpose())
      .multiply(rays)
    return { x, y, m: m.elements }
  })
}
// Play the real animation loop one draw at a time. Reading pixels forces
// synchronization. Never use this diagnostic to time real-world frame rates.
function install() {
  let t,
    id = 0
  const queue = new Map()
  window.requestAnimationFrame = (fn) => {
    queue.set(++id, fn)
    return id
  }
  window.cancelAnimationFrame = (key) => queue.delete(key)
  window.advance = () => {
    const jobs = [...queue.values()]
    if (!jobs.length) throw Error('No animation callback')
    queue.clear()
    t += 1000 / 60
    for (const fn of jobs) fn(t)
  }
  addEventListener('pointerdown', (event) => {
    window.testPointer = event.pointerId
  })
  addEventListener('river-ready', () => {
    t = performance.now()
    window.sceneReady = true
  })
}

async function check(browser, motion) {
  assert.ok(['still', 'flash', 'pan', 'steady', 'live'].includes(motion), 'Invalid motion test')
  const live = motion === 'live' || motion === 'steady'
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: live ? 'no-preference' : 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(install)
  await page.goto(source.href)
  await page.waitForFunction(
    () => window.sceneReady || document.title.includes('Could not load'),
    null,
    { polling: 100, timeout: 60000 },
  )
  assert.deepEqual(errors, [])
  const actual = await page.locator('canvas').evaluate((c) => [c.width, c.height])
  assert.deepEqual(actual, [width, height], 'The diagnostic requires native 1920 × 1080')
  await page.keyboard.press('h')
  let dark = await page.evaluate(() => document.body.classList.contains('night'))
  for (const [i, name] of names.entries()) {
    if (!selection.includes(String(i + 1))) continue
    for (const night of [false, true]) {
      if ((night && selection.includes('day')) || (!night && selection.includes('night'))) continue
      await page.keyboard.press(String(i + 1))
      if (dark !== night) await page.keyboard.press('n')
      dark = night
      await page.mouse.move(width / 2, height / 2)
      await page.mouse.down()
      const label = name + '-' + (night ? 'night' : 'afternoon') + '-' + motion
      const transforms = path(
        (classic ? original : evening)[i],
        motion === 'still' || motion === 'steady',
      )
      const split = [0.56, 0.63, 0.55][i]
      const args = { transforms, split, motion, pin, flash: motion === 'flash' }
      const { heat, detail, pinned, ...result } = await page.evaluate(measure, args)
      await page.mouse.up()
      assert.deepEqual(errors, [])
      if (pinned) await writeFile(resolve(out, label + '-pin.png'), Buffer.from(pinned, 'base64'))
      if (detail) await writeFile(resolve(out, label + '-strip.png'), Buffer.from(detail, 'base64'))
      await writeFile(resolve(out, label + '-heat.png'), Buffer.from(heat, 'base64'))
      reports[label] = result
      const { perFrame, ...stats } = result
      console.log(label, JSON.stringify(stats))
      if (motion === 'still') assert.equal(result.peak, 0, 'Frozen identical pose changed')
      if (motion === 'flash') {
        assert.equal(result.patch.frame, Math.floor(count / 2))
        assert.ok(
          Math.abs(result.patch.x - 272) < tileTolerance &&
            Math.abs(result.patch.y - 144) < tileTolerance &&
            result.peak > 80,
        )
      }
    }
  }
  await page.close()
}
const tileTolerance = 32
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
try {
  const modes = run === 'both' ? ['pan', 'live'] : run.split(',')
  for (const motion of modes) await check(browser, motion)
  assert.ok(Object.keys(reports).length, 'No views selected')
  await writeFile(
    resolve(out, 'flicker.json'),
    JSON.stringify({ width, height, classic, step, tilt, chrome: browser.version(), reports }, null, 2) +
      '\n',
  )
  // An optional regression threshold for a specific feature and path.
  // Scene-wide thresholds would penalize the moving reflection itself.
  if (process.env.MAX_RMS) {
    assert.ok(pin, 'MAX_RMS needs PATCH')
    for (const [label, result] of Object.entries(reports))
      assert.ok(
        result.pin.peakRms <= Number(process.env.MAX_RMS),
        label + ' peak RMS was ' + result.pin.peakRms,
      )
  }
} finally {
  await browser.close()
}
