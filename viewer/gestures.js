import { MathUtils } from 'three'
const { clamp, degToRad, radToDeg } = MathUtils

// Adapted from the river scene.
export const minFov = 5

// A single pointer looks around. Two fingers either travel together or
// spread to zoom. Choose a mode once per gesture from the latest position of each finger.
export function gestures(canvas, camera, redraw, travel) {
  const contacts = new Map()
  const aim = {
    yaw: 0,
    pitch: 0,
    zoom: 1,
    cancel,
    update,
    reframe,
    turn,
    interrupt,
    follow,
    get free() {
      return !!adjusted
    },
    get returning() {
      return !!returning
    },
  }
  let origin, pair, pending, tap, adjusted, returning
  function cancel() {
    contacts.clear()
    origin = pair = null
    tap = pending = false
  }
  function interrupt() {
    if (!returning) return
    returning = null
    adjusted = true
  }
  function look(yaw, pitch) {
    adjusted = true
    returning = null
    aim.yaw = yaw
    aim.pitch = clamp(pitch, -Math.PI / 2, Math.PI / 2)
    redraw()
  }
  // Captured-mouse look: moving right turns right, like a first-person game.
  function turn(dx, dy) {
    const speed = Math.min(2.4, camera.fov / 14) / canvas.clientHeight
    look(aim.yaw + dx * speed, aim.pitch - dy * speed)
  }
  // Rejoin the moving composition by the shorter turn. Interpolate the
  // offset from the guide so crossing north cannot spin the camera.
  function follow({ yaw, pitch }) {
    if (!adjusted) return
    const delta = aim.yaw - yaw
    const angle = Math.atan2(Math.sin(delta), Math.cos(delta))
    const tilt = aim.pitch - pitch
    const zoom = Math.log(aim.zoom)
    returning = {
      angle,
      tilt,
      zoom,
      time: 0,
      duration: 0.7 + 0.57 * Math.max(Math.abs(angle), Math.abs(tilt), Math.abs(zoom)),
    }
    adjusted = false
  }
  function reframe({ yaw, pitch }, dt = 0) {
    if (!adjusted) {
      aim.yaw = yaw
      aim.pitch = pitch
      if (returning) {
        returning.time += dt
        const t = Math.min(1, returning.time / returning.duration)
        const amount = 1 - t * t * (3 - 2 * t)
        aim.yaw += returning.angle * amount
        aim.pitch = clamp(aim.pitch + returning.tilt * amount, -Math.PI / 2, Math.PI / 2)
        aim.zoom = Math.exp(returning.zoom * amount)
        if (t === 1) returning = null
      }
    }
    redraw()
  }
  function single(e) {
    origin = { x: e.clientX, y: e.clientY, yaw: aim.yaw, pitch: aim.pitch }
  }

  function midpoint() {
    const [a, b] = contacts.values()
    return {
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
      span: Math.max(4, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
    }
  }
  // Unit-depth camera ray through the midpoint, in camera coordinates.
  function ray({ x, y }, slope) {
    return {
      u: ((2 * x) / canvas.clientWidth - 1) * camera.aspect * slope,
      v: (1 - (2 * y) / canvas.clientHeight) * slope,
    }
  }
  const azimuth = (u, v, p) => Math.atan2(u, Math.cos(p) - v * Math.sin(p))
  function beginPair() {
    const start = midpoint()
    const slope = Math.tan(degToRad(camera.fov * 0.5))
    const { u, v } = ray(start, slope)
    const p = aim.pitch
    pair = {
      start,
      last: start,
      slope,
      fov: camera.fov,
      zoom: aim.zoom,
      bearing: aim.yaw + azimuth(u, v, p),
      altitude: (v * Math.cos(p) + Math.sin(p)) / Math.hypot(u, v, 1),
    }
  }
  // Keep the same world direction between the fingertips. A centered
  // change in field of view pushes the sign off either edge on a phone.
  function pinch(at) {
    const wanted = 2 * radToDeg(Math.atan((pair.slope * pair.start.span) / at.span))
    const normal = pair.fov / pair.zoom
    aim.zoom = clamp(wanted / normal, minFov / normal, Math.min(1.4, 96 / normal))
    const { u, v } = ray(at, Math.tan(degToRad(0.5 * normal * aim.zoom)))
    const s = (pair.altitude * Math.hypot(u, v, 1)) / Math.hypot(v, 1)
    const p = Math.asin(clamp(s, -1, 1)) - Math.atan(v)
    look(pair.bearing - azimuth(u, v, p), p)
  }
  // Coalesce pointer events so a parallel slide cannot look like a pinch
  // merely because the browser delivered one finger before the other.
  function update() {
    if (!pending || !pair) return
    pending = false
    const at = midpoint()
    if (!pair.mode) {
      const d = Math.hypot(at.x - pair.start.x, at.y - pair.start.y)
      const spread = Math.abs(pair.start.span - at.span)
      if (d < 6 && spread < 6) return
      pair.mode = spread > d * 0.7 ? 'pinch' : 'move'
    }
    if (pair.mode === 'pinch') pinch(at)
    else {
      const unit = 1 / Math.min(canvas.clientWidth, canvas.clientHeight)
      travel((pair.last.y - at.y) * unit, (at.x - pair.last.x) * unit)
    }
    pair.last = at
  }
  canvas.addEventListener('pointerdown', (e) => {
    // A captured mouse reports movement only; controls.js turns the camera.
    if (e.button !== 0 || contacts.size >= 2 || document.pointerLockElement === canvas) return
    canvas.setPointerCapture(e.pointerId)
    contacts.set(e.pointerId, e)
    tap = contacts.size === 1
    if (tap) single(e)
    else beginPair()
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!contacts.has(e.pointerId)) return
    contacts.set(e.pointerId, e)
    if (pair) {
      pending = true
      return
    }
    const dx = e.clientX - origin.x,
      dy = e.clientY - origin.y
    if (Math.hypot(dx, dy) >= 5) tap = false
    if (tap && e.pointerType === 'touch') return
    // At screen center, a touch drag moves the scene about one pixel per
    // finger pixel, even at full zoom. Retain the wider mouse turn.
    const turn =
      e.pointerType === 'touch'
        ? 2 * Math.tan(degToRad(camera.fov / 2))
        : Math.min(2.4, camera.fov / 14)
    const speed = turn / canvas.clientHeight
    look(origin.yaw - dx * speed, origin.pitch + dy * speed)
  })
  function release(e) {
    if (!contacts.has(e.pointerId)) return
    if (e.type === 'pointerup') update()
    contacts.delete(e.pointerId)
    pair = null
    pending = tap = false
    if (contacts.size) single(contacts.values().next().value)
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(event, release)
  addEventListener('blur', cancel)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      if (pair) return
      adjusted = true
      returning = null
      const full = camera.fov / aim.zoom
      aim.zoom = clamp(
        aim.zoom * Math.exp(e.deltaY * 0.00085),
        minFov / full,
        Math.min(1.8, 96 / full),
      )
      redraw()
    },
    { passive: false },
  )
  return aim
}
