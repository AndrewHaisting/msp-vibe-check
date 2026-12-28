import { districtMap } from './district-map.js'
import { Raycaster } from 'three'

export function inspector(canvas, camera, districts, close) {
  const button = document.querySelector('#inspect')
  const pane = document.querySelector('#source')
  const readout = pane.querySelector('div')
  const ray = new Raycaster()
  function write(tag, text, url) {
    const node = document.createElement(tag)
    node.textContent = text
    if (url) {
      node.href = url
      node.target = '_blank'
      node.rel = 'noopener noreferrer'
    }
    readout.append(node)
  }
  function inspect(x = 0, y = 0) {
    camera.updateMatrixWorld()
    ray.setFromCamera({ x, y }, camera)
    ray.near = camera.near
    return districts.inspect(ray)
  }
  if (JOURNAL_CAPTURE || location.hostname === '127.0.0.1')
    window.riverInspect = { pick: inspect, snapshot: () => districts.snapshot() }
  function pick(x, y) {
    const hit = inspect(x, y)
    readout.replaceChildren()
    pane.scrollTop = 0
    if (!hit) {
      write('strong', 'Inspect scenery')
      write('p', 'Tap a building or plant in a streamed area. Try Livefront or Graco Park in Teleport.')
      districtMap(readout, districts.snapshot(), write)
      return
    }
    const { site, source, finish, model, item, species, point, file, surface, hardware } = hit
    write('small', site + ' · ' + finish)
    write('strong', species?.name ?? model ?? source.split(' · ').at(-1))
    if (species) {
      write('em', species.scientific)
      write('p', species.habit + ' Minnesota bloom · ' + species.bloom)
      write('a', 'Minnesota Wildflowers ↗', species.reference)
      const record = item.observation
      if (record) {
        write('p', 'Observed nearby · estimated placement')
        write('a', record.credit + ' ↗', record.url)
      } else write('p', 'Artistic species choice')
    } else if (item && (surface === 'plant' || surface === 'stems')) write('p', 'Generic model')
    write('code', source)
    if (model) write('code', 'scene/library/models.mjs · ' + model)
    if (file && file !== 'scene/library/models.mjs') write('code', file)
    if (species) write('code', 'scene/library/species.mjs · ' + item.species)
    const shader = hardware ? 'hardware.glsl' : surface === 'window' ? 'window.js' :
      finish === 'stainless' ? 'probe.glsl' : 'fabric.glsl'
    write('code', 'scene/library/' + shader + ' · ' + finish)
    write('code', surface === 'lettering' ? 'scene/library/letters.js' : 'scene/library/noise.js')
    const position = item?.at ?? point
    write('small', (item ? 'Local root' : 'World hit') + ' · ' + position.map(n => n.toFixed(2)).join(', ') + ' m')
    if (hit.cost) {
      const { tier, role, triangles, meshBytes, poseBytes, indexBytes } = hit.cost
      write('p', 'Tier ' + tier + ' · ' + (role ?? 'mesh') + ' · ' + triangles + ' triangles · ' + meshBytes + ' B shared page')
      if (model) {
        write('small', poseBytes + ' B pose + ' + indexBytes + ' B per page index')
        write('small', 'Used in ' + hit.users.join(', '))
      }
    }
    districtMap(readout, districts.snapshot(), write)
    if (item) write('small', 'Size ' + item.height.toFixed(2) + ' m · seed ' + item.seed)
  }
  function toggle(active) {
    pane.hidden = !active
    button.setAttribute('aria-expanded', active)
    canvas.toggleAttribute('data-inspecting', active)
    if (!active) return
    close()
    if (document.pointerLockElement) document.exitPointerLock()
    pick()
  }
  button.onclick = () => toggle(pane.hidden)
  pane.querySelector('button').onclick = () => {
    toggle(false)
    canvas.focus()
  }
  addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || canvas.hasAttribute('aria-busy')) return
    const key = event.key.toLowerCase()
    if (key === 'i' && !document.querySelector('#controls').hidden) toggle(pane.hidden)
    if (['escape', 't', '?', 'h', '[', ']', 'home'].includes(key)) toggle(false)
  })
  for (const id of ['help', 'altitude'])
    document.getElementById(id).addEventListener('click', () => toggle(false))
  let start
  canvas.addEventListener('pointerdown', event => {
    start = event.isPrimary && !pane.hidden ? event : null
  })
  canvas.addEventListener('pointerup', event => {
    if (!start || pane.hidden || event.pointerId !== start.pointerId) return
    if (Math.hypot(start.clientX - event.clientX, start.clientY - event.clientY) < 5) {
      const rect = canvas.getBoundingClientRect()
      pick(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height)
    }
    start = null
  })
}
