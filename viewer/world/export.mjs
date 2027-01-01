import { execFileSync } from 'node:child_process'
import { copyFile, readFile, rm, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { bundle } from './serve.mjs'

const args = process.argv.slice(2)
if (args.includes('--help') || args.includes('-h')) {
  console.log(`Build the whole world and viewer for Cloudflare in out/site/.
  npm run viewer:export
  npx wrangler dev

For local development see npm run viewer -- world --help.`)
  process.exit(0)
}
if (args.length) throw Error('Usage: npm run viewer:export')

execFileSync(process.execPath, ['oven/cli.mjs', 'world'], { stdio: 'inherit' })
const site = 'out/site'
await rm(site, { recursive: true, force: true })
await build({ ...bundle(site), minify: true })
await copyFile('out/world/tileset.json', site + '/tileset.json')
const { root } = JSON.parse(await readFile(site + '/tileset.json', 'utf8'))
async function pack(tile) {
  for (const child of tile.children ?? []) await pack(child)
  if (!tile.content) return
  const { uri } = tile.content
  const bytes = gzipSync(await readFile('out/world/' + uri))
  if (bytes.length > 25 * 1024 ** 2) throw Error(uri + ' exceeds the Cloudflare 25 MiB static asset limit')
  await writeFile(site + '/' + uri + '.gz', bytes)
  console.log(uri, bytes.length, 'bytes gzipped')
}
await pack(root)
