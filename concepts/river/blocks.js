import * as T from 'three'
import { toSun } from './sky.js'

// Walls in the middle and far distance. UVs count rooms, not metres. Use the
// projected pixel footprint to soften mullions as a floor shrinks to 2-3 px.
const vertex = /* glsl */ `
  attribute vec3 front;
  attribute vec3 paint;
  varying vec2 room;
  varying vec3 base, facade, outside;
  varying float depth;
  void main() {
    room=uv;
    base=paint;
    facade=front;
    outside=normal;
    vec4 eye=modelViewMatrix*vec4(position,1.);
    depth=-eye.z;
    gl_Position=projectionMatrix*eye;
  }
`
const fragment = /* glsl */ `
  uniform float night;
  uniform vec3 sun;
  varying vec2 room;
  varying vec3 base, facade, outside;
  varying float depth;
  float hash(vec2 v){
    vec3 h=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  float bar(vec2 p, vec2 r, vec2 aa){
    vec2 edge=1.-smoothstep(r-aa,r+aa,abs(p));
    return edge.x*edge.y;
  }
  void main(){
    vec2 aa=clamp(fwidth(room)*.55,vec2(.006),vec2(.35));
    float kind=facade.x, seed=facade.y;
    bool tall=kind>1.5;
    bool modern=kind>2.5;
    vec2 id=floor(room);
    vec2 p=fract(room)-.5;
    vec2 panel=id+seed;
    float n=hash(panel);
    float band=hash(vec2(id.x,seed));
    vec2 radius=modern?vec2(.421,.388):(tall?vec2(.309,.303):vec2(.292,.32));
    if(kind>.5&&kind<1.5) radius.x=.389;
    float windows=kind<0.?0.:bar(p,radius,aa);
    float lintel=kind<0.?0.:bar(p-vec2(0.,.022),radius+vec2(.038,.032),aa);
    float trim=bar(p,vec2(.018,.5),aa);
    float panelLine=1.-smoothstep(.0,aa.x+.019,.5-abs(p.x));
    float ledge=smoothstep(.402-aa.y,.487+aa.y,p.y);
    float level=facade.z;
    float key=max(0.,dot(outside,sun));
    vec3 paint=base;
    if(kind>=0.){
      paint*=.81+.26*band;
      if(modern){
        // Split light and charcoal rainscreen panels on the newer towers.
        float endBay=step(.52,fract((id.x+.5)/18.));
        paint*=mix(1.,.12,abs(endBay-step(.69,level)));
        paint*=1.-.14*panelLine;
      }
      paint*=(1.-.29*ledge)*(1.-.58*lintel);
    }
    float ao=mix(.27,1.,smoothstep(.07,.66,level));
    vec3 light=vec3(.35,.41,.48)+vec3(1.93,1.15,.56)*key;
    vec3 wall=paint*mix(light,vec3(.051,.069,.122)+key*.011,night)*ao;
    float shade=step(.73,n);
    vec3 glass=mix(vec3(.027,.041,.057),vec3(.097,.116,.124),band);
    glass*=.56+.49*n;
    glass+=shade*vec3(.13,.096,.071);
    glass*=.79+.3*level;
    glass+=vec3(.18,.097,.044)*key*key;
    glass*=mix(1.,.059,night)*ao;
    float unit=hash(vec2(floor(id.x*.5),id.y)+seed);
    float occupied=step(.694,unit*.68+n*.32);
    vec3 tungsten=mix(vec3(1.,.54,.21),vec3(.64,.78,1.),smoothstep(.52,.985,hash(panel+22.1)));
    glass+=night*tungsten*(.083+1.37*pow(n,2.75))*occupied;
    glass*=1.-.63*trim;
    glass*=1.-.37*smoothstep(.05,.38,p.y)*step(.46,hash(panel+4.9));
    vec3 color=mix(wall,glass,windows);
    float fog=depth*mix(.00068,.00084,night);
    vec3 air=mix(vec3(.487,.507,.553),vec3(.036,.043,.083),night);
    gl_FragColor=vec4(mix(air,color,exp(-fog*fog)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

// Build real, closed roof planes and orthogonal normals for concave footprints.
// Each vertical face is a quad, even for a tower with hundreds of windows.
export function cityBlocks(scene) {
  const pos = [],
    normals = [],
    uv = [],
    front = [],
    paint = [],
    index = []
  function vertexAt(x, y, z, n, u, v, kind, seed, level, color) {
    pos.push(x, y, z)
    normals.push(...n)
    uv.push(u, v)
    paint.push(color.r, color.g, color.b)
    front.push(kind, seed, level)
  }
  function block(path, base, top, floors, tint, kind = 0) {
    if (path.length < 3) return
    const contour = path.map(([x, z]) => new T.Vector2(x, z))
    if (!T.ShapeUtils.isClockWise(contour)) contour.reverse()
    const color = new T.Color(tint)
    const roof = color.clone().multiplyScalar(0.53)
    const first = pos.length / 3
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(contour, [])) {
      index.push(first + a, first + c, first + b)
    }
    for (const pt of contour) vertexAt(pt.x, top, pt.y, [0, 1, 0], 0, 0, -1, 0, 1, roof)
    for (let i = 0; i < contour.length; i++) {
      const a = contour[i],
        b = contour[(i + 1) % contour.length]
      const width = a.distanceTo(b)
      if (width < 0.01) continue
      const n = [(a.y - b.y) / width, 0, (b.x - a.x) / width]
      const seed = Math.abs(a.x * 0.773 - a.y * 0.252)
      const rooms = Math.max(1, Math.round(width / (kind === 3 ? 2.58 : 3.43)))
      const face = width < 1.85 ? -1 : kind
      const j = pos.length / 3
      index.push(j, j + 1, j + 2, j, j + 2, j + 3)
      vertexAt(a.x, base, a.y, n, 0, 0, face, seed, 0, color)
      vertexAt(b.x, base, b.y, n, rooms, 0, face, seed, 0, color)
      vertexAt(b.x, top, b.y, n, rooms, floors, face, seed, 1, color)
      vertexAt(a.x, top, a.y, n, 0, floors, face, seed, 1, color)
      // Surveyed grade can be higher than the low-resolution terrain.
      if (base > 3) {
        const k = j + 4
        index.push(k, k + 1, k + 2, k, k + 2, k + 3)
        vertexAt(a.x, 1, a.y, n, 0, 0, -1, seed, 0, roof)
        vertexAt(b.x, 1, b.y, n, 1, 0, -1, seed, 0, roof)
        vertexAt(b.x, base, b.y, n, 1, 1, -1, seed, 0, roof)
        vertexAt(a.x, base, a.y, n, 0, 1, -1, seed, 0, roof)
      }
    }
  }
  const night = { value: 0 }
  function finish() {
    const geo = new T.BufferGeometry()
    for (const [name, data, n] of [
      ['position', pos, 3],
      ['normal', normals, 3],
      ['uv', uv, 2],
      ['front', front, 3],
      ['paint', paint, 3],
    ]) {
      geo.setAttribute(name, new T.Float32BufferAttribute(data, n))
    }
    geo.setIndex(index)
    const mat = new T.ShaderMaterial({
      uniforms: { night, sun: { value: toSun } },
      vertexShader: vertex,
      fragmentShader: fragment,
    })
    scene.add(new T.Mesh(geo, mat))
    return (value) => (night.value = Number(value))
  }
  return { block, finish }
}
