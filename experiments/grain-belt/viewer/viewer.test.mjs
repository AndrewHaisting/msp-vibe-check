import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { inspect } from './capture.mjs'

const sample = name => fileURLToPath(new URL('../toolchains/out/' + name + '.glb', import.meta.url))
const a1 = sample('A1')
const a2 = sample('A2')

test('single author cannot request the other model', async () => {
  await inspect({ a2 }, async page => {
    assert.equal(await page.locator('#variants').isVisible(), false)
    assert.deepEqual(await page.evaluate(() => inspector.variants), ['A2'])
    assert.equal((await page.request.get(new URL('/A1.glb', page.url()).href)).status(), 404)
  })
})

test('switching model or light preserves a picked study and fixed distances', async () => {
  await inspect({ a1, a2 }, async page => {
    const pose = () => page.evaluate(() => inspector.pose())
    const capture = () => page.evaluate(() => inspector.screenshot())
    const button = name => page.getByRole('button', { name, exact: true }).click()
    const initial = await pose()
    const first = await capture()
    await button('Night')
    const night = await capture()
    assert.ok(first !== night)
    await button('A2')
    assert.ok(await capture() !== night)
    assert.deepEqual(await pose(), initial)
    await button('A1')
    await page.mouse.dblclick(800, 350)
    await button('10 cm')
    const close = await pose()
    assert.ok(close.selected)
    assert.ok(Math.abs(Math.hypot(...close.eye.map((x, i) => x - close.target[i])) - .1) < 1e-6)
    await page.keyboard.press('Shift+Digit1')
    await button('500 m')
    assert.ok(Math.abs(Math.hypot(...(await pose()).eye) - 500) < 1e-6)
    await button('A2')
    await button('Lamp')
    assert.deepEqual(await pose(), close)
    await button('Fly')
    await page.keyboard.down('w')
    await page.waitForFunction(() => !inspector.pose().selected)
    await page.keyboard.up('w')
    assert.notDeepEqual(await pose(), close)
  })
})
