import * as T from 'three'
import { seedRandom } from './model.js'

// A common grid for the tilted diamond, round face and fluted lower edge.
// Joint centers fitted to the front photograph in the National Register.
const width = 2048,
  height = 1600,
  scale = 100,
  originY = 940
// The gap, dirt and rolled edge are separable. Evaluate them once per
// row and column. Each panel gets its own small bend and surface finish.
function lines(n, first, pitch) {
  const result = []
  for (let i = 0; i < n; i++) {
    const cell = (i + 0.5 - first) / pitch
    const delta = (cell - Math.round(cell)) * pitch
    const edge = Math.abs(delta)
    const phase = 2 * Math.PI * cell
    result.push({
      index: Math.floor(cell) + 8,
      gap: T.MathUtils.clamp(1.33 - edge, 0, 1),
      occlusion: Math.exp(-0.086 * edge),
      lip: -Math.sign(delta) * 0.121 * Math.exp(-0.35 * edge),
      bow: Math.sin(phase),
      roll: Math.sin(phase * 0.5),
      mill: Math.cos(phase * 2 + 0.41) + 0.6 * Math.sin(phase * 3.4),
    })
  }
  return result
}
// Sparse runoff along gravity in the tilted frame. Keep streaks local to
// fasteners and the two rows of dark marks around the lower lettering.
function runnel(bits, rnd, slope, x, y, dark, reach) {
  const fall = reach * scale
  const u = x * scale + width / 2 - 0.5,
    v = y * scale + originY - 0.5
  const tail = 0.74 + rnd() * 1.23
  const age = 0.4 + 0.6 * rnd()
  for (let j = Math.max(0, Math.ceil(v - fall)); j <= Math.min(height - 1, v + 8); j++) {
    const dy = v - j
    const t = Math.max(0, dy / fall)
    const center = u - dy * slope + Math.sin(0.19 * dy) * 0.34
    const radius = tail * (1 - 0.35 * t)
    for (let i = Math.max(0, Math.floor(center - 10)); i <= Math.min(width - 1, center + 10); i++) {
      const k = (j * width + i) * 4
      const dx = (i - center) / radius
      const channel = dy > 0 ? Math.exp(-0.57 * dx * dx) * (1 - t) ** 1.7 : 0
      const d2 = (i - u) ** 2 + dy ** 2
      const foot = Math.exp(-d2 / 23)
      const spot = 0.89 * foot + age * channel * 1.17
      bits[k] *= 1 - Math.min(0.79, 1.19 * dark * spot * (0.8 + 0.4 * rnd()))
      bits[k + 1] += 32 * spot
      if (d2 < 2.6) {
        bits[k] *= 0.41
        bits[k + 1] = 132
        bits[k + 2] += 55 * (i - u)
        bits[k + 3] -= 55 * dy
      }
    }
  }
}
function weather(bits, rnd, slope) {
  for (let y = -6; y < 6; y++) {
    const top = -0.35 + 1.165 * y
    for (let i = -6; i <= 6; i++) {
      const x = 1.5 * i - 0.02
      runnel(bits, rnd, slope, x, top - 0.046, 0.26 + 0.37 * rnd(), 0.17 + 0.42 * rnd())
    }
  }
  for (const [v, count] of [
    [-1.21, 14],
    [-3, 8],
  ]) {
    for (let i = 0; i < count; i++)
      runnel(bits, rnd, slope, (i - (count - 1) / 2) * 0.64, v, 0.45 + 0.33 * rnd(), 0.24 + 0.21 * rnd())
  }
}

function sheetTexture(tilt) {
  const rng = seedRandom(689)
  const columns = lines(width, width / 2 - 2, 300),
    rows = lines(height, originY - 35, 116.5)
  const tiles = Array.from({ length: 256 }, () => ({
    dx: (rng() - 0.5) * 0.045,
    dy: (rng() - 0.5) * 0.045,
    bow: 0.87 * (0.014 + 0.013 * rng()),
    wear: rng() * 0.164,
    grain: rng() * 0.073,
  }))
  // Pack tint, roughness and two signed slopes in RGBA. One filtered
  // sample works for the red, gold, black and painted flutes.
  const bits = new Uint8ClampedArray(width * height * 4)
  for (let j = 0, k = 0; j < height; j++) {
    const v = rows[j]
    for (let i = 0; i < width; i++, k += 4) {
      const u = columns[i],
        p = tiles[v.index * 16 + u.index]
      const fine = rng() - 0.5
      const dirt = Math.max(u.occlusion, v.occlusion)
      const gap = Math.max(u.gap, v.gap)
      const a = 1 - p.wear - 0.305 * dirt
      bits[k] = (a * (1 - 0.64 * gap) + 0.048 * fine) * 232
      bits[k + 1] = (0.529 + p.grain + 0.21 * gap + 0.073 * dirt + 0.04 * fine) * 255
      const bendX = p.dx + p.bow * (u.bow + 0.38 * u.mill * v.roll)
      const bendY = p.dy + p.bow * (v.bow + 0.36 * v.mill * u.roll)
      bits[k + 2] = 127.5 + 430 * (u.lip + bendX + 0.008 * fine)
      bits[k + 3] = 127.5 + 430 * (v.lip + bendY + 0.008 * (rng() - 0.5))
    }
  }
  weather(bits, rng, Math.tan(tilt))
  const texture = new T.DataTexture(new Uint8Array(bits.buffer), width, height)
  texture.channel = 2
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

export function sheets(tilt, centerY) {
  const c = Math.cos(tilt),
    s = Math.sin(tilt)
  const map = sheetTexture(tilt)
  function apply(mat, geo, diamond) {
    const position = geo.attributes.position
    const uv = new T.BufferAttribute(new Float32Array(position.count * 2), 2)
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i)
      const u = diamond ? x : c * x + s * (y - centerY),
        v = diamond ? y : c * (y - centerY) - s * x
      uv.setXY(i, 0.5 + (u * scale) / width, (originY + v * scale) / height)
    }
    geo.setAttribute('uv2', uv)
    mat.normalMap = map
    const customize = mat.onBeforeCompile
    mat.onBeforeCompile = (shader) => {
      customize(shader)
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
       vec4 sheet=texture2D(normalMap, vNormalMapUv);
       diffuseColor.rgb*=mix(vec3(.86,.78,.74),vec3(1.),sheet.r)*sheet.r*1.078;
       float roughnessFactor=sheet.g;
       `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
       vec2 deflection=(sheet.ba-vec2(.5))*.62;
       normal=normalize(tbn*vec3(deflection,1.));
       `,
        )
        .replace(
          '#include <lights_physical_fragment>',
          `
       #include <lights_physical_fragment>
       // Diffuse reflection from the aged glaze softens the sun glint.
       material.specularColor*=.43;
       material.specularColorBlended*=.43;
       material.specularF90*=.5;
       `,
        )
    }
  }
  return {
    cap: (m, g) => apply(m, g, false),
    plate: (m, g) => apply(m, g, true),
  }
}
