import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { landmark, signCenter } from 'river/sign.js'
import { materials, surface, V } from 'river/model.js'
import { centerY, tilt } from 'river/cap.js'
import { toSun } from 'river/sky.js'
import { stableShadows } from 'river/shadows.js'
import { outer, station, rail, grade } from 'river/alignment.js'
import { lamps, channelLights } from 'river/lamps.js'
import { streetLighting } from 'river/streetlights.js'
import { walkway } from 'river/walkway.js'
import { girders } from 'river/girders.js'
import { supports } from 'river/supports.js'
import { towers } from 'river/towers.js'
import { suspension } from 'river/suspension.js'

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

// Idle callbacks can fire between frames of a momentum scroll. Wait
// for a short quiet period before starting another construction batch.
let lastScroll = performance.now()
window.addEventListener('scroll', () => { lastScroll = performance.now() }, { passive: true })
async function idle() {
  while (performance.now() - lastScroll < 100) {
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  await new Promise(resolve => {
    if (window.requestIdleCallback) requestIdleCallback(resolve, { timeout: 180 })
    else requestAnimationFrame(() => setTimeout(resolve, 0))
  })
}

// Assemble the pinned bridge in local coordinates, yielding between
// batches so scrolling and the four still views remain responsive.
async function bridge(scene, finishes, wanted) {
  const night = { value: 0 }, time = { value: 0 }
  await idle()
  if (!wanted()) return
  const bulbs = lamps(scene)
  channelLights(bulbs, finishes)
  streetLighting(bulbs, night)
  walkway(scene, finishes, night)
  await idle()
  girders(scene, finishes, night, time)
  await idle()
  supports(scene, finishes, night, time)
  const caps = towers(scene, finishes, bulbs, night)
  suspension(scene, finishes, bulbs, night)
  const light = bulbs.finish()
  function setNight(on) {
    night.value = Number(on)
    caps(on)
    light(on)
  }
  const details = []
  for (const mesh of scene.children) {
    const shape = mesh.geometry
    const curl = shape.name === 'scrollwork'
    const bolt = shape.type === 'CylinderGeometry' && shape.parameters.height < 0.05
    if (!curl && !bolt) continue
    mesh.computeBoundingBox()
    details.push({ mesh, range: curl ? 65 : 40 })
  }
  // The river scene normally draws lamp halos over an opaque sky.
  // On the transparent canvas, let their brightness drive coverage.
  scene.traverse(({ material }) => {
    if (material?.blending !== T.AdditiveBlending) return
    material.premultipliedAlpha = true
    material.fragmentShader = material.fragmentShader.replace(
      'vec4(tint*glow,1.)', 'vec4(tint*glow,clamp(glow,0.,1.))',
    )
  })
  // Frame the approach spans as well as the towers. The near end projects
  // wider, so aim beyond midspan and slightly below the roadway.
  const center = V(0, 12, station(12.5))
  return {
    center, setNight,
    // Only draw subpixel fasteners and ironwork near the camera.
    detail(camera) {
      for (const { mesh, range } of details) {
        mesh.visible = mesh.boundingBox.distanceToPoint(camera.position) < range
      }
    },
    home: [V(0, 10, 131), -0.69, 0.48, 498, 22],
    decks: [V(0, 10, station(12)), 0, -0.31, 27],
    clamp: [V(-outer - 0.16, 18.73, station(8) + 0.06), -0.97, 0.15, 3.01],
    rail: [V(-rail, grade(70) + 1.055, 70), 1, 0.11, 2.14],
  }
}

let renderer, camera, orbit, active
const cache = new Map()
let pendingFrame
function render(model) {
  model.detail?.(camera)
  renderer.render(model.scene, camera)
}
async function create(name, wanted) {
  const scene = new T.Scene()
  const view = name === 'sign' ? sign(scene, renderer) : await bridge(scene, await materials(), wanted)
  if (!view) return
  const fullSpan = name === 'bridge'
  const sun = new T.DirectionalLight(fullSpan ? 0xf7fbff : 0xffebd1, 4.1)
  sun.target.position.copy(view.center)
  const extent = fullSpan ? 176 : 24
  sun.position.copy(sun.target.position).addScaledVector(toSun, extent * 2.3)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -extent, right: extent, bottom: -extent, top: extent, near: 1, far: extent * 4.4 })
  sun.shadow.mapSize.setScalar(fullSpan && innerWidth > 850 ? 2048 : 1024)
  sun.shadow.normalBias = 0.02
  const ambient = fullSpan
    ? new T.HemisphereLight(0xc1e1ff, 0xf6efff)
    : new T.HemisphereLight(0xe0efff, 0xffe6ca)
  const rim = new T.DirectionalLight(0xc0deff, 2.35)
  rim.position.set(14, -20, -12)
  scene.add(sun, sun.target, ambient, rim)
  stableShadows(scene)
  if (fullSpan) {
    await idle()
    await renderer.compileAsync(scene, camera)
    await idle()
  }
  return {
    ...view,
    scene,
    light(n) {
      view.setNight?.(n)
      sun.intensity = n ? 0.22 : 4.1
      ambient.intensity = fullSpan ? (n ? 1.35 : 2.55) : (n ? 0.4 : 1.65)
      const bridgeNight = n && fullSpan
      rim.color.set(bridgeNight ? 0x72caff : 0xc0deff)
      rim.intensity = bridgeNight ? 2.9 : n ? 0.5 : 2.35
    },
  }
}

export async function inspectModel(item, wanted) {
  const name = item.dataset.model
  const viewport = item.querySelector('.viewport')
  const tools = item.querySelector('.tools')
  // Creating a WebGL context can be the most expensive part on a phone.
  if (!renderer) await idle()
  if (!wanted()) return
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
    orbit.rotateSpeed = 0.74
    orbit.addEventListener('change', () => {
      if (!active || pendingFrame) return
      pendingFrame = requestAnimationFrame(() => {
        pendingFrame = null
        if (active) render(active)
      })
    })
  }
  if (!cache.has(name)) cache.set(name, create(name, wanted).catch(error => {
    cache.delete(name)
    throw error
  }))
  const model = await cache.get(name)
  if (!model) {
    cache.delete(name)
    return
  }
  if (!wanted() || active) return
  camera.far = name === 'bridge' ? 1300 : 350
  camera.near = name === 'bridge' ? 0.14 : 0.045
  orbit.maxDistance = name === 'bridge' ? 850 : 128
  orbit.minDistance = 0.42
  const canvas = renderer.domElement
  const poster = item.querySelector('.poster')
  const lights = tools.querySelectorAll('[data-light]')
  const focus = tools.querySelector('[data-tool=focus]')
  const views = item.querySelector('.bridge-views')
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
  function aim([target, yaw, elevation, distance, fov = 32]) {
    camera.fov = fov
    camera.updateProjectionMatrix()
    orbit.target.copy(target)
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - elevation, yaw).add(target)
    orbit.update()
    if (active !== model) render(model)
  }
  function resize() {
    const w = viewport.clientWidth,
      h = viewport.clientHeight
    const ratio = Math.min(devicePixelRatio, name === 'bridge' && innerWidth <= 850 ? 1.5 : 2)
    if (canvas.width === Math.floor(w * ratio) && canvas.height === Math.floor(h * ratio) && active === model) return
    renderer.setDrawingBufferSize(w, h, ratio)
    // Extend the view below the original framing to leave room for the controls.
    const inset = parseFloat(getComputedStyle(viewport).paddingBottom)
    camera.setViewOffset(w, h - inset, 0, 0, w, h)
    if (active === model) render(model)
  }
  function selectView() {
    const button = views?.querySelector('[aria-pressed=true]')
    aim(button ? model[button.dataset.view] : model.home)
  }
  views?.addEventListener('click', selectView)
  resize()
  selectView()
  active = model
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
    if (views) views.querySelector('[data-view=home]').click()
    else {
      aim(model.home)
      focus.setAttribute('aria-pressed', false)
    }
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
    cancelAnimationFrame(pendingFrame)
    pendingFrame = null
    canvas.removeEventListener('webglcontextlost', stop)
    canvas.remove()
    canvas.onkeydown = tools.onclick = null
    tools.hidden = true
    viewport.classList.remove('lit')
    views?.removeEventListener('click', selectView)
    focus?.setAttribute('aria-pressed', false)
    poster.hidden = false
    active = null
  }
  return stop
}
