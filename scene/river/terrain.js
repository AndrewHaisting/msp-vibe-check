import { bins, cell, xyz } from './ground.js'
import * as T from 'three'
import data from './terrain.json' with { type: 'json' }
import { level } from './course.js'
import { waveMap } from '../current.js'
import { shore } from '../bank.js'

// Signed base-32 varints. The high bit of each six-bit symbol means continue.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
function unpack(text, delta = true) {
  const values = []
  let word = 0,
    shift = 0,
    last = 0
  for (let i = 0; i < text.length; i++) {
    const digit = alphabet.indexOf(text[i])
    word |= (digit & 31) << shift
    shift += 5
    if (digit < 32) {
      last = (delta ? last : 0) + ((word >>> 1) ^ -(word & 1))
      values.push(last)
      word = shift = 0
    }
  }
  return values
}

export function terrain(scene) {
  const [xs, zs, ys, dist, trees] = data.vertices.map((t) => unpack(t))
  const [a, b, c] = data.faces.map((t, i) => unpack(t, i === 0))
  const geo = new T.BufferGeometry(),
    colors = [],
    index = []
  const color = new T.Color()
  xyz.length = 0
  bins.clear()
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i] / 4,
      z = zs[i] / 4,
      d = dist[i]
    const water = level(x, z)
    let y = d === 0 ? water - 0.38 : Math.max(water + 0.28, ys[i] / 5)
    // Keep the downstream ends of coarse bank triangles from cutting
    // beneath the steeper curves of the water sheet at the crests.
    if (d && ((x > 220 && x < 1550) || (x > 9060 && x < 9500))) {
      const reach = Math.min(35, 3 + d * 1.5)
      y = Math.max(y, level(x - reach, z - reach) + 0.32, level(x - reach, z + reach) + 0.32)
    }
    // Leave the hand-fitted Nicollet shore and riverwalk in front.
    if (x >= -348 && x <= 236 && z > shore(x) - 52 && z < 80) y = Math.min(y, 1.25, (shore(x) - z - 1) * 0.28)
    if (x > -405 && x < 430 && z > 82 && z < 230) y = Math.min(y, 3)
    xyz.push(x, y, z)
    color.set(d < 3 ? 0x514237 : d < 9 ? 0x8d8062 : trees[i] > 4 ? 0x41482a : 0x67703b)
    color.multiplyScalar(0.82 + 0.26 * Math.sin(i * 224.732))
    colors.push(color.r, color.g, color.b)
  }
  for (let i = 0; i < a.length; i++) {
    const p = a[i],
      q = p + c[i],
      r = p + b[i]
    index.push(p, q, r)
    const x0 = Math.floor(Math.min(xs[p], xs[q], xs[r]) / 192),
      x1 = Math.floor(Math.max(xs[p], xs[q], xs[r]) / 192)
    const z0 = Math.floor(Math.min(zs[p], zs[q], zs[r]) / 192),
      z1 = Math.floor(Math.max(zs[p], zs[q], zs[r]) / 192)
    for (let j = x0; j <= x1; j++)
      for (let k = z0; k <= z1; k++) {
        const key = cell(j, k)
        if (!bins.has(key)) bins.set(key, [])
        bins.get(key).push(3 * p, 3 * q, 3 * r)
      }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({ vertexColors: true })
  mat.onBeforeCompile = (s) => {
    s.uniforms.grit = { value: waveMap }
    s.vertexShader =
      'varying vec3 site;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsite=position;')
    s.fragmentShader =
      'uniform sampler2D grit; varying vec3 site;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 st=site.xz+site.y*vec2(.49,.75);
      vec3 n=texture2D(grit,st/55.).rgb;
      float fine=texture2D(grit,st/7.).a;
      float face=1.-abs(normalize(cross(dFdx(site),dFdy(site))).y);
      float ledge=smoothstep(.10,.33,face);
      float beds=sin(site.y*6.7+n.b*.9)*.15+sin(site.y*2.1+n.r)*.16;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.265,.19,.121)*(.78+beds),ledge);
      diffuseColor.rgb*=clamp(.23+n.z*.63+fine*.92,.4,1.6);
    `,
      )
  }
  const land = new T.Mesh(geo, mat)
  scene.add(land)
  return { xyz, trees, dist }
}
