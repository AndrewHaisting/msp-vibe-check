import { bankZ, walkY, eyeHeight } from '../scene/parkway/profile.js'

export const segmentFrames = 180

export function route(extra = []) {
  const frames = []
  function segment(name, pose) {
    const count = segmentFrames
    for (let i = 0; i < count; i++) {
      const [x, y, z, yaw, pitch, night] = pose(i / (count - 1))
      if (![x, y, z, yaw, pitch].every(Number.isFinite) || typeof night !== 'boolean')
        throw Error('Invalid pose in ' + name)
      frames.push({ name, x, y, z, yaw, pitch, night })
    }
  }
  segment('river', t => [13.2 + 64 * t, 1.85, 141 - 48 * t, 1.6 * Math.sin(t * Math.PI), 0.05, false])
  segment('walk', t => {
    const x = 210 - 110 * t
    return [x, walkY(x) + eyeHeight, bankZ(x) + 2, -1.5 + Math.sin(t * 6), 0, t >= 0.5]
  })
  segment('bridge', t => [79, 14.4, 155 - 140 * t, -1.3 * Math.sin(t * 6), -0.08, true])
  for (const [i, { from, to, night }] of extra.entries()) {
    if (from.length !== 5 || to.length !== 5) throw Error('Expected x,y,z,yaw,pitch')
    segment('focus' + i, t => [...from.map((a, j) => a + (to[j] - a) * t), night])
  }
  return frames
}

export async function replay(poses) {
  const { renderer, world, view, display, aim, compact } = window.riverBench
  const { camera } = view
  const gl = renderer.getContext()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
  const { width, height } = renderer.domElement
  renderer.setAnimationLoop(null)
  const info = renderer.info
  info.autoReset = false
  const tick = () => new Promise(resolve => requestAnimationFrame(resolve))
  const frames = []
  let now = await tick()
  for (let i = -60; i < poses.length; i++) {
    const { x, y, z, yaw, pitch, night } = poses[Math.max(0, i)]
    const start = performance.now()
    info.reset()
    camera.position.set(x, y, z)
    aim.yaw = yaw
    view.look(yaw, pitch, camera.fov)
    display(now, true)
    world.update(i / 60, night)
    world.render(camera)
    const submit = performance.now() - start
    const { calls, triangles } = info.render
    const next = await tick()
    if (gl.isContextLost() || !calls || !triangles || next <= now) throw Error('Invalid frame ' + i)
    if (i >= 0) frames.push({
      interval: next - now, submit, calls, triangles, ...info.memory, programs: info.programs.length,
    })
    now = next
  }
  return { gpu, compact, width, height, fov: camera.fov, frames }
}
