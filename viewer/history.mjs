import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const root = fileURLToPath(new URL('../', import.meta.url))
const run = promisify(execFile)
const git = async (...args) => (await run('git', args, { cwd: root, maxBuffer: 32 * 1024 * 1024 })).stdout
export const branch = 'river/astra-evening'
export const baseline = 'd215a50'
const flight = await readFile(new URL('./flight.js', import.meta.url), 'utf8')
const adapter = await readFile(new URL('./camera.js', import.meta.url), 'utf8')
// A docs-only tip can be newer than the last visible commit.
const historyTips = new WeakMap()
export const isDocsCommit = subject => /^docs(?:\([^)]*\))?!?:/i.test(subject)

// Freeze the tip for the whole read. The agent can keep committing during preparation.
export async function history(previous) {
  const tip = (await git('rev-parse', '--verify', 'refs/heads/' + branch)).trim()
  if (historyTips.get(previous) === tip) return previous
  await git('merge-base', '--is-ancestor', baseline, tip)
  const log = await git('log', '--reverse', '--topo-order', '-z', '--format=%H%x00%an%x00%cI%x00%s%x00%b',
    baseline + '^..' + tip)
  const fields = log.split('\0')
  const commits = []
  for (let i = 0; i < fields.length - 1; i += 5) {
    const [sha, author, time, subject, body] = fields.slice(i, i + 5)
    if (isDocsCommit(subject)) continue
    commits.push({ sha, author, time, subject, body: body.trim() })
  }
  historyTips.set(commits, tip)
  return commits
}

// Only the server's locally resolved history supplies revisions. Omit the agent's
// expanding journal so a documentation change can reuse an existing scene.
const snapshots = new Map()
async function snapshot(sha) {
  if (snapshots.has(sha)) return snapshots.get(sha)
  const tree = sha + ':concepts/river'
  const entries = (await git('ls-tree', '-r', '-z', tree)).split('\0').filter(Boolean)
  const files = []
  // The public scene URL must change when the injected controls change.
  const hash = createHash('sha256').update(version)
  for (const entry of entries) {
    const path = entry.slice(entry.indexOf('\t') + 1)
    if (/^((journal|checks|comparison)\/|\.gitignore$)|\.(md|py)$/i.test(path)) continue
    if (!entry.startsWith('100') || path.startsWith('-')) throw Error('Unsupported scene file ' + path)
    hash.update(entry).update('\0')
    files.push(path)
  }
  if (!files.includes('main.js')) throw Error('This commit has no river scene.')
  const key = hash.digest('hex')
  const result = { tree, files, key, html: join(cache, key + '.html') }
  snapshots.set(sha, result)
  return result
}

// The first two scenes predate reframing. Backport the revised presets
// and responsive projection from the revision that extracted views.js.
const cameraRevision = 'ef1d5d8c522fc379c4b468ae6f058bf2498bd24e:concepts/river/'
const viewsSource = await git('show', cameraRevision + 'views.js')
const frameSource = await git('show', cameraRevision + 'main.js')
const revisedPresets = viewsSource.split('export const evening = ')[1].split('\n]')[0] + '\n]'
const revisedFrame = frameSource.slice(frameSource.indexOf('function frame()'), frameSource.indexOf('function resize()'))
  .replace('const classic = presets === original', 'const classic = false')

const version = createHash('sha256').update(flight).update(adapter).update(revisedPresets).update(revisedFrame).update('scene-v5').digest('hex').slice(0, 12)
const cache = join(root, '.overnight-viewer', version)

// Early revisions handle dragging inline. Later ones share gestures.js.
function flightLook(source) {
  return source
    .replace(/(?:T\.MathUtils\.)?clamp\((.+), -0\.68, 0\.68\)/, '$1')
    .replace(', -0.62, 0.62)', ', -1.6, 1.5)')
    // Keep fine control when zoomed in and allow a broad turn at normal FOV.
    .replace(/const speed = (?:T\.MathUtils\.)?degToRad\(camera\.fov\) .*/,
      'const speed = Math.min(2.4, camera.fov / 14) / canvas.clientHeight')
}

export function instrument(source) {
  source = flightLook(source)
  if (source.includes('const presets = [')) {
    source = source.replace(/const presets = \[[\s\S]*?\n\]/, 'const presets = ' + revisedPresets)
      .replace(/function frame\(\) \{[\s\S]*?(?=function resize\(\))/, revisedFrame)
  }
  // Insert inside start() before minification, preserving each revision's own
  // rendering, controls, camera presets and lighting adjustments.
  // Newer scenes draw again on context restoration. Install the adapter
  // once at startup so recovery preserves the current camera.
  const startup = source.includes('function resume() {') ? 'function resume() {' : 'draw(last)'
  const hooks = [
    ['function frame() {', 'let poseCorrection = null\n  function frame() {'],
    ['function select(i) {', 'function select(i) {\n    poseCorrection = null'],
    [/function move\(dt\) \{[\s\S]*?(?=\n  resize\(\))/, [
      'const flightVelocity = new T.Vector3()',
      'function move(dt) {',
      '  if (fly(camera, keys, dt, flightVelocity)) dirty = true',
      '}',
      'function translate(forward, right, scale) {',
      '  travel(camera, flightVelocity, forward * scale, right * scale)',
      '  dirty = true',
      '}',
    ].join('\n')],
    ['camera.updateProjectionMatrix()', [
      'if (poseCorrection) {',
      '  camera.rotation.x += poseCorrection.x',
      '  camera.rotation.y += poseCorrection.y',
      '  camera.fov *= poseCorrection.scale',
      '}',
      'camera.rotation.x = T.MathUtils.clamp(camera.rotation.x, -1.52, 1.52)',
      'camera.updateProjectionMatrix()',
    ].join('\n')],
    [startup, adapter + '\n  ' + startup],
  ]
  for (const [hook, replacement] of hooks) {
    if (source.split(hook).length !== 2) throw Error('Camera adapter needs an update for ' + hook)
    source = source.replace(hook, () => replacement)
  }
  return "import { fly, travel } from './viewer-flight.js'\n" + source
}

async function compile({ tree, files, html }) {
  await mkdir(cache, { recursive: true })
  const dir = await mkdtemp(join(cache, 'build-'))
  try {
    const { stdout } = await run('git', ['archive', '--format=tar', tree, '--', ...files],
      { cwd: root, encoding: 'buffer', maxBuffer: 128 * 1024 * 1024 })
    const unpack = run('tar', ['-xf', '-', '-C', dir])
    unpack.child.stdin.end(stdout)
    await unpack
    await writeFile(join(dir, 'viewer-flight.js'), flight)
    const gestures = join(dir, 'gestures.js')
    if (existsSync(gestures)) await writeFile(gestures, flightLook(await readFile(gestures, 'utf8')))
    const main = join(dir, 'main.js')
    await writeFile(main, instrument(await readFile(main, 'utf8')))
    await run(process.execPath, ['build.mjs'], { cwd: dir, timeout: 60_000 })
    await rename(join(dir, 'index.html'), html)
    return html
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

const builds = new Map()
export async function buildScene(sha) {
  const info = await snapshot(sha)
  if (existsSync(info.html)) return info.html
  if (!builds.has(info.key)) {
    builds.set(info.key, compile(info).finally(() => builds.delete(info.key)))
  }
  return builds.get(info.key)
}
