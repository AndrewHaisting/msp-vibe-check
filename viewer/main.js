import { MathUtils, WebGLRenderer } from 'three'
import { opening } from '../scene/opening.js'
import { farPlane } from '../scene/globe.js'
import { createEngine } from '../scene/engine/engine.js'
import { daylight } from './daylight.js'
import { chicago } from '../scene/engine/sun.js'
import { surfaceLevel } from '../scene/river/course.js'
import { controls } from './controls.js'
import { gestures, minFov } from './gestures.js'
import { createCamera } from './camera.js'
import { createFlight } from './flight.js'
import { instruments } from './instruments.js'
import { panels } from './panels.js'
import { compact } from './profile.js'
import { teleport } from './teleport.js'

const swipeDistance = 24
const slowArrival = 700, closest = .04
const bookmark = 'view before graphics reset'
export const hours = { day: chicago(2026, 8, 7, 18), night: chicago(2026, 8, 7, 22, 30) }
const notice = document.querySelector('#notice')

async function start() {
  const canvas = document.querySelector('canvas')
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' })
  const gl = renderer.getContext()
  const engine = await createEngine(renderer, { ...CITY, waterLevel: surfaceLevel, profile: compact ? 'compact' : 'desktop', worker: () => new Worker(CITY.worker) })
  engine.setTime(hours.day)
  let ground
  const constrain = (position, previous) => ground?.constrain(position, previous)
  const view = createCamera({ camera: opening, metersPerUnit: 1 })
  const { camera } = view
  const keys = new Set()
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let dirty = true, elapsed = 0, homeFov, destination
  const aim = gestures(canvas, camera, frame, (forward, right) => {
    aim.home = false
    flight.travel(forward * swipeDistance, right * swipeDistance)
    dirty = true
  })
  const flight = createFlight(camera, constrain, 1, opening, aim)
  const release = controls({ canvas, camera, aim, keys })

  function frame() {
    aim.zoom = MathUtils.clamp(aim.zoom, minFov / homeFov, 96 / homeFov)
    view.look(aim.yaw, aim.pitch, homeFov * aim.zoom)
    dirty = true
  }
  function framePlace(place) {
    destination = place
    if (!destination) {
      const shot = view.resize(camera.aspect)
      homeFov = shot.fov
      return shot
    }
    homeFov = MathUtils.clamp(56 / Math.min(1, camera.aspect), 56, 78)
    return destination
  }
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight
    if (!width || !height) return
    aim.cancel()
    renderer.setDrawingBufferSize(width, height, Math.min(devicePixelRatio, compact ? 1.25 : 1.65, Math.sqrt(3000000 / (width * height))))
    camera.aspect = width / height
    aim.reframe(framePlace(destination))
  }
  addEventListener('resize', resize)
  resize()

  const { close } = panels({ canvas, release })
  teleport({ canvas, camera, aim, home: opening.position, framePlace, release, close })
  const display = instruments({ camera, aim })
  const lights = document.querySelectorAll('[data-light]')
  const showTime = daylight({ setTime })
  let clock = hours.day
  function setTime(date) {
    clock = date
    engine.setTime(date)
    showTime(date)
    const dark = engine.sky.night > .5 ? 'night' : 'day'
    for (const choice of lights) choice.setAttribute('aria-pressed', choice.dataset.light === dark)
    dirty = true
  }
  for (const button of lights) button.onclick = () => {
    setTime(hours[button.dataset.light])
    canvas.focus()
  }

  function lens(eye) {
    eye.near = engine.deep ? closest : ground?.nearPlane(eye.position) ?? .1
    eye.far = farPlane(eye.position.y)
    eye.updateProjectionMatrix()
  }
  function render(eye = camera, options) {
    lens(eye)
    engine.tick(elapsed)
    return engine.render(eye, options)
  }

  function leaveBookmark() {
    const { yaw, pitch, zoom, home } = aim
    sessionStorage.setItem(bookmark, JSON.stringify({ position: camera.position.toArray(), yaw, pitch, zoom, home, time: clock.getTime() }))
  }
  function openBookmark() {
    const saved = JSON.parse(sessionStorage.getItem(bookmark))
    if (!saved) return
    sessionStorage.removeItem(bookmark)
    camera.position.fromArray(saved.position)
    Object.assign(aim, { yaw: saved.yaw, pitch: saved.pitch, zoom: saved.zoom, home: saved.home })
    frame()
    setTime(new Date(saved.time))
  }
  showTime(clock)
  openBookmark()
  if (AUTHORING) import('./trace.js').then(({ tracer }) => tracer({ canvas, camera }))

  let missingSince
  function report(now) {
    const { sharp, failing } = engine.status
    if (sharp) {
      missingSince = undefined
      notice.hidden = true
      return
    }
    missingSince ??= now
    if (now - missingSince < slowArrival) return
    notice.textContent = failing ? 'Connection trouble. Retrying…' : 'Loading this neighborhood…'
    notice.hidden = false
  }

  let last = performance.now(), prepared = false
  function draw(now) {
    if (gl.isContextLost()) return
    aim.update()
    const dt = MathUtils.clamp((now - last) / 1000, 0, .08)
    last = now
    const moved = flight.fly(keys, dt)
    if (moved) aim.home = false
    display(now, moved)
    report(now)
    if (!dirty && !moved && still.matches) return
    if (!still.matches) elapsed += dt
    dirty = render()
  }
  function pause() {
    release()
    aim.cancel()
    canvas.setAttribute('aria-busy', 'true')
    notice.textContent = 'Graphics paused. Reload if the scene does not return.'
    notice.hidden = false
  }
  function show() {
    canvas.removeAttribute('aria-busy')
    notice.hidden = true
    document.querySelector('#controls').hidden = false
  }
  canvas.addEventListener('webglcontextlost', pause)
  canvas.addEventListener('webglcontextrestored', () => {
    if (prepared) leaveBookmark()
    location.reload()
  })

  const warmed = engine.warm().then(() => performance.mark('warm'))
  render()
  await warmed
  while (render()) {
    if (engine.status.sharp) break
    if (JOURNAL_CAPTURE) (window.opening ??= []).push([Math.round(performance.now()), Math.round(engine.status.blur), engine.status.downloaded])
    if (engine.status.failing) notice.textContent = 'Connection trouble. Retrying…'
    await new Promise(resolve => setTimeout(resolve, 16))
  }
  prepared = true
  performance.mark('first view')
  show()
  if (JOURNAL_CAPTURE) {
    async function settle(eye) {
      for (let n = 0, calm = 0; n < 1500 && calm < 3; n++) {
        calm = render(eye, { settle: true }) ? 0 : calm + 1
        await new Promise(resolve => setTimeout(resolve, 10))
      }
    }
    window.cityBench = { renderer, engine, view, camera, aim, flight, keys, compact, settle, render, setTime, hours, chicago, display }
    window.journalShot = async (shot = {}) => {
      const eye = camera.clone()
      if (shot.position) eye.position.fromArray(shot.position)
      if (shot.rotation) eye.quaternion.fromArray(shot.rotation)
      eye.fov = shot.fov ?? camera.fov
      renderer.setAnimationLoop(null)
      const dark = shot.night ?? engine.sky.night > .5
      engine.setTime(shot.time ? new Date(shot.time) : dark ? hours.night : hours.day)
      await settle(eye)
      render(eye, { settle: true })
      const image = canvas.toDataURL('image/webp', .9)
      renderer.setAnimationLoop(draw)
      return { image, view: { position: eye.position.toArray(), rotation: eye.quaternion.toArray(), fov: eye.fov, night: dark, width: canvas.width, height: canvas.height } }
    }
  }
  renderer.setAnimationLoop(draw)
  await Promise.all([import('../scene/navigation.js').then(module => { ground = module }), engine.refine()])
  dirty = true
}

start().catch(error => {
  notice.hidden = false
  notice.textContent = 'Could not load Minneapolis. ' + (error.message || error.type) + ' Reload to retry.'
  console.error(error)
})
