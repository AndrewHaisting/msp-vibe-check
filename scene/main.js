import * as T from 'three'
import { materials, V } from './model.js'
import { bridge, edge, deck } from './bridge.js'
import { landmark } from './sign.js'
import { landscape } from './landscape.js'
import { atmosphere } from './atmosphere.js'

const el = (s) => document.querySelector(s),
  canvas = el('canvas'),
  status = el('#status')
const presets = [
  { pos: [edge + 2.83, deck + 1.62, 45.6], bearing: -1.004, pitch: 0.026, fov: 33 },
  { pos: [4, 2.8, 139], bearing: 0.157, pitch: 0.057, fov: 24 },
  { pos: [51.2, 1.32, 128], bearing: -0.023, pitch: 0.006, fov: 35 },
]
function progress(message) {
  status.textContent = message
  document.title = 'Hennepin Avenue · ' + message
}
async function start() {
  progress('Starting WebGL…')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.08, 1700)
  progress('Reading surface textures…')
  const m = await materials()
  progress('Building island and bridge…')
  const structure = bridge(scene, m)
  const sign = landmark(scene, m)
  const land = landscape(scene, m)
  progress('Preparing sky and water…')
  const sky = await atmosphere(scene, renderer, m, structure.fixtures)
  const views = [...document.querySelectorAll('[data-view]')]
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
    camera.fov = Math.min(
      96,
      p.fov * (1 + portrait * (index === 0 ? 1.25 : index === 1 ? 3.45 : 1.86)) * zoom,
    )
    camera.rotation.set(
      p.pitch + pitch,
      -p.bearing - yaw - portrait * [0.36, 0.046, -0.33][index],
      0,
      'YXZ',
    )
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
    document.body.dataset.view = i
    index = i
    zoom = 1
    pitch = yaw = 0
    camera.position.set(...presets[i].pos)
    views.forEach((b, j) => b.setAttribute('aria-pressed', i === j))
    frame()
  }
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
    if (index === 0) p.clamp(V(edge + 0.66, p.y, 6), V(edge + 3.9, p.y, 75))
    else p.clamp(V(-16, p.y, 53), V(88, p.y, 144))
    dirty = true
  }
  resize()
  select(0)
  lighting(false)
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let elapsed = 0,
    last = performance.now()
  function draw(now) {
    if (!dirty && !keys.size && now - last < 1000 / 36) return
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    move(dt)
    if (!still.matches) elapsed += dt
    if (still.matches && !dirty) return
    land(elapsed, night)
    sky(elapsed, night)
    renderer.render(scene, camera)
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
