import { coordinates, north, range } from '../scene/globe.js'

function degrees(value, positive, negative) {
  return Math.abs(value).toFixed(2) + '°' + (value < 0 ? negative : positive)
}

export function instruments({ canvas, camera, aim, trip, walk, route, release }) {
  const controls = document.querySelector('#controls')
  const locator = document.querySelector('#locator')
  const point = locator.querySelector('span')
  const arrow = locator.querySelector('svg')
  const buttons = {
    free: document.querySelector('#free'), river: document.querySelector('#routes'),
    lift: document.querySelector('#play'), walk: document.querySelector('#walk'),
  }
  let previous, last = -Infinity, bearing
  function free() {
    route.pause()
    route.close()
    walk.takeOff()
    trip.cancel(false)
    release()
    aim.cancel()
    canvas.focus({ preventScroll: true })
  }
  buttons.free.onclick = free
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat ||
        e.target instanceof HTMLSelectElement || canvas.hasAttribute('aria-busy')) return
    if (e.key.toLowerCase() === 'x') free()
  })

  return now => {
    const mode = route.active ? 'river' : walk.active ? 'walk' : trip.active ? 'lift' : 'free'
    if (previous !== mode) {
      controls.dataset.mode = mode
      for (const [key, button] of Object.entries(buttons)) button.setAttribute('aria-pressed', mode === key)
      previous = mode
    }
    if (now - last < 100) return
    last = now
    const p = camera.position
    const show = mode === 'free' && (p.y > 100 || range(p) > 2100)
    if (locator.hidden === show) locator.hidden = !show
    if (!show) return
    const { lat, lon } = coordinates(p)
    const position = degrees(lat, 'N', 'S') + '  ' + degrees(lon, 'E', 'W')
    if (point.textContent !== position) point.textContent = position
    const angle = Math.round((north(camera) - aim.yaw) * 180 / Math.PI)
    if (angle !== bearing) {
      arrow.style.transform = 'rotate(' + angle + 'deg)'
      bearing = angle
    }
  }
}
