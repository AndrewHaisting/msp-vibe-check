import * as T from 'three'
import { seedRandom, V } from './model.js'
import { signFinish } from './enamel.js'
import { toSun } from './sky.js'

// Project each globe along the sunlight onto the enamel. A texel
// in the bridge's shadow map can cover an entire fitting.
function socketShade(group, bulbs, ivory, faces, height) {
  const sun = toSun.clone().applyQuaternion(group.getWorldQuaternion(new T.Quaternion()).invert())
  const length = Math.hypot(sun.x, sun.y)
  const ux = -sun.x / length,
    uy = -sun.y / length
  const offset = (height * length) / sun.z
  const scale = 128,
    w = 16 * scale,
    h = 6 * scale
  const bits = new Uint8Array(w * h * 2)
  const span = Math.ceil((offset + 0.064) * scale)
  const stem = (0.019 * length) / sun.z
  const coverage = (r2, lo, hi) => 1 - T.MathUtils.smoothstep(r2, lo * lo, hi * hi)
  for (const [x, y] of bulbs) {
    const u = x * scale + w / 2 - 0.5,
      v = y * scale + h / 2 - 0.5

    for (let j = Math.max(0, Math.ceil(v - span)); j <= Math.min(h - 1, v + span); j++) {
      const dy = (j - v) / scale
      for (let i = Math.max(0, Math.ceil(u - span)); i <= Math.min(w - 1, u + span); i++) {
        const dx = (i - u) / scale
        const along = ux * dx + uy * dy
        const across = uy * dx - ux * dy
        // The shadow of a sphere is an ellipse stretched along the ground projection.
        const axial = (along - offset) * sun.z
        const globe = coverage(axial * axial + across * across, 0.018, 0.026)
        const gap = along - T.MathUtils.clamp(along, 0, stem)
        const seat = coverage(gap * gap + across * across, 0.019, 0.026)
        // Keep sunlight visibility and the contact ring in separate channels.
        const k = 2 * (j * w + i)
        bits[k] = Math.max(bits[k], 255 * Math.max(seat, 0.72 * globe))
        bits[k + 1] = Math.max(bits[k + 1], 255 * coverage(dx * dx + dy * dy, 0.021, 0.054))
      }
    }
  }
  const map = new T.DataTexture(bits, w, h, T.RGFormat)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  ivory.map = map
  const { position, uv } = faces.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, 0.5 + position.getX(i) / 16, 0.5 + position.getY(i) / 6)
  // The shadow must leave the light from adjacent bulbs alone.
  const covered = ivory.onBeforeCompile
  ivory.onBeforeCompile = (shader) => {
    covered(shader)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
     vec2 masks=texture2D(map,vMapUv).rg;
     diffuseColor.rgb*=1.-vec3(.37,.46,.51)*masks.g;`,
      )
      .replace(
        '#include <aomap_fragment>',
        `
     #include <aomap_fragment>
     float visibility=1.-masks.r;
     reflectedLight.directDiffuse*=visibility;
     reflectedLight.directSpecular*=visibility;`,
      )
  }
}

// The first ring sits just behind the letter face. The other
// rings form the seat, shoulder and a narrow rim around the neck.
function sockets() {
  const rings = [
    [0.031, -0.003, 0x2b2422],
    [0.03, 0.002, 0x635441],
    [0.024, 0.005, 0x40302a],
    [0.022, 0.015, 0x39291c],
    [0.021, 0.019, 0x9b805e],
    [0.012, 0.019, 0x473530],
  ]
  const collar = new T.LatheGeometry(
    rings.map(([r, h]) => new T.Vector2(r, h)),
    8,
  ).rotateX(Math.PI / 2)
  const colors = new T.BufferAttribute(new Float32Array(collar.attributes.position.count * 3), 3)
  const tints = rings.map((row) => new T.Color(row[2]))
  for (let i = 0; i < colors.count; i++) {
    const { r, g, b } = tints[i % rings.length]
    colors.setXYZ(i, r, g, b)
  }
  return collar.setAttribute('color', colors)
}

export function fitBulbs(group, rig, spill, bulbs, ivory, faces, faceZ) {
  const collar = sockets()
  const seat = signFinish(0xffffff, { roughness: 0.49, metalness: 0.26, vertexColors: true })
  const frost = signFinish(0xf4f4f2, { roughness: 0.36 })
  seat.userData.fitting = frost.userData.fitting = true
  // Dimensions from the IMS Mk2 drawing. The neck meets the rim
  // just inside its final ring. Height is relative to the letter face.
  const radius = 0.0226,
    arc = Math.PI - Math.asin(0.013 / radius)
  const dome = new T.SphereGeometry(radius, 9, 5, 0, 2 * Math.PI, 0, arc).rotateX(Math.PI / 2)
  const height = 0.0185 - Math.cos(arc) * radius
  const one = V(1, 1, 1)
  // Instance tint controls the luminous output. The white diffusers
  // still scatter some sunlight even on the dimmest lamps.
  const covered = frost.onBeforeCompile
  frost.onBeforeCompile = (s) => {
    covered(s)
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
      diffuseColor.rgb*=.96+.04*vColor.rgb;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      float forward=saturate(dot(normal,normalize(vViewPosition)));
      totalEmissiveRadiance*=vColor.rgb*(0.44+0.71*forward);
      totalEmissiveRadiance+=vec3(.109,.085,.055)*(1.-step(.02,emissive.r));`,
      )
  }
  // Independent, fixed sequences give sparse cool and red bulbs like
  // the night photograph. Keep the pattern stable when panning.
  const random = seedRandom(9722),
    colorSample = seedRandom(17250)
  for (const [x, y] of bulbs) {
    const gain = (1 - 0.21 * random()) * (random() < 0.022 ? 0.033 : 1)
    const tone = 1 - 0.225 * random()
    const tint = new T.Color(1, tone, tone * tone)
    const hue = colorSample()
    if (hue < 0.011) tint.lerp(new T.Color(0.022, 0.87, 0.43), 0.86)
    else if (hue < 0.018) tint.lerp(new T.Color(0.97, 0.01, 0.26), 0.86)
    tint.multiplyScalar(gain)
    rig.place(collar, seat, V(x, y, faceZ), one)
    rig.place(dome, frost, V(x, y, faceZ + height), one, undefined, tint)
    spill.dot(x, y, tint)
  }
  socketShade(group, bulbs, ivory, faces, height)
  return (night) => {
    frost.emissive.set(night ? 0xffce80 : 0).multiplyScalar(6.4)
  }
}
