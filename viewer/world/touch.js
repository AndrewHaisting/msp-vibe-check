export function touchControls(canvas) {
  const pad = document.querySelector('.fly-pad')
  const thumb = pad.querySelector('.fly-thumb')
  const lift = document.querySelector('.fly-lift')
  const input = { forward: 0, right: 0, rise: 0, sprint: false, fast: false }
  const holds = new Map()
  const touches = new Set()
  let stick = null

  function show(visible) {
    pad.hidden = lift.hidden = !visible
    document.body.classList.toggle('touch', visible)
  }
  const coarse = matchMedia('(pointer: coarse)')
  show(coarse.matches)
  coarse.addEventListener('change', () => show(coarse.matches))
  window.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') return
    show(true)
    touches.add(event.pointerId)
    document.body.classList.add('flying')
  })
  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, event => {
      if (touches.delete(event.pointerId) && !touches.size) document.body.classList.remove('flying')
    })
  }

  function steer(event) {
    const rect = pad.getBoundingClientRect()
    const radius = rect.width / 2
    const x = (event.clientX - rect.left - radius) / radius
    const y = (event.clientY - rect.top - radius) / radius
    const distance = Math.hypot(x, y)
    const gain = Math.max(0, Math.min(1, distance) - .14) / .86
    input.right = distance ? x * gain / distance : 0
    input.forward = distance ? -y * gain / distance : 0
    input.sprint = distance >= .92 && input.forward > .5
    pad.classList.toggle('fast', input.sprint)
    const scale = .8 * radius / Math.max(1, distance)
    thumb.style.transform = `translate(${x * scale}px, ${y * scale}px)`
  }

  function refreshLift() {
    const active = new Set(holds.values())
    input.rise = 0
    input.fast = false
    for (const button of lift.children) {
      button.classList.toggle('on', active.has(button))
      if (!active.has(button)) continue
      if (button.hasAttribute('data-fast')) input.fast = true
      else input.rise += Number(button.dataset.rise)
    }
  }

  function releaseStick() {
    stick = null
    input.forward = input.right = 0
    input.sprint = false
    thumb.style.transform = ''
    pad.classList.remove('on', 'fast')
  }

  pad.addEventListener('pointerdown', event => {
    if (stick !== null) return
    event.preventDefault()
    stick = event.pointerId
    pad.setPointerCapture(stick)
    pad.classList.add('on')
    steer(event)
  })
  pad.addEventListener('pointermove', event => {
    if (event.pointerId === stick) steer(event)
  })
  lift.addEventListener('pointerdown', event => {
    const button = event.target.closest('button')
    if (!button) return
    event.preventDefault()
    button.setPointerCapture(event.pointerId)
    holds.set(event.pointerId, button)
    refreshLift()
  })
  for (const target of [pad, lift]) {
    target.addEventListener('contextmenu', event => event.preventDefault())
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      target.addEventListener(type, event => {
        if (stick === event.pointerId) releaseStick()
        if (holds.delete(event.pointerId)) refreshLift()
      })
    }
  }

  function stop() {
    touches.clear()
    document.body.classList.remove('flying')
    releaseStick()
    holds.clear()
    refreshLift()
  }

  return { input, stop }
}
