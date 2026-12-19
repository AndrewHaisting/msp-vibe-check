import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { nearDetail } from '../detail.js'
import { lamps } from '../lamps.js'
import { V, surface } from '../model.js'
import { first, corners, edgeZ, walkY, bankZ, slopeAt, quayEnd as end } from './profile.js'
import { contacts } from './contact.js'
import { lights } from './lighting.js'

const panel = 1.61

// Build one decorative panel in the XY plane. Each section shares these
// buffers. At walking distance the open circles and plate fixings are
// actual ironwork, so the view through to the river changes with each step.
function railingSection(level) {
  const parts = []
  const post = -panel / 2
  const fine = level === 0
  function add(part, x, y, z, color) {
    const count = part.attributes.position.count
    const paint = new Float32Array(count * 3)
    const c = new T.Color(color)
    for (let i = 0; i < count; i++) c.toArray(paint, 3 * i)
    part.setAttribute('color', new T.BufferAttribute(paint, 3))
    parts.push(part.translate(x, y, z))
  }
  function bar(x, y, w, h, depth, color = 0x494441) {
    add(new T.BoxGeometry(w, h, depth), x, y, 0, color)
  }
  bar(post, 0.51, 0.057, 1.036, 0.063)
  if (level < 2) {
    bar(post, 0.012, 0.161, 0.027, 0.161, 0x302c2a)
    bar(post, 0.044, 0.075, 0.041, 0.075)
    bar(post, 0.993, 0.085, 0.034, 0.071)
    if (fine) {
      for (const dx of [-0.055, 0.055]) {
        for (const z of [-0.055, 0.055]) {
          add(new T.CylinderGeometry(0.012, 0.012, 0.017, 6), post + dx, 0.032, z, 0x82796e)
        }
      }
    }
    add(new T.CylinderGeometry(0.034, 0.034, panel + 0.004, fine ? 14 : 7)
      .rotateZ(Math.PI / 2), 0, 1.036, 0, 0x525153)
  } else {
    bar(0, 1.036, panel, 0.063, 0.066, 0x525153)
  }
  for (const y of [0.118, 0.747, 0.886]) bar(0, y, panel - 0.049, 0.021, 0.029)
  const pitch = (panel - 0.056) / 12
  for (let i = 0; i < 12; i++) {
    const x = post + 0.028 + i * pitch
    if (i) bar(x, 0.43, 0.016, 0.633, 0.016, 0x544d46)
    if (level < 2) {
      add(new T.TorusGeometry(0.0598, 0.0067, fine ? 5 : 3, fine ? 16 : 9),
        x + pitch / 2, 0.817, 0, 0x665d52)
    }
  }
  return mergeGeometries(parts)
}

// The satin finish catches a long sky reflection along the rounded grip.
// Reuse the bridge's weathered steel for the small variations in the paint.
function iron(lit, map, options) {
  const material = surface(0xffffff, { metalness: 0.41, roughness: 0.37, ...options })
  material.onBeforeCompile = shader => {
    shader.uniforms.oxide = { value: map }
    shader.fragmentShader = 'uniform sampler2D oxide;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 here=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec2 uvMetal=(here.xy+vec2(.31,-.81)*here.z)*.75;
        float rust=texture2D(oxide,uvMetal).g;
        diffuseColor.rgb*=clamp(.78+1.78*rust,.74,1.36);
      `).replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        vec3 ray=reflect(-normalize(vViewPosition),normal);
        float skyward=(vec4(ray,0.)*viewMatrix).y;
        float sky=1.-.77*(1.-smoothstep(17.,31.,abs(here.x-61.)));
        float strip=exp(-16.*abs(skyward-.24))+.31*smoothstep(.13,.7,skyward);
        totalEmissiveRadiance+=mix(vec3(.034,.053,.072),vec3(.004,.006,.012),afterDark)*
          strip*(.7+rust)*sky;
      `)
  }
  return lit(material)
}

function fence(parent, lit, map, shade, guards) {
  const material = iron(lit, map, { vertexColors: true })
  const geometry = nearDetail(railingSection(0), 14, nearDetail(railingSection(1), 47,
    nearDetail(railingSection(2), 249, null)))
  const breaks = [...new Set([first, ...lights.map(p => p.x).filter(x => x < end), ...corners, end])].sort((a, b) => a - b)
  let matrices = []
  function run(a, b, ground = true) {
    const count = Math.max(1, Math.round(a.distanceTo(b) / panel))
    let p = a.clone()
    for (let j = 1; j <= count; j++) {
      const q = a.clone().lerp(b, j / count)
      if (ground) q.set(q.x, walkY(q.x), edgeZ(q.x) + 0.028)
      const d = q.clone().sub(p)
      if (ground) shade.at(p.x, p.y, p.z, 0.65, 0.65, Math.atan2(-d.z, d.x), slopeAt(walkY, p.x))
      const turn = new T.Euler(0, Math.atan2(-d.z, d.x), Math.atan2(d.y, Math.hypot(d.x, d.z)), 'YXZ')
      matrices.push(new T.Matrix4().compose(p.lerp(q, 0.5), new T.Quaternion().setFromEuler(turn),
        V(d.length() / panel, 1, 1)))
      p = q
    }
  }
  for (const [a, b] of guards) run(a, b, false)
  // The last section around the excavation and the first on the
  // river are over 120 m apart. Give them independent bounds.
  const hollow = matrices
  matrices = []
  const at = x => V(x, walkY(x), edgeZ(x) + 0.028)
  for (let i = 1; i < breaks.length; i++) {
    if (breaks[i] - breaks[i - 1] > .05) run(at(breaks[i - 1]), at(breaks[i]))
  }
  // Short runs allow the frustum test to cull most of the bank when
  // looking across the water, and keep level changes away from the eye.
  for (const group of [hollow, matrices]) {
    for (let i = 0; i < group.length; i += 11) {
      const n = Math.min(11, group.length - i)
      const span = new T.InstancedMesh(geometry, material, n)
      for (let j = 0; j < n; j++) span.setMatrixAt(j, group[i + j])
      span.receiveShadow = true
      parent.add(span)
    }
  }
}

export function railing(parent, lit, map, guards) {
  const shade = contacts(parent)
  fence(parent, lit, map, shade, guards)
  const { details, flare, lens, finish } = lamps(parent)
  const metal = iron(lit, map, { color: 0x423f3e })
  const glass = surface(0xbfdde5, {
    transparent: true, opacity: 0.19, depthWrite: false, roughness: 0.15, metalness: 0.13,
  })
  const globe = new T.CylinderGeometry(0.076, 0.069, 0.24, 16)
  details.box(metal, end, walkY(end) + 0.53, edgeZ(end) + 0.028, 0.077, 1.076, 0.077)
  for (const { x, y, z, height } of lights) {
    const yaw = -Math.atan(slopeAt(bankZ, x))
    const box = (mat, dy, w, h, d, color) => details.box(mat, x, y + dy, z, w, h, d, color, yaw)
    const center = height - 0.36
    box(metal, 0.038, 0.251, 0.085, 0.251, 0x91867b)
    box(metal, 0.14, 0.213, 0.188, 0.213)
    shade.at(x, y, z, 0.91, 0.91, yaw, slopeAt(walkY, x))
    box(metal, (center - 0.26) / 2, 0.154, center - 0.26, 0.154)
    box(metal, center - 0.145, 0.095, 0.069, 0.095)
    box(metal, center - 0.49, 0.77, 0.031, 0.037)
    box(metal, center - 0.258, 0.546, 0.073, 0.546)
    box(metal, center - 0.193, 0.401, 0.065, 0.401)
    box(metal, center + 0.3, 0.572, 0.121, 0.572)
    box(metal, center + 0.228, 0.543, 0.028, 0.543, 0xa6a4a2)
    box(glass, center, 0.519, 0.503, 0.519)
    for (const a of [-0.255, 0.255]) {
      for (const b of [-0.255, 0.255]) {
        details.box(metal, x + a * Math.cos(yaw) + b * Math.sin(yaw), y + center,
          z + b * Math.cos(yaw) - a * Math.sin(yaw), 0.012, 0.49, 0.012, 0xfff9f2, yaw)
      }
    }
    details.place(globe, lens, V(x, y + center, z), V(1, 1, 1), undefined, 0xffd59d)
    flare(x, y + center, z, 3.8, 0xffb96f, 1.52)
  }
  shade.finish()
  return finish()
}
