import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { serve } from '../viewer/server.mjs'
import { streetHeight } from '../scene/tyler/ground.js'
import { toBlock } from '../scene/tyler/frame.js'

const folder = process.argv[2]
if (!folder) throw Error('Supply a new results directory')
await mkdir(folder)
const ground = streetHeight(...toBlock(-661.66, -1998.2))
const profiles = {
  compact: { viewport: { width: 448, height: 891 }, deviceScaleFactor: 2.25, hasTouch: true, isMobile: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
}

async function journey(ground) {
  const { renderer, world, view } = window.riverBench
  renderer.setAnimationLoop(null)
  const { camera } = view, info = renderer.info
  info.autoReset = false
  const tick = () => new Promise(requestAnimationFrame)
  const results = [], images = {}
  const street = [-661.66, ground + 1.65, -1998.2, -.5388, .06]
  const away = [13.2, 1.85, 141, .09, .05]
  let time = 0
  const quantile = (samples, fraction) => samples.slice().sort((a, b) => a - b)[Math.ceil(fraction * samples.length) - 1]
  async function segment(name, from, to, count, night = false, arrive = false, capture = false) {
    const frames = []
    let now = await tick(), start = now, ready, pending
    for (let i = 0; i < count || (arrive && (!ready || now - start < ready + 300)); i++) {
      if (now - start > 15000) throw Error('Timeout at ' + name)
      const t = Math.min(1, i / Math.max(1, count - 1))
      const [x, y, z, yaw, pitch] = from.map((n, j) => n + (to[j] - n) * t)
      camera.position.set(x, y, z)
      view.look(yaw, pitch, 56)
      info.reset()
      const then = performance.now()
      world.update(time++ / 60, night)
      pending = world.render(camera)
      const submit = performance.now() - then
      const next = await tick()
      if (renderer.getContext().isContextLost() || !info.render.calls) throw Error('Invalid frame')
      if (!pending && world.districts.mounted.tyler) ready ??= next - start
      frames.push({ ms: next - now, submit, calls: info.render.calls, triangles: info.render.triangles })
      now = next
    }
    if (/^(leave|return)/.test(name)) window.gc()
    const ms = frames.map(f => f.ms)
    results.push({ name, ready, count: frames.length, p99: quantile(ms, .99), max: Math.max(...ms),
      stalls: ms.filter(n => n > 25).length, submit99: quantile(frames.map(f => f.submit), .99),
      peakCalls: Math.max(...frames.map(f => f.calls)), peakTriangles: Math.max(...frames.map(f => f.triangles)),
      ...info.memory, programs: info.programs.length, heap: performance.memory?.usedJSHeapSize,
      mounted: world.districts.mounted, residency: world.districts.stats })
    if (capture) {
      world.update(0, night)
      world.render(camera)
      images[name] = renderer.domElement.toDataURL('image/webp', .9).split(',')[1]
    }
  }
  await segment('river', away, away, 45, false, false, true)
  await segment('first', street, street, 60, false, true)
  for (const night of [false, true]) {
    let previous = street
    for (const [height, pitch] of [[1.65, .06], [40, -.82], [150, -1.22], [400, -1.36]]) {
      const pose = [street[0], ground + height, street[2], street[3], pitch]
      await segment((night ? 'night' : 'day') + height, previous, pose, 90, night, false, true)
      previous = pose
    }
    const turn = [...previous]
    turn[3] += Math.PI
    await segment('turn-' + night, previous, turn, 36, night)
    await segment('descent-' + night, turn, street, 180, night, true)
  }
  for (let i = 1; i <= 3; i++) {
    await segment('leave' + i, away, away, 60)
    await segment('return' + i, street, street, 60, false, true)
  }
  return { results, images }
}

const server = await serve({ journal: true, preview: true })
try {
  for (const [name, profile] of Object.entries(profiles)) {
    const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--disable-gpu-shader-disk-cache', '--enable-precise-memory-info', '--js-flags=--expose-gc'] })
    try {
      const page = await browser.newPage(profile)
      const errors = []
      page.on('pageerror', e => errors.push(e.message))
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
      const nonce = Math.floor(Math.random() * 10000000) + 1
      await page.addInitScript(value => {
        const gl = WebGL2RenderingContext.prototype
        const source = gl.shaderSource
        window.districtShaders = 0
        gl.shaderSource = function(shader, code) {
          if (code.includes('vTrait') && code.includes('gl_FragColor')) {
            window.districtShaders++
            code = code.replace(/void main\s*\(\s*\)\s*\{/, match => match + 'if(gl_FragCoord.x < -' + value + '.) discard;')
          }
          source.call(this, shader, code)
        }
      }, nonce)
      await page.goto(server.url)
      await page.waitForFunction(() => window.riverBench)
      const session = await page.context().newCDPSession(page)
      await session.send('Network.enable')
      await session.send('Network.emulateNetworkConditions', {
        offline: false, latency: 100, downloadThroughput: 625000, uploadThroughput: 625000,
      })
      const { results, images } = await page.evaluate(journey, ground)
      if (errors.length) throw Error(errors.join('\n'))
      for (const [label, data] of Object.entries(images))
        await writeFile(folder + '/' + name + '-' + label + '.webp', Buffer.from(data, 'base64'))
      const shaders = await page.evaluate(() => window.districtShaders)
      if (!shaders) throw Error('No district shader observed')
      const report = { shaders, nonce, chrome: browser.version(), profile, ground, results }
      await writeFile(folder + '/' + name + '.json', JSON.stringify(report, null, 2) + '\n')
      console.table(results.map(({ name, ready, max, stalls, peakTriangles, geometries }) => ({ name, ready, max, stalls, peakTriangles, geometries })))
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}
