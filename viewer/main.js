import { MathUtils, PerspectiveCamera, Vector3, WebGLRenderer } from 'three'
import { createWorld } from '../scene/main.js'
import { controls } from './controls.js'
import { gestures, minFov } from './gestures.js'
import { fly, travel } from './flight.js'

const notice = document.querySelector('#notice')
async function start() {
  const canvas = document.querySelector('canvas')
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const world = await createWorld(renderer)
  const camera = new PerspectiveCamera(24, 1, 0.08, 1700)
  camera.position.set(4, 2.8, 139)
  const velocity = new Vector3()
  const keys = new Set()
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let dirty = true, night = false, elapsed = 0, bearing, fov
  const pitch = 0.057
  const aim = gestures(canvas, camera, frame, (forward, right) => {
    travel(camera, velocity, forward * 24, right * 24)
    dirty = true
  })
  controls({ canvas, camera, aim, keys })

  function frame() {
    aim.zoom = MathUtils.clamp(aim.zoom, minFov / fov, 96 / fov)
    camera.fov = fov * aim.zoom
    camera.rotation.set(MathUtils.clamp(pitch + aim.pitch, -1.52, 1.52), -bearing - aim.yaw, 0, 'YXZ')
    camera.updateProjectionMatrix()
    dirty = true
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(3000000 / (innerWidth * innerHeight))))
    renderer.setSize(innerWidth, innerHeight)
    camera.aspect = innerWidth / innerHeight
    // Preserve the original River framing on wide and portrait screens.
    const portrait = Math.max(0, 1 - camera.aspect / 1.6)
    bearing = 0.157 + portrait * 0.046
    fov = 24 * (1 + portrait * 3.45)
    aim.reframe({ bearing, pitch })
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
  let last = performance.now(), lastDraw = last
  renderer.setAnimationLoop(now => {
    aim.update()
    const dt = MathUtils.clamp((now - last) / 1000, 0, 0.08)
    last = now
    const moved = fly(camera, keys, dt, velocity)
    if (!dirty && !moved && (still.matches || now - lastDraw < 1000 / 36)) return
    if (!still.matches) elapsed += MathUtils.clamp((now - lastDraw) / 1000, 0, 0.08)
    lastDraw = now
    render(night)
    dirty = false
  })
}

start().catch(error => {
  notice.textContent = 'Could not load the river. ' + (error.message || error.type) + ' Reload to retry.'
  console.error(error)
})
