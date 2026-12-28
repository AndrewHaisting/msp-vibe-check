import * as T from 'three'
import { nearDetail } from '../detail.js'
import { sunGLSL } from '../environment/sun.js'

const vertexShader = `
  attribute vec4 twine;
  varying vec4 fiber;
  varying vec2 net;
  varying vec3 site;
  void main(){
    site=position;
    net=uv;
    fiber=twine;
    gl_Position=projectionMatrix*(modelViewMatrix*vec4(site,1.));
  }`
const fragmentShader =
  sunGLSL +
  `
  varying vec2 net;
  varying vec4 fiber;
  varying vec3 site;
  uniform float night;
  void main(){
    vec2 stepSize=max(fwidth(net),vec2(.0001));
    vec2 line=abs(fract(net+.5)-.5);
    vec2 visible=clamp(.5+(.5*fiber.a-line)/stepSize,vec2(0.),min(vec2(1.),fiber.a/stepSize));
    visible=mix(visible,vec2(fiber.a),smoothstep(.22,.86,stepSize));
    float fade=1.-smoothstep(90.,245.,distance(site,cameraPosition));
    float coverage=(visible.x+visible.y-visible.x*visible.y)*fade;
    vec3 color=fiber.rgb*mix(vec3(.46,.54,.67)+vec3(.69,.55,.36)*pathSun(site,vec3(0.,1.,0.)),vec3(.08,.12,.17),night);
    gl_FragColor=vec4(color,coverage);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function netting(scene, night) {
  const vertices = [],
    faces = []
  const color = new T.Color()
  function panel(
    points,
    width,
    height,
    spacing = 0.074,
    thick = 0.004,
    tint = 0x434440,
    angle = Math.PI / 4,
  ) {
    const start = vertices.length / 9
    const c = Math.cos(angle) / spacing,
      s = Math.sin(angle) / spacing
    color.set(tint)
    for (let i = 0; i < 4; i++) {
      const u = i === 0 || i === 3 ? 0 : width,
        v = i >= 2 ? height : 0
      vertices.push(...points[i], u * c - v * s, u * s + v * c, color.r, color.g, color.b, thick / spacing)
    }
    faces.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  function finish() {
    if (!faces.length) return
    const geo = new T.BufferGeometry()
    const buf = new T.InterleavedBuffer(new Float32Array(vertices), 9)
    geo.setAttribute('position', new T.InterleavedBufferAttribute(buf, 3, 0))
    geo.setAttribute('uv', new T.InterleavedBufferAttribute(buf, 2, 3))
    geo.setAttribute('twine', new T.InterleavedBufferAttribute(buf, 4, 5))
    geo.setIndex(faces)
    const mesh = new T.Mesh(
      nearDetail(geo, 255),
      new T.ShaderMaterial({
        uniforms: { ...scene.userData.sun, night },
        vertexShader,
        fragmentShader,
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        forceSinglePass: true,
      }),
    )
    mesh.name = 'Wire fencing and netting'
    scene.add(mesh)
  }
  return { panel, finish }
}
