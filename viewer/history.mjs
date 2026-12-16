import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { revision as tip } from './snapshot.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const run = promisify(execFile)
const git = async (...args) => (await run('git', args, { cwd: root, maxBuffer: 32 * 1024 * 1024 })).stdout
export const branch = 'river/astra-evening'
export const baseline = 'd215a50'
const flight = await readFile(new URL('./flight.js', import.meta.url), 'utf8')
const motion = await readFile(new URL('./motion.js', import.meta.url), 'utf8')
const gestures = await readFile(new URL('./gestures.js', import.meta.url), 'utf8')
const adapter = await readFile(new URL('./camera.js', import.meta.url), 'utf8')
let cachedHistory
export const isDocsCommit = subject => /^docs(?:\([^)]*\))?!?:/i.test(subject)

export async function history() {
  if (cachedHistory) return cachedHistory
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
  cachedHistory = commits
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

const version = createHash('sha256').update(flight).update(motion).update(adapter).update(gestures)
  .update(revisedPresets).update(revisedFrame).update('scene-v8').digest('hex').slice(0, 12)
const cache = join(root, '.overnight-viewer', version)

// Before the scene acquired gestures.js, the canvas tracked a single drag.
// Route those builds through the same controller and camera state as After.
function backportGestures(source) {
  if (!source.includes('canvas.onpointerdown')) return source
  return "import { gestures } from './gestures.js'\n" + source
    .replace(/    yaw = 0,\n    pitch = 0,\n    zoom = 1,\n    drag = null,\n/, '')
    .replace(/  canvas.onpointerdown =[\s\S]*?(?=  addEventListener\('resize')/, '')
    .replace('const keys = new Set()', `const aim = gestures(canvas, camera, frame,
      (forward, right) => translate(forward, right, index === 0 ? 7 : 23),
      () => { hud.hidden = false })
    const keys = new Set()`)
    .replace('camera.fov = Math.min(96, fov * zoom)', `aim.zoom = T.MathUtils.clamp(aim.zoom, 10 / fov, 96 / fov)
    camera.fov = fov * aim.zoom`)
    .replace('p.pitch + pitch, -p.bearing - yaw', 'p.pitch + aim.pitch, -p.bearing - aim.yaw')
    .replace('zoom = 1\n    pitch = yaw = 0', 'aim.reset()')
    .replace('function resize() {', 'function resize() {\n    aim.cancel()')
    .replace('function draw(now) {', 'function draw(now) {\n    aim.update()')
}

export function instrument(source) {
  // Only speculative mobile frames receive a scheduler. The visible scene
  // and desktop take the original synchronous path through each checkpoint.
  source = source
    .replace('async function start() {', `async function start() {
      const wait = window.frameElement?.waitForQuiet
      if (wait) await wait()`)
    .replace(/^  (const (?:structure|sign|land|sky|views) = )/gm, '  if (wait) await wait()\n  $1')
    .replace('const structure = bridge(scene, m)', 'const structure = await bridge(scene, m)')
  if (source.includes('const presets = [')) {
    source = source.replace(/const presets = \[[\s\S]*?\n\]/, 'const presets = ' + revisedPresets)
      .replace(/function frame\(\) \{[\s\S]*?(?=function resize\(\))/, revisedFrame)
  }
  source = backportGestures(source)
  // Insert inside start() before minification, preserving each revision's own
  // rendering, controls, camera presets and lighting adjustments.
  // Newer scenes draw again on context restoration. Install the adapter
  // once at startup so recovery preserves the current camera.
  const startup = source.includes('function resume() {') ? 'function resume() {' : 'draw(last)'
  const hooks = [
    ["import { gestures } from './gestures.js'", "import { gestures, minFov } from './gestures.js'"],
    // Clamp the actual lens range after matching a different revision's framing.
    ['aim.zoom = T.MathUtils.clamp(aim.zoom, 10 / fov, 96 / fov)\n    camera.fov = fov * aim.zoom',
      `const baseFov = fov * (poseCorrection?.scale ?? 1)
      aim.zoom = T.MathUtils.clamp(aim.zoom, minFov / baseFov, 96 / baseFov)
      camera.fov = baseFov * aim.zoom`],
    ['function resize() {', 'function resize() {\n    motion.reset()'],
    ['function frame() {', 'const motion = cameraMotion(scene, camera, canvas)\n  let poseCorrection = null\n  function frame() {'],
    ['function select(i) {', 'function select(i) {\n    motion.reset()\n    poseCorrection = null'],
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
      '}',
      'camera.rotation.x = T.MathUtils.clamp(camera.rotation.x, -1.52, 1.52)',
      'camera.updateProjectionMatrix()',
    ].join('\n')],
    ['if (still.matches && !dirty) return', 'if (!motion.update(now, night, dirty || !still.matches)) return'],
    [startup, adapter + `
      if (wait) {
        await wait()
        await renderer.compileAsync(scene, camera)
        await wait()
      }
      ` + startup],
  ]
  for (const [hook, replacement] of hooks) {
    if (source.split(hook).length !== 2) throw Error('Camera adapter needs an update for ' + hook)
    source = source.replace(hook, () => replacement)
  }
  return "import { cameraMotion } from './viewer-motion.js'\nimport { fly, travel } from './viewer-flight.js'\n" + source
}

// Adapt the source before bundling, leaving historical commits untouched.
// The original Water callback moved from atmosphere to water, then a
// separate reflection module gained its own projection and depth cache.
function mobileScene(source) {
  // The final bridge and riverbanks contain several independent builds.
  // Keep their order (seeded randomness) but service input between batches.
  if (source.includes('export function bridge(scene, m)') && source.includes('const switchLamps = bulbs.finish()')) {
    source = source.replace('export function bridge(', 'export async function bridge(')
      .replace(/^  (walkway\(|girders\(|const rock = supports\(|approach\(|const lightCaps = towers\(|suspension\()/gm,
        '  if (window.frameElement?.waitForQuiet) await window.frameElement.waitForQuiet()\n  $1')
  }
  if (source.includes('export async function landscape(scene, m)')) {
    source = source.replace(/^  (const lanterns = crossings|const inland = eastApproach|const \[animate\] = await)/gm,
      '  if (window.frameElement?.waitForQuiet) await window.frameElement.waitForQuiet()\n  $1')
  }
  if (source.includes('if (key === last && time.value - stamp')) {
    source = source.replace('if (key === last && time.value - stamp',
      'if (c.userData.reuseReflection) return\n    if (!c.userData.refreshReflection && key === last && time.value - stamp')
  }
  source = source
    .replace('if (c === mirror) return', 'if (c === mirror || c.userData.reuseReflection) return')
    .replace('view.equals(c.matrixWorld) &&', '!c.userData.refreshReflection && view.equals(c.matrixWorld) &&')
    .replace('const distant = scrollwork(2)', 'const distant = scrollwork(2)\n  detail.userData.moving = { geometry: distant }')
  if (source.includes('const detailed = new T.ShaderMaterial(')) {
    source = "import { movingLeaves } from './viewer-motion.js'\n" + source.replace(
      'const mesh = new T.InstancedMesh(shape, surface, items.length)',
      'if (surface === detailed) shape.userData.moving = movingLeaves(spray(), material, items)\n    $&')
  }
  return source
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
    await writeFile(join(dir, 'viewer-motion.js'), motion)
    for (const file of ['bridge.js', 'landscape.js', 'atmosphere.js', 'water.js', 'reflection.js', 'walkway.js', 'leaves.js']) {
      if (!files.includes(file)) continue
      const path = join(dir, file)
      const source = await readFile(path, 'utf8')
      const adapted = mobileScene(source)
      if (source !== adapted) await writeFile(path, adapted)
    }
    await writeFile(join(dir, 'gestures.js'), gestures)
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
