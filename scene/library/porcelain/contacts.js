import * as T from 'three'

export function socketShade(sun, bulbs, height) {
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
        const axial = (along - offset) * sun.z
        const globe = coverage(axial * axial + across * across, 0.018, 0.026)
        const gap = along - T.MathUtils.clamp(along, 0, stem)
        const seat = coverage(gap * gap + across * across, 0.019, 0.026)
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
  return map
}

export function maskShadows(ivory) {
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

export function shadeGlass(frost) {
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
}
