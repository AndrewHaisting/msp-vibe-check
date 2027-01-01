import { Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { survey } from './survey.js'

export function enableDebug(canvas, camera, target, flight) {
  document.body.classList.add('debug')
  const panel = document.querySelector('aside')
  panel.insertAdjacentHTML('beforebegin', `<canvas id="survey"></canvas>
<div id="crosshair"></div>`)
  panel.insertAdjacentHTML('afterbegin', `<nav><button>Overview</button><button>North up</button></nav>`)
  panel.insertAdjacentHTML('beforeend', `<footer><button id="orbit" aria-pressed="false">Orbit</button><label><input type="checkbox" checked> 100 m grid</label><output>Loading…</output></footer>
<p id="lod" hidden></p>
<details><summary>Controls</summary>
<p class="desktop" id="hint"></p>
<p class="desktop">WASD fly · Space up · Shift down · F fast · Z slow</p>
<p class="desktop">Double-tap W to sprint · Alt/Option-click to face a landmark</p>
<p class="mobile">Drag to look · Pinch to zoom · Hold a destination to face it</p>
<p class="mobile">Stick to fly · Push to the rim to sprint · Arrows up/down</p>
</details>`)

  const grid = document.querySelector('input')
  const output = document.querySelector('output')
  const lod = document.querySelector('#lod')
  const nav = document.querySelector('nav')
  const orbit = document.querySelector('#orbit')
  const hint = document.querySelector('#hint')
  const controls = new OrbitControls(camera, canvas)
  controls.target.copy(target)
  camera.lookAt(target)
  const direction = new Vector3()
  let annotate

  function updateMode() {
    const locked = document.pointerLockElement === canvas
    document.body.classList.toggle('locked', locked)
    orbit.setAttribute('aria-pressed', controls.enabled)
    hint.textContent = controls.enabled
      ? 'Drag to orbit · Scroll to zoom · WASD resumes flight'
      : locked
        ? 'Move mouse to look · Click or Esc to release · Scroll to zoom'
        : 'Click to lock mouse · Drag to look · Scroll to zoom'
  }

  function setOrbit(enabled) {
    controls.enabled = enabled
    flight.setEnabled(!enabled)
    if (enabled && document.pointerLockElement) document.exitPointerLock()
    updateMode()
  }

  orbit.onclick = () => {
    if (!controls.enabled) {
      const distance = camera.position.distanceTo(controls.target)
      controls.target.copy(camera.position).addScaledVector(camera.getWorldDirection(direction), distance)
    }
    setOrbit(!controls.enabled)
  }

  panel.addEventListener('click', event => {
    if (event.detail > 0) document.activeElement?.blur()
  })

  function preset(button, eye, target, widthRatio = 1) {
    let pressed
    button.onpointerdown = event => { pressed = event.timeStamp }
    button.oncontextmenu = event => event.preventDefault()
    button.onclick = event => {
      const held = event.detail > 0 && event.timeStamp - pressed >= 450
      if (!event.altKey && !held) {
        camera.position.copy(eye).sub(target).multiplyScalar(Math.max(1, widthRatio * innerHeight / innerWidth)).add(target)
        flight.resetZoom()
      }
      controls.target.copy(target)
      camera.lookAt(target)
      flight.stop()
      for (const item of nav.children) item.setAttribute('aria-pressed', item === button)
    }
  }
  document.addEventListener('pointerlockchange', updateMode)
  setOrbit(false)
  preset(nav.firstElementChild, new Vector3(-1300, 1050, 540), new Vector3(), 1.25)
  preset(nav.children[1], new Vector3(0, 2450, .1), new Vector3(), .55)

  function onPlaces(places, origin) {
    annotate = survey(document.querySelector('#survey'), places, origin)
    for (const { label, target, offset, radius } of places) {
      const button = document.createElement('button')
      button.textContent = label
      preset(button, target.clone().addScaledVector(offset, radius * 2.4), target)
      nav.append(button)
    }
  }

  function onStatus({ failure, loading, triangles, levels }) {
    const text = failure ? 'Failed to load ' + failure : loading ? 'Loading…' : triangles.toLocaleString() + ' triangles'
    if (output.textContent !== text) output.textContent = text
    const labels = levels.map(({ label, meters }) => label + ' ' + meters + ' m')
    const reading = labels.length ? 'LOD · ' + labels.join(' · ') : ''
    if (lod.textContent !== reading) {
      lod.textContent = reading
      lod.hidden = !reading
    }
  }

  function advance(dt) {
    if (controls.enabled && flight.wantsToMove()) setOrbit(false)
    if (controls.enabled) return
    const step = flight.advance(dt)
    controls.target.add(step)
    return step
  }

  return {
    advance, onPlaces, onStatus,
    get showGrid() { return grid.checked },
    annotate: () => annotate?.(camera, grid.checked)
  }
}
