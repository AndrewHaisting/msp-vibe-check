import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compareSheet, saveCapture } from '../performance/captures.mjs'

test('keep baselines and flagged sheets while reporting every frame', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'river-captures-'))
  const previous = process.env.RIVER_KEEP_ALL
  t.after(async () => {
    if (previous === undefined) delete process.env.RIVER_KEEP_ALL
    else process.env.RIVER_KEEP_ALL = previous
    await rm(folder, { recursive: true })
  })
  delete process.env.RIVER_KEEP_ALL
  const sheet = { image: 'data:image/png;base64,YQ==', count: 2 }
  const name = '/view.png'
  assert.deepEqual(await compareSheet(null, folder, '', name, sheet), [])
  const candidate = await mkdtemp(join(folder, 'new-'))
  const frames = [{ fraction: .005, mean: 1 }, { fraction: 0, mean: 0 }]
  const page = { evaluate(_, input) {
    assert.equal(input.old, sheet.image)
    assert.equal(input.count, 2)
    return frames
  } }
  assert.deepEqual(await compareSheet(page, candidate, folder, name, sheet), frames)
  assert.deepEqual(await readdir(candidate), [])
  frames[1].fraction = .006
  await compareSheet(page, candidate, folder, name, sheet)
  assert.equal(await readFile(candidate + name, 'utf8'), 'a')
  await saveCapture(candidate + '/still.webp', sheet.image, [{ mean: 1.1, fraction: 0 }])
  assert.equal(await readFile(candidate + '/still.webp', 'utf8'), 'a')
  process.env.RIVER_KEEP_ALL = '1'
  await saveCapture(candidate + '/selected.png', sheet.image, [frames[0]])
  assert.equal(await readFile(candidate + '/selected.png', 'utf8'), 'a')
})
