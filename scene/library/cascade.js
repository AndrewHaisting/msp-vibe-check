import * as T from 'three'
import { waveMap } from '../current.js'
import { bindReveal, revealTest } from '../engine/reveal.js'

export function cascade(night, clock) {
  const material = new T.ShaderMaterial({
    uniforms: { clock, night, presence: { value: 1 }, water: { value: waveMap } },
    vertexShader: `
      varying vec2 p;
      varying vec3 at;
      void main(){
        p=uv*vec2(9.05,2.08);
        at=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      varying vec3 at;
      uniform float clock,night,presence;
      uniform sampler2D water;
      void main() {
        ${revealTest}
        vec2 film=texture2D(water,(p+vec2(0.,.56*clock))/vec2(2.81,9.11)).ba;
        float stream=texture2D(water,(p+vec2(0.,1.38*clock))/vec2(1.39,5.31)).a;
        float rivulet=texture2D(water,p/vec2(1.25,30.)).b;
        vec2 q=p/vec2(1.34,.129);
        q.x+=.5*mod(floor(q.y),2.);
        vec2 edge=min(fract(q),1.-fract(q))*vec2(1.34,.129);
        float clear=1.-smoothstep(.051,.49,fwidth(q.y));
        float line=(1.-smoothstep(.001,.006,min(edge.x,edge.y)))*clear;
        vec3 n=normalize(vec3(.507,.0,.862)+vec3(film.x,stream,film.y)*.233-.12);
        vec3 reflected=reflect(normalize(at-cameraPosition),n);
        float horizon=smoothstep(-.107,.03,reflected.y+film.x*.084);
        vec3 sky=mix(vec3(.044,.057,.055),vec3(.146,.18,.241),horizon);
        float gloss=pow(smoothstep(.41,.79,.58*film.y+.15*stream+.27*rivulet),4.);
        float up=abs(fract(p.x*5./9.05)-.5);
        float glow=exp(-23.*up*up/(.1+p.y))*exp(-p.y*1.78);
        vec3 c=sky*mix(.23,.052,night)+(.146*gloss+.061*line)*mix(1.,.43,night);
        c+=night*vec3(.62,.44,.3)*(glow*(.35+.46*stream)+.11*exp(-32.*(2.08-p.y)));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  material.onBeforeRender = (renderer, scene, camera, geometry, mesh) => bindReveal(material, mesh)
  return material
}
