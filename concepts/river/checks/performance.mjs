import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { chromium } from 'playwright-core'

const [
  before,
  current = 'concepts/river/index.html',
  dir = 'concepts/river/checks/results/performance',
] = process.argv.slice(2)
const viewport = { width: 1920, height: 1080 }
const warmup = 2000
const duration = 4000
const cases = [
  ...(before && before !== '-' ? [['before', before]] : []),
  ['matched', current],
  ['reframed', current],
]
const views = ['close', 'river', 'underneath']
const lights = ['afternoon', 'night']
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-gpu',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
})

// Each path clears the default draw buffer once for the completed image.
// Shadow, reflection, HDR and bloom passes clear offscreen targets. A skipped
// animation callback (e.g. d215a50 at rest) never clears the default buffer.
function countDraws() {
  let main = true
  const gl = WebGL2RenderingContext.prototype
  const bind = gl.bindFramebuffer
  const clear = gl.clear
  window.draws = []
  gl.bindFramebuffer = function (target, framebuffer) {
    if (target !== this.READ_FRAMEBUFFER) main = framebuffer === null
    return bind.apply(this, arguments)
  }
  gl.clear = function (mask) {
    if (main && mask & this.COLOR_BUFFER_BIT) window.draws.push(performance.now())
    return clear.apply(this, arguments)
  }
  window.addEventListener('river-ready', () => {
    window.readyMs = performance.now()
  })
}
function stats(frames) {
  assert.ok(frames.length >= 2, 'No animation')
  const intervals = frames
    .slice(1)
    .map((v, i) => v - frames[i])
    .sort((a, b) => a - b)
  const round = (n) => +n.toFixed(2)
  const percentile = (p) => round(intervals[Math.ceil(p * intervals.length) - 1])
  const elapsed = frames.at(-1) - frames[0]
  let minOneSecond = Infinity
  for (let i = 0, j = 0; frames[i] + 1000 <= frames.at(-1); i++) {
    while (j < frames.length && frames[j] <= frames[i] + 1000) j++
    minOneSecond = Math.min(minOneSecond, j - i - 1)
  }
  return {
    frames: frames.length,
    spanMs: round(elapsed),
    fps: round((1000 * (frames.length - 1)) / elapsed),
    minOneSecond,
    p50: percentile(0.5),
    p95: percentile(0.95),
    p99: percentile(0.99),
    maxMs: percentile(1),
    above33ms: intervals.filter((n) => n > 1000 / 30).length,
  }
}
async function measure(label, file) {
  const src = await readFile(file)
  const link = pathToFileURL(resolve(file))
  if (label === 'matched') link.searchParams.set('camera', 'original')
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'no-preference' })
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url())
  })
  await page.addInitScript(countDraws)
  await page.goto(link.href)
  await page.waitForFunction(() => window.readyMs)
  const meta = await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const gl = canvas.getContext('webgl2')
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      readyMs: Math.round(window.readyMs),
      gpu: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
      resolution: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      dpr: devicePixelRatio,
      motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
      framing: document.body.dataset.framing || 'original',
      initial: document.body.dataset.view,
    }
  })
  assert.deepEqual(meta.resolution, [viewport.width, viewport.height])
  assert.equal(meta.dpr, 1)
  assert.equal(meta.motion, true)
  assert.equal(meta.framing, label === 'reframed' ? 'evening' : 'original')
  const summary = {
    label,
    bytes: src.length,
    sha256: createHash('sha256').update(src).digest('hex'),
    chrome: browser.version(),
    ...meta,
    warmup,
    duration,
    results: [],
  }
  console.log(JSON.stringify(summary))
  assert.deepEqual(errors, [])
  assert.ok(await page.locator('#hud').isVisible())
  const samples = []
  for (const [i, view] of views.entries()) {
    for (const light of lights) {
      await page.keyboard.press('' + (i + 1))
      const night = async () => page.evaluate(() => document.body.classList.contains('night'))
      if ((await night()) !== (light === 'night')) await page.keyboard.press('n')
      assert.equal(await night(), light === 'night')
      assert.equal(await page.locator('body').getAttribute('data-view'), '' + i)
      await page.waitForTimeout(warmup)
      for (const mode of ['idle', 'moving']) {
        const times = await page.evaluate(
          async ({ mode, duration }) => {
            const key = (key, type) => window.dispatchEvent(new KeyboardEvent(type, { key }))
            const delay = () => new Promise((resolve) => setTimeout(resolve, duration / 2))
            const moving = mode === 'moving'
            if (moving) key('a', 'keydown')
            window.draws.length = 0
            await delay()
            if (moving) {
              key('a', 'keyup')
              key('d', 'keydown')
            }
            await delay()
            if (moving) key('d', 'keyup')
            return window.draws.slice()
          },
          { mode, duration },
        )
        const row = { view, light, mode, ...stats(times) }
        summary.results.push(row)
        samples.push({ view, light, mode, times })
        console.log(label, JSON.stringify(row))
        assert.deepEqual(errors, [])
      }
      await writeFile(resolve(dir, label + '.json'), JSON.stringify(summary, null, 2) + '\n')
      await writeFile(resolve(dir, label + '-frames.json'), JSON.stringify(samples) + '\n')
    }
  }
  await page.close()
  return summary
}
try {
  await mkdir(dir, { recursive: true })
  const runs = []
  for (const [name, file] of cases) runs.push(await measure(name, file))
  for (const run of runs) {
    const missed = run.results.filter((r) => r.fps < 30 || r.minOneSecond < 30)
    if (missed.length) console.log(run.label, 'below 30 FPS', missed)
    if (run.label !== 'before')
      assert.ok(
        run.results.every((r) => r.fps >= 30),
        run.label + ' averaged under 30 FPS',
      )
  }
  console.log('PASS')
} finally {
  await browser.close()
}
