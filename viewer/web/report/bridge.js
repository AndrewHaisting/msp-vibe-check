function svg(parent, name, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name)
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value)
  parent.append(node)
  return node
}

function drawAxis(surface, width, hours) {
  const axis = svg(surface, 'g', { class: 'axis', 'aria-hidden': 'true' })
  const step = width / hours.length
  // Keep the hourly ticks on phones, with room for every other label.
  const stride = step < 66 ? 2 : 1
  svg(axis, 'path', { d: `M0 36H${width}` })
  for (let i = 0; i <= hours.length; i++) {
    const x = i * step
    const last = i === hours.length
    const labeled = last || i % stride === 0
    svg(axis, 'path', { d: `M${x} 32v${labeled ? 10 : 5}` })
    if (!labeled) continue
    const hour = last ? (hours.at(-1) + 1) % 24 : hours[i]
    const anchor = i === 0 ? 'start' : last ? 'end' : 'middle'
    svg(axis, 'text', { x, y: 23, 'text-anchor': anchor }).textContent =
      (hour % 12 || 12) + (hour >= 12 ? ' PM' : ' AM')
  }
}

function draw(surface, positions, hours) {
  const width = surface.clientWidth
  const height = surface.clientHeight
  const y = height - 38
  const tower = 61
  const outer = width * .19
  const middle = width - 2 * outer
  const path = (d, attrs) => svg(surface, 'path', { d, ...attrs })
  surface.replaceChildren()
  surface.setAttribute('viewBox', `0 0 ${width} ${height}`)

  drawAxis(surface, width, hours)

  function top(x) {
    const d = Math.min(x, width - x)
    return d < outer ? tower + (y - tower - 12) * (1 - (d / outer) ** 2)
      : tower + (y - tower - 24) * (1 - ((x - width / 2) / (middle / 2)) ** 2)
  }
  const hangers = positions.map(pos => {
    const x = pos * width
    return path(`M${x} ${top(x)}V${y}`, { class: 'hanger' })
  })
  // Quadratic arcs share their endpoints and heights with the hangers.
  const cable = `M0 ${y - 12} Q${outer / 2} ${y - 12} ${outer} ${tower}
    Q${width / 2} ${2 * (y - 24) - tower} ${width - outer} ${tower}
    Q${width - outer / 2} ${y - 12} ${width} ${y - 12}`
  // Both arcs and the selected hanger use the same horizontal coordinate.
  const gradient = svg(surface, 'linearGradient', { id: 'progress' })
  const past = svg(gradient, 'stop', { 'stop-color': 'var(--accent)' })
  const future = svg(gradient, 'stop', { 'stop-color': '#9aafc1' })
  path(cable, { stroke: 'url(#progress)', 'stroke-width': 2 })
  path(cable, { stroke: 'url(#progress)', transform: 'translate(0 3)', 'stroke-width': .8 })
  for (const x of [outer, width - outer]) {
    const group = svg(surface, 'g', { transform: `translate(${x} ${tower})` })
    const k = y - tower
    // Stepped caps, recessed shafts and piers echo the elevation in the introduction.
    svg(group, 'path', {
      d: `M-7 ${k + 14}V${k + 9}H-5L-4 0L-2 -7H2L4 0L5 ${k + 9}H7V${k + 14}Z`,
      fill: 'var(--paper)',
    })
    svg(group, 'path', { d: `M-4 0H4M-3 -4H3M-2 5H2L3 ${k - 4}H-3ZM0 5V${k - 4}M-5 ${k + 9}H5` })
    svg(group, 'path', { d: `M-10 ${k + 14}H10v4H-10Z`, fill: 'currentColor' })
  }
  path(`M0 ${y}H${width}m0 4H0m0 3H${width}`, { 'stroke-width': 1.7 })
  path(`M0 ${y + 4}` + 'l4 3 5-3'.repeat(Math.ceil(width / 9)), { 'stroke-width': .8 })
  for (let i = 0; i < 4; i++) {
    for (let x = 9 + i * 11; x < width; x += 43 + i * 7) {
      path(`M${x} ${y + 13 + i * 4}h${12 + 10 * Math.cos(x * 2)}`, { stroke: '#4e88bb', 'stroke-width': .85 })
    }
  }
  const marker = svg(surface, 'g', { class: 'marker' })
  svg(marker, 'path', { d: `M0 36V${y}`, 'stroke-width': 2 })
  svg(marker, 'path', { d: 'M-4 36H4L0 42Z', fill: 'currentColor' })
  svg(marker, 'circle', { cy: y, r: 6, fill: 'currentColor', stroke: 'white', 'stroke-width': 3 })

  return index => {
    hangers.forEach((line, i) => line.classList.toggle('past', i <= index))
    past.setAttribute('offset', positions[index])
    future.setAttribute('offset', positions[index])
    marker.setAttribute('transform', `translate(${positions[index] * width} 0)`)
  }
}

export function bridge(notes, select) {
  const surface = document.querySelector('#bridge')
  const groups = new Map()
  for (const note of notes) {
    // Journal timestamps retain the original Minneapolis offset.
    const hour = Number(note.time.slice(11, 13))
    if (!groups.has(hour)) groups.set(hour, [])
    groups.get(hour).push(note)
  }
  // Even spacing within each hour keeps simultaneous decisions selectable.
  const positions = []
  const hours = [...groups.keys()]
  hours.forEach((hour, index) => {
    const group = groups.get(hour)
    group.forEach((note, j) => {
      note.hour = index
      positions.push((index + (j + .5) / group.length) / groups.size)
    })
  })

  const tip = document.querySelector('#bridge-tip')
  const line = document.querySelector('#preview-line')
  let hovered
  let active
  let paint
  new ResizeObserver(() => {
    hidePreview()
    paint = draw(surface, positions, hours)
    if (active) paint(active.index)
  }).observe(surface)
  surface.setAttribute('aria-valuemax', notes.length)
  surface.onkeydown = event => {
    const keys = { ArrowRight: active.index + 1, ArrowUp: active.index + 1,
      ArrowLeft: active.index - 1, ArrowDown: active.index - 1, Home: 0, End: notes.length - 1 }
    if (Object.hasOwn(keys, event.key)) {
      event.preventDefault()
      const note = notes[keys[event.key]]
      if (note) select(note)
    }
  }

  // Scrubbing never changes the selected cable, article or deep link.
  function hidePreview() {
    hovered = null
    tip.hidden = line.hidden = true
  }
  function preview(event) {
    const box = surface.getBoundingClientRect()
    if (event.pointerType === 'mouse' && (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom)) {
      hidePreview()
      return
    }
    const x = (event.clientX - box.left) / box.width
    const closest = positions.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a)
    const note = notes[positions.indexOf(closest)]
    if (note === hovered) return
    hovered = note
    tip.querySelector('b').textContent = note.answers[0]
    tip.querySelector('span').textContent = note.stamp + ' · Decision ' + (note.index + 1) + ' of ' + notes.length
    tip.hidden = line.hidden = false
    const center = closest * box.width
    line.style.left = center + 'px'
    const left = Math.max(0, Math.min(center - tip.offsetWidth / 2, box.width - tip.offsetWidth))
    tip.style.left = left + 'px'
    tip.classList.toggle('below', box.top < tip.offsetHeight + 8)
  }
  surface.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return
    surface.setPointerCapture(event.pointerId)
    preview(event)
  }
  surface.onpointermove = event => {
    if (event.isPrimary && (!event.buttons || surface.hasPointerCapture(event.pointerId))) preview(event)
  }
  surface.onpointerup = event => {
    if (!surface.hasPointerCapture(event.pointerId)) return
    if (hovered) select(hovered)
    hidePreview()
  }
  surface.onpointerleave = surface.onpointercancel = surface.onlostpointercapture = hidePreview
  surface.onblur = hidePreview
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') hidePreview()
  })

  return note => {
    hidePreview()
    active = note
    paint?.(note.index)
    surface.setAttribute('aria-valuenow', note.index + 1)
    surface.setAttribute('aria-valuetext', note.stamp + ' · ' + note.answers[0])
  }
}
