import { MathUtils, WebGLRenderer } from 'three'
import { handheld } from '../scene/quality.js'
import { createWorld } from '../scene/main.js'
import { guide } from './guide.js'
import { controls } from './controls.js'
import { gestures, minFov } from './gestures.js'
import { createCamera } from './camera.js'
import { createFlight } from './flight.js'

const notice = document.querySelector('#notice')
async function start() {
  const canvas = document.querySelector('canvas')
  const renderer = new WebGLRenderer({
    canvas,
    antialias: !handheld,
    powerPreference: 'high-performance',
  })
  const world = await createWorld(renderer)
  const view = createCamera(world)
  const { camera } = view
  const { fly, travel } = createFlight(camera, world.constrain, world.metersPerUnit, world.camera)
  const keys = new Set()
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let dirty = true,
    night = false,
    elapsed = 0,
    fov
  const aim = gestures(canvas, camera, frame, (forward, right) => {
    flight?.cancel()
    travel(forward * 24, right * 24)
    dirty = true
  })
  const release = controls({ canvas, camera, aim, keys })
  const flight =
    world.camera.climb && guide(canvas, camera, world, aim, () => view.resize(camera.aspect))

  function frame() {
    aim.zoom = MathUtils.clamp(aim.zoom, minFov / fov, 96 / fov)
    view.look(aim.yaw, aim.pitch, fov * aim.zoom)
    dirty = true
  }
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (!width || !height) return
    aim.cancel()
    const ratio = Math.min(
      devicePixelRatio,
      handheld ? 1.35 : 1.65,
      Math.sqrt(3000000 / (width * height)),
    )
    renderer.setDrawingBufferSize(width, height, ratio)
    camera.aspect = width / height
    compose()
  }
  function compose(dt = 0) {
    const opening = view.resize(camera.aspect)
    fov = opening.fov
    aim.reframe(opening, dt)
  }
  addEventListener('resize', resize)
  resize()

  const lights = document.querySelectorAll('[data-light]')
  for (const button of lights)
    button.onclick = () => {
      night = button.dataset.light === 'night'
      for (const choice of lights) choice.setAttribute('aria-pressed', choice === button)
      dirty = true
      canvas.focus()
    }

  function render(isNight) {
    world.update(elapsed, isNight)
    if (world.render) world.render(camera)
    else renderer.render(world.scene, camera)
  }
  const gl = renderer.getContext()
  let last
  function draw(now) {
    if (gl.isContextLost()) return
    aim.update()
    const dt = MathUtils.clamp((now - last) / 1000, 0, 0.08)
    last = now
    const height = camera.position.y
    const manual = fly(keys, dt)
    if (manual) flight?.cancel()
    const moved = manual || flight?.advance(dt)
    if (flight && ((moved && camera.position.y !== height) || aim.returning)) {
      compose(dt)
    }
    flight?.update(now, moved)
    if (!dirty && !moved && still.matches) return
    if (!still.matches) elapsed += dt
    render(night)
    dirty = false
  }
  function pause() {
    release()
    flight?.pause()
    aim.cancel()
    notice.textContent = 'Graphics paused. Reload if the scene does not return.'
    notice.hidden = false
  }
  let prepared = false
  function resume() {
    if (!prepared) return
    release()
    aim.cancel()
    renderer.shadowMap.needsUpdate = true
    last = performance.now()
    dirty = true
    draw(last)
    if (gl.isContextLost()) return
    canvas.removeAttribute('aria-busy')
    notice.hidden = true
    document.querySelector('#controls').hidden = false
  }
  canvas.addEventListener('webglcontextlost', pause)
  canvas.addEventListener('webglcontextrestored', resume)
  // Compile the lighting variants and upload the local meshes while
  // the survey is arriving. Publish the first frame only when complete.
  if (!gl.isContextLost()) render(true)
  await world.ready?.()
  prepared = true
  if (gl.isContextLost()) pause()
  else resume()
  renderer.setAnimationLoop(draw)
}

start().catch((error) => {
  notice.textContent =
    'Could not load the river. ' + (error.message || error.type) + ' Reload to retry.'
  console.error(error)
})
