import { PerspectiveCamera, Vector3 } from 'three'
import { renderWorld } from '../../renderer/world.js'
import { createFlight } from './flight.js'
import { instruments } from './instruments.js'

const canvas = document.querySelector('canvas')
const camera = new PerspectiveCamera(50, 1, .1, 12000)
camera.rotation.order = 'YXZ'
camera.position.set(39.3, 21.8, 622.77)
const target = new Vector3(98.2, 61.3, 634.22)
camera.lookAt(target)

const flight = createFlight(camera, canvas)
let debug
if (location.pathname === '/debug' || location.pathname === '/debug/') {
  const { enableDebug } = await import('./debug.js')
  debug = enableDebug(canvas, camera, target, flight)
}
const draw = renderWorld(canvas, camera, debug)
const advance = debug?.advance ?? flight.advance

let last = 0
function animate(now) {
  const dt = Math.min((now - last) / 1000, .1)
  last = now
  const step = advance(dt)
  instruments(camera, step && dt > 0 ? step.length() / dt : 0)
  draw(debug?.showGrid)
  debug?.annotate()
  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
