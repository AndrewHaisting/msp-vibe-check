import { coordinates, north } from '../scene/globe.js'
import { elevation } from './elevation.js'

const refreshInterval = 100
const aloftHeight = 40
const streetScaleHeight = 1000

function degrees(value, positive, negative, digits) {
  return Math.abs(value).toFixed(digits) + '°' + (value < 0 ? negative : positive)
}

export function location(p) {
  const { lat, lon } = coordinates(p)
  const digits = p.y < streetScaleHeight ? 5 : 2
  return degrees(lat, 'N', 'S', digits) + '  ' + degrees(lon, 'E', 'W', digits)
}

export function instruments({ camera, aim }) {
  const controls = document.querySelector('#controls')
  const altitude = document.querySelector('#altitude span')
  const point = document.querySelector('#locator span')
  const arrow = document.querySelector('#locator svg')
  let last = -Infinity, bearing

  function write(element, text) {
    if (element.textContent !== text) element.textContent = text
  }

  return (now, moved) => {
    if (moved && now - last < refreshInterval) return
    last = now
    const p = camera.position
    controls.toggleAttribute('data-aloft', p.y > aloftHeight)
    write(altitude, elevation(p.y))
    write(point, location(p))
    const angle = Math.round((north(camera) - aim.yaw) * 180 / Math.PI)
    if (angle !== bearing) {
      arrow.style.transform = 'rotate(' + angle + 'deg)'
      bearing = angle
    }
  }
}
