import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

// The finished river scene. The astra-overnighter tag preserves this commit.
const revision = '5bc9c073dcd49e8a5df677b2382a4e7b9350cc07'
const root = fileURLToPath(new URL('../', import.meta.url))
const cache = join(root, '.overnight-viewer')
const run = promisify(execFile)
const read = name => readFile(new URL(name, import.meta.url), 'utf8')

// Viewer modules copied beside the scene's own source before bundling.
const modules = {
  'viewer-flight.js': await read('./flight.js'),
  'viewer-motion.js': await read('./motion.js'),
  'viewer-controls.js': await read('./controls.js'),
  'gestures.js': await read('./gestures.js'),
}
const adapter = await read('./camera.js')
// Rebuild whenever the scene, an injected module or this file changes.
const key = createHash('sha256')
  .update(JSON.stringify([revision, modules, adapter, await read('./scene.mjs')])).digest('hex')

// Each edit must match exactly once, so a stale one fails the build loudly.
function edit(source, edits) {
  for (const [from, to] of edits) {
    if (source.split(from).length !== 2) throw Error('Scene adapter needs an update for ' + from)
    source = source.replace(from, () => to)
  }
  return source
}

// Replace the scene's movement and shortcuts with the viewer's controls.
export function instrument(source) {
  return `import { cameraMotion } from './viewer-motion.js'
import { fly, travel } from './viewer-flight.js'
import { controls } from './viewer-controls.js'
` + edit(source, [
    ["import { gestures } from './gestures.js'", "import { gestures, minFov } from './gestures.js'"],
    ['aim.zoom = T.MathUtils.clamp(aim.zoom, 10 / fov, 96 / fov)',
      'aim.zoom = T.MathUtils.clamp(aim.zoom, minFov / fov, 96 / fov)'],
    ['function resize() {', 'function resize() {\n    motion.reset()'],
    ['function frame() {', 'const motion = cameraMotion(scene, camera, canvas)\n  function frame() {'],
    // Keep tracking held keys but drop the camera, lighting and HUD shortcuts.
    [/    if \(e\.repeat\) return\n[\s\S]*?(?=  \}\)\n  addEventListener\('keyup')/, ''],
    [/function move\(dt\) \{[\s\S]*?(?=\n  resize\(\))/, `const flightVelocity = new T.Vector3()
  function move(dt) {
    if (fly(camera, keys, dt, flightVelocity)) dirty = true
  }
  function translate(forward, right, scale) {
    travel(camera, flightVelocity, forward * scale, right * scale)
    dirty = true
  }`],
    ['camera.updateProjectionMatrix()',
      'camera.rotation.x = T.MathUtils.clamp(camera.rotation.x, -1.52, 1.52)\n    camera.updateProjectionMatrix()'],
    ['if (still.matches && !dirty) return', 'if (!motion.update(now, night, dirty || !still.matches)) return'],
    // Run once at startup. resume() also handles context recovery, which
    // must keep the current camera.
    ['function resume() {', adapter + '\n  function resume() {'],
  ])
}

// Skip reflection passes and simplify the railing while a phone camera moves.
const performanceEdits = {
  'reflection.js': [
    ['if (c === mirror) return', 'if (c === mirror || c.userData.reuseReflection) return'],
    ['view.equals(c.matrixWorld) &&', '!c.userData.refreshReflection && view.equals(c.matrixWorld) &&'],
  ],
  'walkway.js': [
    ['const distant = scrollwork(2)', 'const distant = scrollwork(2)\n  detail.userData.moving = { geometry: distant }'],
  ],
}

async function compile(html) {
  await mkdir(cache, { recursive: true })
  const dir = await mkdtemp(join(cache, 'build-'))
  try {
    const { stdout } = await run('git', ['archive', '--format=tar', revision + ':concepts/river', '--',
      '.', ':!journal', ':!checks', ':!comparison'],
      { cwd: root, encoding: 'buffer', maxBuffer: 128 * 1024 * 1024 })
    const unpack = run('tar', ['-xf', '-', '-C', dir])
    unpack.child.stdin.end(stdout)
    await unpack
    for (const [name, edits] of Object.entries(performanceEdits)) {
      const path = join(dir, name)
      await writeFile(path, edit(await readFile(path, 'utf8'), edits))
    }
    const main = join(dir, 'main.js')
    await writeFile(main, instrument(await readFile(main, 'utf8')))
    for (const [name, source] of Object.entries(modules)) await writeFile(join(dir, name), source)
    await run(process.execPath, ['build.mjs'], { cwd: dir, timeout: 60_000 })
    await rename(join(dir, 'index.html'), html)
    return html
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

let building
export async function buildScene() {
  const html = join(cache, key + '.html')
  if (existsSync(html)) return html
  building ??= compile(html).finally(() => { building = null })
  return building
}
