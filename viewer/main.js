import { environment } from '../scene/environment/calendar.js'
import { districtReload } from './reload.js'
import { inspector } from './inspector.js'
import { daylight } from './daylight.js'
import { compact } from '../scene/quality.js'
import { MathUtils, WebGLRenderer } from 'three'
import { createWorld } from '../scene/main.js'
import { controls } from './controls.js'
import { gestures, minFov } from './gestures.js'
import { createCamera } from './camera.js'
import { createFlight } from './flight.js'
import { instruments } from './instruments.js'
import { panels } from './panels.js'
import { teleport } from './teleport.js'

const swipeDistance = 24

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
    homeFov
  const aim = gestures(canvas, camera, frame, (forward, right) => {
    aim.home = false
    flight.travel(forward * swipeDistance, right * swipeDistance)
    dirty = true
  })
  const flight = createFlight(camera, world.constrain, world.metersPerUnit, world.camera, aim)
  const release = controls({ canvas, camera, aim, keys })

  function frame() {
    aim.zoom = MathUtils.clamp(aim.zoom, minFov / homeFov, 96 / homeFov)
    view.look(aim.yaw, aim.pitch, homeFov * aim.zoom)
    dirty = true
  }
  function opening() {
    const shot = view.resize(camera.aspect)
    homeFov = shot.fov
    return shot
  }
  let destination
  function framePlace(place) {
    destination = place
    if (!destination) return opening()
    homeFov = MathUtils.clamp(56 / Math.min(1, camera.aspect), 56, 78)
    return destination
  }
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (!width || !height) return
    aim.cancel()
    const ratio = Math.min(devicePixelRatio, compact ? 1.25 : 1.65, Math.sqrt(3000000 / (width * height)))
    renderer.setDrawingBufferSize(width, height, ratio)
    camera.aspect = width / height
    aim.reframe(framePlace(destination))
  }
  addEventListener('resize', resize)
  resize()
  daylight(camera, aim)

  const { close } = panels({ canvas, release })
  teleport({ canvas, camera, aim, home: world.camera.position, framePlace, release, close })
  inspector(canvas, camera, world.districts, close)
  const display = instruments({ camera, aim })
  const lights = document.querySelectorAll('[data-light]')
  for (const button of lights)
    button.onclick = () => {
      night = button.dataset.light === 'night'
      for (const choice of lights) choice.setAttribute('aria-pressed', choice === button)
      dirty = true
      canvas.focus()
    }

  if (environment.night) document.querySelector('[data-light="night"]').click()
  if (location.hostname === '127.0.0.1') {
    let saved
    const key = 'river:' + location.href
    try {
      saved = JSON.parse(sessionStorage.getItem(key))
      sessionStorage.removeItem(key)
    } catch {}
    if (saved && performance.getEntriesByType('navigation')[0]?.type === 'reload') {
      camera.position.fromArray(saved.position)
      aim.zoom = saved.fov / homeFov
      aim.look(saved.yaw, saved.pitch)
      elapsed = saved.elapsed
      document.querySelector(saved.night ? '[data-light="night"]' : '[data-light="afternoon"]').click()
    }
    addEventListener('pagehide', () => {
      const river = { position: camera.position.toArray(), yaw: aim.yaw, pitch: aim.pitch, fov: camera.fov, elapsed, night }
      try { sessionStorage.setItem(key, JSON.stringify(river)) } catch {}
    })
  }

  function render(isNight) {
    world.update(elapsed, isNight)
    return world.render(camera)
  }
  const stream = document.querySelector('#stream')
  const status = stream.querySelector('span')
  const retry = stream.querySelector('button')
  retry.onclick = () => {
    world.retry()
    dirty = true
    canvas.focus()
  }
  let previous, settled
  function feedback() {
    const { state } = world.status
    const complete = !dirty && state === 'ready'
    if (complete !== settled) {
      canvas.toggleAttribute('data-settled', complete)
      settled = complete
    }
    if (state === previous) return
    previous = state
    stream.hidden = state === 'ready'
    retry.hidden = state !== 'failed'
    status.textContent = state === 'failed' ? 'Some scenery is unavailable.' : 'Loading nearby detail…'
  }
  const gl = renderer.getContext()
  let last
  function draw(now) {
    if (gl.isContextLost()) return
    aim.update()
    const dt = MathUtils.clamp((now - last) / 1000, 0, 0.08)
    last = now
    const moved = flight.fly(keys, dt)
    if (moved) aim.home = false
    display(now, moved)
    if (!dirty && !moved && still.matches) return
    if (!still.matches) elapsed += dt
    dirty = render(night)
    feedback()
  }
  function pause() {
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
  if (!gl.isContextLost()) {
    renderer.shadowMap.needsUpdate = true
    render(true)
  }
  await world.ready()
  prepared = true
  if (gl.isContextLost()) pause()
  else resume()
  if (JOURNAL_CAPTURE) {
    window.riverBench = { renderer, world, view, display, aim, compact }
    window.journalShot = async (shot = {}) => {
      if (gl.isContextLost()) throw Error('Graphics paused')
      const eye = camera.clone()
      if (shot.position) eye.position.fromArray(shot.position)
      if (shot.rotation) eye.quaternion.fromArray(shot.rotation)
      eye.fov = shot.fov ?? camera.fov
      eye.updateProjectionMatrix()
      const light = shot.night ?? night
      await Promise.all([
        world.districts.prepare(eye.position, canvas.height * eye.projectionMatrix.elements[5] / 2, undefined, eye),
        world.prepareMaps(eye.position),
      ])
      world.update(0, light)
      world.render(eye, true)
      return {
        image: canvas.toDataURL('image/webp', 0.9),
        view: {
          position: eye.position.toArray(), rotation: eye.quaternion.toArray(),
          fov: eye.fov, night: light, width: canvas.width, height: canvas.height,
        },
      }
    }
  }
  if (DISTRICT_RELOAD) districtReload(world.districts, camera, canvas, () => {
    dirty = true
    draw(performance.now())
  })
  renderer.setAnimationLoop(draw)
}

start().catch((error) => {
  notice.textContent = 'Could not load the river. ' + (error.message || error.type) + ' Reload to retry.'
  console.error(error)
})
