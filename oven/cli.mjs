import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { compile } from './asset-compiler/compiler/compile.mjs'
import { validate } from './validate.mjs'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const manifest = await readFile('library/SHA256SUMS', 'utf8')
const masters = new Map(manifest.trim().split('\n').map(line => {
  const [hash, path] = line.split(/\s+/)
  const [place, tool] = path.split('/')
  const alias = place === 'us-bank-stadium' ? 'stadium' : place
  return [alias + '-' + tool, { hash, path }]
}))
const [selection, ...args] = process.argv.slice(2)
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
