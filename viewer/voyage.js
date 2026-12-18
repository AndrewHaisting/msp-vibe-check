import { Vector3, MathUtils } from 'three'
import { length, pointAt, station, falls, lower as gate, ford } from '../scene/river/course.js'

const { clamp, smoothstep, lerp } = MathUtils
export const flightLens = (aspect) => clamp(45 / aspect ** 0.25, 40, 72)

// Unwrap relative to the previous course heading. The shortest way
// around from the *starting* heading can flip midway through a turn.
export function turnFrom(start) {
  let heading = start
  return (next, mix) => {
    const delta = next - heading
    heading += Math.atan2(Math.sin(delta), Math.cos(delta))
    return lerp(start, heading, mix)
  }
}
const target = new Vector3(),
  previous = new Vector3()
const upper = station(611, -154),
  lower = station(1300, -667),
  dam = station(9263, -126)
export const stops = [
  ['camden', 'Camden Bridge', 0],
  ['lowry', 'Lowry Avenue', station(-3230, -883)],
  ['boom', 'Boom Island', station(-1480, 150)],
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
export function pilot(s, dir, p) {
  pointAt(s, p)
  // Climb for the lip, carry the eye over the drop, then settle.
  // Subtract the sharp water profile at the lip. Spread each descent over
  // the stilling basin so the return trip has room to climb above the gates.
  const glide = (d, h, drop, profile) =>
    h * smoothstep(d, -126, -9) * (1 - smoothstep(d, 11, 139)) + drop * (profile - smoothstep(d, 0, 121))
  p.y += 3.65
  if (Math.abs(s - upper) < 165) p.y += glide(s - upper, 3.9, 12.03, smoothstep(falls(p.x, p.z), -2, 36))
  if (Math.abs(s - lower) < 165) p.y += glide(s - lower, 10.8, 5.1, smoothstep(gate(p.x, p.z), -2, 15))
  if (Math.abs(s - dam) < 165) p.y += glide(s - dam, 4.8, 8.5, smoothstep(ford(p.x, p.z), 0, 13))
  pointAt(s + dir * 110, target)
  pointAt(s - dir * 46, previous)
  const yaw = Math.atan2(target.x - previous.x, previous.z - target.z)
  const pitch = 0.016 + Math.atan2(target.y + 3 - p.y, 115) * 0.82
  return { yaw, pitch }
}

export function voyage({ camera, aim, frame, opening, canvas, release }) {
  const panel = document.querySelector('#voyage')
  const toggle = document.querySelector('#routes')
  const picker = document.querySelector('#places')
  const halt = document.querySelector('#stop')
  const speed = document.querySelector('#speed')
  const origin = new Vector3()
  let dir = 0,
    s = 0,
    time = 0,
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
    release()
    aim.cancel()
    s = station(camera.position.x, camera.position.z)
    dir = direction
    time = pan = tilt = 0
    origin.copy(camera.position)
    lastYaw = aim.yaw
    turn = turnFrom(lastYaw)
    startPitch = lastPitch = aim.pitch
    aim.tour = true
    aim.home = false
    lastZoom = startZoom = aim.zoom = camera.fov / flightLens(camera.aspect)
    show(false)
    halt.hidden = false
    canvas.focus()
  }
  function visit(id) {
    const stop = stops.find((row) => row[0] === id)
    if (!stop) return
    pause()
    release()
    aim.cancel()
    show(false)
    const [, , distance, side = 1, view] = stop
    aim.home = distance === null
    aim.tour = !aim.home
    if (aim.home) {
      camera.position.set(13.2, 1.85, 141)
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
    if (e.key.toLowerCase() === 'r') {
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
    const nearFalls = Math.min(Math.abs(s - upper), Math.abs(s - lower), Math.abs(s - dam))
    const rate = Number(speed.value) * lerp(0.45, 1, smoothstep(nearFalls, 0, 190))
    s = clamp(s + rate * dir * dt * mix, 0, length)
    const p = camera.position
    const { yaw, pitch } = pilot(s, dir, p)
    if (mix < 1) p.lerp(origin, 1 - mix)
    // Apply only the lens change since the last frame. Keep any
    // additional manual zoom even during the first part of the turn.
    const zoom = lerp(startZoom, 1, mix)
    aim.zoom *= zoom / lastZoom
    lastZoom = zoom
    aim.yaw = lastYaw = turn(yaw, mix) + pan
    aim.pitch = lastPitch = clamp(lerp(startPitch, pitch, mix) + tilt, -1.52, 1.52)
    frame()
    if (mix === 1 && (s <= 0 || s >= length)) pause()
    return true
  }
  return { move, pause }
}
