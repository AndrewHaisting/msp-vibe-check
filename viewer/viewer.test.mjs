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

test('local endpoint accepts only commits from its history and recognized presets', async t => {
  const server = await serve({ getHistory: async () => [first] })
  t.after(() => server.close())
  const status = async path => (await fetch(server.url + path)).status
  assert.equal(await status('/scene/' + second.sha), 404)
  assert.equal(await status('/scene/' + first.sha + '?view=invalid'), 400)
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
  assert.equal((await read()).view, 'river')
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
