import * as T from 'three'
import { toSun } from './sky.js'
import cityDepth from './city-depth.glsl'
import { mapShader } from './earth.js'

// Cross-sections are specified in metres along a survey chord, vertically,
// and out from the centre of the deck. Mitre the two ends independently
// where chords meet, so both edges of a curved deck are watertight.
export function span([x, z], [u, v], from, to) {
  const length = Math.hypot(u - x, v - z)
  const dx = (u - x) / length,
    dz = (v - z) / length
  const left = from ?? [-dz, dx],
    right = to ?? [-dz, dx]
  function at(s, h, w) {
    const t = s / length
    return [
      x + s * dx + w * (left[0] * (1 - t) + right[0] * t),
      h,
      z + s * dz + w * (left[1] * (1 - t) + right[1] * t),
    ]
  }
  return { at, length }
}

export function route(path, visit) {
  const normals = path.map(([x, z], i) => {
    const [a, b] = path[i - 1] || [x, z]
    const [u, v] = path[i + 1] || [x, z]
    const l = Math.hypot(u - a, v - b)
    return [(b - v) / l, (u - a) / l]
  })
  let distance = 0
  for (let i = 1; i < path.length; i++) {
    const section = span(path[i - 1], path[i], normals[i - 1], normals[i])
    visit(section, i - 1, distance)
    distance += section.length
  }
}

// One static batch per crossing. A profile is a convex quadrilateral
// swept across the bridge. Winding is also used by the shadow pass.
export function works() {
  const vertices = [],
    paint = [],
    emission = [],
    index = []
  const tint = new T.Color()
  function face(color, a, b, c, d, light = 0) {
    const j = vertices.length / 3
    vertices.push(...a, ...b, ...c, ...d)
    tint.setHex(color)
    for (let k = 0; k < 4; k++) paint.push(tint.r, tint.g, tint.b)
    emission.push(light, light, light, light)
    index.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  function profile({ at }, color, near, far, points, light = 0) {
    const l = points.map(([s, h]) => at(s, h, near)),
      r = points.map(([s, h]) => at(s, h, far))
    face(color, l[3], l[2], l[1], l[0], light)
    face(color, ...r, light)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(color, l[i], l[j], r[j], r[i], light)
    }
  }
  function box(section, color, x0, x1, bottom, top, near, far, light) {
    profile(
      section,
      color,
      near,
      far,
      [
        [x0, bottom],
        [x1, bottom],
        [x1, top],
        [x0, top],
      ],
      light,
    )
  }
  function beam(section, color, x0, y0, x1, y1, offset, width, thickness = width) {
    const scale = width / (2 * Math.hypot(y1 - y0, x1 - x0))
    const x = (y1 - y0) * scale,
      y = (x0 - x1) * scale
    profile(section, color, offset - thickness / 2, offset + thickness / 2, [
      [x0 + x, y0 + y],
      [x1 + x, y1 + y],
      [x1 - x, y1 - y],
      [x0 - x, y0 - y],
    ])
  }
  function build() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('paint', new T.Float32BufferAttribute(paint, 3))
    geo.setAttribute('emission', new T.Float32BufferAttribute(emission, 1))
    geo.setIndex(index)
    geo.computeVertexNormals()
    return geo
  }
  return { box, beam, face, profile, build }
}

export function publicWorks(scene, shadows) {
  const night = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { ...shadows.uniforms, night, toSun: { value: toSun } },
    vertexShader: `
      attribute vec3 paint;
      attribute float emission;
      varying vec3 p, n;
      varying vec4 albedo;
      void main() {
        p=position;
        n=normal;
        albedo=vec4(paint,emission);
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float night;
      uniform vec3 toSun;
      varying vec3 p, n;
      varying vec4 albedo;
      ${mapShader}
      ${cityDepth}
      void main() {
        float sun=max(0.,dot(n,toSun))*cityLight(p+toSun*.3);
        float occlusion=.86+.14*smoothstep(-14.,2.,p.y);
        vec3 ambient=vec3(.37,.396,.43)*(.91+.5*n.y)*occlusion;
        vec3 color=albedo.rgb*(ambient+sun*vec3(1.8,1.51,1.18));
        vec3 moon=albedo.rgb*vec3(.054,.073,.138)*(.83+.27*n.y);
        vec3 bulbs=albedo.a*vec3(1.,.61,.27);
        color=mix(color,moon+bulbs,night);
        gl_FragColor=vec4(aerialPerspective(color,p-cameraPosition),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  function add(name, draw) {
    const g = works()
    draw(g)
    const geometry = g.build()
    shadows.cast(geometry)
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    scene.add(mesh)
  }
  return {
    add,
    setNight(on) {
      night.value = on ? 1 : 0
    },
  }
}
