import { journey, elevation } from './journey.js'

// All the controls share one trip, including the keyboard shortcuts. Only
// update the numeric display a few times per second while the camera moves.
export function guide(canvas, camera, world, aim, framing) {
  const trip = journey(camera, world)
  const { views, position } = world.camera
  const top = views.at(-1)[0]
  const query = (s) => document.querySelector(s)
  const controls = query('#controls')
  const play = query('#play')
  const label = play.querySelector('span')
  const home = query('#river')
  const readout = query('#altitude span')
  const follow = query('#follow')
  const stops = query('#stops')
  const buttons = []
  let panel,
    trigger,
    mode,
    displayed,
    last = -Infinity,
    wasMoving = false,
    restoreAim = false

  function close() {
    if (!panel) return
    panel.hidden = true
    trigger.setAttribute('aria-expanded', 'false')
    panel = trigger = null
  }
  function center() {
    aim.cancel()
    aim.follow(framing())
  }
  function onCanvas() {
    close()
    canvas.focus({ preventScroll: true })
  }
  function visit(y) {
    onCanvas()
    trip.go(y)
    center()
    update(performance.now(),false)
  }
  function pause() {
    if (trip.active) {
      trip.pause()
      restoreAim = aim.returning
      aim.interrupt()
      update(performance.now(),false)
    }
  }
  function toggle() {
    onCanvas()
    if (trip.active) pause()
    else if (trip.paused) {
      if (restoreAim) center()
      trip.resume()
      update(performance.now(),false)
    } else visit(trip.height() < top ? top : Infinity)
  }
  function show(button, target) {
    button.onclick = () => {
      const open = target.hidden
      close()
      if (!open) return
      pause()
      panel = target
      trigger = button
      panel.hidden = false
      button.setAttribute('aria-expanded', 'true')
      if (panel === stops) {
        const y = trip.height()
        for (let i = 0; i < views.length; i++) {
          const current = y >= views[i][0] && (i + 1 === views.length || y < views[i + 1][0])
          buttons[i].setAttribute('aria-current', current ? 'location' : 'false')
        }
        const item = stops.querySelector('[aria-current="location"]') ?? buttons[0]
        item.focus({ preventScroll: true })
        item.scrollIntoView({ block: 'nearest' })
      } else panel.querySelector('button').focus({ preventScroll: true })
    }
  }
  for (const [metres, name] of views) {
    const choice = document.createElement('button')
    const height = document.createElement('span')
    choice.textContent = name
    height.textContent = elevation(metres)
    choice.append(height)
    choice.onclick = () => visit(metres)
    stops.append(choice)
    buttons.push(choice)
  }
  show(query('#altitude'), stops)
  show(query('#help'), query('#instructions'))
  play.onclick = toggle
  home.onclick = () => visit(trip.river)
  follow.onclick = () => {
    onCanvas()
    center()
  }
  query('#hide').onclick = () => {
    onCanvas()
    controls.hidden = true
  }
  document.addEventListener('pointerdown', (e) => {
    if (panel && !panel.contains(e.target) && !trigger.contains(e.target)) close()
  })
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || canvas.hasAttribute('aria-busy')) return
    if (e.key === 'Escape') {
      if (panel) {
        const button = trigger
        close()
        button.focus()
      } else {
        pause()
        controls.hidden = false
      }
      return
    }
    switch (e.key.toLowerCase()) {
      case 'f':
        toggle()
        break
      case 'r':
        visit(trip.river)
        break
      case 'v':
        follow.click()
        break
      case 'h':
        onCanvas()
        controls.hidden = !controls.hidden
        break
    }
  })
  // Tap the unadorned view to restore the controls, without capturing
  // the mouse or treating a drag for a new angle as a tap.
  let point
  canvas.addEventListener('pointerdown', (e) => {
    if (controls.hidden) point = [e.clientX, e.clientY]
  })
  canvas.addEventListener('pointerup', (e) => {
    if (point && Math.hypot(e.clientX - point[0], e.clientY - point[1]) < 5) controls.hidden = false
    point = null
  })
  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })

  function update(now, moved) {
    const next = trip.active ? 'Pause' : trip.paused ? 'Resume' : 'Fly up'
    if (next !== mode) {
      mode = next
      label.textContent = next
      play.dataset.mode = mode
    }
    if (follow.hidden === aim.free) follow.hidden = !aim.free
    const atHome = camera.position.equals(position) && !aim.free
    if (home.disabled !== atHome) home.disabled = atHome
    if (!moved || now - last >= 100 || (!trip.active && wasMoving)) {
      const h = trip.height()
      if (h !== displayed) {
        displayed = h
        const text = elevation(h)
        if (readout.textContent !== text) readout.textContent = text
        last = now
      }
    }
    wasMoving = trip.active
  }
  return { pause, update, advance: trip.advance, cancel: trip.cancel }
}
