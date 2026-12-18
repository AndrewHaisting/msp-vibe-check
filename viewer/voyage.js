import { Vector3, MathUtils } from 'three'
import { length, pointAt, station } from '../scene/river/course.js'
import { pilot, turnFrom, upper, lower, passage, rateAt } from './pilot.js'
import { transfer } from './transfer.js'
import { cityEdge, launch, range } from '../scene/globe.js'
import { views } from '../scene/ascent.js'
export { pilot, turnFrom, approach, passage } from './pilot.js'

const { clamp, smoothstep, lerp } = MathUtils
export const flightLens = (aspect) => clamp(45 / aspect ** 0.25, 40, 72)

export const stops = [
  ['camden', 'Camden Bridge', 0],
  ['lowry', 'Lowry Avenue', station(-3230, -883)],
  ['boom', 'Boom Island', station(-1480, 150)],
  ['rail', 'Nicollet railway', station(-278, 75), 1, [-278, 1.9, 75, 1.846, 0.16, 1]],
  ['home', 'Grain Belt', null],
  ['hennepin', 'Under Hennepin', station(59, 83)],
  ['falls', 'St. Anthony Falls', upper + 190, -1],
  ['stone', 'Stone Arch', upper + 430, -1],
  ['lower', 'Lower St. Anthony', lower + 156, -1],
  ['i35w', 'St. Anthony Falls Bridge', station(1372, -750), 1, [1372, -16, -750, 0.75, 0.155, 1.08]],
  ['nine', 'Bridge No. 9', station(1832, -1039), -1, [1832, -14, -1039, -1.69, 0.136, 1.02]],
  ['campus', 'Washington Avenue', station(2070, -982), 1, [2070, -7, -982, 2.009, 0.08, 1]],
  ['franklin', 'Franklin Avenue', station(4020, -1490), -1],
  ['short', 'Short Line', station(4763, -1643), 1, [4763, -14, -1643, 1.336, 0.1, 1]],
  ['gorge', 'The gorge', station(5590, -1910)],
  ['lake', 'Lake Street', station(6403, -1855), -1, [6403, -14, -1855, -1.297, 0.061, 1]],
  ['highland', 'Ford Parkway', station(8843, -338), 1, [8843, -16, -338, 2.135, 0.09, 1]],
  ['ford', 'Ford Dam', length, -1],
]
export function voyage({ camera, aim, frame, opening, canvas, release, leave, reverse }) {
  const panel = document.querySelector('#voyage')
  const toggle = document.querySelector('#routes')
  const picker = document.querySelector('#places')
  const halt = document.querySelector('#stop')
  const speed = document.querySelector('#speed')
  const origin = new Vector3(),
    anchor = new Vector3()
  let dir = 0,
    s = 0,
    time = 0,
    join,
    turn,
    startPitch,
    startZoom,
    lastZoom,
    pan = 0,
    tilt = 0,
    lastYaw,
    lastPitch
  function show(open) {
    panel.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
  }
  function pause() {
    dir = 0
    halt.hidden = true
  }
  function go(direction) {
    leave?.()
    release()
    aim.cancel()
    dir = direction
    time = pan = tilt = 0
    origin.copy(camera.position)
    if (range(origin) > cityEdge) {
      // From the globe begin at the far end so the entire route is ahead.
      s = dir > 0 ? 0 : length
      pilot(s, dir, anchor)
      const trip = transfer(origin, anchor, 92, camera)
      join = {
        s, duration: trip.duration,
        adjust(p, time, mix, view) {
          if (time >= trip.duration) return
          trip.at(p, time)
          view.pitch = lerp(view.pitch, -Math.PI / 2, smoothstep(p.y, 10, 500))
        },
      }
    } else {
      s = station(camera.position.x, camera.position.z)
      join = passage(origin, s, dir, Number(speed.value), anchor)
    }
    s = join.s
    lastYaw = aim.yaw
    turn = turnFrom(lastYaw)
    startPitch = lastPitch = aim.pitch
    aim.lens = flightLens
    aim.home = false
    lastZoom = startZoom = aim.zoom = camera.fov / flightLens(camera.aspect)
    show(false)
    halt.hidden = false
    canvas.focus()
  }
  function visit(id) {
    // A shareable start for free flight at the top of the guided climb.
    const earth = id === 'earth'
    const stop = stops.find((row) => row[0] === (earth ? 'home' : id))
    if (!stop) return
    pause()
    leave?.()
    release()
    aim.cancel()
    show(false)
    const [, , distance, side = 1, view] = stop
    aim.home = distance === null
    aim.lens = aim.home ? null : flightLens
    if (aim.home) {
      camera.position.copy(launch)
      if (earth) camera.position.y = views.at(-1)[0]
      const { yaw, pitch } = opening()
      Object.assign(aim, { yaw, pitch, zoom: 1 })
    } else {
      s = distance
      Object.assign(aim, pilot(s, side, camera.position), { zoom: 1 })
      if (view) {
        const [x, y, z, yaw, pitch, zoom] = view
        camera.position.set(x, y, z)
        Object.assign(aim, { yaw, pitch, zoom })
      }
      if (id === 'ford') {
        camera.position.set(9474, -5.5, -141)
        aim.yaw = camera.aspect < 0.9 ? -1.358 : -1.504
        aim.pitch = -0.081
        aim.zoom *= 1.08
      }
      if (id === 'falls' || id === 'lower') {
        const center = pointAt(id === 'falls' ? upper : lower)
        camera.position.y += id === 'falls' ? 4.7 : 2.2
        aim.yaw = Math.atan2(center.x - camera.position.x, camera.position.z - center.z)
        aim.pitch = 0.005
      }
    }
    picker.value = ''
    frame()
    canvas.focus()
  }
  for (const [id, name] of stops) picker.add(new Option(name, id))
  picker.onchange = () => visit(picker.value)
  toggle.onclick = () => show(panel.hidden)
  halt.onclick = pause
  document.querySelector('#upstream').onclick = () => go(-1)
  document.querySelector('#downstream').onclick = () => go(1)
  canvas.addEventListener('pointerdown', () => show(false))
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target instanceof HTMLSelectElement) return
    if (e.key === 'Escape') {
      pause()
      show(false)
    }
    if (e.key === '[') go(-1)
    if (e.key === ']') go(1)
    if (e.key === 'Home') visit('home')
    if (e.key.toLowerCase() === 'p') pause()
    if (e.key.toLowerCase() === 'r' && !reverse?.()) {
      aim.home = false
      aim.yaw += Math.PI
      frame()
    }
  })
  addEventListener('blur', pause)
  addEventListener('hashchange', () => visit(location.hash.slice(1)))
  visit(location.hash.slice(1))
  function move(dt) {
    if (!dir) return false
    pan += aim.yaw - lastYaw
    tilt += aim.pitch - lastPitch
    time += dt
    const mix = smoothstep(time, 0, 1.55)
    const cruise = smoothstep(time - join.duration, 0, 1.55)
    const rate = rateAt(s, Number(speed.value))
    s = clamp(s + rate * dir * dt * cruise, 0, length)
    const p = camera.position
    const view = pilot(s, dir, p)
    if (cruise < 1) join.adjust(p, time, mix, view)
    const { yaw, pitch } = view
    // Apply only the lens change since the last frame. Keep any
    // additional manual zoom even during the first part of the turn.
    const zoom = lerp(startZoom, 1, mix)
    aim.zoom *= zoom / lastZoom
    lastZoom = zoom
    aim.yaw = lastYaw = turn(yaw, mix) + pan
    aim.pitch = lastPitch = clamp(lerp(startPitch, pitch, mix) + tilt, -Math.PI / 2, Math.PI / 2)
    frame()
    if (cruise === 1 && (s <= 0 || s >= length)) pause()
    return true
  }
  return { move, pause, close: () => show(false), get active() { return dir !== 0 } }
}
