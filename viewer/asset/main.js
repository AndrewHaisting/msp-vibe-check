import * as T from 'three'
import { renderAsset } from '../../renderer/asset.js'

const $ = selector => document.querySelector(selector)
const canvas = $('canvas')
const message = $('#status')
const presets = [500, 200, 50, 10, 1, 0.1]
const origin = new T.Vector3()
const pivot = new T.Vector3()
const surface = new T.Vector3()
const camera = new T.PerspectiveCamera(50, 1, .005, 4000)
camera.rotation.order = 'YXZ'
const keys = new Set()
let view, active, variants, drag, walking = false
let night = false, flying = false, selected = false, dirty = true

function report(text = '') {
  message.hidden = !text
  message.textContent = text
}

function resize() {
  view.resize(innerWidth, innerHeight, devicePixelRatio)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  dirty = true
}

function buttons(name, index) {
  Array.from($(name).children).forEach((b, i) => b.setAttribute('aria-pressed', i === index))
}

function light(value) {
  night = value
  view.light(night)
  buttons('#lights', Number(night))
  dirty = true
}

async function load(key) {
  await view.load(key, '/' + key + '.glb', event => {
    if (!event.total) return
    const percent = Math.floor(event.loaded * 100 / event.total)
    report(percent === 100 ? 'Preparing ' + key + '…' : 'Loading ' + key + ' · ' + percent + '%')
  })
}

function show(key) {
  const sections = view.show(key)
  active = key
  $('#sections').replaceChildren(...sections.map(section => {
    const label = document.createElement('label')
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.checked = section.visible
    input.onchange = () => {
      section.setVisible(input.checked)
      selected = false
      dirty = true
    }
    label.append(input, section.name)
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
  const sphere = view.bounds().getBoundingSphere(new T.Sphere())
  const angle = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.min(1, camera.aspect))
  moveTo(sphere.center, new T.Vector3(0, 0, 1.06 * sphere.radius / Math.sin(angle)))
  selected = false
}

function sample(x, y) {
  const point = view.sample(2 * x / innerWidth - 1, 1 - 2 * y / innerHeight)
  if (!point) return false
  surface.copy(point)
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
  view.draw()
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
  view = renderAsset(canvas, camera, ({ calls, triangles, instances }) => {
    $('#stats').textContent = calls + ' draws · ' + triangles.toLocaleString('en-US') + ' tris · ' + instances.toLocaleString('en-US') + ' GPU instances'
  })
  resize()
  window.addEventListener('resize', resize)
  variants = await (await fetch('/assets.json')).json()
  for (const id of variants) {
    report('Loading ' + id + '…')
    await load(id)
  }
  attach()
  show(variants[0])
  fit()
  mode(false)
  light(false)
  draw()
  report()
  window.inspector = { variants, show, pose, restore, light, preset, fit, screenshot, draw }
  let last = performance.now()
  function animate(now) {
    fly(Math.min(.05, (now - last) / 1000))
    last = now
    if (dirty) draw()
    requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
}

start().catch(error => {
  console.error(error)
  window.loadError = error.message
  report('Could not open viewer · ' + error.message)
})
