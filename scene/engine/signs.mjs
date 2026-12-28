import { methods, styles } from '../library/ink.js'

function record(draw, width, height) {
  const commands = []
  const pen = Object.create(null)
  const paints = new WeakMap()
  for (const type of ['createLinearGradient', 'createRadialGradient']) pen[type] = (...points) => {
    const stops = []
    const gradient = { addColorStop(offset, color) { stops.push([offset, color]) } }
    paints.set(gradient, { type, points, stops })
    return gradient
  }
  let state = {
    fillStyle: '#000000', strokeStyle: '#000000', lineCap: 'butt', lineJoin: 'miter', lineWidth: 1,
    miterLimit: 10, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic',
    shadowColor: 'rgba(0, 0, 0, 0)', shadowOffsetX: 0, shadowOffsetY: 0, shadowBlur: 0,
    globalAlpha: 1, globalCompositeOperation: 'source-over',
  }
  const saved = []
  for (const method of [...methods, 'lettering', 'fitText']) {
    pen[method] = (...args) => {
      if (method === 'save') saved.push({ ...state })
      if (method === 'restore') {
        if (!saved.length) return
        state = saved.pop()
      }
      commands.push([method, ...args])
    }
  }
  for (const property of styles) {
    Object.defineProperty(pen, property, {
      get: () => state[property],
      set(value) {
        if (value == null) throw Error('Missing sign style for ' + property)
        state[property] = value
        commands.push([property, paints.get(value) ?? value])
      },
    })
  }
  draw(pen, width, height)
  return commands
}

const margin = 6
const side = 2048
const format = { position: 3, uv: 2, emission: 1 }
const corners = [[0, 0], [1, 0], [1, 1], [0, 1]]

export function signWriter(local = point => point) {
  const panels = new Map()
  function signs(geometry) {
    function stamp(key, width, height, draw) {
      if (!key || ![width, height].every(n => Number.isInteger(n) && n > 0 && n + 2 * margin <= side))
        throw Error('Invalid sign dimensions for ' + key)
      if (!panels.has(key)) panels.set(key, { image: { key, width, height }, draw })
      const panel = panels.get(key)
      const { image } = panel
      if (width !== image.width || height !== image.height) throw Error('Conflicting sign definitions for ' + key)
      return (center, right, up, glow = 0) => {
        panel.used = true
        const vertices = new Float32Array(24)
        for (const [i, [u, v]] of corners.entries()) {
          const position = center.map((value, j) => value + (u - .5) * right[j] + (v - .5) * up[j])
          vertices.set([...local(position), u, v, glow], i * 6)
        }
        geometry({ image, attributes: format, surface: 'print', whole: true }, vertices, [0, 1, 2, 0, 2, 3])
      }
    }
    return { stamp }
  }
  function finish() {
    const queue = [...panels.values()].filter(p => p.used).sort((a, b) => b.image.height - a.image.height)
    for (const { image, draw } of queue) image.commands = record(draw, image.width, image.height)
  }
  return { signs, finish }
}

export function packSigns(items) {
  const rows = new Map()
  for (const item of items) {
    const image = item.layout.image
    if (!image) continue
    if (!rows.has(image.key)) rows.set(image.key, { image, panels: [] })
    rows.get(image.key).panels.push(item)
  }
  if (!rows.size) return items
  const arranged = items.filter(item => !item.layout.image)
  let x = margin, y = margin, width = 0, height = 0, page = []

  function publish() {
    const blocks = page.map(({ block }) => block)
    const layout = {
      surface: 'print', attributes: format, stride: 6, reflect: false, cast: false, range: 450,
      shader: 'scene/library/print.js', texture: blocks.map(b => b.key).join(', '),
      book: { width, height, blocks }, textureBytes: Math.ceil(width * height * 16 / 3),
    }
    for (const { panels, block } of page) for (const item of panels) {
      const data = item.data.slice()
      for (const [i, [u, v]] of corners.entries()) {
        data[6 * i + 3] = (block.x + .5 + u * (block.width - 1)) / width
        data[6 * i + 4] = 1 - (block.y + .5 + (1 - v) * (block.height - 1)) / height
      }
      arranged.push({ ...item, data, layout })
    }
    page = []
    x = y = margin
    width = height = 0
  }

  for (const { image, panels } of [...rows.values()].sort((a, b) => b.image.height - a.image.height)) {
    if (x + image.width + margin > side) {
      x = margin
      y = height
    }
    if (y + image.height + margin > side) publish()
    page.push({ panels, block: { ...image, x, y } })
    width = Math.max(width, x + image.width + margin)
    height = Math.max(height, y + image.height + 2 * margin)
    x += image.width + 2 * margin
  }
  if (page.length) publish()
  return arranged
}
