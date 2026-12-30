import { mkdtemp, cp, mkdir, rm, writeFile, readFile, appendFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { resolve } from 'node:path'
import { promisify } from 'node:util'

export async function incremental(test) {
  await mkdir('.overnight-viewer', { recursive: true })
  const cwd = await mkdtemp(resolve('.overnight-viewer/compile-'))
  try {
    for (const name of ['scene', 'package.json', 'package-lock.json'])
      await cp(name, resolve(cwd, name), { recursive: true, filter: file => !file.endsWith('index.html') })
    async function run(workers = 1) {
      const program = `
        import { cachedCity } from './scene/engine/cache.mjs'
        const result = await cachedCity(()=>{}, ${workers})
        console.log(JSON.stringify(result))`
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
    return await test({ run, change, touch })
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}

export function moveLamp(change) {
  return change('places/tyler/yard.js', 'const x = -18, z = -68.75', 'const x = -16, z = -68.75')
}
