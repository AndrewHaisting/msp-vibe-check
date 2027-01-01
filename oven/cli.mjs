import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { masters } from '../library/masters.mjs'
import { compile } from './asset-compiler/compiler/compile.mjs'
import { runValidate, validate } from './validate.mjs'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const [selection, ...args] = process.argv.slice(2)
if (selection === 'validate') {
  await runValidate(args)
  process.exit(0)
}
if (process.argv.slice(2).some(arg => arg === '--help' || arg === '-h')) {
  console.log(`Compile reviewed masters, or any GLB you are still editing.

  npm run oven -- <master|all> [meters ...]
  npm run oven -- <file.glb> <meters ...>
  Masters: ${[...masters.keys()].join(', ')}

  npm run oven -- stadium-three 200
  npm run viewer -- --a1 out/stadium-three/master.glb --a2 out/stadium-three/200m.glb

  npm run library -- build stadium-three
  npm run oven -- library/us-bank-stadium/three/output/master.glb 200
  npm run viewer -- --a1 out/stadium-three/200m.glb --a2 out/trial/200m.glb

A master name always uses the reviewed snapshot, never your latest rebuild.
Snapshots write to out/<master>/. Files write to out/trial/, replacing the last
trial at that distance. Each positive distance selects one quality for the whole
model and writes <meters>m.glb and <meters>m.glb.json.
See npm run oven -- validate --help to check an existing GLB.`)
  process.exit(0)
}
const distances = args.map(Number)
const isFile = /\.glb$/i.test(selection ?? '')
const known = selection === 'all' || masters.has(selection) || (isFile && distances.length)
if (!known || distances.some(d => !Number.isFinite(d) || d <= 0)) {
  console.error('Usage: npm run oven -- <all|' + [...masters.keys()].join('|') + '> [meters ...]')
  console.error('       npm run oven -- <file.glb> <meters ...>. See npm run oven -- --help')
  process.exit(1)
}

async function restore(name, { hash, path }) {
  const data = gunzipSync(await readFile('library/' + path + '.gz'))
  if (createHash('sha256').update(data).digest('hex') !== hash) throw Error('Checksum mismatch for ' + name)
  const dir = 'out/' + name
  await mkdir(dir, { recursive: true })
  await writeFile(dir + '/master.glb', data)
  console.log('Verified', dir + '/master.glb')
}

async function compileAll(input, dir) {
  await mkdir(dir, { recursive: true })
  for (const meters of distances) {
    const output = dir + '/' + meters + 'm.glb'
    const result = await compile(input, meters, output)
    await validate(output)
    await writeFile(output + '.json', JSON.stringify(result, null, 2) + '\n')
    console.log(output, result.triangles, 'triangles,', result.bytes, 'bytes')
  }
}

if (isFile) await compileAll(selection, 'out/trial')
else {
  for (const [name, master] of masters) {
    if (selection !== 'all' && selection !== name) continue
    await restore(name, master)
    await compileAll('out/' + name + '/master.glb', 'out/' + name)
  }
}
