import * as T from 'three'
import { hazeGLSL } from '../environment/haze.js'
import { toSun } from '../environment/sky.js'
import { nearDetail } from '../detail.js'
import { waveMap } from '../current.js'
import { sunGLSL } from '../environment/sun.js'
import paving from '../library/deck.glsl'

const vertexShader = `
  attribute vec4 axis;
  attribute vec4 profile;
  varying vec3 site;
  varying vec4 section;
  varying vec4 lamps;
  void main(){
    site=position;
    section=axis;
    lamps=profile;
    gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
  }`

export function surfacing(scene, night, name, casting = null) {
  const vertices = [],
    indices = []
  function row(at, start, end, s, kind, phase, du, dv, glow) {
    const i = vertices.length / 11
    for (const d of [start, end]) {
      const [x, y, z] = at(d)
      vertices.push(x, y, z, d, s, end - start, kind, phase, du, dv, glow)
    }
    return i
  }
  function connect(a, b) {
    indices.push(a, a + 1, b, b, a + 1, b + 1)
  }
  function finish() {
    const geometry = new T.BufferGeometry()
    const data = new T.InterleavedBuffer(new Float32Array(vertices), 11)
    geometry.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
    geometry.setAttribute('axis', new T.InterleavedBufferAttribute(data, 4, 3))
    geometry.setAttribute('profile', new T.InterleavedBufferAttribute(data, 4, 7))
    geometry.setIndex(indices)
    const material = new T.ShaderMaterial({
      uniforms: {
        ...scene.userData.sun,
        night,
        grit: { value: waveMap },
        aggregate: { value: scene.userData.gravel },
        casting: { value: casting },
        sun: { value: toSun },
      },
      vertexShader,
      fragmentShader: sunGLSL + '\n#define mist ' + hazeGLSL.trim().replaceAll('\n', '') + '\n' + paving.replace('#include <reveal_test>', ''),
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      side: T.DoubleSide,
    })
    const mesh = new T.Mesh(nearDetail(geometry, 1490), material)
    mesh.name = name + ' · wearing course'
    scene.add(mesh)
  }
  return { row, connect, finish }
}
