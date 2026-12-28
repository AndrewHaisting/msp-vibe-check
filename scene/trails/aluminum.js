import * as T from 'three'
import { nearDetail } from '../detail.js'
import { hazeGLSL } from '../environment/haze.js'
import { sunGLSL } from '../environment/sun.js'

export function castPanel() {
  const width = 512,
    height = 256
  const pixels = new Uint8Array(width * height * 4)
  const rect = (x, y, w, h, metal = true) => {
    const l = Math.max(0, Math.round(((x - w * 0.5) * width) / 3.54))
    const b = Math.max(0, Math.round(((y - h * 0.5) * height) / 1.6))
    const r = Math.min(width, Math.round(((x + w * 0.5) * width) / 3.54))
    const t = Math.min(height, Math.round(((y + h * 0.5) * height) / 1.6))
    for (let j = b; j < t; j++)
      for (let i = l; i < r; i++) {
        const k = 4 * (j * width + i)
        pixels[k] = 255
        if (metal) {
          pixels[k + 1] = j >= t - 2 ? 255 : i === l ? 188 : i === r - 1 ? 49 : j === b ? 13 : 122
          pixels[k + 2] = 255
        }
        pixels[k + 3] = 255
      }
  }
  rect(1.77, 0.161, 3.54, 0.312, false)
  for (const d of [0, 3.54]) {
    rect(d, 0.718, 0.424, 1.398, false)
    rect(d, 1.346, 0.489, 0.126, false)
  }
  rect(1.77, 0.625, 0.186, 1.08, false)
  rect(1.77, 1.21, 3.54, 0.084, false)
  for (const a of [0, 1]) {
    const center = a ? 2.51 : 1.03
    for (const y of [0.374, 0.466, 1.064, 1.153]) rect(center, y, 1.5, 0.032)
    for (const sign of [-1, 1]) {
      for (const u of [0.407, 0.515, 0.62, 0.717]) rect(center + sign * u, 0.762, 0.027, 0.818)
      for (const h of [0.413, 1.109])
        for (const u of [0.047, 0.181, 0.321]) rect(center + sign * u, h, 0.033, 0.092)
      for (const m of [-1, 1]) {
        const row = 0.765 + m * 0.217
        rect(center + sign * 0.214, row, 0.361, 0.154)
        rect(center + sign * 0.331, row - m * 0.117, 0.132, 0.102)
        rect(center + sign * 0.131, row - m * 0.118, 0.077, 0.11)
      }
      rect(center + sign * 0.394, 0.762, 0.021, 0.6)
    }
    rect(center, 0.763, 0.038, 0.578)
    rect(center, 0.76, 0.813, 0.043)
  }
  const texture = new T.DataTexture(pixels, width, height)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.wrapS = T.RepeatWrapping
  texture.anisotropy = 4
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

const vertexShader = `
  varying vec2 panel;
  varying vec3 site;
  void main(){
    site=position;
    panel=uv;
    gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
  }`
const fragmentShader =
  sunGLSL +
  `
  uniform sampler2D casting;
  uniform float night;
  varying vec2 panel;
  varying vec3 site;
  void main(){
    vec3 sampleCoat=texture2D(casting,panel).rgb;
    float light=pathSun(site,vec3(0.,1.,0.));
    vec3 day=(.22+pow(sampleCoat.g/max(.01,sampleCoat.b),2.)*2.26)*vec3(.061,.057,.053)*(.71+.56*light);
    vec3 color=mix(day,vec3(.012,.015,.022)*(.3+sampleCoat.g*1.62),night);
    float depth=distance(site,cameraPosition);
    float f=depth*` +
  hazeGLSL +
  `;
    vec3 air=mix(vec3(.386,.44,.497),vec3(.053,.067,.13),night);
    float mask=(1.-smoothstep(418.,675.,depth))*sampleCoat.b;
    gl_FragColor=vec4(mix(air,color,exp(-f*f)),mask);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function grilles(scene, night, casting) {
  const vertices = [],
    faces = []
  function add(at, pieces = 1) {
    for (let k = 0; k <= pieces; k++) {
      const u = k / pieces
      const i = vertices.length / 5
      for (const v of [0.214, 1.301]) {
        const [x, y, z] = at(u, v)
        vertices.push(x + 438, y, z - 100, u, v / 1.6)
      }
      if (k) faces.push(i - 2, i, i - 1, i - 1, i, i + 1)
    }
  }
  function finish() {
    const geo = new T.BufferGeometry()
    const data = new T.InterleavedBuffer(new Float32Array(vertices), 5)
    geo.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
    geo.setAttribute('uv', new T.InterleavedBufferAttribute(data, 2, 3))
    geo.setIndex(faces)
    const material = new T.ShaderMaterial({
      uniforms: { ...scene.userData.sun, night, casting: { value: casting } },
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
    })
    const screen = new T.Mesh(nearDetail(geo, 789), material)
    screen.name = 'Third Avenue · ornamental aluminum'
    scene.add(screen)
  }
  return { add, finish }
}
