import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright-core'
import { serve } from '../viewer/server.mjs'
import { stations } from './capacity.mjs'
import { profiles } from './profiles.mjs'
import { targets } from './score.mjs'

function rewriteShaders(seed) {
  const context = WebGL2RenderingContext.prototype, original = context.shaderSource
  context.shaderSource = function (shader, source) {
    const body = source.indexOf('{', source.lastIndexOf('void main')) + 1, vertex = this.getShaderParameter(shader, this.SHADER_TYPE) === this.VERTEX_SHADER
    const unique = vertex ? `if(gl_VertexID<-${seed}){ gl_Position=vec4(${seed}.); return; }` : `if(gl_FragCoord.x<-${seed}.) discard;`
    original.call(this, shader, source.slice(0, body) + unique + source.slice(body))
  }
}

async function tour(stops) {
  const { engine, renderer, view, aim, render, setTime, hours } = window.cityBench, { camera } = view, pauses = {}
  renderer.setAnimationLoop(null)
  let clock = 0, before = performance.now()
  for (const [name, [x, y, z, yaw, pitch], night, seconds] of stops) {
    setTime(hours[night ? 'night' : 'day'])
    pauses[name] = 0
    for (const until = performance.now() + seconds * 1000; performance.now() < until;) {
      camera.position.set(x, y, z)
      aim.yaw = yaw
      view.look(yaw, pitch, camera.fov)
      engine.tick(clock += 1 / 60)
      render()
      await new Promise(requestAnimationFrame)
      pauses[name] = Math.max(pauses[name], performance.now() - before)
      before = performance.now()
    }
  }
  return { opened: performance.getEntriesByName('first view')[0].startTime, pauses }
}

const { values: { only } } = parseArgs({ options: { only: { type: 'string' } } })
const server = await serve({ preview: true, journal: true }), { river, tyler, roofs } = stations
const stops = [['river', river, false, 1], ['river night', river, true, 1.5], ['tyler', tyler, false, 2.5], ['tyler night', tyler, true, 1.5], ['roofs', roofs, false, 2]]
let late = false
for (const name of Object.keys(profiles).filter(name => !only || name === only)) {
  const seed = Math.floor(Math.random() * 1e6) + 7, folder = mkdtempSync(join(tmpdir(), 'city-first-visit-'))
  for (const visit of ['first visit', 'return visit']) {
    const browser = await chromium.launchPersistentContext(folder, { channel: 'chrome', args: ['--enable-gpu'], ...profiles[name] }), page = await browser.newPage()
    await page.addInitScript(rewriteShaders, seed)
    await page.goto(server.url)
    await page.waitForFunction(() => performance.getEntriesByName('first view').length, null, { timeout: 40000 })
    const { opened, pauses } = await page.evaluate(tour, stops)
    await browser.close()
    late ||= Math.max(...Object.values(pauses)) > targets.frameTimeMax
    console.log(`${name} ${visit}: opened in ${(opened / 1000).toFixed(1)} s, longest pause ${Object.entries(pauses).map(([stop, ms]) => `${stop} ${ms.toFixed(0)}`).join('  ')} ms`)
  }
  rmSync(folder, { recursive: true, force: true })
}
server.close()
console.log(late ? `A pause passed ${targets.frameTimeMax} ms` : 'PASS')
process.exit(late ? 1 : 0)
