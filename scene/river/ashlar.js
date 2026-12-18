import { hazeGLSL } from '../haze.js'
import * as T from 'three'
import { waveMap } from '../current.js'
import { toSun } from '../sky.js'

// Metre-based, hand unwrapped stonework. On a vault U follows the arch
// and V crosses the barrel. On the spandrel V follows the plumb line.
const vertexShader = `
attribute vec4 finish;
varying vec3 p;
varying vec4 stone;
varying vec2 q;
void main(){
  p=position;
  stone=finish;
  q=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragmentShader = `
varying vec3 p;
varying vec4 stone;
varying vec2 q;
uniform vec3 sun;
uniform float night;
uniform sampler2D noiseMap;

float rnd(vec2 k){
  vec3 h=fract(vec3(k.xyx)*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}

void main(){
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  vec3 rough=texture2D(noiseMap,q/3.61).rgb*8.-4.;
  vec3 ochre=texture2D(noiseMap,(q+vec2(.27*p.y,p.x*.31))/19.).bga*8.-4.;
  vec2 patina=texture2D(noiseMap,(q*vec2(.68,1.16)+.27*ochre.xy)/41.).ba*8.-4.;
  float soot=patina.x*.51+patina.y*.39+ochre.x*.16;
  vec2 chips=texture2D(noiseMap,(q+vec2(p.y,p.z))/.99).ba*8.-4.;
  vec2 st=q/stone.xy;
  float lod=max(fwidth(st.x),fwidth(st.y));
  float close=1.-smoothstep(.11,.83,lod);
  // The annulus uses vertical, radial joints. Header blocks are not offset.
  st+=(.012*rough.xy+.012*ochre.xy+.009*chips)*close;
  float bond=rnd(vec2(11.,floor(st.y)));
  if(stone.w<1.5){
    st.x+=bond*2.6;
    st.x+=.11*sin(.86*st.x+48.*bond)+.21*cos(1.21*st.x);
  }
  vec2 block=floor(st);
  float n=rnd(block);
  float sandstone=rnd(block+vec2(9.9,-8.32));

  vec2 edge=abs(fract(st)-.5);
  vec2 lip=1.-smoothstep(vec2(.014),vec2(.079),(.5-edge)*stone.xy);
  float joint=clamp(max(lip.x,lip.y)+.18*min(lip.x,lip.y),0.,1.);
  float wet=1.-smoothstep(-15.66,-14.13,p.y+.11*soot+.022*rough.g);
  vec3 lime=mix(vec3(.416,.302,.207),vec3(.682,.56,.401),.54+(sandstone-.5)*close+.09*ochre.b);
  lime=mix(lime,vec3(.235,.201,.172),smoothstep(0.,1.,(-p.y-12.9)*.66)*.68);
  float erosion=(1.+close*(.24*(n-.5)+.103*rough.z+.095*chips.y))*(1.-.44*joint*close);
  erosion*=clamp(.975+.082*ochre.r-.065*soot,.59,1.27);
  float raised=sign(fract(st.y)-.5)*lip.y*close;
  float direct=max(0.,dot(face,sun)+raised*.37+.086*rough.y+.067*chips.x);
  vec3 light=vec3(.29,.368,.464)*(.72+.28*face.y)+vec3(2.03,1.49,1.)*direct;
  light*=1.+close*(.15*raised+.09*rough.g);
  float across=smoothstep(0.,1.2,min(abs(q.y-4.),abs(q.y+4.)));
  if(stone.w>.5&&stone.w<1.5){
    light=mix(light,vec3(.215,.205,.191),.33+across*.64);
    // Localised patches of dark mineral staining on the old soffit.
    erosion*=1.-.53*smoothstep(.16,1.15,soot+ochre.b*.27+n*.51-.27+chips.y*.15);
  }
  vec3 moon=vec3(.029,.047,.083)*(.66+.34*face.y)+.018*direct;
  vec3 warm=vec3(2.09,1.14,.337)*stone.z*mix(1.,.72+.29*across,float(stone.w==1.));
  vec3 color=lime*erosion*mix(light,moon+warm,night)*(1.-.58*wet);
  vec3 air=mix(vec3(.386,.44,.497),vec3(.053,.067,.13),night);
  float fog=length(cameraPosition-p)*${hazeGLSL};
  gl_FragColor=vec4(mix(air,color,exp(-fog*fog)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function ashlar(scene, night) {
  const vertices = [],
    uv = [],
    finish = [],
    ix = []
  function bay(index) {
    return function quad(a, b, c, d, style, coords) {
      const k = vertices.length / 3
      vertices.push(...a, ...b, ...c, ...d)
      for (let i = 0; i < 8; i += 2) uv.push(coords[i] + index * 31 * style[0], coords[i + 1])
      for (let i = 0; i < 4; i++) finish.push(...style)
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  }
  function build() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('finish', new T.Float32BufferAttribute(finish, 4))
    geo.setIndex(ix)
    const mat = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      uniforms: { sun: { value: toSun }, noiseMap: { value: waveMap }, night },
    })
    const masonry = new T.Mesh(geo, mat)
    masonry.name = 'Stone Arch · vaults'
    scene.add(masonry)
  }
  return { bay, build }
}
