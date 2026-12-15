import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { Euler, Quaternion, Vector3 } from 'three'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { evening, original } from '../views.js'
import { recordPose, pose } from './pose.mjs'

const [out = 'concepts/river/comparison/frames', target = 'concepts/river/index.html', before] =
  process.argv.slice(2)
const views = ['close', 'river', 'underneath']
const lights = ['afternoon', 'night']
const viewport = { width: 1920, height: 1080 }
const errors = []
const encode = promisify(execFile)
const trace = []
const temp = 'concepts/river/checks/results/capture'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })

// Every frame passes through the same lossless RGB conversion. Only the
// supplied renders or a local build of d215a50 may supply the before set.
async function save(name, file) {
  const bytes = await readFile(file)
  assert.ok(
    bytes.readUInt32BE(16) === viewport.width && bytes.readUInt32BE(20) === viewport.height,
    file + ' size',
  )
  await encode('cwebp', ['-quiet', '-lossless', '-m', '3', file, '-o', resolve(out, name + '.webp')])
}
async function capture(name, path, presets) {
  const url = pathToFileURL(resolve(path))
  if (name === 'matched') url.searchParams.set('camera', 'original')
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(recordPose)
  await page.goto(url.href)
  await page.waitForFunction(() => document.querySelector('#status').hidden)
  assert.deepEqual(errors, [])
  await page.keyboard.press('h')
  assert.ok(await page.locator('#hud').isHidden())
  assert.deepEqual(
    await page
      .locator('canvas')
      .evaluate((c) => [
        c.width,
        c.height,
        devicePixelRatio,
        matchMedia('(prefers-reduced-motion: reduce)').matches,
      ]),
    [viewport.width, viewport.height, 1, true],
  )
  for (const [i, view] of views.entries()) {
    await page.keyboard.press(String(i + 1))
    assert.equal(await page.locator('body').getAttribute('data-view'), String(i))
    for (const light of lights) {
      const label = name + '-' + view + '-' + light
      const dark = light === 'night'
      const night = async () => page.evaluate(() => document.body.classList.contains('night'))
      if ((await night()) !== dark) await page.keyboard.press('n')
      assert.equal(await night(), dark)
      const p = await pose(page)
      const expected = presets[i]
      const rotation = new Quaternion().setFromEuler(
        new Euler(expected.pitch, -expected.bearing, 0, 'YXZ'),
      )
      const eye = p.eye.distanceTo(new Vector3(...expected.pos))
      const angle = p.orientation.angleTo(rotation)
      const fov = (2 * Math.atan(1 / p.scale) * 180) / Math.PI
      assert.ok(
        eye < 0.0001 && angle < 0.00001 && Math.abs(fov - expected.fov) < 0.0001,
        label + ': ' + JSON.stringify({ eye, angle, fov }),
      )
      trace.push({ label, eye: p.eye.toArray(), rotation: p.orientation.toArray(), fov })
      const file = resolve(temp, label + '.png')
      await page.screenshot({ path: file, timeout: 30000 })
      assert.deepEqual(errors, [])
      await save(label, file)
      console.log(label, '✓')
    }
  }
  await page.close()
}
try {
  await mkdir(out, { recursive: true })
  await mkdir(temp, { recursive: true })
  if (before) {
    if (before.endsWith('.html')) await capture('before', before, original)
    else
      for (const view of views)
        for (const light of lights) {
          const id = view + '-' + light
          await save('before-' + id, resolve(before, id + '.png'))
        }
  }
  await capture('matched', target, original)
  await capture('reframed', target, evening)
  await writeFile(
    resolve(temp, 'poses.json'),
    JSON.stringify({ chrome: browser.version(), viewport, trace }, null, 2) + '\n',
  )
} finally {
  await browser.close()
}
