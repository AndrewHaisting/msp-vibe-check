import * as T from 'three'
import { printMaterial } from '../library/print.js'
import { nearDetail } from '../detail.js'
export { lettering, signFrame } from '../library/ink.js'

export function markers(scene, night) {
  const stock = printMaterial(scene, night)
  scene.userData.print = stock
  const images = new Map()
  function stamp(key, width, height, draw) {
    if (images.has(key)) return images.get(key).place
    const panels = []
    const place = (center, right, up, glow = 0) => panels.push({ center, right, up, glow })
    images.set(key, { width, height, draw, panels, place })
    return place
  }
  function print(blocks, w, h) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    const vertices = [],
      faces = []
    for (const { x, y, width, height, draw, panels } of blocks) {
      ctx.save()
      ctx.translate(x, y)
      ctx.beginPath()
      ctx.rect(0, 0, width, height)
      ctx.clip()
      draw(ctx, width, height)
      ctx.restore()
      for (const { center, right, up, glow } of panels) {
        const start = vertices.length / 6
        for (const [u, v] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          for (let j = 0; j < 3; j++) vertices.push(center[j] + (u - 0.5) * right[j] + (v - 0.5) * up[j])
          vertices.push((x + 0.5 + u * (width - 1)) / w, 1 - (y + 0.5 + (1 - v) * (height - 1)) / h, glow)
        }
        faces.push(start, start + 1, start + 2, start, start + 2, start + 3)
      }
    }
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 4
    const geo = new T.BufferGeometry()
    const data = new T.InterleavedBuffer(new Float32Array(vertices), 6)
    geo.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
    geo.setAttribute('surveyAt', geo.attributes.position)
    geo.setAttribute('uv', new T.InterleavedBufferAttribute(data, 2, 3))
    geo.setAttribute('emission', new T.InterleavedBufferAttribute(data, 1, 5))
    geo.setIndex(faces)
    const mesh = new T.Mesh(nearDetail(geo, 450), stock)
    mesh.userData.ink = texture
    mesh.name = 'River trail · signs and markings'
    scene.add(mesh)
  }
  function finish() {
    const gap = 6
    const queue = [...images.values()].filter((e) => e.panels.length).sort((a, b) => b.height - a.height)
    let x = gap,
      y = gap,
      w = 0,
      h = 0,
      page = []
    for (const e of queue) {
      if (x + e.width + gap > 2048) {
        x = gap
        y = h
        if (y + e.height + gap > 2048) {
          print(page, w, h)
          page = []
          y = gap
          w = h = 0
        }
      }
      page.push({ ...e, x, y })
      x += e.width + 2 * gap
      w = Math.max(w, x - gap)
      h = Math.max(h, y + e.height + 2 * gap)
    }
    if (page.length) print(page, w, h)
  }
  return { stamp, finish }
}
