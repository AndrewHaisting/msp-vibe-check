import { fieldTurf } from '../geography/pitch.js'
import pitch from './pitch.glsl'
import { shoulders } from './rail-crossing.js'
import { sunGLSL } from '../environment/sun.js'
import { islandDeck } from './island-trusses.js'
import features from '../geography/features.json' with { type: 'json' }
import { poolsGLSL } from '../environment/path-light.js'
import * as T from 'three'
import { nearDetail } from '../detail.js'
import { waveMap } from '../current.js'
import { hazeGLSL } from '../environment/haze.js'
import { inPark } from '../geography/parkway-grade.js'
import { FloatRows } from '../records.js'
import { shadeGLSL } from '../environment/woodland-shade.js'
import { strips, markStrip, clearStrips } from '../geography/lines.js'
import { drape, join } from './ribbon.js'
import paving from './paving.glsl'

function heightOffset(kind) {
  if (kind === 23) return .018
  if (kind === 22) return .015
  if (kind >= 20) return .0248
  if (kind === 10 || kind === 14) return .007
  return .013 + kind * .0026
}

export function streets(scene, night) {
  clearStrips()
  const groups = new Map()
  let batch, origin, dx, dz, radius, kind, taper = 0
  function vertex(p, i) {
    const u = p[i] - origin.x,
      v = p[i + 2] - origin.z
    const j = batch.next(),
      out = batch.block
    out[j] = p[i]
    out[j + 1] = p[i + 1] + heightOffset(kind)
    out[j + 2] = p[i + 2]
    out[j + 3] = v * dx - u * dz
    out[j + 4] = origin.station + u * dx + v * dz
    out[j + 5] = radius + taper * (u * dx + v * dz)
    out[j + 6] = kind
  }
  const draw = drape((p, n) => {
    for (let i = 3; i < n - 3; i += 3) {
      vertex(p, 0)
      vertex(p, i)
      vertex(p, i + 3)
    }
  })
  function select(x, z) {
    const cell = Math.floor(x / 384) * 128 + Math.floor(z / 384)
    if (!groups.has(cell)) groups.set(cell, new FloatRows(7, 512))
    batch = groups.get(cell)
  }
  const ballast = []
  shoulders((loop) => ballast.push([...loop, loop[0]]))
  for (const polygon of [...features.parking, ...features.sand, ...ballast, fieldTurf]) {
    kind = polygon === fieldTurf ? 15 : ballast.includes(polygon) ? 14 : features.sand.includes(polygon) ? 11 : 10
    const points = polygon.slice(0, -1).map(([x, z]) => new T.Vector2(x, z))
    if (points.length < 3) continue
    let length = 0
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length]
      const d = a.distanceTo(b)
      if (d <= length) continue
      length = d
      dx = (b.x - a.x) / d
      dz = (b.y - a.y) / d
      origin = { x: a.x, z: a.y, station: 0 }
    }
    if (!length || inPark(origin.x, origin.z, 1)) continue
    select(origin.x, origin.z)
    radius = 0
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(points, [])) {
      const a = points[i],
        b = points[j],
        c = points[k]
      draw(
        { x: (a.x + c.x) / 2, z: (a.y + c.y) / 2, nx: (c.x - a.x) / 2, nz: (c.y - a.y) / 2, y: null, cap: 0 },
        { x: b.x, z: b.y, nx: 0, nz: 0, y: null, cap: 0 },
        0,
        0,
      )
    }
  }
  strips((type, half, line, span) => {
    if (type === 5 && line[0].x === 1210.1 && line[0].z === -310.8) return
    kind =
      type === 1 &&
      half === 3.6 &&
      line[0].x >= 197 &&
      line[0].x < 978 &&
      Math.abs(line[0].z + 317 + (line[0].x - 200) * 0.49) < 30
        ? 9
        : type
    if (span && (type === 8 || type === 0)) {
      const boom = type === 8
      const { offset: shift, half: width, startLift, endLift } = islandDeck(boom)
      const a = line[0],
        b = line.at(-1)
      const u = (shift * (b.x - a.x)) / b.station,
        v = (shift * (b.z - a.z)) / b.station
      for (const p of line) {
        p.x -= v
        p.z += u
      }
      a.y += startLift
      b.y += endLift
      half = width
      kind = boom ? 12 : 13
    }
    if (type === 8 && !span && line[0].x === 785.8) half = 2.39
    const surface = kind
    join(line, half)
    for (let j = 1; j < line.length; j++) {
      const a = line[j - 1],
        b = line[j]
      const x = (a.x + b.x) * 0.5,
        z = (a.z + b.z) * 0.5
      if (inPark(x, z, 0.5)) continue
      kind = a.surface ?? surface
      radius = a.half ?? half
      const endRadius = b.half ?? half
      taper = (endRadius - radius) / (b.station - a.station)
      markStrip(a, b, Math.max(radius, endRadius) + 0.94)
      select(x, z)
      origin = a
      dx = (b.x - a.x) / (b.station - a.station)
      dz = (b.z - a.z) / (b.station - a.station)
      draw(a, b, dx, dz)
    }
  })
  return () => {
    clearStrips()
    const material = new T.ShaderMaterial({
      uniforms: {
        ...scene.userData.sun,
        night,
        grit: { value: waveMap },
        aggregate: { value: scene.userData.gravel },
        trussShade: { value: scene.userData.trussShade },
        pathLight: { value: scene.userData.pathLight },
        woodlandShade: { value: scene.userData.woodlandShade },
      },
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -3,
      vertexShader: `
        attribute vec4 layoutData;
        varying vec3 site;
        varying vec4 section;
        void main() {
          site = position;
          section = layoutData;
          gl_Position = projectionMatrix * (modelViewMatrix * vec4(position,1.));
        }`,
      fragmentShader:
        sunGLSL + poolsGLSL + shadeGLSL + '\n#define density ' + hazeGLSL.trim().replaceAll('\n', '') + '\n' + pitch + paving,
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
