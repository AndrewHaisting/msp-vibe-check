const deadzone = 0.14
const sprintAt = 0.92
const doubleTap = 300

export function controls({ canvas, camera, aim, keys, motion }) {
  const input = camera.userData.input = { forward: 0, right: 0, rise: 0, sprint: false }
  const coarse = window.matchMedia('(pointer: coarse)')

  // ---- Desktop: pointer lock and double-tap sprint -------------------------
  const locked = () => document.pointerLockElement === canvas
  let down
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) down = { x: e.clientX, y: e.clientY } })
  canvas.addEventListener('pointerup', e => {
    if (e.pointerType !== 'mouse' || !down) return
    const click = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5
    down = null
    if (click && !locked()) canvas.requestPointerLock?.()?.catch?.(() => {})
  })
  document.addEventListener('pointerlockchange', () => {
    document.body.classList.toggle('fly-locked', locked())
    aim.cancel()
  })
  document.addEventListener('mousemove', e => {
    if (!locked()) return
    // Some browsers emit a huge delta right after capture; ignore the spike.
    if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return
    aim.turn(e.movementX, e.movementY)
  })
  // Track each source so releasing one never cancels the other's sprint.
  const sprinting = { key: false, stick: false }
  function sprint(source, on) {
    sprinting[source] = on
    input.sprint = sprinting.key || sprinting.stick
  }
  let lastW = -Infinity
  window.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === ' ' && e.target instanceof HTMLButtonElement) return
    if (e.key === ' ') e.preventDefault()
    const key = e.key.toLowerCase()
    if (!e.repeat && key === 'f') motion.setWalk(!motion.walking)
    if (!e.repeat && key === 'r') motion.turnAround()
    keys.add(key)
    if (e.repeat || e.key.toLowerCase() !== 'w') return
    if (e.timeStamp - lastW < doubleTap) sprint('key', true)
    lastW = e.timeStamp
  })
  window.addEventListener('keyup', e => {
    keys.delete(e.key.toLowerCase())
    if (e.key.toLowerCase() === 'w') sprint('key', false)
  })

  // ---- Touch: stick and rise/descend buttons ------------------------------
  const pad = document.querySelector('.fly-pad')
  const thumb = pad.querySelector('.fly-thumb')
  const lift = document.querySelector('.fly-lift')
  const show = on => { pad.hidden = lift.hidden = !on }
  show(coarse.matches)
  // A touch on a hybrid laptop reveals the controls too.
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') show(true) })

  function steer(e) {
    const r = pad.getBoundingClientRect()
    const stickRadius = r.width / 2
    let x = (e.clientX - (r.left + r.width / 2)) / stickRadius
    let y = (e.clientY - (r.top + r.height / 2)) / stickRadius
    const raw = Math.hypot(x, y)
    if (raw > 1) { x /= raw; y /= raw }
    const m = Math.min(1, raw)
    thumb.style.transform = `translate(${x * stickRadius * 0.8}px, ${y * stickRadius * 0.8}px)`
    // Remap past the dead zone so speed starts at zero, not at a jump.
    const gain = m < deadzone ? 0 : (m - deadzone) / (1 - deadzone) / m
    input.right = x * gain
    input.forward = -y * gain
    sprint('stick', raw >= sprintAt && input.forward > 0.5)
    pad.classList.toggle('fast', sprinting.stick)
  }
  function stop() {
    input.forward = input.right = 0
    sprint('stick', false)
    thumb.style.transform = ''
    pad.classList.remove('on', 'fast')
  }
  let stick = null
  pad.addEventListener('pointerdown', e => {
    if (stick !== null) return
    stick = e.pointerId
    pad.setPointerCapture(e.pointerId)
    pad.classList.add('on')
    steer(e)
    e.preventDefault()
  })
  pad.addEventListener('pointermove', e => { if (e.pointerId === stick) steer(e) })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    pad.addEventListener(type, e => { if (e.pointerId === stick) { stick = null; stop() } })

  const held = new Map()
  const refresh = () => {
    input.rise = [...held.values()].reduce((sum, v) => sum + v, 0)
  }
  for (const button of lift.children) {
    const value = Number(button.dataset.rise)
    button.addEventListener('pointerdown', e => {
      held.set(e.pointerId, value)
      button.setPointerCapture(e.pointerId)
      button.classList.add('on')
      refresh()
      e.preventDefault()
    })
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      button.addEventListener(type, e => {
        if (!held.delete(e.pointerId)) return
        if (![...held.values()].includes(value)) button.classList.remove('on')
        refresh()
      })
  }
  function release() {
    down = stick = null
    keys.clear()
    lastW = -Infinity
    sprint('key', false)
    stop()
    held.clear()
    refresh()
    for (const button of lift.children) button.classList.remove('on')
  }
  window.addEventListener('blur', release)
  // Context menus on a long press would swallow the stick.
  for (const el of [pad, lift]) el.addEventListener('contextmenu', e => e.preventDefault())
  return release
}
