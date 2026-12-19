import * as T from 'three'
import { nearDetail } from '../detail.js'
import { waveMap } from '../current.js'
import { hazeGLSL } from '../haze.js'
import { inPark } from '../parkway/grade.js'
import { FloatRows } from '../records.js'
import { shadeGLSL } from '../river/shade.js'
import { strips, markStrip, clearStrips } from './lines.js'
import { drape, join } from './ribbon.js'
import paving from './paving.glsl'

// Split the draw list at neighbourhood scale. Keep only the silhouettes
// of the land and bridges in the reflection.
export function streets(scene, night) {
  clearStrips()
  const groups = new Map()
  let batch, origin, dx, dz, radius, kind
  function vertex(p, i) {
    const u = p[i] - origin.x, v = p[i + 2] - origin.z
    const j = batch.next(), out = batch.block
    out[j] = p[i]
    out[j + 1] = p[i + 1] + .013 + kind * .0026
    out[j + 2] = p[i + 2]
    out[j + 3] = v * dx - u * dz
    out[j + 4] = origin.station + u * dx + v * dz
    out[j + 5] = radius
    out[j + 6] = kind
  }
  const draw = drape((p, n) => {
    for (let i = 3; i < n - 3; i += 3) {
      vertex(p, 0)
      vertex(p, i)
      vertex(p, i + 3)
    }
  })
  strips((type, half, line) => {
    kind = type
    radius = half
    join(line, half)
    for (let j = 1; j < line.length; j++) {
      const a = line[j - 1], b = line[j]
      const x = (a.x + b.x) * .5, z = (a.z + b.z) * .5
      // The masonry riverwalk has its own crossfall, markings and fork.
      if (inPark(x, z, .5)) continue
      markStrip(a, b, half + .94)
      const cell = Math.floor(x / 384) * 128 + Math.floor(z / 384)
      if (!groups.has(cell)) groups.set(cell, new FloatRows(7, 512))
      batch = groups.get(cell)
      origin = a
      dx = (b.x - a.x) / (b.station - a.station)
      dz = (b.z - a.z) / (b.station - a.station)
      draw(a, b, dx, dz)
    }
  })
  return () => {
    // Trees and bank stone have now cleared their footprints.
    clearStrips()
    const material = new T.ShaderMaterial({
      uniforms: {
        night, grit: { value: waveMap }, aggregate: { value: scene.userData.gravel },
        woodlandShade: { value: scene.userData.woodlandShade },
      },
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3,
      vertexShader: `
        attribute vec4 layoutData;
        varying vec3 site;
        varying vec4 section;
        void main() {
          site = position;
          section = layoutData;
          gl_Position = projectionMatrix * (modelViewMatrix * vec4(position,1.));
        }`,
      fragmentShader: shadeGLSL + '\n#define density ' + hazeGLSL.trim().replaceAll('\n', '') + '\n' + paving,
    })
    for (const batch of groups.values()) {
      if (!batch.count) continue
      const geo = new T.BufferGeometry()
      const buf = new T.InterleavedBuffer(batch.pack(), 7)
      geo.setAttribute('position', new T.InterleavedBufferAttribute(buf, 3, 0))
      geo.setAttribute('layoutData', new T.InterleavedBufferAttribute(buf, 4, 3))
      const strip = new T.Mesh(nearDetail(geo, 785), material)
      strip.name = 'River paths and streets'
      scene.add(strip)
    }
  }
}
