import * as T from 'three'
import { hazeGLSL } from '../environment/haze.js'
import { cloudProjection, toSun } from '../environment/sky.js'

const vertexShader = `
  varying vec3 p,n;
  varying vec2 bay;
  void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    n=mat3(modelMatrix)*normal;
    bay=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
const fragmentShader = `
  uniform sampler2D sky;
  uniform vec3 sun;
  uniform float night;
  varying vec3 p,n;
  varying vec2 bay;
  void main(){
    vec3 v=normalize(p-cameraPosition);
    vec3 normal=normalize(n);
    float edge=clamp(1.-abs(dot(normal,v)),0.,1.);
    float frost=1.-smoothstep(5.,6.2,p.y);
    float panel=fract(sin(floor(bay.x+.001)*12.54)*873.995);
    normal.x+=.029*(panel-.5);
    normal.y+=.013*sin(bay.y*1.679);
    vec3 ray=reflect(v,normalize(normal));
    float high=asin(clamp(ray.y,0.,1.))*.63662;
    float facing=dot(normalize(sun.xz),normalize(ray.xz+vec2(1e-6)));
    high/=1.+CLOUD_STRETCH*(1.-high)*smoothstep(0.,1.,facing)*(1.-night);
    vec2 uv=vec2(atan(ray.x,-ray.z)/6.283185+CLOUD_OFFSET-.041*night,1.-high);
    vec3 image=textureLod(sky,uv,3.7).rgb;
    float glint=pow(max(0.,dot(ray,sun)),146.);
    float horizon=1.-smoothstep(.014,.191,abs(ray.y));
    float rim=pow(edge,2.);
    vec3 day=mix(vec3(.023,.047,.046),(.341+.19*rim)*image*image*vec3(.581,.854,1.),smoothstep(-.12,.205,ray.y));
    day+=.076*horizon+vec3(1.,.773,.41)*glint*1.97;
    day*=.83+.23*panel;
    day+=vec3(.011,.029,.036);
    vec3 eve=vec3(.004,.025,.071)+vec3(.057,.045,.031)*horizon;
    float haze=distance(p,cameraPosition)*${hazeGLSL};
    vec3 fog=mix(vec3(.386,.44,.497),vec3(.053,.067,.13),night);
    float strip=abs(fract((bay.y+.037)/2.078+.5)-.5);
    float width=clamp(fwidth(bay.y)*.26,.003,.176);
    float joint=1.-smoothstep(.008-width,.009+width,strip);
    float tint=mix(.786,.227,night)+.36*rim+joint*.159+frost*.14;
    vec3 coat=mix(day,eve,night)*(1.-.46*joint);
    gl_FragColor=vec4(mix(fog,coat,exp(-haze*haze)),min(.989,tint));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
export function curtain(scene, maps, night, frame) {
  const verts = [],
    uvs = [],
    indices = []
  function pane(a, b, low, high, k) {
    const i = verts.length / 3
    verts.push(a[0], low, a[1], b[0], low, b[1], b[0], high, b[1], a[0], high, a[1])
    uvs.push(k, low, k + 1, low, k + 1, high, k, high)
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    g.setIndex(indices)
    g.computeVertexNormals()
    const material = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      defines: cloudProjection,
      uniforms: { sky: maps.cloudField, night, sun: { value: toSun } },
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      depthWrite: false,
    })
    const mesh = new T.Mesh(g, material)
    mesh.name = 'Bruininks · curved curtain wall'
    mesh.position.set(frame[0], 0, frame[1])
    mesh.rotation.y = Math.atan2(frame[2], frame[3])
    scene.add(mesh)
  }
  return { pane, finish }
}
