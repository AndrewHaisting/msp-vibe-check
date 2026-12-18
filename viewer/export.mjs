import sharp from 'sharp'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildScene } from './scene.mjs'

// Publish only the files the browser needs. Keep Git data and the working
// cache outside Vibe Check's public tree.
const root = fileURLToPath(new URL('../dist/', import.meta.url))
const target = join(root, 'public', 'astra-overnighter')
await mkdir(join(root, 'public'), { recursive: true })
const output = await mkdtemp(join(root, 'render-'))
const textures = new Map()
const digest = bytes => createHash('sha256').update(bytes).digest('hex').slice(0, 24)

// Keep panoramas wider than the repeating surface maps and leave
// already-small sprites alone.
async function texture(bytes, type) {
  const name = digest(bytes) + '.' + type
  if (textures.has(name)) return textures.get(name)
  const original = '../textures/' + name
  await writeFile(join(output, 'textures', name), bytes)
  let expression = JSON.stringify(original)
  let mobileURL = original
  if (bytes.length > 100_000) {
    const image = sharp(bytes)
    const { width, height } = await image.metadata()
    const size = width >= 2 * height ? 2048 : 512
    const small = await image.resize({ width: size, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()
    if (small.length < bytes.length) {
      const mobile = digest(small) + '.webp'
      await writeFile(join(output, 'textures', mobile), small)
      mobileURL = '../textures/' + mobile
      expression = `(matchMedia('(max-width: 900px)').matches?"../textures/${mobile}":${expression})`
    }
  }
  const result = { expression, mobileURL }
  textures.set(name, result)
  return result
}

async function exportScene(htmlFile) {
  const dir = join(output, 'scene')
  await mkdir(dir)
  const source = await readFile(htmlFile, 'utf8')
  // esbuild emits each imported texture as a quoted JS string.
  const pattern = /"data:image\/(jpeg|webp|png|avif);base64,([A-Za-z0-9+/=]+)"/g
  const urls = []
  const mobileImages = new Set()
  for (const [, type, data] of source.matchAll(pattern)) {
    const { expression, mobileURL } = await texture(Buffer.from(data, 'base64'), type)
    urls.push(expression)
    // The original JPEG sky is a fallback for devices without the main map.
    if (mobileURL.endsWith('.webp')) mobileImages.add(mobileURL)
  }
  const html = source.replace(pattern, () => urls.shift())
  if (/data:image\/(jpeg|webp|png|avif);base64,/.test(html)) throw Error('Unexpected inline texture')
  // Start mobile texture requests as the iframe streams, before WebGL setup.
  const hints = [...mobileImages].map(url =>
    `<link rel="preload" as="image" crossorigin media="(max-width: 900px)" href="${url}">`).join('')
  await writeFile(join(dir, 'index.html'), html.replace('<title>', hints + '<meta name="robots" content="noindex"><title>'))
}

try {
  for (const name of ['index.html', 'viewer.js', 'viewer.css', 'theme.css']) {
    await copyFile(new URL('./web/' + name, import.meta.url), join(output, name))
  }
  await mkdir(join(output, 'textures'))
  // A failed build throws here and leaves the previous export in place.
  await exportScene(await buildScene())
  const old = output + '-old'
  if (existsSync(target)) await rename(target, old)
  try {
    await rename(output, target)
  } catch (error) {
    if (existsSync(old)) await rename(old, target)
    throw error
  }
  await rm(old, { force: true, recursive: true })
  console.log('Exported the scene with', textures.size, 'textures')
  console.log(target)
} finally {
  await rm(output, { force: true, recursive: true })
}
