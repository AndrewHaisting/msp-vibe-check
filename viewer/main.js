import { MathUtils, WebGLRenderer } from 'three'
import { createWorld } from '../scene/main.js'
import { controls } from './controls.js'
import { gestures, minFov } from './gestures.js'
import { createCamera } from './camera.js'
import { createFlight } from './flight.js'
import { mobileProbe } from './mobile-probe.js'

const notice = document.querySelector('#notice')
async function start() {
  const canvas = document.querySelector('canvas')
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const world = await createWorld(renderer)
  const view = createCamera(world)
  const { camera } = view
  const { fly, travel } = createFlight(camera, world.constrain, world.metersPerUnit)
  const keys = new Set()
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let dirty = true, night = false, elapsed = 0, fov
  const aim = gestures(canvas, camera, frame, (forward, right) => {
    travel(forward * 24, right * 24)
    dirty = true
  })
  controls({ canvas, camera, aim, keys })

  function frame() {
    aim.zoom = MathUtils.clamp(aim.zoom, minFov / fov, 96 / fov)
    view.look(aim.yaw, aim.pitch, fov * aim.zoom)
    dirty = true
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(3000000 / (innerWidth * innerHeight))))
    renderer.setSize(innerWidth, innerHeight)
    const opening = view.resize(innerWidth / innerHeight)
    fov = opening.fov
    aim.reframe(opening)
  }
  addEventListener('resize', resize)
  resize()

  const lights = document.querySelectorAll('[data-light]')
  for (const button of lights) button.onclick = () => {
    night = button.dataset.light === 'night'
    for (const choice of lights) choice.setAttribute('aria-pressed', choice === button)
    dirty = true
    canvas.focus()
  }

  function render(isNight) {
    world.update(elapsed, isNight)
    renderer.render(world.scene, camera)
  }
  // Warm the lamp shaders before showing the first afternoon frame.
  render(true)
  render(false)
  notice.hidden = true
  document.querySelector('#controls').hidden = false
  const sample = RIVER_BENCHMARK && mobileProbe(canvas, camera)
  let last = performance.now(), lastDraw = last
  renderer.setAnimationLoop(now => {
    aim.update()
    const dt = MathUtils.clamp((now - last) / 1000, 0, 0.08)
    last = now
    const moved = fly(keys, dt)
    if (!dirty && !moved && (still.matches || now - lastDraw < 1000 / 36)) return
    if (!still.matches) elapsed += MathUtils.clamp((now - lastDraw) / 1000, 0, 0.08)
    lastDraw = now
    render(night)
    if (RIVER_BENCHMARK) sample(now)
    dirty = false
  })
}

start().catch(error => {
  notice.textContent = 'Could not load the river. ' + (error.message || error.type) + ' Reload to retry.'
  console.error(error)
})
