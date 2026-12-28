import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, cp, mkdir, rm, appendFile, readFile, writeFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { resolve } from 'node:path'

test('fresh compiler processes reuse districts and invalidate transitive inputs', async t => {
  await mkdir('.overnight-viewer', { recursive: true })
  const cwd = await mkdtemp(resolve('.overnight-viewer/cache-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  for (const name of ['scene', 'package.json', 'package-lock.json'])
    await cp(name, resolve(cwd, name), { recursive: true })
  const run = async workers => {
    const code = "import {cachedCity} from './scene/engine/cache.mjs'; console.log(JSON.stringify(await cachedCity(()=>{}, " + workers + ")))"
    return JSON.parse((await promisify(execFile)(process.execPath, ['--input-type=module', '-e', code], { cwd })).stdout)
  }
  const first = await run(2)
  assert.ok(first.compiled.includes('tyler') && first.compiled.includes('graco'))
  assert.deepEqual(await run(1), { ...first, compiled: [], rebuilt: [] })
  await appendFile(resolve(cwd, 'scene/places/tyler/yard.js'), '\n')
  assert.deepEqual((await run(1)).compiled, ['tyler'])
  async function recolor(file, original) {
    const path = resolve(cwd, 'scene/library', file)
    const text = await readFile(path, 'utf8')
    assert.ok(text.includes(original))
    await writeFile(path, text.replace(original, '0x112233'))
    return run(1)
  }
  const tank = await recolor('fermenter.mjs', '0xc7cdd1')
  assert.deepEqual(tank.compiled, ['tyler'])
  const bulbs = await recolor('bistro.mjs', '0xbb8f50')
  assert.deepEqual(bulbs.compiled.sort(), ['miller', 'tyler'])
  const flower = await recolor('rays.mjs', '0x638533')
  assert.deepEqual(flower.compiled.sort(), ['graco', 'tyler'])
  for (const id of flower.compiled)
    assert.ok(flower.tiles.some(tile => tile.layers.includes(id) && tile.url !== tank.tiles.find(t => t.key === tile.key).url))
  assert.deepEqual((await run(1)).compiled, [])
  await appendFile(resolve(cwd, 'scene/library/mason.js'), '\n')
  assert.deepEqual((await run(1)).compiled, first.compiled)
})
