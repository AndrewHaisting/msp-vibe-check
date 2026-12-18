import * as T from 'three'
import { bend, directions, end, grade, origin, outer, skew } from '../alignment.js'

// Two fixtures beneath each half-deck. The nearer set hangs off
// the stringers so it can wash the river faces of the three piers.
const fixtures = []
for (const z of [162.4, 180.8, 195.9, 207.3, 230.7]) {
  for (const side of directions) {
    for (const reach of [6.46, 15.77]) {
      const x = bend(z) + side * reach
      fixtures.push({ x, y: grade(z) - 2.73, z, wing: side * Math.sign(reach - 11) })
    }
  }
}

export function underDeck(bulbs, m) {
  const { details, plate, flare } = bulbs
  for (const { x, y, z, wing } of fixtures) {
    if (z < end) {
      details.box(m.girder, x, y + .248, z - .259, .141, .11, .68)
    } else {
      details.box(m.girder, x + wing * .242, y + .233, z, .91, .076, .141)
    }
    details.box(m.dark, x, y + .13, z, .525, .183, .392)
    details.box(m.girder, x, y + .054, z, .548, .043, .423, 0x788280)
    details.box(plate, x, y + .009, z, .448, .068, .333, 0xe8fff4)
    flare(x, y - .061, z, 2.45, 0xceefff, .84)
  }
}

// Static irradiance on the park floor. Allocate only the rectangle
// containing First Bridge Park. Red is contact, green is spill from
// overhead, blue is the stair lighting. Blend in linear light.
const size = 384, scale = 3
function floorLight() {
  const data = new Uint8Array(size * size * 4)
  function patch(x, z, w, d, paint) {
    const u = (x + 64) * scale - .5, v = (z - 133) * scale - .5
    const left = Math.max(0, Math.floor(u - w * scale))
    const right = Math.min(size, Math.ceil(u + w * scale))
    const front = Math.max(0, Math.floor(v - d * scale))
    const rear = Math.min(size, Math.ceil(v + d * scale))
    for (let j = front; j < rear; j++) {
      for (let i = left; i < right; i++)
        paint((j * size + i) * 4, (i - u) / scale, (j - v) / scale)
    }
  }
  function foot(x, z, w, d, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw)
    const span = Math.hypot(w, d) + 3
    patch(x, z, span, span, (i, dx, dz) => {
      const offset = Math.abs(dx * c - dz * s) - w
      const along = Math.abs(dx * s + dz * c) - d
      const r = Math.max(0, offset, along, (offset + along) * .707 + .18)
      data[i] = Math.max(data[i], Math.round(78 * Math.exp(-1.45 * r) + 132 * Math.exp(-6.9 * r)))
    })
  }
  function pool(x, z, channel, width, length, strength) {
    patch(x, z, width * 2.3, length * 2.3, (i, dx, dz) => {
      const r = (dx / width) ** 2 + (dz / length) ** 2
      data[i + channel] = Math.min(255, data[i + channel] + Math.round(strength * Math.exp(-r)))
    })
  }
  for (const { x, z } of fixtures) pool(x, z, 1, 4.95, 5.07, z < end ? 223 : 198)
  foot(0, end, 2.63, 2.7)
  foot(0, 220, 2.57, 3.42)
  for (const side of directions) {
    foot(21.73 * side, end, 2.63, 2.7)
    foot(31.52 * side, 179.49, .94, .94, Math.PI / 4)
    foot(37.63 * side, 173.39, .94, .94, Math.PI / 4)
    foot(outer * side, 220, 1.54, 3.42)
    for (const z of [end + 145 * .3048, 236.9])
      for (const dx of [3.31, 11.41, 19.51]) foot(bend(z) + side * dx, z, 1.17, 1.04)
    pool(42.4 * side, 173.39 - 4.8 * side, 2, 3.15, 3.15, 192)
    pool(37.63 * side, 173.39, 2, 4.6, 4.1, 92)
    pool(31.5 * side, 179.49, 2, 5.6, 5.3, 48)
  }
  const texture = new T.DataTexture(data, size, size)
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

export function underpass(night) {
  const light = { value: floorLight() }
  return mat => {
    const compile = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    mat.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer)
      shader.uniforms.floorLight = light
      shader.uniforms.duskAtBridge = night
      shader.fragmentShader = `
        uniform highp sampler2D floorLight;
        uniform float duskAtBridge;
      ` + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        vec2 pBridge=vLocal.xz-vec2(${origin},0.);
        pBridge+=vec2(-pBridge.y,pBridge.x)*${skew};
        vec2 qBridge=(pBridge-vec2(-64.,133.))/128.;
        if(all(lessThan(abs(qBridge-.5),vec2(.5)))){
          vec3 pools=texture2D(floorLight,qBridge).rgb;
          vec3 light=vec3(.57,.70,.7)*pools.g+vec3(.29,.41,.39)*pools.b;
          totalEmissiveRadiance+=duskAtBridge*diffuseColor.rgb*light*(1.-pools.r);
          diffuseColor.rgb*=1.-pools.r;
        }
      `)
    }
    mat.customProgramCacheKey = () => key + '|underpass'
    return mat
  }
}
