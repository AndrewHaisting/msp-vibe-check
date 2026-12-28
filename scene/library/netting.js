import { ShaderMaterial, DoubleSide } from 'three'
import { bindReveal, revealTest } from '../engine/reveal.js'
import { sunGLSL } from '../environment/sun.js'

const vertexShader = `
  attribute vec4 twine;
  varying vec4 fiber;
  varying vec2 net;
  varying vec3 site;
  void main(){
    site=(modelMatrix*vec4(position,1.)).xyz;
    net=uv;
    fiber=twine;
    gl_Position=projectionMatrix*(viewMatrix*vec4(site,1.));
  }`
const fragmentShader =
  sunGLSL +
  `
  varying vec2 net;
  varying vec4 fiber;
  varying vec3 site;
  uniform float night,presence;
  void main(){
    ${revealTest}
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
  const wire = new ShaderMaterial({
    uniforms: { ...scene.userData.sun, night, presence: { value: 1 } },
    vertexShader,
    fragmentShader,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
  })
  wire.onBeforeRender = (renderer, scene, camera, geometry, mesh) => bindReveal(wire, mesh)
  return wire
}
