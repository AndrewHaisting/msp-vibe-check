import { compact } from '../scene/quality.js'
import { MathUtils, WebGLRenderer } from 'three'
import { createWorld } from '../scene/main.js'
import { flightLens, voyage } from './voyage.js'
import { controls } from './controls.js'
import { gestures, minFov } from './gestures.js'
import { createCamera } from './camera.js'
import { createFlight } from './flight.js'

const notice = document.querySelector('#notice')
async function start() {
  const canvas = document.querySelector('canvas')
  const renderer = new WebGLRenderer({ canvas, antialias: !compact, powerPreference: 'high-performance' })
  const world = await createWorld(renderer)
  const view = createCamera(world)
  const { camera } = view
  const { fly, travel } = createFlight(camera, world.constrain, world.metersPerUnit)
  const keys = new Set()
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let dirty = true,
    night = false,
    elapsed = 0,
    homeFov
  const aim = gestures(canvas, camera, frame, (forward, right) => {
    route.pause()
    aim.home = false
    travel(forward * 24, right * 24)
    dirty = true
  })
  const release = controls({ canvas, camera, aim, keys })

  function frame() {
    const fov = aim.tour ? flightLens(camera.aspect) : homeFov
    aim.zoom = MathUtils.clamp(aim.zoom, minFov / fov, 96 / fov)
    view.look(aim.yaw, aim.pitch, fov * aim.zoom)
    dirty = true
  }
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (!width || !height) return
    aim.cancel()
    const ratio = Math.min(devicePixelRatio, compact ? 1.25 : 1.65, Math.sqrt(3000000 / (width * height)))
    renderer.setDrawingBufferSize(width, height, ratio)
    const opening = view.resize(width / height)
    homeFov = opening.fov
    aim.reframe(opening)
  }
  addEventListener('resize', resize)
  resize()

  const route = voyage({ camera, aim, frame, canvas, release, opening: () => view.resize(camera.aspect) })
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
    const moved = fly(keys, dt)
    if (moved) {
      aim.home = false
      route.pause()
    } else route.move(dt)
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
  function resume() {
    release()
    aim.cancel()
    // Build the fixed sun shadow with every caster, including the island
    // when opening at a remote stop. Warm the other light in this hidden
    // frame. The first visible frame then uses the regular camera detail.
    renderer.shadowMap.needsUpdate = true
    render(!night)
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
  else resume()
  renderer.setAnimationLoop(draw)
}

start().catch((error) => {
  notice.textContent = 'Could not load the river. ' + (error.message || error.type) + ' Reload to retry.'
  console.error(error)
})
