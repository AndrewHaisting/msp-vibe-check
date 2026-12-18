import test from 'node:test'
import assert from 'node:assert/strict'
import { buildScene } from '../scene/build.mjs'
import { measure, pixel, reserve } from './mobile.mjs'

test('only the selected USB device in authorized Pixel state is eligible', () => {
  const calls = []
  const device = row => pixel((...args) => {
    calls.push(args)
    if (args[0] === '-d') return 'usb-id'
    if (args[0] === 'devices') return 'emulator-5554 device model:Pixel_10\nusb-id ' + row
  })
  assert.equal(device('unauthorized model:Pixel_9'), undefined)
  assert.equal(device('offline model:Pixel_9'), undefined)
  assert.equal(device('device model:Other'), undefined)
  const phone = device('device product:foo model:Pixel_9_Pro transport_id:3')
  assert.equal(phone.model, 'Pixel_9_Pro')
  phone.run('reverse', '--list')
  assert.deepEqual(calls.at(-1), ['-s', 'usb-id', 'reverse', '--list'])
})

test('one worktree holds the lock until released', async () => {
  const port = 47282
  const release = await reserve(0, port)
  assert.ok(release)
  try { assert.equal(await reserve(0, port), undefined) } finally { release() }
  const again = await reserve(0, port)
  assert.ok(again)
  again()
})

test('mock phone gets only the temporary page and its reverse mapping is removed', async () => {
  const calls = []
  const phone = { run(...args) {
    calls.push(args)
    if (args[0] === 'shell') {
      const url = args.at(-2)
      void (async () => {
        const blocked = await fetch(new URL('/', url))
        const page = await fetch(url)
        await fetch(url, { method: 'POST', body: JSON.stringify([blocked.status, await page.text()]) })
      })()
    }
  } }
  assert.deepEqual(await measure(Buffer.from('test'), phone, false), [404, 'test'])
  const mapping = calls[0][2]
  assert.deepEqual(calls[0], ['reverse', '--no-rebind', mapping, mapping])
  assert.deepEqual(calls.at(-1), ['reverse', '--remove', mapping])
  assert.equal(calls.length, 3)
})

test('failed Chrome launch removes only the mapping we created', async () => {
  const calls = []
  await assert.rejects(measure(Buffer.alloc(0), { run(...args) {
    calls.push(args)
    if (args[0] === 'shell') throw Error('launch failed')
  } }, false), /launch failed/)
  assert.deepEqual(calls.at(-1), ['reverse', '--remove', calls[0][2]])
})

test('normal builds exclude the mobile probe', async () => {
  assert.doesNotMatch(await buildScene(), /fastReversals/)
  assert.match(await buildScene({ benchmark: true }), /fastReversals/)
})
