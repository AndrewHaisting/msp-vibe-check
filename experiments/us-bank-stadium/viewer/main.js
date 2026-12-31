import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

const $ = selector => document.querySelector(selector)
const canvas = $('canvas')
const message = $('#status')
const presets = [500, 200, 50, 10, 1, 0.1]
const origin = new T.Vector3()
const pivot = new T.Vector3()
const surface = new T.Vector3()
const camera = new T.PerspectiveCamera(50, 1, .005, 4000)
camera.rotation.order = 'YXZ'
const scene = new T.Scene()
const assets = new Map()
let walking = false, instances = 0
const keys = new Set()
const loader = new GLTFLoader()
const ray = new T.Raycaster()
let renderer, composer, bloom, active, variants, drag
let night = false, flying = false, selected = false, dirty = true
const sun = new T.DirectionalLight(0xfff1d7)
sun.position.set(-4, 7, 5)
scene.add(sun)

function report(text = '') {
  message.hidden = !text
  message.textContent = text
}

function setup() {
  renderer = new T.WebGLRenderer({ canvas, antialias: true })
  scene.onBeforeRender = () => { instances = 0 }
  scene.onAfterRender = () => {
    const {calls, triangles} = renderer.info.render
    if ($('#stats').hidden) return
    $('#stats').textContent = calls + ' draws · ' + triangles.toLocaleString('en-US') + ' tris · ' + instances.toLocaleString('en-US') + ' GPU instances'
  }
  renderer.toneMapping = T.ACESFilmicToneMapping
  const pmrem = new T.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room).texture
  room.dispose()
  pmrem.dispose()
  composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  bloom = new UnrealBloomPass(new T.Vector2(1, 1), .38, .25, .84)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  resize()
  window.addEventListener('resize', resize)
}

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight, false)
  composer.setPixelRatio(renderer.getPixelRatio())
  composer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  dirty = true
}

function buttons(name, index) {
  Array.from($(name).children).forEach((b, i) => b.setAttribute('aria-pressed', i === index))
}

function light(value) {
  night = value
  scene.environmentIntensity = night ? .11 : .75
  scene.background = new T.Color(night ? 0x101830 : 0xabc5d8)
  sun.intensity = night ? .18 : 2.35
  sun.color.set(night ? 0x9fbaff : 0xfff1d7)
  bloom.enabled = night
  for (const { emitters } of assets.values()) {
    for (const [material, intensity] of emitters) material.emissiveIntensity = night ? intensity : 0
  }
  buttons('#lights', Number(night))
  dirty = true
}

async function load(key) {
  const { scene: model } = await loader.loadAsync('/' + key + '.glb', event => {
    if (!event.total) return
    const percent = Math.floor(event.loaded * 100 / event.total)
    report(percent === 100 ? 'Preparing ' + key + '…' : 'Loading ' + key + ' · ' + percent + '%')
  })
  const emitters = new Map()
  model.traverse(node => {
    if (node.isLight) node.visible = false
    if (node.isInstancedMesh) node.onBeforeRender = () => { instances += node.count }
    if (node.material) {
      for (const material of [node.material].flat()) {
        if (material.transparent) material.depthWrite = false
        if (material.emissive) emitters.set(material, material.emissiveIntensity)
      }
    }
  })
  const bounds = new T.Box3().setFromObject(model)
  if (bounds.isEmpty()) throw Error(key + ' has no visible geometry')
  model.visible = false
  scene.add(model)
  assets.set(key, { model, emitters, bounds })
}

function show(key) {
  if (!assets.has(key)) throw Error('No model ' + key)
  for (const [id, asset] of assets) asset.model.visible = id === key
  active = key
  let root = assets.get(key).model
  while (root.children.length === 1 && !root.isMesh && !root.children[0].isMesh) root = root.children[0]
  $('#sections').replaceChildren(...root.children.map((node, i) => {
    const label = document.createElement('label')
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.checked = node.visible
    input.onchange = () => {
      node.visible = input.checked
      selected = false
      dirty = true
    }
    label.append(input, node.name || node.material?.name || 'Section ' + (i + 1))
    return label
  }))
  buttons('#variants', variants.indexOf(key))
  dirty = true
}

function moveTo(center, offset) {
  pivot.copy(center)
  camera.position.copy(center).add(offset)
  camera.lookAt(pivot)
  dirty = true
}

function fit() {
  const sphere = assets.get(active).bounds.getBoundingSphere(new T.Sphere())
  const angle = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.min(1, camera.aspect))
  moveTo(sphere.center, new T.Vector3(0, 0, 1.06 * sphere.radius / Math.sin(angle)))
  selected = false
}

function sample(x, y) {
  camera.updateMatrixWorld()
  ray.setFromCamera({ x: 2 * x / innerWidth - 1, y: 1 - 2 * y / innerHeight }, camera)
  const hit = ray.intersectObject(assets.get(active).model).find(({object}) => {
    for (let node = object; node; node = node.parent) if (!node.visible) return false
    return true
  })
  if (!hit) return false
  surface.copy(hit.point)
  selected = true
  return true
}

function preset(distance) {
  if (!presets.includes(distance)) throw Error('Unsupported distance')
  const offset = camera.position.clone().sub(pivot).setLength(distance)
  if (distance >= 10) {
    selected = false
    moveTo(origin, offset)
  } else {
    if (!selected && !sample(innerWidth / 2, innerHeight / 2)) {
      throw Error('Double-click a visible surface first')
    }
    moveTo(surface, offset)
  }
}

function pose() {
  return { eye: camera.position.toArray(), target: pivot.toArray(), selected }
}

function restore({ eye, target, selected: picked = true }) {
  if (![eye, target].every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))) throw Error('Invalid pose')
  const point = new T.Vector3(...target)
  const offset = new T.Vector3(...eye).sub(point)
  if (offset.length() < .002) throw Error('Eye too close to target')
  selected = picked
  surface.copy(point)
  moveTo(point, offset)
}

function mode(value) {
  walking = value === 2
  flying = Boolean(value)
  if (walking && selected) {
    const forward = camera.getWorldDirection(new T.Vector3()).setY(0)
    if (forward.lengthSq() < .00001) forward.set(0,0,-1)
    const eye = surface.clone().add(new T.Vector3(0,1.65,0))
    moveTo(eye.clone().add(forward.normalize()), forward.negate())
    selected = false
  }
  buttons('#mode', Number(value))
  dirty = true
}

function rotate(dx, dy) {
  const offset = camera.position.clone().sub(pivot)
  const angles = new T.Spherical().setFromVector3(offset)
  angles.theta -= dx * .005
  angles.phi += (flying ? 1 : -1) * dy * .005
  offset.setFromSpherical(angles.makeSafe())
  if (flying) {
    selected = false
    pivot.copy(camera.position).sub(offset)
  }
  moveTo(pivot, offset)
}

function fly(dt) {
  const direction = new T.Vector3(
    Number(keys.has('d')) - Number(keys.has('a')),
    Number(keys.has('e')) - Number(keys.has('q')),
    Number(keys.has('s')) - Number(keys.has('w')),
  )
  if (!direction.lengthSq()) return
  if (walking) direction.y = 0
  const vertical = direction.y
  direction.setY(0)
  if (walking) direction.applyAxisAngle(new T.Vector3(0,1,0),camera.rotation.y)
  else direction.applyQuaternion(camera.quaternion)
  direction.y += vertical
  const speed = walking ? 1.7 : T.MathUtils.clamp(camera.position.distanceTo(pivot) * .65, .15, 30)
  const delta = direction.setLength(dt * speed * (keys.has('shift') ? 5 : 1))
  camera.position.add(delta)
  pivot.add(delta)
  selected = false
  dirty = true
}

function draw() {
  const distance = camera.position.distanceTo(pivot)
  camera.near = flying ? .025 : T.MathUtils.clamp(distance / 100, .002, .25)
  camera.updateProjectionMatrix()
  if (night) composer.render()
  else renderer.render(scene, camera)
  buttons('#distance', presets.findIndex(d => Math.abs(d - distance) < .0001 && (d < 10 ? selected : pivot.equals(origin))))
  $('#measure').textContent = (distance < 1 ? (distance * 100).toFixed(1) + ' cm' : distance.toFixed(2) + ' m') + ' · ' + (selected ? 'surface' : pivot.equals(origin) ? 'center' : 'pivot')
  dirty = false
}

function screenshot() {
  draw()
  return canvas.toDataURL('image/png')
}

let timer
function notify(text) {
  clearTimeout(timer)
  report(text)
  timer = setTimeout(() => report(), 2300)
}

function attach() {
  function button(parent, text, action) {
    const b = document.createElement('button')
    b.textContent = text
    b.onclick = action
    $(parent).append(b)
  }
  for (const id of variants) button('#variants', id, () => show(id))
  $('#variants').hidden = variants.length < 2
  for (const d of presets) button('#distance', d < 1 ? '10 cm' : d + ' m', () => {
    try { preset(d) } catch (e) { notify(e.message) }
  })
  $('#fit').onclick = fit
  $('#help').onclick = () => $('aside').hidden = !$('aside').hidden
  $('#save').onclick = () => {
    const a = document.createElement('a')
    a.href = screenshot()
    a.download = active + '-' + (night ? 'night' : 'day') + '.png'
    a.click()
  }
  for (const [name, action] of [['#mode', mode], ['#lights', light]]) {
    for (const [i, b] of Array.from($(name).children).entries()) b.onclick = () => action(name === '#mode' ? i : Boolean(i))
  }
  canvas.onpointerdown = event => {
    canvas.setPointerCapture(event.pointerId)
    document.activeElement.blur()
    drag = event
  }
  canvas.onlostpointercapture = () => drag = null
  canvas.onpointermove = event => {
    if (!drag) return
    rotate(event.clientX - drag.clientX, event.clientY - drag.clientY)
    drag = event
  }
  canvas.onwheel = event => {
    event.preventDefault()
    if (walking) return
    const offset = camera.position.clone().sub(pivot)
    const distance = T.MathUtils.clamp(offset.length() * Math.exp(event.deltaY * .0015), .02, 1500)
    moveTo(pivot, offset.setLength(distance))
  }
  canvas.ondblclick = event => {
    if (!sample(event.clientX, event.clientY)) return notify('Select a visible surface')
    moveTo(surface, camera.position.clone().sub(surface))
    mode(false)
    notify('Surface selected · Choose 1 m or 10 cm')
  }
  window.onblur = () => keys.clear()
  window.onkeyup = e => keys.delete(e.key.toLowerCase())
  window.onkeydown = e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    const key = e.key.toLowerCase()
    keys.add(key)
    if (key === 'tab' && e.target === document.body && variants.length > 1) {
      e.preventDefault()
      show(variants.find(id => id !== active))
    }
    if (key === 'f') fit()
    if (key === 'h') document.body.classList.toggle('clean')
    if (key === 'n') light(!night)
    if (key === 'escape') $('aside').hidden = true
  }
}

async function start() {
  setup()
  variants = await (await fetch('/assets.json')).json()
  const blind = variants[0] === 'A'
  if (blind) {
    $('#stats').hidden = true
    $('.brand small').textContent = 'BLIND'
  }
  for (const id of variants) {
    report('Loading ' + id + '…')
    await load(id)
  }
  attach()
  show(variants[0])
  if (blind) {
    const views = {
      Aerial: [[-310,175,245],[0,32,0]],
      Plaza: [[-190,18.3,45],[-120,40,6]],
      Gate: [[-132,18.3,18],[-118,19,20]],
      Concourse: [[-92.46,18.25,-53.7],[-47,18.6,-79.1]],
      Suite: [[1.2,18.25,-73.25],[-1,17.6,-80.6]],
      Bowl: [[92,32,6],[-70,20,0]],
      Roof: [[50,275,-175],[0,45,0]]
    }
    const nav = document.createElement('nav')
    nav.id = 'views'
    for (const [name,[eye,target]] of Object.entries(views)) {
      const b = document.createElement('button')
      b.textContent = name
      b.onclick = () => { mode(false); restore({eye,target,selected:false}); b.blur() }
      nav.append(b)
    }
    $('#mode').after(nav)
    nav.firstChild.click()
  } else fit()
  mode(false)
  light(false)
  draw()
  report()
  window.inspector = { variants, show, pose, restore, light, preset, fit, screenshot, draw }
  let last = performance.now()
  renderer.setAnimationLoop(now => {
    fly(Math.min(.05, (now - last) / 1000))
    last = now
    if (dirty) draw()
  })
}

start().catch(error => {
  console.error(error)
  window.loadError = error.message
  report('Could not open viewer · ' + error.message)
})
