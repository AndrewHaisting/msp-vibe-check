import * as T from 'three'
import { GLOW, PLAIN, tone } from './mason.js'

const width = 2048, height = 1024, line = 92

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

export function letterer() {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')
  pen.fillStyle = '#fff'
  pen.textBaseline = 'alphabetic'
  const slots = new Map()
  let left = 2, top = 2
  const position = [], normal = [], paint = [], trait = [], uv = [], index = []

  function slot(text, font) {
    const key = font + text
    if (slots.has(key)) return slots.get(key)
    pen.font = `${font.weight ?? 700} ${line}px ${font.family ?? '"Helvetica Neue", Arial, sans-serif'}`
    const size = pen.measureText(text)
    const rise = size.actualBoundingBoxAscent, drop = size.actualBoundingBoxDescent
    const ink = size.actualBoundingBoxLeft + size.actualBoundingBoxRight
    const scale = Math.min(1, (font.limit ?? 900) / ink)
    const w = Math.ceil(ink * scale) + 4, h = Math.ceil(rise + drop) + 4
    if (left + w > width) {
      left = 2
      top += line + 12
    }
    if (top + h > height) throw Error('The lettering atlas is full')
    pen.save()
    pen.translate(left + 2, top + 2)
    pen.scale(scale, 1)
    if (text === access) drawAccess(pen, w - 4, h - 4)
    else pen.fillText(text, size.actualBoundingBoxLeft, rise)
    pen.restore()
    const box = [left / width, 1 - (top + h) / height, (left + w) / width, 1 - top / height]
    left += w + 8
    slots.set(key, box)
    return box
  }

  function write(text, center, right, up, wide, tall, tint, { depth = 0, glow = 0, wear = 0, ...font } = {}) {
    const box = slot(text, font)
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
    return index.length / 3
  }

  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 8

  function finish(material, parent) {
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.BufferAttribute(new Float32Array(position), 3))
    shape.setAttribute('normal', new T.BufferAttribute(new Int8Array(normal), 4, true))
    shape.setAttribute('paint', new T.BufferAttribute(new Uint8Array(paint), 4, true))
    shape.setAttribute('trait', new T.BufferAttribute(new Uint8Array(trait), 4))
    shape.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2))
    shape.setIndex(new T.BufferAttribute(new Uint16Array(index), 1))
    const mesh = new T.Mesh(shape, material)
    mesh.layers.set(1)
    parent.add(mesh)
    return mesh
  }
  return { write, finish, map }
}
