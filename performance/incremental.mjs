import { mkdtemp, cp, mkdir, rm, writeFile, readFile, appendFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { pathToFileURL } from 'node:url'

export async function incremental(test) {
  await mkdir('.overnight-viewer', { recursive: true })
  const cwd = await mkdtemp(resolve('.overnight-viewer/compile-'))
  try {
    for (const name of ['scene', 'package.json', 'package-lock.json'])
      await cp(name, resolve(cwd, name), { recursive: true, filter: file => !file.endsWith('index.html') })
    async function run(workers = 1) {
      const program = `
        import { cachedCity } from './scene/engine/cache.mjs'
        const before = performance.now()
        const result = await cachedCity(()=>{}, ${workers})
        console.log(JSON.stringify({ ...result, ms: performance.now() - before }))`
      const { stdout } = await promisify(execFile)(process.execPath, ['--input-type=module', '-e', program],
        { cwd, maxBuffer: 32 * 1024 ** 2 })
      return JSON.parse(stdout)
    }
    async function change(file, from, to) {
      const path = resolve(cwd, 'scene', file)
      const original = await readFile(path, 'utf8')
      if (!original.includes(from)) throw Error('Cannot find edit in ' + file)
      await writeFile(path, original.replace(from, to))
    }
    const touch = file => appendFile(resolve(cwd, 'scene', file), '\n')
    return await test({ run, change, touch, cwd })
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}

export function moveLamp(change) {
  return change('places/tyler/yard.js', 'const x = -18, z = -68.75', 'const x = -16, z = -68.75')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const records = []
  await incremental(async ({ run, change, touch }) => {
    let previous = new Map()
    async function measure(name) {
      const { ms, tiles, compiled, rebuilt } = await run()
      const changed = tiles.filter(t => previous.get(t.key) !== t.url).map(t => t.key)
      previous = new Map(tiles.map(t => [t.key, t.url]))
      records.push({ name, ms, tiles: tiles.length, compiled, rebuilt, changed })
      console.log(name, ms.toFixed(1), 'ms', compiled.join(' '), rebuilt.length, 'rebuilt', changed.length, 'changed')
    }
    await measure('cold')
    await measure('warm')
    await touch('places/tyler/yard.js')
    await measure('unchanged geometry')
    await moveLamp(change)
    await measure('lot light')
    await change('library/bistro.mjs', '0xbb8f50', '0x112233')
    await measure('shared fixture')
    await measure('warm again')
  })
  if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify({ date: new Date().toISOString(), records }) + '\n', { flag: 'wx' })
}
