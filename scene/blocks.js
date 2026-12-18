import * as T from 'three'
import { toSun } from './sky.js'
import { mapShader } from './earth.js'
import cityDepth from './city-depth.glsl'
import facade from './facade.glsl'

const vertex = `
  attribute vec3 front;
  attribute vec3 paint;
  varying vec2 room;
  varying vec3 base, facade, outside, world;
  void main() {
    room=uv;
    world=position;
    base=paint;
    facade=front;
    outside=normal;
    vec4 eye=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*eye;
  }
`
export function cityBlocks(scene, maps, shadows) {
  const pos = [],
    normals = [],
    uv = [],
    front = [],
    paint = [],
    index = []
  function vertexAt(x, y, z, n, u, v, kind, seed, level, color) {
    pos.push(x, y, z)
    normals.push(...n)
    uv.push(u, v)
    paint.push(color.r, color.g, color.b)
    front.push(kind, seed, level)
  }
  function block(path, base, top, floors, tint, kind = 0, raised = false) {
    if (path.length < 3) return
    const contour = path.map(([x, z]) => new T.Vector2(x, z))
    if (!T.ShapeUtils.isClockWise(contour)) contour.reverse()
    const color = new T.Color(tint)
    let dx = 1, dz = 0, longest = 0
    for (let i = 0; i < contour.length; i++) {
      const a = contour[i], b = contour[(i + 1) % contour.length]
      const d = a.distanceTo(b)
      if (d > longest) {
        longest = d
        dx = (b.x - a.x) / d
        dz = (b.y - a.y) / d
      }
    }
    const salt = Math.abs(contour[0].x * .87 + contour[0].y * .521)
    const roof = color.clone().multiplyScalar(0.4)
    const first = pos.length / 3
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(contour, [])) {
      index.push(first + a, first + c, first + b)
    }
    for (const p of contour) {
      const u = dx * p.x + dz * p.y, v = dx * p.y - dz * p.x
      vertexAt(p.x, top, p.y, [0, 1, 0], u, v, -2, salt, 1, roof)
    }
    for (let i = 0; i < contour.length; i++) {
      const a = contour[i],
        b = contour[(i + 1) % contour.length]
      const width = a.distanceTo(b)
      if (width < 0.01) continue
      const n = [(a.y - b.y) / width, 0, (b.x - a.x) / width]
      const seed = Math.abs(a.x * 0.773 - a.y * 0.252)
      const rooms = Math.max(1, Math.round(width / (kind === 3 ? 2.03 : 3.25)))
      const face = width < 1.85 ? -1 : kind
      const j = pos.length / 3
      index.push(j, j + 1, j + 2, j, j + 2, j + 3)
      vertexAt(a.x, base, a.y, n, 0, 0, face, seed, 0, color)
      vertexAt(b.x, base, b.y, n, rooms, 0, face, seed, 0, color)
      vertexAt(b.x, top, b.y, n, rooms, floors, face, seed, 1, color)
      vertexAt(a.x, top, a.y, n, 0, floors, face, seed, 1, color)
      if (base > 3 && !raised) {
        const k = j + 4
        index.push(k, k + 1, k + 2, k, k + 2, k + 3)
        vertexAt(a.x, 1, a.y, n, 0, 0, -1, seed, 0, roof)
        vertexAt(b.x, 1, b.y, n, 1, 0, -1, seed, 0, roof)
        vertexAt(b.x, base, b.y, n, 1, 1, -1, seed, 0, roof)
        vertexAt(a.x, base, a.y, n, 0, 1, -1, seed, 0, roof)
      }
    }
  }
  const night = { value: 0 }
  function finish() {
    const geo = new T.BufferGeometry()
    for (const [name, data, n] of [
      ['position', pos, 3],
      ['normal', normals, 3],
      ['uv', uv, 2],
      ['front', front, 3],
      ['paint', paint, 3],
    ]) {
      geo.setAttribute(name, new T.Float32BufferAttribute(data, n))
    }
    geo.setIndex(index)
    const mat = new T.ShaderMaterial({
      uniforms: { ...shadows.uniforms, night, meridian: maps.meridian, toSun: { value: toSun } },
      vertexShader: vertex,
      fragmentShader: 'uniform float night; uniform vec3 toSun;\n' + mapShader + cityDepth + facade,
    })
    shadows.cast(geo)
    scene.add(new T.Mesh(geo, mat))
    return (value) => (night.value = Number(value))
  }
  return { block, finish }
}
