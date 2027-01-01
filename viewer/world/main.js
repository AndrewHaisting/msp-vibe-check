import { PerspectiveCamera, Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createFlight } from './flight.js'
import { survey } from './survey.js'
import { renderWorld } from '../../renderer/world.js'

const debug = new URLSearchParams(location.search).has('debug')
document.body.classList.toggle('debug', debug)
const canvas = document.querySelector('canvas')
const grid = document.querySelector('input')
const output = document.querySelector('output')
const lod = document.querySelector('#lod')
const nav = document.querySelector('nav')
const orbit = document.querySelector('#orbit')
const hint = document.querySelector('#hint')
const speedLabel = document.querySelector('#speed')
const headingLabel = document.querySelector('#heading')
const needle = document.querySelector('#needle')
const elevationLabel = document.querySelector('#elevation')
const bearings = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
const camera = new PerspectiveCamera(50, 1, .1, 12000)
camera.rotation.order = 'YXZ'
const controls = new OrbitControls(camera, canvas)
controls.enabled = false
const direction = new Vector3()
const flight = createFlight(camera, canvas, { onLock: updateMode })

function instruments(speed) {
  const degrees = -camera.rotation.y * 180 / Math.PI
  const bearing = (Math.round(degrees) % 360 + 360) % 360
  const cardinal = bearings[Math.round(bearing / 45) % 8]
  const heading = String(bearing).padStart(3, '0') + '° ' + cardinal
  if (headingLabel.textContent !== heading) {
    headingLabel.textContent = heading
    needle.style.transform = 'rotate(' + bearing + 'deg)'
  }
  const elevation = Number(camera.position.y.toFixed(1)) + ' m'
  if (elevationLabel.textContent !== elevation) elevationLabel.textContent = elevation
  const reading = Number((speed * 2.236936292).toFixed(1)) + ' mph'
  if (speedLabel.textContent !== reading) speedLabel.textContent = reading
}

function updateMode() {
  const locked = document.pointerLockElement === canvas
  document.body.classList.toggle('locked', locked)
  orbit.setAttribute('aria-pressed', controls.enabled)
  hint.textContent = controls.enabled
    ? 'Drag to orbit · Scroll to zoom · WASD resumes flight'
    : locked
      ? 'Move mouse to look · Click or Esc to release · Scroll to zoom'
      : 'Click to lock mouse · Drag to look · Scroll to zoom'
}

function setOrbit(enabled) {
  controls.enabled = enabled
  flight.setEnabled(!enabled)
  if (enabled && document.pointerLockElement) document.exitPointerLock()
  updateMode()
}

orbit.onclick = () => {
  if (!controls.enabled) {
    const distance = camera.position.distanceTo(controls.target)
    controls.target.copy(camera.position).addScaledVector(camera.getWorldDirection(direction), distance)
  }
  setOrbit(!controls.enabled)
}

document.querySelector('aside').addEventListener('click', event => {
  if (event.detail > 0) document.activeElement?.blur()
})

function preset(button, eye, target, widthRatio = 1) {
  let pressed
  button.onpointerdown = event => { pressed = event.timeStamp }
  button.oncontextmenu = event => event.preventDefault()
  button.onclick = event => {
    const held = event.detail > 0 && event.timeStamp - pressed >= 450
    if (!event.altKey && !held) {
      camera.position.copy(eye).sub(target).multiplyScalar(Math.max(1, widthRatio * innerHeight / innerWidth)).add(target)
      flight.resetZoom()
    }
    controls.target.copy(target)
    camera.lookAt(target)
    flight.stop()
    for (const item of nav.children) item.setAttribute('aria-pressed', item === button)
  }
}
setOrbit(false)
preset(nav.firstElementChild, new Vector3(-1300, 1050, 540), new Vector3(), 1.25)
preset(nav.children[1], new Vector3(0, 2450, .1), new Vector3(), .55)
camera.position.set(39.3, 21.8, 622.77)
controls.target.set(98.2, 61.3, 634.22)
camera.lookAt(controls.target)
let annotate
const draw = renderWorld(canvas, camera, debug && ((places, origin) => {
  annotate = survey(document.querySelector('#survey'), places, origin)
  for (const { label, eye, target } of places) {
    const button = document.createElement('button')
    button.textContent = label
    preset(button, eye, target)
    nav.append(button)
  }
}), debug && ((text, levels) => {
  if (output.textContent !== text) output.textContent = text
  const reading = levels ? 'LOD · ' + levels : ''
  if (lod.textContent !== reading) {
    lod.textContent = reading
    lod.hidden = !levels
  }
}))

let last = 0
function animate(now) {
  const dt = Math.min((now - last) / 1000, .1)
  last = now
  if (controls.enabled && flight.wantsToMove()) setOrbit(false)
  let speed = 0
  if (!controls.enabled) {
    const step = flight.advance(dt)
    controls.target.add(step)
    if (dt > 0) speed = step.length() / dt
  }
  instruments(speed)
  draw(debug && grid.checked)
  annotate?.(camera, grid.checked)
  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
