import { MathUtils } from 'three'
import { fieldOfView } from '../scene/ascent.js'
import { journey, elevation } from './journey.js'
import { cityEdge, range } from '../scene/globe.js'

const { lerp, clamp, smoothstep } = MathUtils
const shortest = (a) => Math.atan2(Math.sin(a), Math.cos(a))

// On the main column retain the entire 004 composition. Elsewhere hold
// the launch bearing until the local bend fills the frame below us. Join
// the city shot as the two columns converge, without wrapping at north.
export function compose(trip, start, wide, aspect) {
  if (!start) return wide
  const { distance, bottom, merge, aligned } = trip.path
  const t = trip.time
  const fov = start.zoom * start.lens(aspect)
  if (trip.path.remote) {
    const mix = smoothstep(Math.abs(t), 0, 4)
    const view = smoothstep(trip.height(), 10, 11000)
    return {
      yaw: start.yaw,
      pitch: lerp(start.pitch, lerp(-.58, -Math.PI / 2, view), mix),
      fov: lerp(fov, lerp(fieldOfView(aspect, 60), wide.fov, view), mix),
    }
  }
  const rise = smoothstep(t, bottom, Math.max(3, Math.min(10, merge)))
  if (distance < 3) {
    const mix = smoothstep(t, bottom, 4)
    const yaw = start.yaw - shortest(start.yaw - 0.1) + wide.yaw - 0.1
    return {
      yaw: lerp(start.yaw, yaw, mix),
      pitch: lerp(start.pitch, wide.pitch, mix),
      fov: lerp(fov, wide.fov, mix),
    }
  }
  const angle = 3.9
  const bearing = angle + shortest(start.yaw - angle)
  const turn = smoothstep(t, merge * 0.5, aligned)
  const down = lerp(start.pitch, -0.64, rise) - 0.86 * smoothstep(t, Math.min(merge * 0.75, 9), Math.min(merge + 4, 15))
  return {
    yaw: lerp(bearing, wide.yaw, turn),
    pitch: lerp(down, wide.pitch, turn),
    fov: lerp(lerp(fov, fieldOfView(aspect, 56), rise), wide.fov, turn),
  }
}

export function guide({ camera, world, canvas, aim, frame, release, walk, route, opening }) {
  const trip = journey(camera, world)
  const { position, views } = world.camera
  const top = views.at(-1)[0]
  const query = (s) => document.querySelector(s)
  const controls = query('#controls')
  const play = query('#play')
  const playLabel = play.querySelector('span')
  const back = query('#river')
  const readout = query('#altitude span')
  const follow = query('#follow')
  const stops = query('#stops')
  let panel, trigger, start, walking, engaged = false, returning = false, manual = false
  let centering, base, displayed, last = -Infinity, refocus = false
  const lens = () => base
  const subject = () => compose(trip, start, opening(), camera.aspect)

  function update(now = performance.now(), moved = false) {
    const mode = trip.active ? 'Pause' : trip.paused ? 'Resume' : 'Lift off'
    if (play.dataset.mode !== mode) {
      playLabel.textContent = mode
      play.dataset.mode = mode
    }
    const off = !camera.position.equals(position) || !aim.home
    const atSign = camera.position.x === position.x && camera.position.z === position.z
    const canFollow = !aim.home && ((engaged && !manual) || (atSign && !route.active && !walk.active))
    if (follow.hidden === canFollow) follow.hidden = !canFollow
    const showBack = !route.active && (off || engaged)
    if (back.hidden === showBack) back.hidden = !showBack
    if (!moved || now - last > 100) {
      const h = trip.height()
      if (h !== displayed) {
        if (displayed == null || (displayed > 40) !== (h > 40))
          controls.toggleAttribute('data-aloft', h > 40)
        displayed = h
        const text = elevation(h)
        if (readout.textContent !== text) readout.textContent = text
        last = now
      }
    }
  }

  function close() {
    if (!panel) return
    panel.hidden = true
    trigger.setAttribute('aria-expanded', 'false')
    panel = trigger = null
  }
  function focus() {
    close()
    route.close()
    canvas.focus({ preventScroll: true })
  }
  function center() {
    aim.cancel()
    const view = subject()
    const yaw = shortest(aim.yaw - view.yaw)
    const pitch = aim.pitch - view.pitch
    const zoom = Math.log(camera.fov / view.fov)
    const gap = Math.max(Math.abs(yaw), Math.abs(pitch), Math.abs(zoom))
    centering = gap > 1e-6 ? { yaw, pitch, zoom, time: 0, duration: 0.7 + 0.57 * gap } : null
    base = view.fov
    aim.home = true
    aim.lens = lens
    aim.zoom = camera.fov / base
  }
  function draw(dt) {
    const view = subject()
    base = view.fov
    if (aim.home) {
      aim.zoom = 1
      if (centering) {
        centering.time += dt
        const weight = 1 - smoothstep(centering.time, 0, centering.duration)
        view.yaw += centering.yaw * weight
        view.pitch = clamp(view.pitch + centering.pitch * weight, -Math.PI / 2, Math.PI / 2)
        aim.zoom = Math.exp(centering.zoom * weight)
        if (weight === 0) centering = null
      }
    } else centering = null
    aim.reframe(view)
  }
  function cancel(reset = true) {
    trip.cancel()
    centering = null
    refocus = false
    returning = false
    if (aim.lens === lens) {
      const value = base
      aim.lens = () => value
      aim.home = false
    }
    if (reset) {
      start = walking = null
      engaged = false
      trip.launch()
    } else manual = true
    close()
  }
  function depart(local) {
    if (!engaged || (manual && local)) {
      start = walking = null
      if (local && (trip.height() < 120 || range(camera.position) > cityEdge) &&
          !(camera.position.equals(position) && aim.home)) {
        const { yaw, pitch, lens, zoom } = aim
        const field = camera.fov / zoom
        start = { yaw, pitch, zoom, lens: lens ?? (() => field) }
        walking = walk.location
        trip.launch(camera.position)
      } else trip.launch()
      engaged = true
    }
    manual = false
    focus()
    walk.takeOff()
    route.pause()
    release()
  }
  function visit(height) {
    returning = height === trip.river
    depart(!returning)
    trip.go(height)
    center()
    update()
  }
  function pause() {
    refocus = false
    trip.pause()
    update()
  }
  function toggle() {
    if (trip.active) pause()
    else if (trip.paused) {
      trip.resume()
      update()
    } else visit(trip.height() < top ? top : Infinity)
    focus()
  }
  function move(dt) {
    const moved = trip.advance(dt)
    if (trip.paused && !(refocus && centering)) return false
    if (!(engaged && (moved || centering || returning))) return false
    draw(dt)
    if (returning && !trip.active && !centering) {
      const free = !aim.home
      const pose = start
      const feet = walking
      cancel()
      if (!free) {
        if (pose) Object.assign(aim, pose)
        else {
          aim.home = true
          aim.lens = null
          aim.zoom = 1
          aim.reframe(opening())
        }
      }
      if (feet) walk.restore(feet)
      frame()
    }
    return true
  }
  function fillStops() {
    stops.replaceChildren()
    // Free flight can leave the previous launch on another continent.
    // Only the first stop goes back there. Name the other stops for the
    // column we're about to fly, even before the visitor chooses a height.
    const guiding = engaged && !manual
    const origin = guiding ? trip.path.start : camera.position
    const remote = Math.hypot(origin.x - position.x, origin.z - position.z) > 3
    const abroad = range(origin) > cityEdge
    const local = ['Launch point', 'Bridges', 'River bend', 'Riverbanks', 'Valley', 'Street grid']
    const global = ['Grain Belt sign', 'Low flight', 'Landscape', 'From above', 'Overhead', 'Region', 'Clouds', 'Stratosphere', 'High atmosphere']
    let selected
    for (const [i, [height, name]] of views.entries()) {
      if (i && !abroad && height <= origin.y && (guiding || origin.y < 120)) continue
      const item = document.createElement('button')
      const value = document.createElement('span')
      item.textContent = !i && engaged && start ? local[0]
        : abroad && global[i] ? global[i] : remote && i && local[i] ? local[i] : name
      value.textContent = elevation(!i && engaged ? trip.path.start.y : height)
      item.append(value)
      item.onclick = () => visit(height)
      stops.append(item)
      if (!selected || trip.height() >= height) selected = item
    }
    selected.setAttribute('aria-current', 'location')
    selected.focus({ preventScroll: true })
    selected.scrollIntoView({ block: 'nearest' })
  }
  function show(button, target) {
    button.onclick = () => {
      const open = target.hidden
      close()
      route.close()
      if (!open) return
      pause()
      route.pause()
      release()
      panel = target
      trigger = button
      panel.hidden = false
      button.setAttribute('aria-expanded', 'true')
      if (panel === stops) fillStops()
      else panel.querySelector('button').focus({ preventScroll: true })
    }
  }
  function hide() {
    focus()
    controls.hidden = !controls.hidden
  }
  show(query('#altitude'), stops)
  show(query('#help'), query('#instructions'))
  play.onclick = toggle
  back.onclick = () => visit(trip.river)
  follow.onclick = () => {
    depart(false)
    center()
    refocus = trip.paused
    update()
  }
  query('#hide').onclick = hide
  query('#dismiss').onclick = focus
  document.addEventListener('pointerdown', (e) => {
    if (panel && !panel.contains(e.target) && !trigger.contains(e.target)) close()
  })
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || canvas.hasAttribute('aria-busy') ||
        e.target instanceof HTMLSelectElement) return
    switch (e.key.toLowerCase()) {
      case 'escape':
        if (panel) {
          const button = trigger
          close()
          button.focus()
        }
        pause()
        controls.hidden = false
        break
      case 'p': pause(); break
      case 'u': toggle(); break
      case 'b': back.click(); break
      case 'v': if (!follow.hidden) follow.click(); break
      case 'h': hide(); break
      case '?': query('#help').click(); break
    }
  })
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
  return { pause, update, move, cancel, get active() { return engaged && !manual }, resize() {
    if (aim.lens === lens) draw(0)
    else aim.reframe(opening())
  } }
}
