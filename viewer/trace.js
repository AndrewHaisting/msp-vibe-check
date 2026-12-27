import { Vector2, Vector3 } from 'three'

export function tracer({ canvas, camera }) {
  const pointer = new Vector2(), panel = document.createElement('pre')
  panel.id = 'trace'
  panel.hidden = true
  panel.setAttribute('role', 'status')
  document.body.append(panel)
  let asked = 0
  addEventListener('pointermove', ({ clientX, clientY }) => pointer.set(clientX / innerWidth * 2 - 1, 1 - clientY / innerHeight * 2))
  addEventListener('keydown', async event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.repeat || canvas.hasAttribute('aria-busy')) return
    if (event.key === 'Escape') panel.hidden = true
    if (event.key.toLowerCase() !== 'i') return
    const turn = ++asked, spot = document.pointerLockElement ? new Vector2() : pointer
    const eye = camera.position.toArray(), toward = new Vector3(spot.x, spot.y, .5).unproject(camera).sub(camera.position).normalize().toArray()
    panel.textContent = 'Finding its source…'
    panel.hidden = false
    const answer = await fetch('./trace?ray=' + [...eye, ...toward].map(v => v.toFixed(5)).join()).then(async response => response.ok ? response.text() : 'Could not trace this. ' + await response.text()).catch(() => 'The local viewer server has stopped.')
    if (turn === asked) panel.textContent = answer
  })
}
