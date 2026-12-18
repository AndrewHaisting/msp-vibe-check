// A small shell around one live scene: start at the river and offer a
// single day/night toggle.
const $ = selector => document.querySelector(selector)
const stage = $('#stage')
let light = 'afternoon', frame

const scene = () => frame?.contentWindow?.riverViewer

function notice(text, retry) {
  $('#notice').hidden = !text
  $('#notice span').textContent = text || ''
  $('#notice button').hidden = !retry
  $('#notice button').onclick = retry || null
}

function setLight(next) {
  light = next
  for (const button of document.querySelectorAll('[data-light]'))
    button.setAttribute('aria-pressed', String(button.dataset.light === light))
  scene()?.lighting(light === 'night')
}

function load() {
  notice('Loading live scene…')
  const el = document.createElement('iframe')
  el.title = 'Live 3D scene'
  const timeout = setTimeout(() => failed('The live scene timed out.'), 45_000)
  const failed = reason => {
    clearTimeout(timeout)
    el.remove()
    notice(reason, load)
  }
  el.onload = () => {
    const win = el.contentWindow
    const doc = el.contentDocument
    const status = doc?.getElementById('status')
    if (!status) return failed('The scene could not be built.')
    const ready = () => {
      if (!win.riverViewer) return failed('Camera controls unavailable.')
      clearTimeout(timeout)
      doc.getElementById('hud').style.display = 'none'
      frame = el
      $('#controls').hidden = false
      el.style.visibility = 'visible'
      setLight(light)
      notice()
      win.focus()
    }
    if (/could not|error/i.test(status.textContent)) failed(status.textContent)
    else if (status.hidden) ready()
    // The animation loop starts just after the scene dispatches river-ready.
    else win.addEventListener('river-ready', () => queueMicrotask(ready), { once: true })
  }
  el.style.visibility = 'hidden'
  el.src = './scene/'
  stage.append(el)
}

for (const button of document.querySelectorAll('[data-light]')) button.onclick = () => {
  setLight(button.dataset.light)
  frame?.contentWindow.focus()
}
load()
