import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, cp, mkdir, rm, appendFile, readFile, writeFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { resolve } from 'node:path'

test('fresh compiler processes reuse places and invalidate transitive inputs', async t => {
  await mkdir('.overnight-viewer', { recursive: true })
  const cwd = await mkdtemp(resolve('.overnight-viewer/cache-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  for (const name of ['scene', 'package.json', 'package-lock.json'])
    await cp(name, resolve(cwd, name), { recursive: true })
  const run = async workers => {
    const code = `
      import { cachedCity } from './scene/engine/cache.mjs'
      const { compiled, rebuilt, tiles } = await cachedCity(() => {}, ${workers})
      const summary = tiles.map(({ key, layers, url }) => ({ key, layers, url }))
      console.log(JSON.stringify({ compiled, rebuilt, tiles: summary }))
    `
    return JSON.parse((await promisify(execFile)(process.execPath, ['--input-type=module', '-e', code], { cwd })).stdout)
  }
  const first = await run(2)
  assert.ok(first.compiled.includes('tyler') && first.compiled.includes('graco'))
  assert.deepEqual(await run(1), { ...first, compiled: [], rebuilt: [] })
  const promenade = resolve(cwd, 'scene/places/boom-promenade/recipe.mjs')
  const original = await readFile(promenade, 'utf8')
  const moved = original.replace('path.lamp(-769.7, 83.1)', 'path.lamp(-766, 83.1)')
  assert.notEqual(moved, original)
  await writeFile(promenade, moved)
  const lamp = await run(1)
  assert.deepEqual(lamp.compiled, ['boom-promenade'])
  assert.deepEqual(lamp.rebuilt.sort(), ['-6,0', '-7,0'])
  const live = new Map(lamp.tiles.map(tile => [tile.key, tile.url]))
  assert.deepEqual(first.tiles.filter(t => live.get(t.key) !== t.url).map(t => t.key).sort(), lamp.rebuilt)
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
  const survey = resolve(cwd, 'scene/assets/flight/city.bin')
  const data = await readFile(survey)
  data[data.indexOf(10) + 3] ^= 1
  await writeFile(survey, data)
  const revised = await run(2)
  assert.ok(revised.compiled.includes('north-loop-roofs'))
  assert.ok(revised.compiled.includes('ids-center'))
  assert.ok(!revised.compiled.includes('tyler'))
  assert.deepEqual((await run(1)).compiled, [])
  await appendFile(resolve(cwd, 'scene/library/mason.js'), '\n')
  assert.deepEqual((await run(1)).compiled, first.compiled)
})

test('the guide builds a new place and one live compiler sees its edits', async t => {
  await mkdir('.overnight-viewer', { recursive: true })
  const cwd = await mkdtemp(resolve('.overnight-viewer/recipe-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  for (const name of ['scene', 'package.json', 'package-lock.json'])
    await cp(name, resolve(cwd, name), { recursive: true, filter: path => !path.endsWith('/recipe.mjs') })
  const guide = await readFile('performance/README.md', 'utf8')
  const source = guide.split('## Adding scenery')[1].split('```js')[1].split('```')[0].trimStart()
  const code = [
    "import { cachedCity } from './scene/engine/cache.mjs'",
    "import { writeFile, mkdir } from 'node:fs/promises'",
    "const build = async () => {",
    "  const { compiled, rebuilt, tiles } = await cachedCity(() => {})",
    "  return { compiled, rebuilt, bodies: tiles.filter(tile => tile.url).map(t => t.url) }",
    "}",
    "const source = " + JSON.stringify(source),
    "const file = 'scene/places/garden/recipe.mjs'",
    "await mkdir('scene/places/garden')",
    "await writeFile(file, source)",
    "const first = await build()",
    "await writeFile(file, source.replace('1.5, 22', '1.49, 22'))",
    "const edited = await build()",
    "await writeFile(file, source)",
    "console.log(JSON.stringify([first, edited, await build()]))",
  ].join('\n')
  const { stdout } = await promisify(execFile)(process.execPath, ['--input-type=module', '-e', code], { cwd })
  const [first, edited, restored] = JSON.parse(stdout)
  assert.deepEqual(first.compiled, ['garden'])
  assert.deepEqual(first.rebuilt, ['-9,0'])
  assert.deepEqual(edited.compiled, first.compiled)
  assert.deepEqual(edited.rebuilt, first.rebuilt)
  assert.notDeepEqual(first.bodies, edited.bodies)
  assert.deepEqual(restored, { compiled: [], rebuilt: [], bodies: first.bodies })
})
