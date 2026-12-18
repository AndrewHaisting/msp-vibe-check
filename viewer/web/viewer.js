// A small shell around one live scene: load the latest commit at the river
// and offer a single day/night toggle.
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

// Historical scenes bind a few keys of their own (reset, menu, HUD, night
// and camera presets). Keep them from changing the light or moving the camera.
function keyboard(event) {
  if (event.altKey || event.metaKey || event.ctrlKey) return
  const key = event.key.toLowerCase()
  if (event.currentTarget !== window && ['escape', 'm', 'h', 'n', '1', '2', '3'].includes(key)) event.stopImmediatePropagation()
}

async function history() {
  const snapshot = $('#snapshot')
  if (snapshot) return JSON.parse(snapshot.textContent)
  const response = await fetch('./history.json', { cache: 'no-store' })
  if (!response.ok) throw Error(await response.text())
  return response.json()
}

function load(commit) {
  notice('Loading live scene…')
  const el = document.createElement('iframe')
  el.title = 'Live 3D scene'
  const timeout = setTimeout(() => failed('The live scene timed out.'), 45_000)
  const failed = reason => {
    clearTimeout(timeout)
    el.remove()
    notice(reason, () => load(commit))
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
      win.addEventListener('keydown', keyboard, true)
      frame?.remove()
      frame = el
      $('#controls').hidden = false
      el.style.visibility = 'visible'
      setLight(light)
      notice()
      win.focus()
    }
    if (/could not|error/i.test(status.textContent)) failed(status.textContent)
    else if (status.hidden) ready()
    // Some revisions start their animation loop just after dispatching river-ready.
    else win.addEventListener('river-ready', () => queueMicrotask(ready), { once: true })
  }
  const params = new URLSearchParams({ view: 'river', light, camera: 'evening', hud: 'off' })
  el.style.visibility = 'hidden'
  el.src = (commit.asset ? './scenes/' + commit.asset + '/' : './scene/' + commit.sha) + '?' + params
  stage.append(el)
}

async function start() {
  try {
    const { commits } = await history()
    // A link such as /#<sha> opens that revision. Otherwise show the latest.
    const wanted = location.hash.slice(1)
    const commit = commits.find(c => c.sha === wanted) ?? commits.at(-1)
    if (!commit) throw Error('No commits to show.')
    if (commit.unavailable) return notice('Unable to render this commit.')
    load(commit)
  } catch (error) {
    notice('Cannot read history. ' + error.message, start)
  }
}

for (const button of document.querySelectorAll('[data-light]')) button.onclick = () => {
  setLight(button.dataset.light)
  frame?.contentWindow.focus()
}
start()
