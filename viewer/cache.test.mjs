import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, cp, mkdir, rm, appendFile } from 'node:fs/promises'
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
  assert.deepEqual(await run(1), { ...first, compiled: [] })
  await appendFile(resolve(cwd,'scene/places/tyler/yard.js'), '\n')
  assert.deepEqual((await run(1)).compiled, ['tyler'])
  await appendFile(resolve(cwd,'scene/library/mason.js'), '\n')
  assert.deepEqual((await run(1)).compiled, first.compiled)
})
