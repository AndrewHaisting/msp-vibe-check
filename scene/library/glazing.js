import { bindReveal, revealTest } from '../engine/reveal.js'
import * as T from 'three'
import { toSun } from '../environment/sky.js'
import { waveMap } from '../current.js'

const vertexShader = `
 varying vec3 p,axis;
 varying vec2 panel;
 void main(){
   axis=modelMatrix[0].xyz;
   panel=uv;
   p=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
 }`
const fragmentShader = `
 varying vec3 p,axis;
 varying vec2 panel;
 uniform sampler2D grain;
 uniform float night, presence;
 uniform vec3 sun;
 void main(){
    ${revealTest}
    vec3 v=normalize(p-cameraPosition);
    vec2 q=panel;
    vec2 flow=texture2D(grain,q*vec2(.031,.51)).ba-.5;
    vec3 n=axis;
    n.xz+=.024*flow;
    n.y=sin(q.x*4.)*.011+.008*flow.y;
    n=normalize(n);
    vec3 r=reflect(v,n);
    float fresnel=pow(1.-abs(dot(n,v)),4.);
    float high=smoothstep(-.09,.205,r.y);
    float horizon=1.-smoothstep(.024,.16,abs(r.y));
    float flash=pow(max(0.,dot(sun,r)),73.);
    float stain=abs(flow.x)+.3*smoothstep(.87,1.,q.y);
    float rim=smoothstep(.9,1.,abs(q.y*2.-1.));
    vec3 sky=mix(vec3(.049,.081,.096),vec3(.24,.431,.651),high);
    vec3 day=sky+.197*horizon+vec3(1.,.748,.412)*(flash*3.74+.052*stain);
    vec3 dark=vec3(.018,.031,.07)+.077*horizon+vec3(.21,.147,.065)*rim;
    float close=1.-smoothstep(146.,306.,distance(cameraPosition,p));
    gl_FragColor=vec4(mix(day,dark,night),close*min(.782,.114+.43*fresnel+.083*stain+.086*rim+.303*flash*(1.-night)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
 }`

export function glazing(night) {
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { night, presence: { value: 1 }, sun: { value: toSun }, grain: { value: waveMap } },
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    side: T.DoubleSide,
  })
  material.onBeforeRender = (renderer, scene, camera, geometry, mesh) => bindReveal(material, mesh)
  return material
}
