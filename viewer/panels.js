export function panels({ canvas, release }) {
  const query = selector => document.querySelector(selector)
  const controls = query('#controls')
  const teleportButton = query('#altitude')
  const helpButton = query('#help')
  let panel, trigger

  function collapse() {
    if (!panel) return
    panel.hidden = true
    trigger.setAttribute('aria-expanded', 'false')
    panel = trigger = null
  }
  function close() {
    collapse()
    canvas.focus({ preventScroll: true })
  }
  function toggle(button, target) {
    if (!target.hidden) {
      if (target.contains(document.activeElement)) close()
      else collapse()
      return
    }
    collapse()
    release()
    if (document.pointerLockElement) document.exitPointerLock()
    panel = target
    trigger = button
    panel.hidden = false
    button.setAttribute('aria-expanded', 'true')
    const current = panel.querySelector('[aria-current="location"]')
    const item = current || panel.querySelector('input,button')
    item.focus({ preventScroll: true })
    if (current) current.scrollIntoView({ block: 'nearest' })
    else panel.scrollTop = 0
  }
  function hide() {
    close()
    controls.hidden = !controls.hidden
  }
  function escape() {
    const button = trigger
    collapse()
    button?.focus()
    controls.hidden = false
  }

  teleportButton.onclick = () => toggle(teleportButton, query('#teleport'))
  const clockButton = query('#clock')
  clockButton.onclick = () => toggle(clockButton, query('#daylight'))
  helpButton.onclick = () => toggle(helpButton, query('#instructions'))
  query('#hide').onclick = hide
  query('#dismiss').onclick = close
  document.addEventListener('pointerdown', e => {
    if (panel && !panel.contains(e.target) && !trigger.contains(e.target)) collapse()
  })
  addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || canvas.hasAttribute('aria-busy')) return
    switch (e.key.toLowerCase()) {
      case 'escape': escape(); break
      case 'h': hide(); break
      case 't': if (!controls.hidden) teleportButton.click(); break
      case 'c': if (!controls.hidden) clockButton.click(); break
      case '?': if (!controls.hidden) helpButton.click(); break
    }
  })

  let press
  canvas.addEventListener('pointerdown', e => {
    if (controls.hidden) press = [e.clientX, e.clientY]
  })
  canvas.addEventListener('pointerup', e => {
    if (press && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 5) controls.hidden = false
    press = null
  })
  return { close }
}
