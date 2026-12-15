import * as T from 'three'
import { materials, V } from './model.js'
import { bridge } from './bridge.js'
import { grade, walkEdge } from './alignment.js'
import { landmark } from './sign.js'
import { landscape } from './landscape.js'
import { atmosphere } from './atmosphere.js'
import { film } from './film.js'

const el = (s) => document.querySelector(s),
  canvas = el('canvas'),
  status = el('#status')
// Freeze the d215a50 eyes independently of the surveyed grade and rail line.
const original = [
  { pos: [39.2 + 2.83, 12.4 + 1.62, 45.6], bearing: -1.004, pitch: 0.026, fov: 33 },
  { pos: [4, 2.8, 139], bearing: 0.157, pitch: 0.057, fov: 24 },
  { pos: [51.2, 1.32, 128], bearing: -0.023, pitch: 0.006, fov: 35 },
]
const evening = [
  { pos: [42.29, 14.4, 45.65], bearing: -0.996, pitch: 0.091, fov: 36.7 },
  { pos: [13.2, 1.85, 141], bearing: 0.094, pitch: 0.052, fov: 29.2 },
  { pos: [46.9, 1.55, 131], bearing: 0.009, pitch: 0.016, fov: 34 },
]
const request = new URLSearchParams(location.search)
function progress(message) {
  status.textContent = message
  document.title = 'Hennepin Avenue · ' + message
}
async function start() {
  progress('Starting WebGL…')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const render = film(renderer)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.08, 1700)
  progress('Reading surface textures…')
  const m = await materials()
  progress('Building island and bridge…')
  const structure = bridge(scene, m)
  const sign = landmark(scene, m)
  const land = await landscape(scene, m)
  progress('Preparing sky and water…')
  const sky = await atmosphere(scene, renderer, m, structure.fixtures)
  const views = [...document.querySelectorAll('[data-view]')]
  let presets = request.get('camera') === 'original' ? original : evening
  let index = 0,
    night = false,
    yaw = 0,
    pitch = 0,
    zoom = 1,
    drag = null,
    dirty = true
  const keys = new Set()
  function frame() {
    const p = presets[index]
    camera.aspect = innerWidth / innerHeight
    const portrait = Math.max(0, 1 - Math.min(1, camera.aspect / 1.6))
    const classic = presets === original
    const fov = classic
      ? p.fov * (1 + portrait * [1.25, 3.45, 1.86][index])
      : T.MathUtils.radToDeg(
          2 *
            Math.atan(
              Math.tan(T.MathUtils.degToRad(p.fov * 0.5)) *
                Math.max(1, [0.83, 1.3, 1.18][index] / camera.aspect),
            ),
        )
    camera.fov = Math.min(96, fov * zoom)
    const pan = classic
      ? portrait * [0.36, 0.046, -0.33][index]
      : T.MathUtils.smoothstep(portrait, 0, 0.71) * [0.2, -0.008, -0.167][index]
    camera.rotation.set(p.pitch + pitch, -p.bearing - yaw - pan, 0, 'YXZ')
    camera.updateProjectionMatrix()
    dirty = true
  }
  function resize() {
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.65, Math.sqrt(3000000 / (innerWidth * innerHeight))),
    )
    renderer.setSize(innerWidth, innerHeight)
    frame()
  }
  function select(i) {
    const framing = el('#framing')
    framing.textContent = presets === original ? 'Original' : 'Reframed'
    framing.setAttribute(
      'aria-label',
      'Camera framing, currently ' +
        framing.textContent +
        '. Switch to ' +
        (presets === original ? 'Reframed' : 'Original'),
    )
    document.body.dataset.framing = presets === original ? 'original' : 'evening'
    document.body.dataset.view = i
    index = i
    zoom = 1
    pitch = yaw = 0
    camera.position.set(...presets[i].pos)
    views.forEach((b, j) => b.setAttribute('aria-pressed', i === j))
    frame()
  }
  function switchFraming() {
    presets = presets === original ? evening : original
    select(index)
  }
  el('#framing').onclick = switchFraming
  function lighting(n) {
    document.body.classList.toggle('night', n)
    night = n
    el('#day').setAttribute('aria-pressed', !night)
    el('#night').setAttribute('aria-pressed', night)
    structure.setNight(n)
    sign(n)
    dirty = true
  }
  const hud = el('#hud')
  const menuModes = ['Off', 'Type', 'Cloud', 'Marquee']
  let mode = 0
  function cycleMenu() {
    mode = (mode + 1) % menuModes.length
    const menu = el('#sample')
    menu.hidden = mode === 0
    menu.className = menuModes[mode].toLowerCase()
    el('#mode').textContent = menuModes[mode]
    el('#menu').setAttribute('aria-label', 'Cycle menu preview, current ' + menuModes[mode])
    el('#response').textContent = ''
  }
  el('#menu').onclick = cycleMenu
  let feedbackTimer
  el('#sample').onclick = (e) => {
    const button = e.target.closest('button')
    if (!button) return
    clearTimeout(feedbackTimer)
    feedbackTimer = setTimeout(() => {
      el('#response').textContent = ''
    }, 1800)
    el('#response').textContent = button.textContent + ' · Layout preview only'
  }
  el('#hide').onclick = () => {
    hud.hidden = true
    canvas.focus()
  }
  views.forEach((b, i) => (b.onclick = () => select(i)))
  el('#day').onclick = () => lighting(false)
  el('#night').onclick = () => lighting(true)
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, yaw, pitch }
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    const speed = T.MathUtils.degToRad(camera.fov) / innerHeight
    yaw = T.MathUtils.clamp(drag.yaw - (e.clientX - drag.x) * speed, -0.68, 0.68)
    pitch = T.MathUtils.clamp(drag.pitch + (e.clientY - drag.y) * speed, -0.62, 0.62)
    frame()
  }
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) hud.hidden = false
    drag = null
  }
  canvas.onlostpointercapture = () => {
    drag = null
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom = T.MathUtils.clamp(zoom * Math.exp(e.deltaY * 0.0007), 0.64, 1.4)
    frame()
  }
  addEventListener('resize', resize)
  addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    const key = e.key.toLowerCase()
    keys.add(key)
    if (e.repeat) return
    if (/^[123]$/.test(key)) select(Number(key) - 1)
    if (key === 'n') lighting(!night)
    if (key === 'f') switchFraming()
    if (key === 'm') cycleMenu()
    if (key === 'h') hud.hidden = !hud.hidden
    if (key === 'escape') {
      hud.hidden = false
      select(index)
    }
  })
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  addEventListener('blur', () => keys.clear())
  function move(dt) {
    const forward = Number(keys.has('w')) - Number(keys.has('s'))
    const right = Number(keys.has('d')) - Number(keys.has('a'))
    if (!forward && !right) return
    const p = camera.position,
      a = -camera.rotation.y
    const velocity = V(
      Math.sin(a) * forward + Math.cos(a) * right,
      0,
      -Math.cos(a) * forward + Math.sin(a) * right,
    )
    p.addScaledVector(velocity.normalize(), dt * (index === 0 ? 2.6 : 5.4))
    if (index === 0) {
      p.z = T.MathUtils.clamp(p.z, 6, 75)
      p.x = T.MathUtils.clamp(p.x, walkEdge(p.z) + 0.47, walkEdge(p.z) + 4)
      const [, eye, station] = presets[0].pos
      p.y = eye + grade(p.z) - grade(station)
    } else p.clamp(V(-16, p.y, 53), V(88, p.y, 144))
    dirty = true
  }
  resize()
  const initial = ['close', 'river', 'underneath'].indexOf(request.get('view'))
  select(initial < 0 ? 1 : initial)
  lighting(request.get('light') === 'night')
  hud.hidden = request.get('hud') === 'off'
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let elapsed = 0,
    last = performance.now()
  function draw(now) {
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    move(dt)
    if (!still.matches) elapsed += dt
    if (still.matches && !dirty) return
    land(elapsed, night)
    structure.update(elapsed)
    sky(elapsed, night)
    render(scene, camera, night)
    dirty = false
  }
  progress('Rendering first frame…')
  draw(last)
  renderer.setAnimationLoop(draw)
  window.dispatchEvent(new Event('river-ready'))
}

start().catch((error) => {
  progress('Could not load the 3D study. ' + (error.message || error.type))
  console.error(error)
})
