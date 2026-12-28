import * as T from 'three'
import { screenSample, bindReveal } from './reveal.js'
import { compact } from '../quality.js'
import { toSun, cloudProjection } from '../environment/sky.js'
import { mapShader } from '../environment/earth.js'
import cityDepth from '../environment/city-depth.glsl'
import { finishes } from '../skyline.js'
import facade from '../library/facade.glsl'

const vertex = `
  attribute vec3 front;
  attribute vec3 paint;
  varying vec2 room;
  varying vec3 base, facade, outside, world;
  void main() {
    vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;
      vec3 span=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
      bool roof=abs(normal.y)>.5;
      float width=abs(normal.x)>.5?span.z:span.x;
      float rise=max(1.,span.y-4.);
      float floors=max(1.,round(rise/3.9));
      float level=clamp(1.+(p.y-instanceMatrix[3].y-span.y*.5)/rise,0.,1.);
      room=roof?p.xz:vec2(uv.x*max(1.,round(width/3.25)),(1.+(p.y-instanceMatrix[3].y-span.y*.5)/rise)*floors);
      base=floors>=4.?vec3(.33,.33,.31):vec3(.182,.098,.068);
      facade=vec3(roof?-2.:0.,abs(dot(instanceMatrix[3].xz,vec2(.87,.521))),level);
      outside=mat3(modelMatrix)*normal;
      world=(modelMatrix*p).xyz;
    #else
      room=uv;
      world=position;
      base=paint;
      facade=front;
      outside=normal;
    #endif
    vec4 eye=modelViewMatrix*p;
    gl_Position=projectionMatrix*eye;
  }
`
const bays = {
  3: 2.03,
  [finishes.IDS]: 1.53,
  [finishes.CAPELLA]: 1.83,
  [finishes.LIMESTONE]: 2.24,
  [finishes.SLAB]: 5.48,
  [finishes.CONDO]: 2.46,
}
const plain = new Set([finishes.METAL, finishes.GRILLE, finishes.DOTS, finishes.LIT])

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
    let dx = 1,
      dz = 0,
      longest = 0
    for (let i = 0; i < contour.length; i++) {
      const a = contour[i],
        b = contour[(i + 1) % contour.length]
      const d = a.distanceTo(b)
      if (d > longest) {
        longest = d
        dx = (b.x - a.x) / d
        dz = (b.y - a.y) / d
      }
    }
    const salt = Math.abs(contour[0].x * 0.87 + contour[0].y * 0.521)
    const roof = color.clone().multiplyScalar(0.4)
    const cap = plain.has(kind) ? (kind === finishes.LIT ? kind : finishes.METAL) : -2
    const first = pos.length / 3
    const triangles = T.ShapeUtils.triangulateShape(contour, [])
    for (const [a, b, c] of triangles) index.push(first + a, first + c, first + b)
    for (const p of contour) {
      const u = dx * p.x + dz * p.y,
        v = dx * p.y - dz * p.x
      vertexAt(p.x, top, p.y, [0, 1, 0], u, v, cap, salt, 1, cap === -2 ? roof : color)
    }
    if (raised) {
      const start = pos.length / 3
      const soffit = kind === finishes.LIT ? kind : finishes.METAL
      for (const [a, b, c] of triangles) index.push(start + a, start + b, start + c)
      for (const p of contour) {
        vertexAt(p.x, base, p.y, [0, -1, 0], 0, 0, soffit, salt, 0, color)
      }
    }
    for (let i = 0; i < contour.length; i++) {
      const a = contour[i],
        b = contour[(i + 1) % contour.length]
      const width = a.distanceTo(b)
      if (width < 0.01) continue
      const n = [(a.y - b.y) / width, 0, (b.x - a.x) / width]
      const seed = Math.abs(a.x * 0.773 - a.y * 0.252)
      const rooms = Math.max(1, Math.round(width / (bays[kind] ?? 3.25)))
      const face = width < 1.85 && kind < 5 ? -1 : kind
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
  let indexWidth
  function finish(shadowOnly = false, shared) {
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
    indexWidth = geo.index.array.BYTES_PER_ELEMENT
    shadows.cast(geo)
    if (shadowOnly) return
    const mat = shared ?? new T.ShaderMaterial({
      defines: {
        ...Object.fromEntries(Object.entries(finishes).map(([k, v]) => [k, v.toFixed(1)])),
        ...cloudProjection,
        REFLECTION_STEPS: compact ? 7 : 14,
        REFLECTION_SPACING: compact ? 1.48 : 1.21,
        FIRST_STEP: compact ? 9.8 : 6.7,
      },
      uniforms: {
        ...shadows.uniforms,
        presence: { value: 1 },
        night,
        meridian: maps.meridian,
        toSun: { value: toSun },
        heights: shadows.roofs,
        cloudField: maps.cloudField,
      },
      vertexShader: vertex,
      fragmentShader: 'uniform float night; uniform vec3 toSun;\n' + mapShader + cityDepth + 'uniform float presence;\n' + facade.replace('void main(){', `void main(){\n  if(presence<1.&&${screenSample}<1.-presence)discard;`),
    })
    mat.onBeforeRender = (renderer, scene, camera, geometry, object) => bindReveal(mat, object)
    const blocks = new T.Mesh(geo, mat)
    blocks.userData.sectioned = true
    blocks.userData.sunCaster = true
    scene.add(blocks)
    const illuminate = (value) => (night.value = Number(value))
    illuminate.mesh = blocks
    return illuminate
  }
  return {
    block, finish,
    get count() { return index.length },
    get vertices() { return pos.length / 3 },
    get indexWidth() { return indexWidth },
  }
}
