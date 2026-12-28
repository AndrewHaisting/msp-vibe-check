import { mkdir, writeFile } from 'node:fs/promises'
import { distribution, save, visit, withServer } from './lab.mjs'
import { block } from './block.mjs'
import { blockRoute } from './block-route.mjs'
import { fly } from './motion.mjs'

async function turn({ poses, repetitions }) {
  const { renderer, world, view } = window.riverBench
  const { camera } = view
  renderer.setAnimationLoop(null)
  const gl = renderer.getContext()
  const pixel = new Uint8Array(4)
  function synchronize() {
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    if (gl.getError() || gl.isContextLost()) throw Error('WebGL measurement failed')
  }
  let omit
  const draw = renderer.renderBufferDirect
  const calls = {}
  let audit = false
  renderer.renderBufferDirect = function(eye, scene, geometry, material, mesh) {
    const source = mesh.userData.source
    if (source && eye === camera) {
      const family = source.surface === 'plant' || source.surface === 'stems' ? 'plants' :
        source.model ? 'fittings' : 'static'
      if (audit) {
        const count = mesh.userData.item ? mesh.count : 1
        const row = calls[family] ??= { draws: 0, triangles: 0 }
        row.draws++
        row.triangles += count * (geometry.index?.count ?? geometry.attributes.position.count) / 3
      }
      if (omit === family) return
    }
    return draw.apply(this, arguments)
  }
  const frames = []
  function render(i, night) {
    const { x, y, z, yaw, pitch } = poses[i]
    camera.position.set(x, y, z)
    view.look(yaw, pitch, 56)
    world.update(i / 60, night)
    return world.render(camera)
  }
  try {
    render(poses.length / 2, true)
    await world.districts.prepare(camera.position, renderer.domElement.height * camera.projectionMatrix.elements[5] / 2, undefined, camera)
    audit = true
    render(poses.length / 2, true)
    synchronize()
    audit = false
    const image = renderer.domElement.toDataURL('image/webp', .95)
    const modes = ['night', 'day', 'plants', 'fittings', 'static']
    for (let round = 0; round <= repetitions; round++) {
      for (const mode of modes) {
        omit = mode
        render(0, mode !== 'day')
        synchronize()
        let pending = 0
        const start = performance.now()
        for (let i = 0; i < poses.length; i++) if (render(i, mode !== 'day')) pending++
        const submit = performance.now() - start
        synchronize()
        frames.push({ round, mode, pending, submit: submit / poses.length, ms: (performance.now() - start) / poses.length })
      }
      modes.reverse()
    }
    return { frames, calls, image }
  } finally {
    renderer.renderBufferDirect = draw
  }
}

const [folder, steps = '480'] = process.argv.slice(2)
await mkdir(folder)
const { catalog, workload } = block(Number(steps), { planting: true })
const poses = blockRoute().slice(1614, 1662)
await withServer(async server => {
  for (const label of ['normal', 'marked', 'unlit']) {
    const cold = label === 'marked'
    const data = await visit(server, 'desktop', async page => {
      const arrival = await page.evaluate(fly, { poses: Array(900).fill(poses[0]), untilReady: 'tyler' })
      if (arrival.frames.at(-1).pending) throw Error('Cold arrival did not finish')
      const paced = await page.evaluate(fly, { poses, fenceEvery: 1 })
      const { image, ...timings } = await page.evaluate(turn, { poses, repetitions: 4 })
      await writeFile(folder + '/' + label + '.webp', Buffer.from(image.split(',')[1], 'base64'))
      const bypassed = await page.evaluate(() => window.bypassed ?? 0)
      if (label === 'unlit' && !bypassed) throw Error('Missing diagnostic shader')
      return { arrival: arrival.total, paced, bypassed, ...timings }
    }, { cold, instrument: label === 'unlit' ? bypassSpill : undefined })
    await save(folder + '/' + label + '.json', { ...data, workload, poses })
    const late = data.paced.frames.flatMap((f, i) => f.interval > 25 ? [i + 1614] : [])
    console.log(label, 'late', late, 'arrival', data.arrival, 'calls', data.calls)
    for (const mode of new Set(data.frames.map(row => row.mode))) {
      const rows = data.frames.filter(row => row.round && row.mode === mode)
      console.log(mode, distribution(rows.map(row => row.ms)), 'unsettled', rows.reduce((sum, row) => sum + row.pending, 0))
    }
  }
}, { catalog })

function bypassSpill() {
  const gl = WebGL2RenderingContext.prototype
  const original = gl.shaderSource
  const signature = 'vec3 lampsAt(vec3 p, vec3 n){'
  window.bypassed = 0
  gl.shaderSource = function(shader, code) {
    if (code.includes(signature)) {
      window.bypassed++
      code = code.replace(signature, signature + 'return vec3(0.);')
    }
    original.call(this, shader, code)
  }
}
