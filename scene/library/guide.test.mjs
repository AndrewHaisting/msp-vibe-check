import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { city } from '../compile/city.js'
import { bundlePlace, loadType } from '../compile/compile.mjs'
import { speciesNames } from './species.js'

const guide = readFileSync(new URL('../README.md', import.meta.url), 'utf8')

test('the example in the author guide builds a lit, planted place on the ground', async t => {
  const [, code] = guide.match(/```js\n([^]*?)```/)
  const folder = mkdtempSync(fileURLToPath(new URL('../../node_modules/.guide-', import.meta.url))), source = join(folder, 'place.js'), bundle = join(folder, 'bundle.mjs')
  t.after(() => rmSync(folder, { recursive: true }))
  writeFileSync(source, code.replaceAll("'../../", `'${fileURLToPath(new URL('../', import.meta.url))}`))
  writeFileSync(bundle, await bundlePlace(source))
  const { default: place } = await import(pathToFileURL(bundle))
  const built = city({ type: loadType(), species: new Set(speciesNames) })
  place(built)
  assert.ok(built.soups[0].soup.corners > 1000)
  assert.ok(built.lamps.length >= 5)
  assert.equal(built.instances.length, 13)
  assert.ok(built.instances.every(({ y }) => y > 3 && y < 40), `ground at ${built.instances[0].y}`)
})

test('every link in the author guide leads somewhere', () => {
  for (const [, target] of guide.matchAll(/\]\(([^)#]+)[^)]*\)/g)) assert.ok(existsSync(new URL('../' + target, import.meta.url)), target)
})
