import { MathUtils, WebGLRenderer } from 'three'
import { createWorld } from '../scene/main.js'
import { controls } from './controls.js'
import { gestures, minFov } from './gestures.js'
import { createCamera } from './camera.js'
import { createMotion } from './motion.js'

const notice = document.querySelector('#notice')
async function start() {
  const canvas = document.querySelector('canvas')
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const world = await createWorld(renderer)
  const view = createCamera(world)
  const { camera } = view
  const keys = new Set()
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let dirty = true, night = false, elapsed = 0, fov
  const aim = gestures(canvas, camera, frame, (forward, right) => {
    motion.slide(forward, right)
    dirty = true
  })
  const modes = document.querySelector('#modes')
  const reverse = document.querySelector('#reverse')
  const endpoint = document.querySelector('#endpoint')
  const desktop = document.querySelector('[data-desktop]')
  const touch = document.querySelector('[data-touch]')
  const walkHint = desktop.textContent
  const touchHint = touch.textContent
  const motion = createMotion(camera, world, aim, (walking, limit) => {
    document.body.classList.toggle('walking', walking)
    modes.hidden = !world.path
    reverse.hidden = !walking
    for (const button of modes.querySelectorAll('[data-mode]')) {
      button.setAttribute('aria-pressed', walking === (button.dataset.mode === 'walk'))
    }
    desktop.textContent = walking ? walkHint : 'WASD to fly · Space up · Shift down · F to walk'
    touch.textContent = walking ? touchHint : 'Stick to fly · Arrows for height · Drag to look'
    endpoint.hidden = !limit
    endpoint.textContent = limit && limit + ' · Turn around to head back'
    dirty = true
  })
  for (const button of modes.querySelectorAll('button')) {
    button.onclick = () => {
      if (button === reverse) motion.turnAround()
      else motion.setWalk(button.dataset.mode === 'walk')
      canvas.focus()
    }
  }
  const release = controls({ canvas, camera, aim, keys, motion })

  function frame() {
    aim.zoom = MathUtils.clamp(aim.zoom, minFov / fov, 96 / fov)
    view.look(aim.yaw, aim.pitch, fov * aim.zoom)
    dirty = true
  }
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight
    if (!width || !height) return
    aim.cancel()
    const ratio = Math.min(devicePixelRatio, 1.65, Math.sqrt(3000000 / (width * height)))
    renderer.setDrawingBufferSize(width, height, ratio)
    const opening = view.resize(width / height)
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
    const moved = motion.move(keys, dt)
    if (!dirty && !moved && still.matches) return
    if (!still.matches) elapsed += dt
    render(night)
    dirty = false
  }
  function pause() {
    release()
    aim.cancel()
    notice.textContent = 'Graphics paused. Reload if the scene does not return.'
    notice.hidden = false
  }
  function resume(restored) {
    release()
    aim.cancel()
    if (restored) renderer.shadowMap.needsUpdate = true
    last = performance.now()
    dirty = true
    draw(last)
    if (gl.isContextLost()) return
    notice.hidden = true
    document.querySelector('#controls').hidden = false
  }
  canvas.addEventListener('webglcontextlost', pause)
  canvas.addEventListener('webglcontextrestored', resume)
  if (gl.isContextLost()) pause()
  else {
    render(true)
    resume()
  }
  renderer.setAnimationLoop(draw)
}

start().catch(error => {
  notice.textContent = 'Could not load the river. ' + (error.message || error.type) + ' Reload to retry.'
  console.error(error)
})
