import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { photoFiles, weaveFiles } from './library/photos.js'
import { compile, tileStore } from './compile/compile.mjs'

const viewer = new URL('../viewer/', import.meta.url)
const images = {
  leaves: new URL('./assets/sprays-small.webp', import.meta.url),
  sprays: new URL('./assets/sprays.webp', import.meta.url),
  bark: new URL('./assets/bark.webp', import.meta.url),
  clouds: new URL('./assets/sky.jpg', import.meta.url),
  sky: new URL('./assets/sky.avif', import.meta.url),
  streetlight: new URL('./assets/flight/lamps.avif', import.meta.url),
  meridian: new URL('./assets/flight/meridian.avif', import.meta.url),
}
for (const [kind, files] of Object.entries({ photo: photoFiles, weave: weaveFiles })) for (const [name, file] of Object.entries(files)) images[`${kind} ${name}`] = new URL('./assets/' + file, import.meta.url)
const types = { js: 'text/javascript', webp: 'image/webp', avif: 'image/avif', jpg: 'image/jpeg' }

function bundle(entry, define = {}, format = 'iife') {
  return build({
    absWorkingDir: fileURLToPath(viewer), entryPoints: [entry], bundle: true, minify: true, write: false, outdir: 'out',
    format, splitting: format === 'esm', entryNames: '[hash]-viewer', chunkNames: '[hash]-part', target: 'es2022', define, loader: { '.glsl': 'text', '.bin': 'binary' },
  }).then(result => result.outputFiles.map(({ path, contents }) => ({ name: basename(path), body: contents })))
}

export async function buildSite({ journal = false, authoring = false, city } = {}) {
  const files = new Map()
  function publish(name, body) {
    const hashed = createHash('sha256').update(body).digest('hex').slice(0, 12) + '-' + name
    files.set(hashed, { body: Buffer.from(body), type: types[name.split('.').at(-1)] })
    return './' + hashed
  }
  const [tiles, template, css, license, unpacker, ...pictures] = await Promise.all([
    city ?? compile({ quiet: true }),
    readFile(new URL('index.html', viewer), 'utf8'),
    readFile(new URL('viewer.css', viewer), 'utf8'),
    readFile(new URL('../LICENSE', import.meta.resolve('three')), 'utf8'),
    bundle('../scene/engine/unpack.worker.js'),
    ...Object.values(images).map(url => readFile(url)),
  ])
  const urls = Object.fromEntries(Object.entries(images).map(([name, url], i) => [name, publish(basename(url.pathname), pictures[i])]))
  const catalog = JSON.parse(await readFile(join(tiles, 'city.json'), 'utf8'))
  const parts = await bundle('main.js', { JOURNAL_CAPTURE: JSON.stringify(journal), AUTHORING: JSON.stringify(authoring), CITY: JSON.stringify({ base: './city/', images: urls, worker: publish('unpack.js', unpacker[0].body), catalog }) }, 'esm')
  for (const { name, body } of parts) files.set(name, { body: Buffer.from(body), type: types.js })
  const main = './' + parts.find(p => p.name.endsWith('-viewer.js')).name
  const html = template.replace('THREE_LICENSE', () => license.trimEnd()).replace('/* CSS */', () => css).replace('VIEWER_SCRIPT', main)
  return { html, files, tiles }
}

export async function exportSite(folder, options) {
  const { html, files, tiles } = await buildSite(options)
  await rm(join(folder, 'city'), { recursive: true, force: true })
  await mkdir(join(folder, 'city'), { recursive: true })
  const ours = /^([0-9a-f]{12}|[0-9A-Z]{8})-/
  for (const name of await readdir(folder)) if (ours.test(name)) await rm(join(folder, name))
  for (const [name, { body }] of files) await writeFile(join(folder, name), body)
  for (const name of JSON.parse(await readFile(join(tiles, 'files.json'), 'utf8'))) await copyFile(join(tileStore, name), join(folder, 'city', name))
  await writeFile(join(folder, '_headers'), '/city/*\n  Cache-Control: public, max-age=31536000, immutable\n')
  await writeFile(join(folder, 'index.html'), html)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await exportSite(fileURLToPath(new URL('../dist/viewer/', import.meta.url)))
}
