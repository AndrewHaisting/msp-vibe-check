import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { masters } from '../library/masters.mjs'
import { compile } from './asset-compiler/compiler/compile.mjs'
import { validate } from './validate.mjs'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const [selection, ...args] = process.argv.slice(2)
if (process.argv.slice(2).some(arg => arg === '--help' || arg === '-h')) {
  console.log(`Verify and restore reviewed masters. Add distances to compile and validate.

  npm run oven -- <master|all> [meters ...]
  Masters: ${[...masters.keys()].join(', ')}

  npm run oven -- stadium-three 200
  npm run viewer -- --a1 out/stadium-three/master.glb --a2 out/stadium-three/200m.glb

Each positive distance selects one quality for the whole model.
Outputs in out/<master>/ include master.glb, <meters>m.glb and <meters>m.glb.json.
See npm run validate -- --help to check an existing GLB.`)
  process.exit(0)
}
const distances = args.map(Number)
if (!(selection === 'all' || masters.has(selection)) || distances.some(d => !Number.isFinite(d) || d <= 0)) {
  console.error('Usage: npm run oven -- <all|' + [...masters.keys()].join('|') + '> [meters ...]')
  process.exit(1)
}

for (const [name, { hash, path }] of masters) {
  if (selection !== 'all' && selection !== name) continue
  const dir = 'out/' + name
  const input = dir + '/master.glb'
  const data = gunzipSync(await readFile('library/' + path + '.gz'))
  if (createHash('sha256').update(data).digest('hex') !== hash) throw Error('Checksum mismatch for ' + name)
  await mkdir(dir, { recursive: true })
  await writeFile(input, data)
  console.log('Verified', input)
  for (const meters of distances) {
    const output = dir + '/' + meters + 'm.glb'
    const result = await compile(input, meters, output)
    await validate(output)
    await writeFile(output + '.json', JSON.stringify(result, null, 2) + '\n')
    console.log(output, result.triangles, 'triangles,', result.bytes, 'bytes')
  }
}
