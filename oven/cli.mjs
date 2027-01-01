import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { masters } from '../library/masters.mjs'
import { compile } from './asset-compiler/compiler/compile.mjs'
import { runValidate, validate } from './validate.mjs'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const [selection, ...args] = process.argv.slice(2)
if (selection === 'world') {
  if (args.some(arg => arg === '--help' || arg === '-h')) {
    console.log(`Compile and place the reviewed Three.js landmarks in out/world/.

  npm run oven -- world
  npm run viewer -- world

Set lodDistances in oven/world.json to increasing quality distances in meters.
Add --tiles to both commands to try stadium subdivision in out/world-tiled/.`)
    process.exit(0)
  }
  const tiles = args.length === 1 && args[0] === '--tiles'
  if (args.length && !tiles) {
    console.error('Usage: npm run oven -- world [--tiles]')
    process.exit(1)
  }
  const { lodDistances } = JSON.parse(await readFile('oven/world.json', 'utf8'))
  if (!Array.isArray(lodDistances) || !lodDistances.length ||
      lodDistances.some((d, i) => !Number.isFinite(d) || d <= 0 || d <= lodDistances[i - 1])) {
    throw Error('oven/world.json needs strictly increasing positive lodDistances in meters')
  }
  const dir = tiles ? 'out/world-tiled' : 'out/world'
  await mkdir(dir, { recursive: true })
  const places = [
    { name: 'grain-belt-three', label: 'Grain Belt' },
    { name: 'stadium-three', label: 'U.S. Bank Stadium', tiled: tiles }
  ]
  for (const place of places) {
    const master = masters.get(place.name)
    place.folder = 'library/' + master.path.split('/')[0]
    await restore(place.name, master)
    if (!place.tiled) {
      const source = 'out/' + place.name
      place.levels = []
      for (const meters of tiles ? [10] : lodDistances) {
        const result = await compileLevel(source + '/master.glb', source, meters)
        const uri = place.name + '-' + meters + 'm.glb'
        await copyFile(result.output, dir + '/' + uri)
        place.levels.push({ uri, meters, pixel: result.pixel })
      }
    }
  }
  const { world } = await import('./spatial-compiler/world.mjs')
  await world(places, dir)
  process.exit(0)
}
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
See npm run oven -- world --help to build the two-landmark world.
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

async function compileLevel(input, dir, meters) {
  const output = dir + '/' + meters + 'm.glb'
  const result = await compile(input, meters, output)
  await validate(output)
  await writeFile(output + '.json', JSON.stringify(result, null, 2) + '\n')
  console.log(output, result.triangles, 'triangles,', result.bytes, 'bytes')
  return result
}

async function compileAll(input, dir, levels) {
  await mkdir(dir, { recursive: true })
  for (const meters of levels) await compileLevel(input, dir, meters)
}

if (isFile) await compileAll(selection, 'out/trial', distances)
else {
  for (const [name, master] of masters) {
    if (selection !== 'all' && selection !== name) continue
    await restore(name, master)
    await compileAll('out/' + name + '/master.glb', 'out/' + name, distances)
  }
}
