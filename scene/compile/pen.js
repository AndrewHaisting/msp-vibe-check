import { Color, Vector2 } from 'three'
import { fillLoops } from './letters.js'
import { encodeTone } from './soup.js'

const css = new Color()
const nothing = () => {}
const steps = (from, to) => Math.max(4, Math.ceil(Math.abs(to - from) * 3))

export function recordingPen(type) {
  const shapes = []
  let path = [], loop, matrix = [1, 0, 0, 1, 0, 0]
  const saved = []
  const style = { fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '700 100px Arial', textAlign: 'left', textBaseline: 'alphabetic', globalAlpha: 1 }
  const at = (x, y) => new Vector2(matrix[0] * x + matrix[2] * y + matrix[4], matrix[1] * x + matrix[3] * y + matrix[5])
  const times = ([a, b, c, d, e, f]) => {
    const m = matrix
    matrix = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]
  }
  const paint = value => {
    if (typeof value !== 'string') return value?.tone ?? [120, 120, 120]
    const alpha = /rgba\(.*,\s*([\d.]+)\)/.exec(value)
    if (alpha && Number(alpha[1]) < .35) return
    css.setStyle(value.replace(/rgba\((.*),[^,]*\)/, 'rgb($1)'))
    return encodeTone(css.r, css.g, css.b)
  }
  const add = (loops, value) => {
    const color = style.globalAlpha < .35 ? undefined : paint(value)
    if (!color) return
    const triangles = fillLoops(loops)
    if (triangles.length) shapes.push({ triangles, color })
  }
  const px = () => Number(/([\d.]+)px/.exec(style.font)[1])
  const weight = () => /^(bold|[6-9]00)/.test(style.font) ? 700 : 400
  const size = text => {
    const o = type.outline(text, weight()), s = px() / 100
    return { o, s, width: Math.max(0, o.right) * s || px() * .3 * text.length }
  }
  const curve = (count, f) => { for (let i = 1; i <= count; i++) loop.push(at(...f(i / count))) }
  let last = [0, 0]
  const ellipse = (x, y, rx, ry, spin, from, to, reverse) => {
    if (reverse && to > from) to -= 2 * Math.PI
    if (!loop) path.push(loop = [])
    const n = steps(from, to)
    for (let i = 0; i <= n; i++) {
      const a = from + (to - from) * i / n, u = rx * Math.cos(a), v = ry * Math.sin(a)
      loop.push(at(x + u * Math.cos(spin) - v * Math.sin(spin), y + u * Math.sin(spin) + v * Math.cos(spin)))
    }
  }
  const calls = {
    save: () => saved.push([matrix, { ...style }]),
    restore: () => { const back = saved.pop(); if (back) { matrix = back[0]; Object.assign(style, back[1]) } },
    translate: (x, y) => times([1, 0, 0, 1, x, y]),
    scale: (x, y) => times([x, 0, 0, y, 0, 0]),
    rotate: a => times([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]),
    setTransform: (...m) => { matrix = m },
    beginPath: () => { path = []; loop = undefined },
    moveTo: (x, y) => { path.push(loop = [at(x, y)]); last = [x, y] },
    lineTo: (x, y) => { if (!loop) path.push(loop = []); loop.push(at(x, y)); last = [x, y] },
    closePath: () => { if (loop) loop.push(loop[0].clone()); loop = undefined },
    rect: (x, y, w, h) => { path.push([at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h), at(x, y)]); loop = undefined },
    roundRect: (...r) => calls.rect(...r),
    arc: (x, y, r, from, to, reverse) => ellipse(x, y, r, r, 0, from, to, reverse),
    ellipse,
    quadraticCurveTo: (a, b, x, y) => { const [p, q] = last; curve(6, t => [(1 - t) ** 2 * p + 2 * t * (1 - t) * a + t * t * x, (1 - t) ** 2 * q + 2 * t * (1 - t) * b + t * t * y]); last = [x, y] },
    bezierCurveTo: (a, b, c, d, x, y) => {
      const [p, q] = last, mix = (t, i, j, k, l) => (1 - t) ** 3 * i + 3 * t * (1 - t) ** 2 * j + 3 * t * t * (1 - t) * k + t ** 3 * l
      curve(8, t => [mix(t, p, a, c, x), mix(t, q, b, d, y)])
      last = [x, y]
    },
    fill: () => add(path, style.fillStyle),
    stroke: () => {
      const width = Math.max(.5, style.lineWidth * Math.sqrt(Math.abs(matrix[0] * matrix[3] - matrix[1] * matrix[2]))) / 2
      for (const l of path) for (let i = 1; i < l.length; i++) {
        const a = l[i - 1], b = l[i], d = a.distanceTo(b)
        if (d < 1e-6) continue
        const u = (b.y - a.y) / d * width, v = (a.x - b.x) / d * width
        add([[new Vector2(a.x + u, a.y + v), new Vector2(b.x + u, b.y + v), new Vector2(b.x - u, b.y - v), new Vector2(a.x - u, a.y - v)]], style.strokeStyle)
      }
    },
    fillRect: (x, y, w, h) => add([[at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)]], style.fillStyle),
    strokeRect: (x, y, w, h) => {
      const before = path
      path = [[at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h), at(x, y)]]
      calls.stroke()
      path = before
    },
    measureText: text => {
      const { width } = size(text)
      return { width, actualBoundingBoxAscent: px() * .73, actualBoundingBoxDescent: px() * .2, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width }
    },
    fillText: (text, x, y) => {
      const { o, s, width } = size(text), color = paint(style.fillStyle)
      if (!color || !o.triangles.length) return
      x -= style.textAlign === 'center' ? width / 2 : style.textAlign === 'right' ? width : 0
      y += style.textBaseline === 'middle' ? px() * .36 : style.textBaseline === 'top' ? px() * .73 : 0
      shapes.push({ triangles: o.triangles.map(p => at(x + p.x * s, y - p.y * s)), color })
    },
    createLinearGradient: () => ({ stops: [], addColorStop(_, c) { this.tone ??= paint(c) } }),
    createRadialGradient: () => ({ stops: [], addColorStop(_, c) { this.tone ??= paint(c) } }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  }
  const pen = new Proxy(style, {
    get: (_, key) => key in style ? style[key] : calls[key] ?? nothing,
    set: (_, key, value) => { style[key] = value; return true },
  })
  return { pen, shapes }
}
