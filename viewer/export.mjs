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
const textures = new Set()
const scenes = new Set()

async function exportScene(htmlFile, asset) {
  const dir = join(output, 'scenes', asset)
  await mkdir(dir, { recursive: true })
  const source = await readFile(htmlFile, 'utf8')
  const files = []
  // The standalone pages inline several megabytes of identical textures.
  // Give them shared, immutable URLs so revisiting a scene only loads its code.
  const html = source.replace(/data:image\/(jpeg|webp|png|avif);base64,([A-Za-z0-9+/=]+)/g, (_, type, data) => {
    const bytes = Buffer.from(data, 'base64')
    const name = createHash('sha256').update(bytes).digest('hex').slice(0, 24) + '.' + type
    if (!textures.has(name)) {
      textures.add(name)
      files.push(writeFile(join(output, 'textures', name), bytes))
    }
    return '../../textures/' + name
  })
  await Promise.all(files)
  await writeFile(join(dir, 'index.html'), html.replace('<title>', '<meta name="robots" content="noindex"><title>'))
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
  await writeFile(join(output, 'history.json'), JSON.stringify({ branch, commits: entries, decisions }))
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
