import * as T from 'three'
import { GLOW, PLAIN, tone } from './mason.js'

const width = 1024, height = 512, line = 92

export const access = '\u267f'

function drawAccess(pen, w, h) {
  pen.scale(w / 100, h / 100)
  pen.lineWidth = 9
  pen.strokeStyle = '#fff'
  pen.beginPath()
  pen.arc(46, 66, 27, -2.3, .75, true)
  pen.stroke()
  pen.beginPath()
  pen.moveTo(43, 24)
  pen.lineTo(46, 56)
  pen.lineTo(70, 56)
  pen.lineTo(82, 86)
  pen.lineTo(93, 82)
  pen.moveTo(45, 39)
  pen.lineTo(65, 39)
  pen.stroke()
  pen.beginPath()
  pen.arc(42, 11, 8, 0, 7)
  pen.fill()
}

function sheet() {
  const canvas = typeof OffscreenCanvas === 'function'
    ? new OffscreenCanvas(width, height)
    : Object.assign(document.createElement('canvas'), { width, height })
  const pen = canvas.getContext('2d', { willReadFrequently: true })
  pen.fillStyle = '#fff'
  pen.textBaseline = 'alphabetic'
  let left = 2, top = 2, row = 0, right = 0, bottom = 0
  const position = [], normal = [], paint = [], trait = [], uv = [], index = []
  const ends = [], sources = []

  function slot(text, style, limit) {
    pen.font = style
    const icon = text === access
    const metrics = icon ? null : pen.measureText(text)
    const rise = icon ? line : metrics.actualBoundingBoxAscent
    const drop = icon ? 0 : metrics.actualBoundingBoxDescent
    const ink = icon ? line : metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight
    const scale = Math.min(1, Math.min(limit, width - 10) / Math.max(1, ink))
    const w = Math.ceil(ink * scale) + 4, h = Math.ceil(rise + drop) + 4
    if (left + w > width - 2) {
      left = 2
      top += row + 6
      row = 0
    }
    if (top + h > height - 2) return
    row = Math.max(row, h)
    pen.setTransform(scale, 0, 0, 1, left + 2, top + 2)
    if (icon) drawAccess(pen, line, line)
    else pen.fillText(text, metrics.actualBoundingBoxLeft, rise)
    pen.resetTransform()
    right = Math.max(right, left + w + 2)
    bottom = Math.max(bottom, top + h + 2)
    const box = [left, top + h, left + w, top]
    left += w + 6
    return box
  }

  function write(source, box, [, center, right, up, wide, tall, tint, { depth = 0, glow = 0, wear = 0 } = {}]) {
    sources.push(source)
    const n = [right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]]
    const layers = depth > .015 ? Math.min(6, Math.ceil(depth / .012)) : 1
    for (let i = 0; i < layers; i++) {
      const front = i === layers - 1
      const lift = layers > 1 ? depth * i / (layers - 1) : depth
      const first = position.length / 3
      const color = tone(front ? tint : 0x3b3c3c)
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        for (let k = 0; k < 3; k++) position.push(center[k] + right[k] * (a - .5) * wide + up[k] * (b - .5) * tall + n[k] * lift)
        normal.push(n[0] * 127, n[1] * 127, n[2] * 127, 0)
        paint.push(...color, 255)
        trait.push(glow && front ? GLOW : PLAIN, 3, glow ? 95 : wear, glow)
        uv.push(box[a ? 2 : 0], box[b ? 3 : 1])
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3)
    }
    ends.push(index.length / 3)
  }

  function finish() {
    const w = 2 ** Math.ceil(Math.log2(right)), h = 2 ** Math.ceil(Math.log2(bottom))
    for (let i = 0; i < uv.length; i += 2) {
      uv[i] /= w
      uv[i + 1] /= h
    }
    const pixels = pen.getImageData(0, 0, w, h).data
    const mask = new Uint8Array(w * h)
    for (let i = 0; i < mask.length; i++) mask[i] = pixels[i * 4 + 3]
    canvas.width = 0
    const map = new T.DataTexture(mask, w, h, T.RedFormat)
    map.anisotropy = 8
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.generateMipmaps = true
    map.needsUpdate = true
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.BufferAttribute(new Float32Array(position), 3))
    shape.setAttribute('normal', new T.BufferAttribute(new Int8Array(normal), 4, true))
    shape.setAttribute('paint', new T.BufferAttribute(new Uint8Array(paint), 4, true))
    shape.setAttribute('trait', new T.BufferAttribute(new Uint8Array(trait), 4))
    shape.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2))
    shape.setIndex(index)
    return { shape, map, sources, ends }
  }
  return { write, slot, finish }
}

export function* lettering(records, publish) {
  const pages = [], slots = new Map()
  let current
  for (const { source, args } of records) {
    const [text, , , , , , , { weight = 700, family = '"Helvetica Neue", Arial, sans-serif', limit = 900 } = {}] = args
    const style = `${weight} ${line}px ${family}`
    const id = JSON.stringify([text, style, limit])
    let entry = slots.get(id)
    if (!entry) {
      let box = current?.slot(text, style, limit)
      if (!box) {
        current = sheet()
        pages.push(current)
        box = current.slot(text, style, limit)
      }
      if (!box) throw Error('Oversized label ' + text)
      entry = { page: current, box }
      slots.set(id, entry)
      yield
    }
    entry.page.write(source, entry.box, args)
  }
  for (const page of pages) {
    publish(page.finish())
    yield
  }
}
