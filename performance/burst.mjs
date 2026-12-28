import { mkdir, writeFile } from 'node:fs/promises'
import { definePlace } from '../scene/places/define.mjs'
import { GLOW, CONCRETE, STEEL } from '../scene/library/mason.js'
import { profiles, save, withServer, visit, distribution } from './lab.mjs'
import { scenario } from './scenarios.mjs'
import { frameStats } from './score.mjs'
import { motionIssues } from './targets.mjs'

function blocks() {
  const places = []
  for (let i = 0; i < 25; i++) {
    const origin = [-4160 + ((i % 5) - 2) * 128, -4160 + (Math.floor(i / 5) - 2) * 128]
    function outline({ make }) {
      make.box(GLOW, -48, 48, 142, 172, -48, 48, 0xd34524, i, 20, 35)
    }
    function roof({ make, light }) {
      make.box(CONCRETE, -48, 48, 142, 171, -48, 48, 0xb0b0b0, i)
      make.box(GLOW, -48, 48, 171, 172, -48, 48, 0x1974c7, i, 20, 35)
      make.detail(1, () => {
        for (let j = -36; j <= 36; j += 6) {
          for (const z of [-42, 42]) make.box(STEEL, j, j + 2, 172, 174, z - 1, z + 1, 0x554433, i)
        }
      })
      light.lamp([46, 177, 44], 0xffe9b2, 3, 12)
    }
    places.push(definePlace({ id: 'roof-' + i, origin, floor: 142, distant: outline }, { skin: roof }))
  }
  return scenario(places)
}

async function fly() {
  const { renderer, world, view, compact } = window.riverBench
  const { camera } = view
  const gl = renderer.getContext()
  const width = gl.drawingBufferWidth, height = gl.drawingBufferHeight
  const tick = () => new Promise(requestAnimationFrame)
  renderer.setAnimationLoop(null)
  renderer.info.autoReset = false
  function look(inside) {
    camera.position.set(-4160, inside ? 519 : 855, -4160)
    view.look(0, -Math.PI / 2, compact ? 78 : 56)
  }
  const pixels = () => height * camera.projectionMatrix.elements[5] / 2
  const frames = [], events = []
  const pass = async (inside, night, hold, measure) => {
    look(inside)
    let now = await tick()
    const start = now
    let settled, i = 0
    const first = frames.length
    while (settled == null || i < settled + hold) {
      if (i++ > 240) throw Error('Tile changes did not finish')
      const begin = performance.now()
      renderer.info.reset()
      world.update(0, night)
      const busy = world.render(camera)
      const submit = performance.now() - begin
      const { calls, triangles } = renderer.info.render
      const stats = world.districts.stats
      const next = await tick()
      if (measure) frames.push({ interval: next - now, submit, calls, triangles, ...renderer.info.memory,
        programs: renderer.info.programs.length, steps: stats.buildSteps, tiles: stats.tiles, fading: stats.fading, busy })
      if (!busy && settled == null) {
        settled = i
        if (measure) events.push({ inside, night, start: first, frames: settled, ms: next - start })
      }
      now = next
    }
    const count = Object.values(world.districts.mounted).filter(Boolean).length
    if (count !== (inside ? 25 : 0)) throw Error('Incomplete arrival or release of roofs. Count ' + count)
  }
  look(true)
  await world.districts.prepare(camera.position, pixels(), undefined, camera)
  await pass(true, false, 12, false)
  await pass(false, false, 12, false)
  for (let i = 0; i < 8; i++) {
    const night = Boolean(i % 2)
    await pass(true, night, 14, true)
    await pass(false, night, 14, true)
  }
  const area = 96
  const data = new Uint8Array(area * area * 4)
  const linear = new Float32Array(data.length)
  const samples = [], images = []
  const draw = renderer.render
  let recorded = false
  renderer.render = function(scene, lens) {
    const result = draw.call(this, scene, lens)
    if (lens === camera) {
      const target = renderer.getRenderTarget()
      const saved = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, renderer.properties.get(target).__webglFramebuffer)
      gl.readPixels((width - area) >> 1, (height - area) >> 1, area, area, gl.RGBA, gl.FLOAT, linear)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, saved)
      if (gl.getError()) throw Error('Cannot read the resolved linear color attachment')
      recorded = true
    }
    return result
  }
  look(true)
  for (let i = 0; i < 40; i++) {
    await tick()
    world.update(0, true)
    const busy = world.render(camera)
    gl.readPixels((width - area) >> 1, (height - area) >> 1, area, area, gl.RGBA, gl.UNSIGNED_BYTE, data)
    if (!recorded) throw Error('Missing main pass')
    recorded = false
    let red = 0, blue = 0, other = 0, tint = 0
    for (let j = 0; j < data.length; j += 4) {
      tint += data[j + 2] - data[j]
      if (linear[j] > linear[j + 2] + .25) red++
      else if (linear[j + 2] > linear[j] + .25) blue++
      else other++
    }
    samples.push({ red, blue, other, tint: tint / (area * area), busy })
    const image = renderer.domElement.toDataURL('image/webp', .94)
    images.push(image)
  }
  renderer.render = draw
  if (gl.isContextLost() || gl.getError()) throw Error('Graphics failure')
  const midway = samples.reduce((best, { red, blue }, i) =>
    Math.abs(red - blue) < Math.abs(samples[best].red - samples[best].blue) ? i : best, 0)
  return { frames, events, samples, midway, captures: [images[0], images[midway], images.at(-1)] }
}

const [folder] = process.argv.slice(2)
if (!folder) throw Error('Supply an output folder')
await mkdir(folder)
await withServer(async server => {
  for (const name of Object.keys(profiles)) {
    const { captures, ...result } = await visit(server, name, page => page.evaluate(fly), { cold: false })
    const { frames, events, samples } = result
    const summary = frameStats(frames)
    const issues = motionIssues(summary, frames.length)
    const burst = distribution(events.filter(e => e.inside).map(e => e.ms))
    const changes = samples.slice(1).map((v, i) => Math.abs(v.blue - samples[i].blue) / 96 ** 2)
    const step = Math.max(...changes), peak = Math.max(...frames.map(f => f.steps))
    const tone = Math.max(...samples.slice(1).map((v, i) => Math.abs(v.tint - samples[i].tint))) /
      Math.abs(samples.at(-1).tint - samples[0].tint)
    const gaps = Math.max(...samples.map(v => v.other)) / 96 ** 2
    if (peak > 18) issues.push('Too many construction steps in a frame')
    if (tone > .18 || step > .18 || samples[0].red < .97 * 96 ** 2 || samples.at(-1).blue < .97 * 96 ** 2 || gaps > .025)
      issues.push('Abrupt or incomplete handover')
    for (const [i, key] of ['arrival', 'midway', 'settled'].entries())
      await writeFile(folder + '/' + name + '-' + key + '.webp', Buffer.from(captures[i].split(',')[1], 'base64'))
    await save(folder + '/' + name + '.json', { ...result, summary, burst, step, tone, gaps, peak, issues })
    console.log(name, frames.length, summary, burst, { step, tone, gaps, peak }, issues)
    if (issues.length) process.exitCode = 1
  }
}, { catalog: blocks(), root: process.env.RIVER_BASE })
