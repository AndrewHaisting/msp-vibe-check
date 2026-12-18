import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright-core'
import { history, isDocsCommit, branch, instrument, buildScene, baseline } from './history.mjs'
import { serve } from './server.mjs'

const commits = await history()
const [first, second] = commits
const latest = commits.at(-1)

test('history excludes docs and keeps the other commits in branch order', async () => {
  assert.equal(latest.sha, '5bc9c073dcd49e8a5df677b2382a4e7b9350cc07')
  assert.ok(first.sha.startsWith(baseline))
  const range = execFileSync('git', ['log', '--format=%H %s', '--reverse', '--topo-order',
    baseline + '^..' + latest.sha], { encoding: 'utf8' })
  const expected = range.trim().split('\n').filter(line => !line.includes(' docs(river):')).map(line => line.slice(0, 40))
  assert.deepEqual(commits.map(c => c.sha), expected)
  assert.equal(await history(commits), commits)
  assert.ok(isDocsCommit('docs: update the journal'))
  assert.ok(isDocsCommit('docs(river): add an example'))
  assert.ok(!isDocsCommit('feat(river): add docs links'))
  assert.ok(commits.every(c => c.time && c.subject && c.author))
  assert.ok(branch.startsWith('river/'))
  assert.throws(() => instrument('new render path'), /adapter needs an update/)
})

test('identical scenes share the same build', async () => {
  assert.equal(await buildScene('a2d5b57'), await buildScene('a13ebc5'))
})

test('local endpoint accepts only commits from its history and recognized lighting', async t => {
  const server = await serve({ getHistory: async () => [first] })
  t.after(() => server.close())
  const status = async path => (await fetch(server.url + path)).status
  assert.equal(await status('/scene/' + second.sha), 404)
  assert.equal(await status('/scene/' + first.sha + '?light=invalid'), 400)
  assert.equal(await status('/.git/config'), 404)
  assert.equal(await status('/scene/' + first.sha), 200)
})

test('the lightweight viewer opens the latest scene at the river with only a day/night toggle', async t => {
  const server = await serve({ getHistory: async () => commits })
  t.after(() => server.close())
  assert.equal((await fetch(server.url + '/report/')).status, 404)
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(60_000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(server.url)
  await page.waitForSelector('iframe[style*="visible"]')
  const read = () => page.evaluate(() => document.querySelector('iframe').contentWindow.riverViewer.read())
  assert.deepEqual((await read()).position, [13.2, 1.85, 141])
  assert.equal(await page.locator('#dock button').count(), 2)
  assert.equal(await page.locator('#dock [aria-pressed=true]').getAttribute('data-light'), 'afternoon')

  await page.keyboard.press('n')
  assert.equal((await read()).light, 'afternoon')
  await page.click('#dock [data-light=night]')
  assert.equal((await read()).light, 'night')
  await page.click('#dock [data-light=afternoon]')
  assert.equal((await read()).light, 'afternoon')

  // Minecraft-style vertical flight: Space rises and Shift descends.
  const y = async () => (await read()).position[1]
  const start = await y()
  await page.keyboard.down('Space')
  await page.waitForTimeout(400)
  await page.keyboard.up('Space')
  const high = await y()
  assert.ok(high > start + 2)
  await page.keyboard.down('Shift')
  await page.waitForTimeout(400)
  await page.keyboard.up('Shift')
  assert.ok(await y() < high - 2)
  assert.deepEqual(errors, [])
})

test('touch devices get a thumb stick and rise/descend buttons', async t => {
  const server = await serve({ getHistory: async () => commits })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const context = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  page.setDefaultTimeout(60_000)
  await page.goto(server.url)
  const frame = await (await page.waitForSelector('iframe[style*="visible"]')).contentFrame()
  const pad = frame.locator('.fly-pad')
  await pad.waitFor()
  assert.ok(await pad.isVisible())
  const read = () => frame.evaluate(() => window.riverViewer.read())
  const start = await read()
  // Drive the stick directly: a real multi-touch drag needs a native touch stream.
  await frame.evaluate(async () => {
    const pad = document.querySelector('.fly-pad')
    const r = pad.getBoundingClientRect()
    const at = (type, dy) => pad.dispatchEvent(new PointerEvent(type, {
      pointerId: 3, pointerType: 'touch', bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 + dy,
    }))
    at('pointerdown', -30)
    await new Promise(resolve => setTimeout(resolve, 400))
    at('pointerup', -30)
  })
  const end = await read()
  assert.ok(Math.hypot(...end.position.map((v, i) => v - start.position[i])) > 1)
  assert.equal(await frame.locator('.fly-lift button').count(), 2)
})

async function open(t, options = {}, hash = '') {
  const server = await serve({ getHistory: async () => commits })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, ...options })).newPage()
  page.setDefaultTimeout(60_000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(server.url + hash)
  const frame = await (await page.waitForSelector('iframe[style*="visible"]')).contentFrame()
  return { page, frame, errors, read: () => frame.evaluate(() => window.riverViewer.read()) }
}

test('touch controls stay hidden on desktop until the first touch', async t => {
  const { frame } = await open(t)
  const visible = () => Promise.all(['.fly-pad', '.fly-lift'].map(s => frame.locator(s).isVisible()))
  assert.deepEqual(await visible(), [false, false])
  await frame.evaluate(() => document.querySelector('canvas').dispatchEvent(
    new PointerEvent('pointerdown', { pointerId: 5, pointerType: 'touch', button: 2 })))
  assert.deepEqual(await visible(), [true, true])
})

test('number keys leave the camera where the user flew', async t => {
  const { page, read } = await open(t)
  await page.keyboard.down('w')
  await page.waitForTimeout(300)
  await page.keyboard.up('w')
  await page.waitForTimeout(100)
  const { position } = await read()
  for (const key of ['1', '2', '3']) {
    await page.keyboard.press(key)
    assert.deepEqual((await read()).position, position)
  }
})

test('captured mouse look keeps turning while a button is held', async t => {
  const { page, frame, errors, read } = await open(t)
  await page.mouse.click(640, 300)
  await frame.waitForFunction(() => document.pointerLockElement)
  const { yaw, fov } = await read()
  // Locked pointers keep the same client position and only report deltas.
  await frame.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const at = { pointerId: 1, pointerType: 'mouse', bubbles: true, clientX: 640, clientY: 300 }
    canvas.dispatchEvent(new PointerEvent('pointerdown', { ...at, button: 0 }))
    for (let i = 0; i < 5; i++) {
      canvas.dispatchEvent(new PointerEvent('pointermove', { ...at, movementX: 20 }))
      canvas.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 640, clientY: 300, movementX: 20 }))
    }
    canvas.dispatchEvent(new PointerEvent('pointerup', { ...at, button: 0 }))
  })
  const expected = 100 * Math.min(2.4, fov / 14) / 720
  const turned = (await read()).yaw - yaw
  assert.ok(Math.abs(turned - expected) < 1e-6, `turned ${turned}, expected ${expected} at ${fov} degrees`)
  assert.deepEqual(errors, [])
})

test('keyboard and stick sprint independently', async t => {
  const { frame, read } = await open(t, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true })
  const speed = async () => {
    const a = (await read()).position, start = Date.now()
    await new Promise(resolve => setTimeout(resolve, 300))
    const b = (await read()).position
    return Math.hypot(...b.map((v, i) => v - a[i])) / (Date.now() - start) * 1000
  }
  const stick = type => frame.evaluate(type => {
    const pad = document.querySelector('.fly-pad'), r = pad.getBoundingClientRect()
    pad.dispatchEvent(new PointerEvent(type, { pointerId: 3, pointerType: 'touch',
      clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 - 60 }))
  }, type)
  const key = type => frame.evaluate(type => window.dispatchEvent(new KeyboardEvent(type, { key: 'w' })), type)
  await stick('pointerdown')
  await key('keydown')
  await key('keyup')
  assert.ok(await speed() > 18, 'tapping W keeps the stick sprint')
  await key('keydown')
  await key('keyup')
  await key('keydown')
  await stick('pointerup')
  assert.ok(await speed() > 18, 'releasing the stick keeps the W sprint')
  await key('keyup')
})

test('direct links load every generation of injected scene', async t => {
  const source = sha => execFileSync('git', ['show', sha + ':concepts/river/main.js'], { encoding: 'utf8' })
  const resumes = text => text.includes('function resume() {')
  const middle = commits.find(c => {
    const text = source(c.sha)
    return !text.includes('canvas.onpointerdown') && !resumes(text)
  })
  assert.ok(source(first.sha).includes('canvas.onpointerdown') && middle && resumes(source(latest.sha)))
  for (const { sha } of [first, middle, latest]) {
    const { page, errors, read } = await open(t, {}, '/#' + sha)
    assert.ok((await page.locator('iframe').getAttribute('src')).includes(sha))
    await page.click('#dock [data-light=night]')
    assert.equal((await read()).light, 'night')
    assert.deepEqual((await read()).position, [13.2, 1.85, 141])
    assert.deepEqual(errors, [])
  }
})
