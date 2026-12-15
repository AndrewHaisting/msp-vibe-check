import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { landmark, signCenter } from 'river/sign.js'
import { surface, V } from 'river/model.js'
import { centerY, tilt } from 'river/cap.js'
import { toSun } from 'river/sky.js'
import { stableShadows } from 'river/shadows.js'
import { assembly, directions, station, grade, pitch } from 'river/alignment.js'
import { framing, service, stiffeners } from 'river/girders.js'

function sign(scene, renderer) {
  const center = signCenter.clone()
  const setNight = landmark(
    scene,
    { mortar: surface(0xacaaa5), dark: surface(0x18252a), rust: surface(0x402f28) },
    renderer,
  )
  const root = scene.children[0]
  // Letter I in the rotated GRAIN BELT line. Target its face, not the truss.
  const letter = V(-1.73, 0.85, 0.44)
    .applyAxisAngle(V(0, 0, 1), tilt)
    .add(V(0, centerY, 0))
  root.localToWorld(letter)
  return { center, setNight, home: [center, 0.65, 0.095, 37], focus: [letter, 0.98, 0.28, 0.82] }
}
function bridge(scene) {
  const j = 11,
    z = station(j + 0.5)
  const steel = surface(0x568699, { metalness: 0.28, roughness: 0.52 })
  const deck = surface(0xa59889)
  for (const side of directions) {
    const parts = assembly(scene)
    stiffeners(parts, steel, side, j, new T.Color(1, 1, 1))
    framing(parts, steel, side, j)
    service(parts, steel, side, j)
    // A cut slab closes each of the two original steel assemblies.
    parts.run(deck, side * 11.1, -0.207, z, 21.21, 0.408, pitch)
    parts.finish()
  }
  const center = V(0, grade(z) - 1.4, z)
  return { center, home: [center, 0.66, -0.84, 68], focus: [center, 0.14, -0.48, 18] }
}

let renderer, camera, orbit, active
const cache = new Map()
function create(name) {
  const scene = new T.Scene()
  const view = name === 'sign' ? sign(scene, renderer) : bridge(scene)
  const sun = new T.DirectionalLight(0xffebd1, 4.1)
  sun.target.position.copy(view.center)
  sun.position.copy(view.center).addScaledVector(toSun, 55)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -24, right: 24, bottom: -24, top: 24, near: 1, far: 105 })
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.02
  const ambient = new T.HemisphereLight(0xe0efff, 0xffe6ca, 1.65)
  const rim = new T.DirectionalLight(0xc0deff, 2.35)
  rim.position.set(14, -20, -12)
  scene.add(sun, sun.target, ambient, rim)
  stableShadows(scene)
  return {
    ...view,
    scene,
    light(n) {
      view.setNight?.(n)
      sun.intensity = n ? 0.22 : 4.1
      ambient.intensity = n ? 0.4 : 1.65
      // The isolated bridge has no lamps of its own. Keep its steel visible
      // against the night background with cool reflected light from below.
      const bridgeNight = n && name === 'bridge'
      rim.color.set(bridgeNight ? 0x72caff : 0xc0deff)
      rim.intensity = bridgeNight ? 2.9 : n ? 0.5 : 2.35
    },
  }
}

export function inspectModel(item) {
  const name = item.dataset.model
  const viewport = item.querySelector('.viewport')
  const tools = item.querySelector('.tools')
  if (!renderer) {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    camera = new T.PerspectiveCamera(32, 1, 0.045, 350)
    orbit = new OrbitControls(camera, renderer.domElement)
    // Let readers scroll the report over the model. Trackpad pinches still zoom.
    renderer.domElement.addEventListener('wheel', event => {
      if (!event.ctrlKey) event.stopImmediatePropagation()
    }, { capture: true })
    renderer.domElement.style.touchAction = 'pan-y'
    orbit.enablePan = false
    orbit.touches.TWO = T.TOUCH.DOLLY_PAN
    orbit.maxDistance = 128
    orbit.rotateSpeed = 0.74
    orbit.addEventListener('change', () => {
      if (active) renderer.render(active.scene, camera)
    })
  }
  if (!cache.has(name)) cache.set(name, create(name))
  const model = (active = cache.get(name))
  orbit.minDistance = name === 'sign' ? 0.42 : 1.3
  const canvas = renderer.domElement
  const poster = item.querySelector('.poster')
  const lights = tools.querySelectorAll('[data-light]')
  const focus = tools.querySelector('[data-tool=focus]')
  canvas.tabIndex = 0
  canvas.setAttribute(
    'aria-label',
    name + ' model. Arrow keys rotate, plus and minus zoom, Home resets.',
  )
  function setLighting(light) {
    const night = light === 'night'
    model.light(night)
    viewport.classList.toggle('lit', night)
    for (const button of lights) button.setAttribute('aria-pressed', button.dataset.light === light)
  }
  setLighting(tools.querySelector('[data-light][aria-pressed=true]').dataset.light)
  renderer.shadowMap.needsUpdate = true
  function aim([target, yaw, elevation, distance]) {
    orbit.target.copy(target)
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - elevation, yaw).add(target)
    orbit.update()
    renderer.render(model.scene, camera)
  }
  function resize() {
    const w = viewport.clientWidth,
      h = viewport.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    // Extend the view below the original framing to leave room for the controls.
    const inset = parseFloat(getComputedStyle(viewport).paddingBottom)
    camera.setViewOffset(w, h - inset, 0, 0, w, h)
    renderer.render(model.scene, camera)
  }
  aim(model.home)
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(viewport)
  viewport.insertBefore(canvas, tools)
  poster.hidden = true
  tools.hidden = false
  function zoom(factor) {
    const d = camera.position.sub(orbit.target)
    d.multiplyScalar(factor).add(orbit.target)
    orbit.update()
  }
  function reset() {
    aim(model.home)
    focus.setAttribute('aria-pressed', false)
  }
  tools.onclick = (event) => {
    const button = event.target.closest('button')
    if (!button) return
    if (button.dataset.light) {
      setLighting(button.dataset.light)
      renderer.render(model.scene, camera)
      return
    }
    switch (button.dataset.tool) {
      case 'reset':
        reset()
        break
      case 'focus':
        aim(model.focus)
        focus.setAttribute('aria-pressed', true)
        break
      case 'in':
        zoom(0.73)
        break
      case 'out':
        zoom(1.37)
        break
    }
  }
  canvas.onkeydown = (e) => {
    const move = { ArrowRight: [0.14, 0], ArrowLeft: [-0.14, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[
      e.key
    ]
    if (move) {
      const angle = new T.Spherical().setFromVector3(camera.position.sub(orbit.target))
      angle.theta += move[0]
      angle.phi = T.MathUtils.clamp(angle.phi + move[1], 0.05, Math.PI - 0.05)
      camera.position.setFromSpherical(angle).add(orbit.target)
      orbit.update()
    } else if (e.key === '+' || e.key === '=') zoom(0.8)
    else if (e.key === '-') zoom(1.25)
    else if (e.key === 'Home') reset()
    else return
    e.preventDefault()
  }
  canvas.addEventListener('webglcontextlost', stop)
  function stop() {
    if (active !== model) return
    observer.disconnect()
    canvas.removeEventListener('webglcontextlost', stop)
    canvas.remove()
    canvas.onkeydown = tools.onclick = null
    tools.hidden = true
    viewport.classList.remove('lit')
    focus.setAttribute('aria-pressed', false)
    poster.hidden = false
    active = null
  }
  return stop
}
