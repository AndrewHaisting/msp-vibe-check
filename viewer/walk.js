import { MathUtils } from 'three'
import { transfer } from './transfer.js'
import { turnFrom } from './pilot.js'
import { createMotion } from './motion.js'
import { cityEdge, range } from '../scene/globe.js'

const { lerp, smoothstep, clamp } = MathUtils
export const walkLens = aspect => clamp(57 / aspect ** .4, 57, 84)

export function promenade({ canvas, camera, world, aim, frame, release, leave }) {
  const path = world.path
  const button = document.querySelector('#walk')
  const turn = document.querySelector('#turn')
  const note = document.querySelector('#place')
  const controls = document.querySelector('#controls')
  const motion = createMotion(camera, world, aim, feedback)
  let approach

  function feedback(on, place = '') {
    const active = on || !!approach
    button.textContent = active ? 'Fly' : 'Walk'
    turn.hidden = !on
    note.textContent = place
    controls.dataset.walk = on ? 'on' : approach ? 'landing' : 'off'
  }
  function cancel() {
    if (!approach) return
    approach = null
    feedback(false)
  }
  function takeOff() {
    cancel()
    motion.setWalk(false)
  }
  function land(instant = false) {
    leave()
    release()
    aim.cancel()
    const origin = camera.position
    const d = instant || range(origin) > cityEdge ? 0 : path.nearest(origin)
    const end = origin.clone()
    path.place(end, d, 0)
    // Arrive looking along the path. Give someone arriving from the
    // downstream end a useful forward direction too.
    const heading = path.bearing(d) + (d > path.length * .66 ? Math.PI : 0)
    const toward = Math.atan2(end.x - origin.x, origin.z - end.z)
    const extent = Math.hypot(end.x - origin.x, end.z - origin.z)
    const turn = turnFrom(aim.yaw)
    const finish = turnFrom(toward)
    const tilt = aim.pitch
    aim.home = false
    aim.lens = walkLens
    let zoom = aim.zoom = camera.fov / walkLens(camera.aspect)
    const initial = zoom
    let lastYaw = aim.yaw, lastPitch = aim.pitch, pan = 0, pitch = 0
    const trip = instant ? null : transfer(origin, end, 92, camera)
    let time = 0
    function move(dt) {
      time += dt
      const u = trip ? clamp(time / trip.duration, 0, 1) : 1
      if (u < 1) trip.at(camera.position, time)
      else camera.position.copy(end)
      pan += aim.yaw - lastYaw
      pitch += aim.pitch - lastPitch
      const mix = smoothstep(u, 0, 1)
      const settle = extent < 32 ? 1 : smoothstep(u, .4, .98)
      const bearing = trip?.distant ? heading : finish(heading, settle)
      const down = trip?.distant ? -Math.PI / 2 : Math.atan2(end.y - camera.position.y,
        54 + Math.hypot(end.x - camera.position.x, end.z - camera.position.z))
      const adjust = smoothstep(u, 0, extent < 32 ? 1 : .54)
      aim.yaw = lastYaw = turn(bearing, adjust) + pan
      const land = trip?.distant ? smoothstep(u, .79, .995) : settle
      const rise = trip?.distant ? smoothstep(u, 0, .2) : adjust
      aim.pitch = lastPitch = clamp(lerp(tilt, lerp(down, -.073, land), rise) + pitch, -Math.PI / 2, Math.PI / 2)
      const next = lerp(initial, 1, mix)
      aim.zoom *= next / zoom
      zoom = next
      frame()
      if (u === 1) {
        approach = null
        motion.setWalk(true, d)
      }
      return true
    }
    approach = move
    feedback(false)
    if (instant) move(0)
  }
  function reverse() {
    if (!motion.walking) return false
    motion.turnAround()
    return true
  }
  button.onclick = () => {
    if (motion.walking || approach) takeOff()
    else land()
    canvas.focus()
  }
  turn.onclick = () => {
    reverse()
    canvas.focus()
  }
  return {
    cancel, takeOff, land, reverse,
    get location() { return motion.location },
    restore({ distance, side }) { motion.setWalk(true, distance, side) },
    move(keys, dt) {
      if (approach && (keys.has(' ') || keys.has('e') || keys.has('q') || camera.userData.input?.rise))
        cancel()
      if (approach) return approach(dt)
      return motion.move(keys, dt)
    },
    slide(forward, right) {
      cancel()
      motion.slide(forward, right)
    },
  }
}
