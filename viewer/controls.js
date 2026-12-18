// Minecraft-style creative flight, installed into every historical scene.
// Desktop: click to capture the mouse, move to look, double-tap W to sprint.
// Touch: a left thumb stick moves, a right thumb drags to look, and two
// buttons rise and descend. Everything feeds camera.userData.input, which
// fly() in flight.js combines with the keyboard.
const stickRadius = 56
const deadzone = 0.14
const sprintAt = 0.92
const doubleTap = 300

const css = `
.fly-pad, .fly-lift, .fly-cross { position: fixed; z-index: 5; user-select: none; -webkit-user-select: none;
  -webkit-touch-callout: none; touch-action: none; -webkit-tap-highlight-color: transparent }
.fly-pad { left: calc(18px + env(safe-area-inset-left)); bottom: calc(88px + env(safe-area-inset-bottom));
  width: ${stickRadius * 2}px; height: ${stickRadius * 2}px; border-radius: 50%;
  background: #0003; border: 2px solid #fff7; box-shadow: 0 0 0 1px #0004, inset 0 0 18px #0003;
  opacity: .7; transition: opacity .2s }
.fly-pad.on { opacity: 1 }
.fly-pad::before { content: ""; position: absolute; inset: -22px }
.fly-thumb { position: absolute; left: 50%; top: 50%; width: 52px; height: 52px; margin: -26px;
  border-radius: 50%; background: #fffc; box-shadow: 0 2px 8px #0006; pointer-events: none;
  transition: background .15s }
.fly-pad.fast .fly-thumb { background: #7fc4ffee }
.fly-lift { right: calc(18px + env(safe-area-inset-right)); display: grid; gap: 12px }
.fly-lift { bottom: calc(88px + env(safe-area-inset-bottom)) }
.fly-lift button { all: unset; box-sizing: border-box; width: 58px; height: 58px; border-radius: 50%;
  display: grid; place-items: center; color: #fff; background: #0004; border: 2px solid #fff7;
  box-shadow: 0 0 0 1px #0004; touch-action: none; opacity: .7 }
.fly-lift button.on { background: #fffc; color: #111; opacity: 1 }
.fly-lift svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 2.4;
  stroke-linecap: round; stroke-linejoin: round }
.fly-cross { left: 50%; top: 50%; width: 18px; height: 18px; margin: -9px; pointer-events: none; display: none;
  filter: drop-shadow(0 0 2px #000) }
.fly-cross::before, .fly-cross::after { content: ""; position: absolute; background: #fffd }
.fly-cross::before { left: 8px; top: 0; width: 2px; height: 18px }
.fly-cross::after { top: 8px; left: 0; height: 2px; width: 18px }
/* The scene's own [hidden] rule ties with the grid above, so restate it. */
.fly-pad[hidden], .fly-lift[hidden] { display: none }
body.fly-locked .fly-cross { display: block }
body.fly-locked canvas { cursor: none }
canvas { cursor: crosshair }
@media (max-height: 420px) { .fly-pad, .fly-lift { bottom: calc(70px + env(safe-area-inset-bottom)) } }
`

const capture = (el, id) => { try { el.setPointerCapture(id) } catch {} }
const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`

export function controls({ canvas, camera, aim, keys, document = canvas.ownerDocument }) {
  const input = camera.userData.input = { forward: 0, right: 0, rise: 0, sprint: false }
  const view = document.defaultView
  const coarse = view.matchMedia('(pointer: coarse)')

  document.head.append(Object.assign(document.createElement('style'), { textContent: css }))
  document.body.append(Object.assign(document.createElement('div'), { className: 'fly-cross' }))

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
  view.addEventListener('keydown', e => {
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey || e.key.toLowerCase() !== 'w') return
    if (e.timeStamp - lastW < doubleTap) sprint('key', true)
    lastW = e.timeStamp
  })
  view.addEventListener('keyup', e => {
    if (e.key.toLowerCase() === 'w') sprint('key', false)
  })
  view.addEventListener('blur', () => { sprint('key', false); lastW = -Infinity })

  // ---- Touch: stick and rise/descend buttons ------------------------------
  const pad = document.createElement('div')
  pad.className = 'fly-pad'
  pad.setAttribute('role', 'group')
  pad.setAttribute('aria-label', 'Move')
  pad.innerHTML = '<div class="fly-thumb"></div>'
  const thumb = pad.firstChild
  const lift = document.createElement('div')
  lift.className = 'fly-lift'
  lift.innerHTML =
    `<button type="button" aria-label="Rise" data-rise="1">${arrow('M6 15l6-6 6 6')}</button>` +
    `<button type="button" aria-label="Descend" data-rise="-1">${arrow('M6 9l6 6 6-6')}</button>`
  document.body.append(pad, lift)
  const show = on => { pad.hidden = lift.hidden = !on }
  show(coarse.matches)
  // A touch on a hybrid laptop reveals the controls too.
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') show(true) })

  function steer(e) {
    const r = pad.getBoundingClientRect()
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
    capture(pad, e.pointerId)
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
      capture(button, e.pointerId)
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
  view.addEventListener('blur', () => { stick = null; stop(); held.clear(); refresh(); for (const b of lift.children) b.classList.remove('on') })
  // Context menus on a long press would swallow the stick.
  for (const el of [pad, lift]) el.addEventListener('contextmenu', e => e.preventDefault())
  return { input, show }
}
