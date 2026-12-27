import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { alone } from './compile.mjs'

const lockIn = () => join(mkdtempSync(join(tmpdir(), 'city-lock-')), 'building')

test('builds that overlap take turns, and a failed one lets the next continue', async () => {
  const file = lockIn(), order = []
  const job = (name, fails) => alone(file, async () => {
    order.push(name + ' in')
    await new Promise(done => setTimeout(done, 15))
    order.push(name + ' out')
    if (fails) throw new Error(name)
  }, { pause: 2 })
  const results = await Promise.allSettled([job('a', true), job('b'), job('c')])
  assert.deepEqual(results.map(r => r.status), ['rejected', 'fulfilled', 'fulfilled'])
  for (let i = 0; i < 6; i += 2) assert.equal(order[i].split(' ')[0], order[i + 1].split(' ')[0])
  assert.ok(!existsSync(file))
})

test('a build that was killed does not block the next one', async () => {
  const file = lockIn()
  writeFileSync(file, '99999999')
  assert.equal(await alone(file, () => 'built', { pause: 2 }), 'built')
})
