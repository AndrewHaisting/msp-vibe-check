import { hazeGLSL } from '../haze.js'
import * as T from 'three'
import { V, batch } from '../model.js'
import { toSun } from '../sky.js'

// Coordinates along a straight wall, up, and into the building. Allow
// separate street and river grids to describe the same corner.
export function construction(parent) {
  const parts = batch(parent)
  function frame(x0, z0, angle) {
    const c = Math.cos(angle), s = Math.sin(angle)
    const point = (x, y, z) => V(x0 + c*x + s*z, y, z0 - s*x + c*z)
    const rotation = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), angle)
    function block(mat, left, right, low, high, front, back, color) {
      const p = point((left + right)/2, (low + high)/2, (front + back)/2)
      parts.box(mat, p.x, p.y, p.z, right - left, high - low, back - front, color, angle)
    }
    function place(shape, mat, x, y, z, color, size = V(1, 1, 1)) {
      parts.place(shape, mat, point(x, y, z), size, rotation, color)
    }
    function footprint(mat, points, bottom, top, color) {
      const plan = new T.Shape(points.map(([u, d]) => new T.Vector2(u, -d)))
      const volume = new T.ExtrudeGeometry(plan, {
        depth: top - bottom, bevelEnabled: false,
      }).rotateX(-Math.PI / 2)
      place(volume, mat, 0, bottom, 0, color)
    }
    return { point, block, place, footprint }
  }
  function line([x, z], [x1, z1]) {
    return { ...frame(x, z, Math.atan2(z - z1, x1 - x)), length: Math.hypot(x1 - x, z1 - z) }
  }
  return { line, frame, finish: parts.finish }
}

// Use the same metric joints on towers, slits and returns. Most of
// the facade faces away from the sun and reflects the river sky.
const vertex = `
  varying vec3 at, tint, face;
  varying vec2 meters, size, origin;
  void main(){
    at=(instanceMatrix*vec4(position,1.)).xyz;
    tint=instanceColor;
    origin=instanceMatrix[3].xz;
    mat3 basis=mat3(instanceMatrix);
    face=normalize(basis*normal);
    vec3 span=vec3(length(basis[0]),length(basis[1]),length(basis[2]));
    size=abs(normal.x)>.9 ? span.zy : (abs(normal.y)>.9 ? span.xz : span.xy);
    meters=uv*size;
    gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
  }
`
const fragment = `
  varying vec3 at, tint, face;
  varying vec2 meters, size, origin;
  uniform float night;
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
    #if defined(FACING)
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
      #ifdef BASE
        float dx=10.16*(fract((station-3.32)/10.16+.5)-.5);
        vec2 delta=vec2(dx,at.y-7.02);
        float glow=exp(-1.6*length(delta*vec2(1.,.81)));
        if(station>-9. && station<123. && at.y<10.)
          color+=night*vec3(.412,.232,.101)*glow;
      #endif
    #elif defined(GLAZING)
      vec2 panes=max(vec2(1.),floor(size/vec2(.51,.777)+.5));
      vec2 p=meters/size*panes;
      vec2 grid=rule(p,vec2(.035,.026),max(vec2(.0001),fwidth(p)));
      vec2 frame=rule(meters/size,vec2(.063,.076)/size,max(vec2(.0001),fwidth(meters)/size));
      float pane=noise2(floor(p)+floor(origin));
      float bar=max(max(grid.x,grid.y),max(frame.x,frame.y));
      vec3 ray=reflect(view/distanceToEye,face);
      float skyline=smoothstep(-.12,.19,ray.y+.025*pane);
      vec3 glass=mix(vec3(.009,.014,.021),vec3(.038,.054,.081),skyline);
      glass+=vec3(.044,.042,.036)*pow(1.-abs(dot(face,ray)),3.);
      float veil=1.-.63*exp(-min(edge.x,edge.y)*3.);
      color=glass*veil*(.87+.26*pane)*tint*mix(1.,.24,night);
      vec2 id=floor(origin*.6+.21);
      float room=noise2(id+floor(meters.y/4.));
      float lit=step(.72,room);
      float slat=1.-smoothstep(.065,.11,abs(fract(meters.y/4.)-.8));
      color+=night*tint*lit*vec3(.245,.189,.135)*(.3+.74*pane+.63*slat)*(.81+.91*noise2(id+4.1));
      color=mix(color,light*vec3(.039,.034,.031),bar);
    #elif defined(MEDALLION)
      vec2 p=(meters/size-.5)*vec2(1.,.79);
      float r=length(p+vec2(0.,.45));
      float angle=atan(abs(p.x),p.y+.451);
      float ray=cos(33.*angle);
      float detail=1.-smoothstep(.041,.133,fwidth(p.x));
      float band=step(.05,min(edge.x,edge.y))*step(r,.738);
      color*=.83+detail*(band*(.124*ray+.083*cos(53.*r))+.065*cos(p.x*78.));
    #endif
    float fog=distanceToEye*${hazeGLSL};
    gl_FragColor=vec4(mix(air,color,exp(-fog*fog)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function cladding(map) {
  const night = { value: 0 }
  const uniforms = { night, sun: { value: toSun }, stoneMap: { value: map } }
  const type = defines => new T.ShaderMaterial({ defines, uniforms, vertexShader: vertex, fragmentShader: fragment })
  return {
    stone: type({ FACING: 1 }), base: type({ FACING: 1, BASE: 1 }),
    pane: type({ GLAZING: 1 }), carving: type({ MEDALLION: 1 }),
    solid: type({}), set: active => { night.value = Number(active) },
  }
}
