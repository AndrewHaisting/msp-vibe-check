import { compact } from '../scene/quality.js'
import { MathUtils, WebGLRenderer } from 'three'
import { createWorld } from '../scene/main.js'
import { voyage } from './voyage.js'
import { controls } from './controls.js'
import { gestures, minFov } from './gestures.js'
import { createCamera } from './camera.js'
import { promenade } from './walk.js'
import { guide } from './guide.js'
import { instruments } from './instruments.js'

const notice = document.querySelector('#notice')
async function start() {
  const canvas = document.querySelector('canvas')
  const renderer = new WebGLRenderer({ canvas, antialias: !compact, powerPreference: 'high-performance' })
  const world = await createWorld(renderer)
  const view = createCamera(world)
  const { camera } = view
  const keys = new Set()
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let dirty = true,
    night = false,
    elapsed = 0,
    homeFov, trip
  const aim = gestures(canvas, camera, frame, (forward, right) => {
    route.pause()
    trip.cancel(false)
    aim.home = false
    walk.slide(forward, right)
    dirty = true
  })
  const release = controls({ canvas, camera, aim, keys })

  function frame() {
    const fov = aim.lens ? aim.lens(camera.aspect) : homeFov
    aim.zoom = MathUtils.clamp(aim.zoom, minFov / fov, 96 / fov)
    view.look(aim.yaw, aim.pitch, fov * aim.zoom)
    dirty = true
  }
  function opening() {
    const shot = view.resize(camera.aspect)
    homeFov = shot.fov
    return shot
  }
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (!width || !height) return
    aim.cancel()
    const ratio = Math.min(devicePixelRatio, compact ? 1.25 : 1.65, Math.sqrt(3000000 / (width * height)))
    renderer.setDrawingBufferSize(width, height, ratio)
    camera.aspect = width / height
    if (trip) trip.resize()
    else aim.reframe(opening())
  }
  addEventListener('resize', resize)
  resize()

  const walk = promenade({ canvas, camera, world, aim, frame, release, leave() {
    trip.cancel()
    route.pause()
    route.close()
  } })
  const route = voyage({
    camera, aim, frame, canvas, release,
    opening,
    leave() {
      trip?.cancel()
      walk.takeOff()
    },
    reverse: walk.reverse,
  })
  trip = guide({ camera, world, canvas, aim, frame, release, walk, route, opening })
  const display = instruments({ canvas, camera, aim, trip, walk, route, release })
  function link() {
    if (location.hash === '#walk') walk.land(true)
  }
  link()
  addEventListener('hashchange', link)
  addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || e.target instanceof HTMLSelectElement) return
    if (e.key.toLowerCase() === 'g') document.querySelector('#walk').click()
    if (e.key === 'Escape' || e.key.toLowerCase() === 'p') walk.cancel()
  })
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
    let moved = walk.move(keys, dt)
    if (moved) {
      trip.cancel(false)
      const { x, z } = world.camera.position
      if (camera.position.x !== x || camera.position.z !== z) aim.home = false
      if (aim.home && height !== camera.position.y) {
        aim.reframe(opening())
      }
      route.pause()
    } else moved = trip.move(dt) || route.move(dt)
    trip.update(now, moved)
    display(now)
    if (!dirty && !moved && still.matches) return
    if (!still.matches) elapsed += dt
    render(night)
    dirty = false
  }
  function pause() {
    route.pause()
    trip.pause()
    walk.cancel()
    release()
    aim.cancel()
    canvas.setAttribute('aria-busy', 'true')
    notice.textContent = 'Graphics paused. Reload if the scene does not return.'
    notice.hidden = false
  }
  let prepared = false
  function resume(restored) {
    if (!prepared) return
    release()
    aim.cancel()
    if (restored) {
      renderer.shadowMap.needsUpdate = true
      render(!night)
    }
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
  // Warm the local materials and the sun shadow while the remaining
  // survey packets are still on their way.
  if (!gl.isContextLost()) {
    renderer.shadowMap.needsUpdate = true
    render(true)
  }
  await world.ready()
  prepared = true
  if (gl.isContextLost()) pause()
  else resume()
  renderer.setAnimationLoop(draw)
}

start().catch((error) => {
  notice.textContent = 'Could not load the river. ' + (error.message || error.type) + ' Reload to retry.'
  console.error(error)
})
