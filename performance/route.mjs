import { bankZ, walkY, eyeHeight } from '../scene/parkway/profile.js'

export const segmentFrames = 180
const smooth = t => t * t * (3 - 2 * t)
const mix = (a, b, t) => a + (b - a) * t

const bearing = Math.atan2(321, 70)
export const segments = {
  river: t => [13.2 + 64 * t, 1.85, 141 - 48 * t, 1.6 * Math.sin(t * Math.PI), .05, false],
  walk: t => {
    const x = 210 - 110 * t
    return [x, walkY(x) + eyeHeight, bankZ(x) + 2, -1.5 + Math.sin(t * 6), 0, t >= .5]
  },
  bridge: t => [79, 14.4, 155 - 140 * t, -1.3 * Math.sin(t * 6), -.08, true],
  flight: t => [-810 + 321 * t, 100, 145 - 70 * t, bearing, -.65, false],
  turn: t => [-489, 100, 75, bearing + Math.PI * Math.min(1, Math.max(0, (t - .25) * 6)), -.65, t >= .75],
  return: t => [-489 - 321 * t, 100, 75 + 70 * t, bearing + Math.PI, -.65, true],
  arrive: t => [-760 + 90 * t, 15.2, -2042 + 40 * t, 1.1 - .9 * t, .02, false],
  inspect: t => [-663.4 - 2.2 * (1 - smooth(t)), 15.4, -2019.6 + 2.4 * (1 - smooth(t)), .25, .02, t > .5],
  climb: t => [-677 + 300 * smooth(t), 15.2 + 385 * smooth(t) ** 2, -2005 + 420 * smooth(t), mix(.24, 2.2, smooth(t)), -.55 * smooth(t), false],
  cross: t => [-377 + 1237 * t, 400 - 250 * smooth(t), -1585 + 1300 * t, 2.35, -.5, false],
  descend: t => [860, 150 - 147.2 * smooth(t), -285 + 98 * t, mix(2.35, .33, smooth(t)), mix(-.5, -.08, smooth(t)), t > .6],
}

export function route(names = Object.keys(segments), extra = []) {
  const frames = []
  function add(name, pose) {
    for (let i = 0; i < segmentFrames; i++) {
      const [x, y, z, yaw, pitch, night] = pose(i / (segmentFrames - 1))
      if (![x, y, z, yaw, pitch].every(Number.isFinite) || typeof night !== 'boolean') throw Error('Invalid pose in ' + name)
      frames.push({ name, x, y, z, yaw, pitch, night })
    }
  }
  for (const name of names) add(name, segments[name])
  for (const [i, { from, to, night }] of extra.entries()) {
    if (from.length !== 5 || to.length !== 5) throw Error('Expected x,y,z,yaw,pitch')
    add('focus' + i, t => [...from.map((a, j) => a + (to[j] - a) * t), Boolean(night)])
  }
  return frames
}

export async function replay(poses) {
  const bench = window.cityBench ?? window.riverBench
  const { renderer, view, aim, compact, world, engine } = bench
  const { camera } = view
  const gl = renderer.getContext()
  const names = gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = gl.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const { width, height } = renderer.domElement
  renderer.setAnimationLoop(null)
  renderer.info.autoReset = false
  const tick = () => new Promise(resolve => requestAnimationFrame(resolve))
  const frames = [], waiting = []
  let dark
  function draw(i, night) {
    if (engine) {
      if (night !== dark) bench.setTime(bench.hours[night ? 'night' : 'day'])
      engine.tick(i / 60)
      bench.render(camera)
    } else {
      world.update(i / 60, night)
      world.render(camera)
    }
    dark = night
  }
  function collect(all) {
    while (waiting.length && (all || gl.getQueryParameter(waiting[0].query, gl.QUERY_RESULT_AVAILABLE))) {
      const { query, frame } = waiting.shift()
      if (gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) && !gl.getParameter(timer.GPU_DISJOINT_EXT)) frame.gpu = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6
      gl.deleteQuery(query)
    }
  }
  let now = await tick()
  for (let i = -60; i < poses.length; i++) {
    const { x, y, z, yaw, pitch, night } = poses[Math.max(0, i)]
    const start = performance.now()
    renderer.info.reset()
    camera.position.set(x, y, z)
    aim.yaw = yaw
    view.look(yaw, pitch, camera.fov)
    const query = timer && gl.createQuery()
    if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
    draw(i, night)
    if (query) gl.endQuery(timer.TIME_ELAPSED_EXT)
    const submit = performance.now() - start
    const { calls, triangles } = renderer.info.render
    const frame = { submit, calls, triangles, ...renderer.info.memory, programs: renderer.info.programs.length, far: camera.far, ...engine && { missing: Number(engine.status.blur > 12), blur: engine.status.blur, pending: engine.status.pending, memory: engine.counts.memory, relaxed: engine.counts.relaxed } }
    if (query) waiting.push({ query, frame })
    if (timer) collect(false)
    const next = await tick()
    if (gl.isContextLost() || !calls || !triangles || next <= now) throw Error('Invalid frame ' + i)
    frame.interval = next - now
    if (i >= 0) frames.push(frame)
    now = next
  }
  await new Promise(resolve => setTimeout(resolve, 200))
  if (timer) collect(true)
  return { gpu, compact, width, height, fov: camera.fov, frames }
}
