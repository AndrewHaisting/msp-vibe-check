import * as T from 'three'
import { batch, seedRandom, surface, mesh, V } from '../model.js'
import { nearDetail } from '../detail.js'
import { wind } from '../leaves.js'
import { edgeZ, landY } from './profile.js'

const { sin, cos, PI, exp } = Math
const { lerp } = T.MathUtils

// Join the rings along a stem before computing normals. Continue the
// grain through each bend, and smooth the texture seam too.
function wood() {
  const vertices = [], uv = [], colors = [], faces = [], seams = []
  function tube(spine, n, tint, phase, trunk) {
    let u = V(cos(phase), 0, sin(phase))
    let distance = phase
    for (let k = 0; k < spine.length; k++) {
      const { p, r, flare = 0, shade = 1 } = spine[k]
      const previous = spine[k - 1]?.p
      const next = spine[k + 1]?.p
      const axis = (next || p).clone().sub(previous || p).normalize()
      const v = u.clone().cross(axis).normalize()
      u = axis.clone().cross(v)
      if (previous) distance += p.distanceTo(previous)
      const first = vertices.length / 3
      seams.push([first, first + n])
      for (let i = 0; i <= n; i++) {
        const angle = 2 * PI * i / n
        const swell = .5 + .5 * cos(5 * angle + phase + distance * .55)
        const furrow = .046 * sin(3 * angle - .71 * distance) +
          .031 * sin(8 * angle + phase + distance * 1.8)
        const radius = r * (1 + furrow + flare * (.32 + .68 * swell))
        const a = p.clone().addScaledVector(u, radius * cos(angle)).addScaledVector(v, radius * sin(angle))
        vertices.push(a.x, a.y, a.z)
        uv.push(i / n + phase, distance * (trunk ? .81 : 1.49))
        const pigment = shade * (1 + 2.2 * furrow - .22 * flare * (1 - swell))
        colors.push(pigment * tint.r, pigment * tint.g, pigment * tint.b)
        if (!i || !k) continue
        const b = first + i, c = b - n - 1
        faces.push(c - 1, b - 1, b, c - 1, b, c)
      }
    }
  }
  function geometry() {
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    shape.setIndex(faces)
    shape.computeVertexNormals()
    const normals = shape.attributes.normal
    for (const [i, j] of seams) {
      const a = V().fromBufferAttribute(normals, i)
      const b = V().fromBufferAttribute(normals, j)
      a.add(b).normalize()
      normals.setXYZ(i, a.x, a.y, a.z)
      normals.setXYZ(j, a.x, a.y, a.z)
    }
    return shape
  }
  return { tube, geometry }
}

function coating(map, time) {
  const bark = surface(0x918b82, {
    map, vertexColors: true, bumpMap: map, bumpScale: 0.014, roughness: .94,
  })
  bark.userData.dappled = true
  bark.onBeforeCompile = shader => {
    shader.uniforms.time = time
    shader.vertexShader = wind + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed+=bend(position,0.)*smoothstep(3.,6.,position.y);
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 grain=vMapUv;
      vec3 fine=texture2D(map,grain*vec2(3.,1.45)).rgb;
      float groove=texture2D(map,grain*vec2(1.91,.43)).r;
      float line=sin(161.*grain.x+2.*sin(5.*grain.y+13.*grain.x)+9.*fine.g);
      float valley=smoothstep(.25,1.,line)*(1.-smoothstep(.027,.12,groove));
      float crust=smoothstep(.14,.23,fine.r+groove*.5);
      diffuseColor.rgb*=mix(.69,1.39,smoothstep(.03,.18,fine.r))*(1.-.58*valley);
      diffuseColor.rgb+=vec3(.069,.087,.063)*crust;
    `)
  }
  return bark
}

// The survey supplies the larger forks. Follow the thickest continuous
// stem up to the lower crown. Leave the finer branches to the instancer.
function leader(limbs) {
  const path = new Set()
  const base = limbs[0].a
  let step = limbs[0]
  while (step && step.p.y > step.a.y && step.p.y - base.y < 6.8) {
    path.add(step)
    let next
    for (const child of limbs) {
      if (child.a === step.p && (!next || child.radius > next.radius)) next = child
    }
    if (!next || next.radius < step.radius * .65 || next.radius < .024) break
    step = next
  }
  return path
}

export function trunks(parent, map, time) {
  const bark = coating(map, time)
  const sections = new Map()
  const pockets = batch(parent)
  const stone = surface(0x928879, { map, roughness: .97 })
  stone.userData.dappled = true
  const rock = nearDetail(new T.DodecahedronGeometry(1, 0), 57)
  function add(limbs, tint, index) {
    const path = leader(limbs)
    const stem = [...path]
    const { a, p, radius: r } = stem[0]
    const id = Math.floor(a.x / 55)
    if (!sections.has(id)) sections.set(id, [wood(), wood()])
    const [fine, coarse] = sections.get(id)
    const rand = seedRandom(612 + index * 37)
    const phase = rand() * PI * 2
    const bank = a.z < edgeZ(a.x)
    const ground = bank ? 0 : landY(a.x, a.z)
    const y = ground - a.y
    const axis = p.clone().sub(a)
    const at = h => a.clone().addScaledVector(axis, (y + h) / axis.y)
    const collar = (h, flare, shade) => ({ p: at(h), r, flare, shade })
    const foot = collar(bank ? -.26 : -.13, 1.35, .22)
    const rings = stem.map(({ p, radius }, i) => ({
      p, r: (radius + (stem[i + 1]?.radius ?? radius * .76)) * .5,
    }))
    const neck = Math.min(.27, r * 1.7)
    const flare = [foot, collar(.013, .92, .39), collar(neck * .40, .51, .66), collar(neck, .19, .91)]
    fine.tube([...flare, ...rings], r > .092 ? 24 : 14, tint, phase, true)
    coarse.tube([foot, flare.at(-1), ...rings.filter((_, i) => i % 2 || i === rings.length - 1)],
      7, tint, phase, true)

    const count = bank ? 7 : 5
    for (let i = 0; i < count; i++) {
      const angle = bank ? .24 + i * .41 : phase + i * 1.257 + rand() * .35
      const reach = bank ? .56 + .41 * rand() : r * (2.35 + 1.75 * rand())
      const base = at(.042)
      const spine = []
      const knee = (rand() - .5) * .48
      for (const t of [0, .18, .4, .69, 1]) {
        const s = angle + t * knee
        const v = base.clone().addScaledVector(V(cos(s), 0, sin(s)), reach * t)
        const grade = bank ? (t > .5 ? .077 : .19) : landY(v.x, v.z)
        v.y = lerp(ground, grade, t) + r * (1.69 * exp(-t * 8) - t * .36)
        if (bank) {
          v.z = Math.max(v.z, lerp(base.z, edgeZ(v.x) - .12, t * t))
          v.y += t * t * (.19 + .21 * sin(angle))
        }
        spine.push({ p: v, r: r * (.58 - .47 * t), shade: .47 + .27 * (1 - t) })
      }
      fine.tube(spine, 8, tint, angle, false)
    }

    // Stranded fragments at the waterline only where there is a shrub.
    if (bank) {
      for (let j = 0; j < 27; j++) {
        const x = a.x + (rand() - .5) * 3.8
        const z = edgeZ(x) - .31 - rand() * .38
        const size = .062 + .27 * rand() * exp(-.68 * Math.abs(x - a.x))
        const rotation = new T.Quaternion().setFromEuler(new T.Euler(.55 * rand(), rand(), .37 * rand()))
        const tone = new T.Color(.44, .63, .61).multiplyScalar(4 + rand() * 6)
        pockets.place(rock, stone, V(x, -.032, z), V(1.64 * size, .68 * size, 1.08 * size), rotation, tone)
      }
    }
    return path
  }
  function finish() {
    for (const [fine, coarse] of sections.values()) {
      const shape = nearDetail(fine.geometry(), 37, coarse.geometry())
      mesh(parent, shape, bark)
    }
    pockets.finish(() => false)
  }
  return { add, finish }
}
