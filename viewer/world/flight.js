import { MathUtils, Vector3 } from 'three'
import { touchControls } from './touch.js'

const WALK = 12
const SPRINT = 30
const FAST = 110
const PRECISE = 2
const MOVEMENT = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyE', 'ShiftLeft', 'ShiftRight', 'KeyQ']

function flightGain(height) {
  const high = Math.max(0, height - 36)
  return 1 + .43 / WALK * high * high / (high + 220) * MathUtils.smoothstep(height, 36, 168)
}

function liftSpeed(height, fast) {
  const speed = WALK + Math.max(0, height - 36) / 6 + Math.max(0, height - 720) / 3
  return fast ? Math.max(FAST, 3 * speed) : speed
}

export function createFlight(camera, canvas) {
  const keys = new Set()
  const contacts = new Map()
  const touch = touchControls(canvas)
  const input = touch.input
  const step = new Vector3()
  const initialFov = camera.fov
  let lift = 0
  let enabled = true
  let sprinting = false
  let lastForwardTap = -Infinity
  let click = null

  const held = (...codes) => codes.some(code => keys.has(code))
  const axis = (positive, negative, analog) => MathUtils.clamp(Number(positive) - Number(negative) + analog, -1, 1)
  const locked = () => document.pointerLockElement === canvas

  function stop() {
    lift = 0
    keys.clear()
    contacts.clear()
    click = null
    sprinting = false
    lastForwardTap = -Infinity
    touch.stop()
  }

  function zoom(fov) {
    camera.fov = MathUtils.clamp(fov, 5, 96)
    camera.updateProjectionMatrix()
  }

  function dragScene(previous, current) {
    const slope = Math.tan(MathUtils.degToRad(camera.fov / 2))
    const ray = event => new Vector3(
      (2 * event.clientX / canvas.clientWidth - 1) * camera.aspect * slope,
      (1 - 2 * event.clientY / canvas.clientHeight) * slope,
      -1
    )
    const anchor = ray(previous).normalize().applyQuaternion(camera.quaternion)
    const cursor = ray(current)
    const elevation = Math.asin(MathUtils.clamp(anchor.y * cursor.length() / Math.hypot(cursor.y, 1), -1, 1))
    const offset = Math.atan(cursor.y)
    const pole = Math.sign(elevation) * Math.PI
    const flipped = Math.abs(camera.rotation.x + offset) > Math.PI / 2
    const pitch = MathUtils.clamp((flipped ? pole - elevation : elevation) - offset, -1.567, 1.567)
    const bearing = Math.atan2(anchor.x, -anchor.z)
    const azimuth = Math.atan2(cursor.x, Math.cos(pitch) - cursor.y * Math.sin(pitch))
    camera.rotation.set(pitch, azimuth - bearing, 0)
  }

  function look(dx, dy, scale) {
    camera.rotation.y -= dx * scale
    camera.rotation.x = MathUtils.clamp(camera.rotation.x - dy * scale, -1.567, 1.567)
  }

  window.addEventListener('blur', stop)
  document.addEventListener('pointerlockchange', () => {
    document.body.classList.toggle('locked', locked())
    if (!locked()) stop()
  })
  window.addEventListener('keydown', event => {
    if (event.code === 'Escape') {
      if (locked()) document.exitPointerLock()
      return stop()
    }
    if (event.key === 'Meta') return stop()
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (event.code === 'Space') {
      if (event.target.closest?.('button, input')) return
      event.preventDefault()
    }
    if (event.repeat) return
    if (event.code === 'KeyW') {
      sprinting = event.timeStamp - lastForwardTap < 300
      lastForwardTap = event.timeStamp
    }
    keys.add(event.code)
  })
  window.addEventListener('keyup', event => {
    keys.delete(event.code)
    if (event.code === 'KeyW') sprinting = false
  })

  canvas.addEventListener('pointerdown', event => {
    if (!enabled || event.button !== 0 || event.ctrlKey) return
    if (locked()) return document.exitPointerLock()
    if (contacts.size === 2) return
    canvas.setPointerCapture(event.pointerId)
    contacts.set(event.pointerId, event)
    click = event.pointerType === 'mouse' && contacts.size === 1 ? event : null
  })

  function span() {
    const [a, b] = contacts.values()
    return Math.max(4, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
  }

  canvas.addEventListener('pointermove', event => {
    const previous = contacts.get(event.pointerId)
    if (!previous) return
    if (contacts.size === 2) {
      const before = span()
      contacts.set(event.pointerId, event)
      const slope = Math.tan(MathUtils.degToRad(camera.fov / 2))
      zoom(2 * MathUtils.radToDeg(Math.atan(slope * before / span())))
      return
    }
    const dx = event.clientX - previous.clientX
    const dy = event.clientY - previous.clientY
    if (click && Math.hypot(dx, dy) < 5) return
    click = null
    contacts.set(event.pointerId, event)
    if (event.pointerType === 'mouse') return dragScene(previous, event)
    const sensitivity = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2))
    look(dx, dy, sensitivity / canvas.clientHeight)
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => {
      if (!contacts.delete(event.pointerId)) return
      if (type === 'pointerup' && click) {
        document.activeElement?.blur()
        canvas.requestPointerLock?.()?.catch(() => {})
      }
      click = null
    })
  }
  document.addEventListener('mousemove', event => {
    if (!locked() || Math.abs(event.movementX) > 300 || Math.abs(event.movementY) > 300) return
    look(event.movementX, event.movementY, Math.min(2.4, camera.fov / 14) / canvas.clientHeight)
  })
  canvas.addEventListener('wheel', event => {
    if (!enabled) return
    event.preventDefault()
    const pixels = event.deltaY * [1, 16, innerHeight][event.deltaMode]
    zoom(camera.fov * Math.exp(pixels * .00085))
  }, { passive: false })

  return {
    stop,
    resetZoom: () => zoom(initialFov),
    setEnabled(value) {
      if (!value) lift = 0
      enabled = value
      contacts.clear()
      click = null
    },
    wantsToMove: () => held(...MOVEMENT) || input.right || input.forward || input.rise,
    advance(seconds) {
      const forward = axis(held('KeyW'), held('KeyS'), input.forward)
      const right = axis(held('KeyD'), held('KeyA'), input.right)
      const rise = axis(held('Space', 'KeyE'), held('ShiftLeft', 'ShiftRight', 'KeyQ'), input.rise)
      const slow = held('KeyZ', 'KeyC')
      const fast = held('KeyF', 'KeyR') || input.fast
      const sprint = forward > 0 && (sprinting || input.sprint)
      const speed = slow ? PRECISE : fast ? FAST : sprint ? SPRINT : WALK
      step.set(right, 0, -forward).clampLength(0, 1).applyQuaternion(camera.quaternion)
      const height = Math.min(camera.position.y, 2450)
      step.multiplyScalar(slow ? speed : speed * flightGain(height))
      lift = MathUtils.damp(lift, rise, rise ? 13 : 22, seconds)
      if (!rise && Math.abs(lift) < .005) lift = 0
      step.y += lift * (slow ? PRECISE : liftSpeed(height, fast))
      step.multiplyScalar(seconds)
      camera.position.add(step)
      return step
    }
  }
}
