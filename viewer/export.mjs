import sharp from 'sharp'
import { exportReport, reportFiles } from './report.mjs'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { branch, buildScene, history } from './history.mjs'

// Publish only the files the browser needs. Keep Git data, private references,
// the raw journal, research and the working cache outside Vibe Check's public tree.
const root = fileURLToPath(new URL('../dist/', import.meta.url))
const target = join(root, 'public', 'astra-overnighter')
await mkdir(join(root, 'public'), { recursive: true })
const output = await mkdtemp(join(root, 'render-'))
const commits = await history()
const textures = new Map()
const digest = bytes => createHash('sha256').update(bytes).digest('hex').slice(0, 24)

// Every revision shares the same material URLs. Keep panoramas wider than
// the repeating surface maps and leave already-small sprites alone.
async function texture(bytes, type) {
  const name = digest(bytes) + '.' + type
  if (textures.has(name)) return textures.get(name)
  const original = '../../textures/' + name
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
      mobileURL = '../../textures/' + mobile
      expression = `(matchMedia('(max-width: 900px)').matches?"../../textures/${mobile}":${expression})`
    }
  }
  const result = { expression, mobileURL }
  textures.set(name, result)
  return result
}
const scenes = new Set()

async function exportScene(htmlFile, asset) {
  const dir = join(output, 'scenes', asset)
  await mkdir(dir, { recursive: true })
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

function publicMessage(body) {
  return body.split('\n').filter(line =>
    !/^(?:Co-authored-by|Signed-off-by|Model|Reasoning-Effort):/i.test(line)).join('\n').trim()
}

try {
  const decisions = await exportReport(output)
  for (const name of ['index.html', 'viewer.js', 'viewer.css', 'theme.css',
    ...Array.from(reportFiles.keys(), file => 'report/' + file)]) {
    await copyFile(new URL('./web/' + name, import.meta.url), join(output, name))
  }
  await mkdir(join(output, 'textures'))
  const entries = []
  for (const { sha, subject, time, body } of commits) {
    const entry = { sha, time, subject, body: publicMessage(body) }
    entries.push(entry)
    let html
    try {
      html = await buildScene(sha)
    } catch (error) {
      // Keep the position in the timeline. Never put local diagnostics or
      // paths in a public manifest. A broken build should not hide its neighbors.
      console.warn('Unavailable revision', sha.slice(0, 7), error.message)
      entry.unavailable = true
      continue
    }
    const asset = basename(html, '.html').slice(0, 24)
    if (!scenes.has(asset)) {
      await exportScene(html, asset)
      scenes.add(asset)
    }
    entry.asset = asset
  }
  if (!scenes.size) throw Error('No scenes could be built. Keeping the last export.')
  const snapshot = JSON.stringify({ branch, commits: entries, decisions })
  await writeFile(join(output, 'history.json'), snapshot)
  // Static exports never change during a visit. Avoid a blocking round trip
  // and escape commit text so it cannot close the JSON script element.
  const index = join(output, 'index.html')
  const page = await readFile(index, 'utf8')
  await writeFile(index, page.replace('</head>', () =>
    '<script type="application/json" id="snapshot">' + snapshot.replaceAll('<', '\\u003c') + '</script></head>'))
  const old = output + '-old'
  if (existsSync(target)) await rename(target, old)
  try {
    await rename(output, target)
  } catch (error) {
    if (existsSync(old)) await rename(old, target)
    throw error
  }
  await rm(old, { force: true, recursive: true })
  console.log(entries.length, 'commits,', scenes.size, 'scenes,', textures.size, 'shared textures')
  console.log(target)
} finally {
  await rm(output, { force: true, recursive: true })
}
