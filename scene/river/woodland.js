import { environment } from '../environment/calendar.js'
import crowns from '../trails/crowns.json' with { type: 'json' }
import { onStrip } from '../geography/lines.js'
import { hazeGLSL } from '../environment/haze.js'
import { inPark } from '../geography/parkway-grade.js'
import { avenueVerge } from '../geography/hennepin-approaches.js'
import * as T from 'three'
import { V, seedRandom } from '../model.js'
import { FloatRows } from '../records.js'
import { toSun } from '../environment/sky.js'
import { gust } from '../environment/wind.js'
import { railOffset, roadside } from '../geography/rail-bed.js'
import { compact } from '../quality.js'
import { unpack } from '../geography/encoding.js'
import { ground } from '../geography/ground.js'
import { surfaceLevel } from './course.js'
import { shadowField } from '../environment/woodland-shade.js'
import trees from './wood.json' with { type: 'json' }

const { sin, cos, floor, sqrt } = Math
function sapling(seed, low) {
  const rng = seedRandom(476 + seed * 117)
  const pick = (a, b) => a + (b - a) * rng()
  const offset = (angle, d, h) => V(cos(angle) * d, h, sin(angle) * d)
  const verts = [],
    bases = [],
    tex = [],
    indices = [],
    ranges = []
  const ring = (p, a, b, d, u, v, base, reach, tile, tone) => {
    verts.push(...p.clone().addScaledVector(a, d).addScaledVector(b, v).toArray())
    bases.push(...base.toArray(), reach)
    tex.push(u, v, tile, tone)
  }
  function stem(a, b, w, k, reach) {
    const d = b.clone().sub(a)
    const i = verts.length / 3
    const right = d
      .clone()
      .cross(V(1, 0, 0))
      .normalize()
    const across = d.clone().cross(right).normalize()
    const sides = reach === 0 ? 5 : 3
    for (let j = 0; j <= sides; j++) {
      const angle = (j * Math.PI * 2) / sides
      const n = right.clone().multiplyScalar(cos(angle)).addScaledVector(across, sin(angle))
      const shade = 0.79 + 0.31 * cos(angle)
      const u = j / sides
      verts.push(
        ...a.clone().addScaledVector(n, w).toArray(),
        ...b
          .clone()
          .addScaledVector(n, w * k)
          .toArray(),
      )
      bases.push(...a.toArray(), reach, ...a.toArray(), reach)
      tex.push(u, 0, -1, shade * 0.63, u, d.length(), -1, shade)
      if (j === sides) continue
      const p = i + 2 * j
      indices.push(p, p + 1, p + 2, p + 1, p + 3, p + 2)
    }
  }
  function spray(base, angle, tilt, length, wide, reach, roll = pick(-0.78, 0.78)) {
    const axis = offset(angle, cos(tilt), sin(tilt))
    const a = offset(angle + Math.PI / 2, 1, 0)
      .applyAxisAngle(axis, roll)
      .multiplyScalar(wide)
    const b = axis.clone().multiplyScalar(length)
    const tile = floor(pick(4, 16))
    const tint = pick(0.68, 1.26)
    if (environment.bare) return
    const i = verts.length / 3
    for (let y = 0; y <= 1; y++)
      for (let x = 0; x <= 1; x++) ring(base, a, b, x - 0.5 - 0.05 * y, x, y, base, reach, tile, tint)
    indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
  }
  const trunk = [V(0, -0.075, 0), offset(1.2, 0.025, 0.24), offset(1.3, 0.029, 0.49), offset(2, 0.05, 0.74)]
  if (!low) stem(trunk[0], trunk[1], 0.017, 0.72, 0)
  if (!low) stem(trunk[1], trunk[2], 0.0124, 0.71, 0)
  for (let i = 0; i < 7; i++) {
    const a = 2.4 * i
    const p = offset(a, pick(0.011, 0.062), low ? pick(-0.09, 0.11) : pick(0.204, 0.34))
    spray(
      p,
      a,
      i > 4 ? 1.49 : pick(0.48, 1.14),
      i > 4 ? (low ? 0.89 : 0.71) : low ? pick(0.58, 0.85) : pick(0.43, 0.575),
      pick(0.47, 0.65),
      0,
    )
  }
  ranges.push(indices.length)
  if (!low) stem(trunk[2], trunk[3], 0.0095, 0.57, 375)
  const forks = []
  for (let i = 0; i < (low ? 7 : 11); i++) {
    const f = i / (low ? 7 : 11)
    const t = pick(0.09, 0.16) + 1.82 * f
    const start = trunk[1 + floor(t)].clone().lerp(trunk[2 + floor(t)], t % 1)
    const a = 2.4 * i + pick(-0.33, 0.33)
    const radius = pick(0.164, 0.28) * sqrt(1 - f * f)
    const end = start.clone().add(offset(a, radius, (1 - f) * 0.118 + pick(0.018, 0.106)))
    const w = pick(0.0045, 0.008) * (1 - f * 0.42)
    if (!low) stem(start, end, w, 0.36, 375)
    for (let j = 0; j < 2; j++) {
      const p = start.clone().lerp(end, 0.42 + 0.34 * j)
      const m = a + (j ? 1 : -1) * pick(0.08, 0.86)
      spray(p, m, pick(-0.34, 0.64) + f * 0.91, pick(0.179, 0.282), pick(0.193, 0.34), 375)
    }
    forks.push({ start, end, w, a, f })
  }
  ranges.push(indices.length)
  if (!low) {
    for (let i = 0; i < 6; i++) {
      const a = 2.4 * i
      stem(trunk[0].clone().lerp(trunk[1], 0.45), offset(a, 0.052, -0.027), 0.011, 0.35, 152)
    }
    for (let i = 0; i < 3; i++) {
      const a = 1.1 + i * 2.4
      const from = trunk[1].clone().lerp(trunk[2], 0.07 + i * 0.136)
      const elbow = from.clone().add(offset(a, 0.075, 0.019))
      const bud = elbow.clone().add(offset(a + 0.31, 0.11, 0.081))
      stem(from, elbow, 0.0058, 0.7, 152)
      stem(elbow, bud, 0.0043, 0.56, 152)
      for (let j = 0; j < 5; j++)
        spray(bud, a + j * 2.4, pick(-0.83, 0.68), pick(0.083, 0.151), pick(0.084, 0.124), 152)
    }
  } else {
    for (const { end, w } of forks) stem(trunk[0], end, w * 1.35, 0.48, 152)
  }
  const leaves = []
  for (const { start, end, w, a, f } of forks) {
    for (let j = 0; j < 4; j++) {
      const p = start.clone().lerp(end, j === 0 ? 1 : pick(0.37, 0.94))
      const m = a + (j % 2 ? 1 : -1) * pick(0.14, 1.51)
      const tip = p.clone().add(offset(m, pick(0.042, 0.103), pick(-0.052, 0.069) + 0.043 * f))
      if (!low) stem(p, tip, w * 0.41, 0.4, 152)
      for (let k = 0; k < 3; k++) {
        const q = m + 2.4 * k + pick(-0.46, 0.46)
        const angle = pick(-0.85, 0.66) + 0.63 * f
        spray(tip, q, angle, pick(0.092, 0.16), pick(0.081, 0.171), 152)
        leaves.push([tip, q, angle])
      }
    }
  }
  ranges.push(indices.length)
  for (const [p, m, a] of leaves) {
    const top = p.clone().add(offset(m, 0.085 * cos(a), 0.085 * sin(a)))
    for (let i = 0; i < 3; i++)
      spray(top, m + i * 2.4, a + pick(-0.78, 0.85), pick(0.045, 0.09), pick(0.053, 0.092), 51)
  }
  ranges.push(indices.length)
  return {
    ranges,
    position: new T.Float32BufferAttribute(verts, 3),
    anchor: new T.Float32BufferAttribute(bases, 4),
    detail: new T.Float32BufferAttribute(tex, 4),
    index: new T.Uint16BufferAttribute(indices, 1),
  }
}

const vertex =
  gust +
  `
  uniform vec3 sun;
  uniform float time, night, focus;
  attribute vec4 root, size, foliage;
  attribute vec4 anchor, detail;
  varying vec4 leaf;
  varying vec3 ray;
  varying vec3 tint;
  varying float depth;
  void main(){
    vec3 eye=cameraPosition-root.xyz;
    float scale=length(eye)/focus;
    float start=anchor.w;
    float growth=start==0.?1.:1.-smoothstep(start*.55,start,scale);
    vec3 local=mix(anchor.xyz,position,growth);
    bool woody=detail.z<0.;
    if(!woody && start==0.) {
      local=mix(anchor.xyz,local,.49+.51*smoothstep(22.,289.,scale));
    }
    vec2 coord=local.xz*size.x+vec2(local.y*local.y*size.y,0.);
    vec2 world=mat2(size.z,size.w,-size.w,size.z)*coord;
    float h=root.w;
    vec3 p=root.xyz+vec3(world.x,local.y,world.y)*h;
    float y=clamp(local.y,0.,1.);
    if(scale<241.){
      float wave=windAt(p.xz,time);
      float flutter=sin(time*3.9+p.x*2.1+p.z*.77);
      float lean=wave*y*y*(.15+.089*sin(time*1.36-p.x*.32+p.z*.21));
      if(!woody) lean+=wave*detail.y*.079*(.74+.5*flutter);
      p+=vec3(.97,-.28-.23*flutter,-.35)*lean*min(1.,h*.113)*(1.-smoothstep(145.,241.,scale));
    }
    float side=dot(world,sun.xz);
    float openSky=clamp(.06+y*.94+.32*length(world),0.,1.);
    float direct=smoothstep(.21,.96,.65*y+side*1.54+foliage.w*.29);
    float back=max(dot(-eye*inversesqrt(max(.01,dot(eye,eye))),sun),0.);
    float tip=woody?.92:.74+.46*detail.y;
    vec3 evening=vec3(.256,.36,.479)*(.08+.92*openSky);
    evening+=vec3(1.98,1.63,.964)*direct*(.24+.76*foliage.w)*(1.+back*back*back*back*.94);
    vec3 moon=vec3(.041,.066,.146)*(.24+openSky*.76);
    if(woody) evening+=vec3(.402,.413,.38)*(.71+.62*foliage.w);
    vec3 pigment=woody?vec3(1.09,1.12,1.16):foliage.rgb;
    tint=mix(evening,moon,night)*pigment*detail.w*tip;
    float tile=detail.z;
    leaf=vec4(woody?detail.xy*vec2(1.,h*.55):(.96*detail.xy+.02+vec2(mod(tile,4.),floor(tile*.25)))*.25,tile,growth);
    ray=p-cameraPosition;
    vec4 at=viewMatrix*vec4(p,1.);
    depth=-at.z;
    gl_Position=projectionMatrix*at;
  }
`
const fragment = `
  uniform sampler2D atlas, bark;
  uniform float night;
  varying vec4 leaf;
  varying vec3 ray;
  varying vec3 tint;
  varying float depth;
  void main(){
    vec3 c=tint;
    float a=1.;
    if(leaf.z<0.){
      c*=texture2D(bark,leaf.xy).rgb;
    }else{
      vec4 s=texture2D(atlas,leaf.xy,-.42);
      float alpha=s.a*leaf.w;
      vec3 n=cross(dFdx(ray),dFdy(ray));
      float angle=abs(dot(n,ray))*inversesqrt(max(1e-14,dot(n,n)*dot(ray,ray)));
      alpha*=smoothstep(.026,.252,angle);
      if(alpha<.22) discard;
      a=smoothstep(.22,.61,alpha);
      c*=mix(vec3(s.g*s.g),s.rgb*s.rgb,.24)*1.95;
      c*=.75+.43*smoothstep(.54,.88,s.g);
    }
    vec3 air=mix(vec3(.385,.436,.50),vec3(.053,.066,.13),night);
    float fog=depth*${hazeGLSL};
    gl_FragColor=vec4(mix(air,c,exp(-fog*fog)),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const fall = [0xb98034, 0x92502a, 0x9b7132, 0xb0903f, 0x8b5426, 0xab6428, 0xae7431, 0x9f4e27].map(hex => new T.Color(hex))
const greens = [0x6a7d39, 0x546932, 0x526131, 0x697f42, 0x5c7046, 0x506746, 0x758142, 0x536f42]
const stride = 12
function batches(scene, mat, shape, capacities) {
  return capacities.map((capacity, i) => {
    const geo = new T.InstancedBufferGeometry()
    for (const attr of ['position', 'anchor', 'detail']) geo.setAttribute(attr, shape[attr])
    geo.setIndex(shape.index)
    const data = new T.InstancedInterleavedBuffer(new Float32Array(capacity * stride), stride)
    data.setUsage(T.DynamicDrawUsage)
    for (const [j, attr] of ['root', 'size', 'foliage'].entries())
      geo.setAttribute(attr, new T.InterleavedBufferAttribute(data, 4, j * 4))
    const mesh = new T.Mesh(geo, mat)
    mesh.name = 'Floodplain and bluff forest'
    mesh.frustumCulled = false
    geo.setDrawRange(0, shape.ranges[i])
    if (i) geo.userData.mirrorRange = shape.ranges[i === 1 ? 0 : 1]
    scene.add(mesh)
    return { mesh, data, capacity, count: 0 }
  })
}

export function woodland(scene, atlas, bark, time, night, plan) {
  const focus = { value: 1 }
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    alphaToCoverage: true,
    uniforms: { focus, time, night, atlas: { value: atlas }, bark: { value: bark }, sun: { value: toSun } },
    vertexShader: vertex,
    fragmentShader: fragment,
  })
  const shadow = shadowField(toSun)
  scene.userData.woodlandShade = shadow.map
  const cells = new Map(),
    rng = seedRandom(46420),
    tint = new T.Color()
  function plant(x, y, z, h, w, exposure, low, planted = false) {
    if (inPark(x, z, 6) && !(planted && x > 500 && z < 128)) return
    const original = z
    const u = railOffset(x, z)
    if (Math.abs(u) < 9) {
      x += (u < 0 ? -1 : 1) * (9 - Math.abs(u)) * 0.98
      z += (u < 0 ? -1 : 1) * (9 - Math.abs(u)) * 0.204
    }
    z = roadside(x, z)
    const clear = avenueVerge(x, z)
    if (z !== original || x !== clear) y = ground(clear, z)
    x = clear
    const terrace = (x+1002)**2+(z-156.5)**2 < 57
    const gangway = x > -935 && x < -924 && z > 105 && z < 132
    if (terrace || gangway || (!planted && onStrip(x, z))) {
      for (let i = 0; i < (low ? 4 : 5); i++) rng()
      return
    }
    const key = floor(x / 133) * 64 + floor(z / 133)
    if (!cells.has(key))
      cells.set(key, {
        x: (floor(x / 133) + 0.5) * 133,
        z: (floor(z / 133) + 0.5) * 133,
        items: new FloatRows(stride, 64),
        types: [],
      })
    const cell = cells.get(key)
    const a = rng() * 6.28
    const shade = floor(rng() * greens.length)
    tint.set(greens[shade]).lerp(fall[shade], environment.autumn).multiplyScalar(0.62 + 0.61 * rng())
    const i = cell.items.next(), data = cell.items.block
    data[i] = x
    data[i + 1] = y
    data[i + 2] = z
    data[i + 3] = h
    data[i + 4] = w
    data[i + 5] = rng() * (low ? 0.58 : 0.36) - 0.15
    data[i + 6] = cos(a)
    data[i + 7] = sin(a)
    tint.toArray(data, i + 8)
    data[i + 11] = exposure
    cell.types.push(low ? 3 : floor(3 * rng()))
    shadow.tree(x, z, h, w, environment.bare ? .16 : 1)
  }
  const [xs, zs, heights, colors] = trees.map((t) => unpack(t))
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i] * 0.5,
      z = zs[i] * 0.5,
      h = heights[i]
    const y = ground(x, z)
    if (y < surfaceLevel(x, z) - 0.23) continue
    const shore = colors[i] > 7,
      light = (colors[i] & 7) / 7
    plant(x, y, z, h, (0.76 + 0.56 * rng()) * (h < 8 ? 1.27 : 1), light, false)
    const number = shore ? rng() * 3.9 : x > 1300 ? rng() * 1.56 : rng() * 1.11
    for (let n = 1; n < number; n++) {
      const a = rng() * 6.28,
        r = 1 + rng() * 4.5
      const u = x + r * cos(a),
        v = z + r * sin(a),
        g = ground(u, v)
      if (g < surfaceLevel(u, v) + 0.23 || Math.abs(g - y) > 4.9) continue
      plant(
        u,
        g,
        v,
        1.53 + rng() * Math.min(6, h * 0.51),
        1.36 + rng() * 1.18,
        light * 0.53 + rng() * 0.13,
        true,
      )
    }
  }
  const shore = seedRandom(7527)
  function thicket(ford, n, along, across, du, dt, height, low = true) {
    for (let i = 0; i < n; i++) {
      const angle = shore() * 6.28,
        r = sqrt(shore())
      const u = along + du * r * cos(angle),
        t = across + dt * r * sin(angle)
      const x = ford ? 9263 + 0.915 * u - 0.404 * t : 611.4 + 0.849 * u + 0.529 * t
      const z = ford ? -126 + 0.404 * u + 0.915 * t : -153.7 - 0.529 * u + 0.849 * t
      const y = ground(x, z)
      if (y < surfaceLevel(x, z) + 0.03) continue
      plant(
        x,
        y,
        z,
        height * (0.52 + 0.61 * shore()),
        (low ? 1.44 : 0.87) + 0.74 * shore(),
        0.46 + 0.52 * shore(),
        low,
      )
    }
  }
  for (const [u, t, h] of [
    [246, 8, 13],
    [268, 29, 11],
    [285, 23, 16],
    [308, 34, 17],
    [323, 29, 11],
    [351, 33, 7],
    [219, 48, 5],
    [98, 89, 9],
  ]) {
    thicket(true, 8, u, t, 9, 7, h, false)
    thicket(true, 27, u, t, 15, 11, h * 0.34)
  }
  thicket(true, 91, 57, -159, 126, 8, 15, false)
  thicket(true, 158, 70, -152, 127, 12, 5)
  thicket(true, 52, 168, -131, 103, 6, 5)
  thicket(false, 143, 87, -87, 68, 15, 5)
  thicket(false, 61, 109, -107, 45, 8, 4.1)
  thicket(false, 64, 132, -77, 21, 12, 8.7, false)
  for (const [x, z, h] of crowns) {
    const y = ground(x, z)
    if (y > surfaceLevel(x, z) + .16) plant(x, y, z, h, .87 + shore() * .28, .67 + shore() * .33, false)
  }
  for (const { data: [x, z, h, w] } of plan.gardens)
    plant(x, ground(x, z), z, h, w, .72, true)
  for (const { data: [x, z, y, h, w, shrub] } of plan.plantings)
    plant(x, y, z, h, w, .81, shrub, true)
  const groups = Array.from({ length: 4 }, (_, k) =>
    batches(scene, mat, sapling(k, k === 3), [15000, 6000, 2300, 950]),
  )
  const all = groups.flat()
  const stands = Array.from(cells.values())
  for (const c of stands) {
    c.items = c.items.pack()
    c.types = new Uint8Array(c.types)
  }
  scene.userData.woodland = (camera, lens) => {
    const eye = camera.position,
      far = Math.min(1700, camera.far)
    camera.updateMatrixWorld()
    const m = camera.matrixWorld.elements
    const width = 1 / camera.projectionMatrix.elements[0]
    const edge = width + 0.086 * (1 + width)
    const extra = sqrt(1 + edge * edge)
    const scale = (focus.value = Math.min(3, lens * (compact ? 0.286 : 0.424)))
    const r0 = (51 * scale) ** 2,
      r1 = (152 * scale) ** 2,
      r2 = (375 * scale) ** 2
    const reach = (far + 112) ** 2
    for (const b of all) b.count = 0
    for (const cell of stands) {
      if ((cell.x - eye.x) ** 2 + (cell.z - eye.z) ** 2 > reach) continue
      const p = cell.items
      for (let j = 0; j < p.length; j += stride) {
        const x = p[j] - eye.x,
          z = p[j + 2] - eye.z
        const d2 = x * x + z * z
        if (d2 > far * far) continue
        const h = p[j + 3],
          radius = h * (0.64 + 0.31 * p[j + 4])
        const y = p[j + 1] + 0.51 * h - eye.y
        const forward = -m[8] * x - m[10] * z + Math.abs(m[9]) * (Math.abs(y) + 2 * (eye.y + 34))
        if (forward < -radius || Math.abs(m[0] * x + m[2] * z) > edge * forward + radius * extra) continue
        const group = groups[cell.types[j / stride]]
        const d = d2 + (p[j + 1] - eye.y) ** 2
        let tier = d < r0 ? 3 : d < r1 ? 2 : d < r2 ? 1 : 0
        while (tier > 0 && group[tier].count >= group[tier].capacity) tier--
        const b = group[tier]
        if (b.count >= b.capacity) continue
        const out = b.data.array,
          at = b.count++ * stride
        for (let k = 0; k < stride; k++) out[at + k] = p[j + k]
      }
    }
    for (const b of all) {
      b.mesh.visible = b.count > 0
      if (!b.count) continue
      b.mesh.geometry.instanceCount = b.count
      b.data.clearUpdateRanges()
      b.data.addUpdateRange(0, b.count * stride)
      b.data.needsUpdate = true
    }
  }
  return shadow.tree
}
