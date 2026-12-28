import { bindReveal, revealTest } from '../engine/reveal.js'
import { hazeGLSL } from '../environment/haze.js'
import { ShaderMaterial } from 'three'
import { toSun } from '../environment/sky.js'

const vertex = `
  attribute vec3 coating, finish;
  attribute vec2 panelAt, panelSize, anchor;
  varying vec3 at, tint, face;
  varying vec2 meters, size, origin;
  flat varying float surface;
  void main(){
    at=(modelMatrix*vec4(position,1.)).xyz;
    tint=coating;
    origin=anchor;
    face=normal;
    size=panelSize;
    meters=panelAt;
    surface=finish.z;
    gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
  }
`

const fragment = `
  varying vec3 at, tint, face;
  varying vec2 meters, size, origin;
  uniform float night, presence;
  flat varying float surface;
  uniform vec3 sun;
  uniform sampler2D stoneMap;

  float noise2(vec2 v){
    vec3 h=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  vec2 rule(vec2 p,vec2 width,vec2 aa){
    vec2 delta=abs(fract(p+.5)-.5);
    return clamp(.5+(width-delta)/aa,0.,1.)-clamp(.5-(width+delta)/aa,0.,1.);
  }

  void main(){
    ${revealTest}
    vec3 view=at-cameraPosition;
    float distanceToEye=length(view);
    float sunward=max(0.,dot(face,sun));
    float station=dot(at.xz-vec2(167.,170.),vec2(.9802,-.198));
    float d=dot(at.xz-vec2(167.,170.),vec2(.198,.9802));
    if(station>-9. && station<124. && d<4. && d>-3.6 && at.y<25.9)
      sunward=0.;
    float level=smoothstep(1.6,28.,at.y);
    vec3 ambient=mix(vec3(.225,.203,.183),vec3(.49,.58,.682),level*.9+.1);
    ambient+=.18*face.y;
    vec3 air=mix(vec3(.49,.54,.63),vec3(.037,.046,.082),night);
    vec3 daylight=ambient+vec3(1.48,.88,.51)*sunward;
    vec3 light=mix(daylight,vec3(.032,.044,.083)*(.67+.63*level),night);
    vec3 color=tint*light;
    vec2 edge=min(meters,size-meters);
    if(surface==1.||surface==2.){
      vec2 p=vec2(dot(at.xz,vec2(-face.z,face.x)),at.y);
      if(abs(face.y)>.7) p=at.xz;
      float grain=texture2D(stoneMap,p*vec2(.164,.375)).g;
      float wash=texture2D(stoneMap,p*vec2(.042,.029)).g;
      vec2 tile=p/vec2(1.84,.814);
      tile.x+=.5*mod(floor(tile.y),2.);
      vec2 seam=rule(tile,vec2(.005,.009),max(vec2(.0001),fwidth(p)/vec2(1.84,.814)));
      float variant=noise2(floor(tile));
      float patina=clamp(.696+.18*variant+.64*grain+.36*wash,.59,1.23);
      float drip=texture2D(stoneMap,p*vec2(1.23,.056)).g;
      float soot=1.-smoothstep(.05,3.7,abs(size.y-meters.y));
      color*=patina*(1.-.44*max(seam.x,seam.y))*(1.-soot*clamp(.315-drip,0.,.29));
      color*=1.-.49*smoothstep(.92,.99,face.y);
      color*=1.-.243*exp(-abs(meters.y)*2.);
      color*=1.-.25*exp(-max(at.y-3.4,0.)*.61);
      if(surface==2.){
        float dx=10.16*(fract((station-3.32)/10.16+.5)-.5);
        vec2 delta=vec2(dx,at.y-7.02);
        float glow=exp(-1.6*length(delta*vec2(1.,.81)));
        if(station>-9. && station<123. && at.y<10.)
          color+=night*vec3(.412,.232,.101)*glow;
      }
    }else if(surface==3.){
      vec2 panes=max(vec2(1.),floor(size/vec2(.51,.777)+.5));
      vec2 p=meters/size*panes;
      vec2 grid=rule(p,vec2(.035,.026),max(vec2(.0001),fwidth(p)));
      vec2 frame=rule(meters/size,vec2(.063,.076)/size,max(vec2(.0001),fwidth(meters)/size));
      float pane=noise2(floor(p)+floor(origin));
      float bar=max(max(grid.x,grid.y),max(frame.x,frame.y));
      vec3 ray=reflect(view/distanceToEye,face);
      float skyline=smoothstep(-.12,.19,ray.y+.025*pane);
      vec3 glass=mix(vec3(.009,.014,.021),vec3(.038,.054,.081),skyline);
      glass+=vec3(.044,.042,.036)*pow(max(0.,1.-abs(dot(face,ray))),3.);
      float veil=1.-.63*exp(-max(0.,min(edge.x,edge.y))*3.);
      color=glass*veil*(.87+.26*pane)*tint*mix(1.,.24,night);
      vec2 id=floor(origin*.6+.21);
      float room=noise2(id+floor(meters.y/4.));
      float lit=step(.72,room);
      float slat=1.-smoothstep(.065,.11,abs(fract(meters.y/4.)-.8));
      color+=night*tint*lit*vec3(.245,.189,.135)*(.3+.74*pane+.63*slat)*(.81+.91*noise2(id+4.1));
      color=mix(color,light*vec3(.039,.034,.031),bar);
    }else if(surface==4.){
      vec2 p=(meters/size-.5)*vec2(1.,.79);
      float r=length(p+vec2(0.,.45));
      float angle=atan(abs(p.x),p.y+.451);
      float ray=cos(33.*angle);
      float detail=1.-smoothstep(.041,.133,fwidth(p.x));
      float band=step(.05,min(edge.x,edge.y))*step(r,.738);
      color*=.83+detail*(band*(.124*ray+.083*cos(53.*r))+.065*cos(p.x*78.));
    }
    float fog=distanceToEye*${hazeGLSL};
    gl_FragColor=vec4(mix(air,color,exp(-fog*fog)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function frontageMaterial(map, night) {
  const uniforms = { night, presence: { value: 1 }, sun: { value: toSun }, stoneMap: { value: map } }
  const material = new ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment })
  material.onBeforeRender = (renderer, scene, camera, geometry, mesh) => bindReveal(material, mesh)
  return material
}
