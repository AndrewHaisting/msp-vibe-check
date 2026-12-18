varying vec2 room;
varying vec3 base, facade, outside, world;

float hash(vec2 v) {
  vec3 h=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}

float strip(float p, float r, float aa) {
  float a=clamp((p+r)/aa+.5,0.,1.);
  float b=clamp((p-r)/aa+.5,0.,1.);
  return mix(a-b,2.*r,smoothstep(.55,1.,aa));
}

float bar(vec2 p, vec2 r, vec2 aa) {
  return strip(p.x,r.x,aa.x)*strip(p.y,r.y,aa.y);
}

vec3 rooftop(float seed, float light) {
  // Anchor the value to the actual roof and yard below, but keep the
  // membrane and banks of small exhaust housings square to the building.
  vec2 en=eastNorth(world.xz-column);
  vec2 uv=surveyUV(en,length(en));
  vec3 aerial=surfaceColor(periodic(meridian,uv));
  float tone=dot(aerial,vec3(.23,.66,.11));
  float n=hash(vec2(seed,1.));
  vec3 membrane=mix(vec3(.10,.099,.095),vec3(.48,.46,.42),n*n);
  membrane=mix(membrane,vec3(tone)*vec3(.99,.985,.955),.39);
  vec2 aa=max(vec2(.01),fwidth(room));
  float rib=strip(fract(room.x/2.1)-.5,.018,aa.x/2.1);
  float repair=hash(floor(room*vec2(.48,.081))+seed);
  membrane*=1.04-.17*rib-.108*repair;
  vec2 pitch=vec2(12.5,9.3);
  vec2 area=room/pitch+seed;
  vec2 tile=fract(area)-.5;
  float unit=hash(floor(area)+seed);
  float bank=smoothstep(.57,.61,unit)*(1.-smoothstep(.09,.86,max(aa.x,aa.y)/pitch.y));
  float shade=bar(tile-vec2(.056,-.073),vec2(.131,.118),aa/pitch);
  float vent=bar(tile,vec2(.127,.106),aa/pitch);
  float hood=bar(tile,vec2(.109,.084),aa/pitch);
  membrane*=1.-.74*bank*shade;
  membrane=mix(membrane,vec3(.127+.32*hood)*(.86+.3*unit),bank*vent);
  vec3 key=vec3(1.13,.87,.58)*light;
  return membrane*mix(vec3(.27,.33,.43)+key,vec3(.041,.068,.126),night);
}

vec3 frontage(float kind, float seed, float level, float light) {
  vec2 aa=max(vec2(.003),fwidth(room));
  vec2 id=floor(room), p=fract(room)-.5;
  vec2 panel=id+seed;
  float variation=1.-smoothstep(.55,1.95,max(aa.x,aa.y));
  float n=mix(.46,hash(panel),variation);
  float band=mix(.5,hash(vec2(id.x,seed)),1.-smoothstep(.6,1.9,aa.x));
  float floorNoise=hash(vec2(id.y,seed));
  bool curtain=kind==3.;
  bool garage=kind==4.;
  vec2 radius=curtain?vec2(.468,.412):(kind==2.?vec2(.344,.322):vec2(.285,.321));
  if (garage) radius=vec2(.462,.284);
  if (kind==1.) radius.x=.384;
  float windows=kind<0.?0.:bar(p,radius,aa);
  float lintel=kind<0.?0.:bar(p-vec2(0.,.019),radius+vec2(.03,.028),aa);
  float mullion=strip(p.x,.011,aa.x);
  float line=strip(.5-abs(p.x),.027,aa.x);
  float ledge=strip(.5-abs(p.y),.048,aa.y);
  float key=max(0.,dot(outside,toSun))*light;
  float ao=mix(.32,1.,smoothstep(-.05,.52,level));
  vec3 paint=base*(.91+.12*band);
  paint*=(1.-.39*ledge)*(1.-.59*lintel);
  if (curtain) paint*=.32+.09*band+.53*line;
  vec3 illumination=vec3(.30,.387,.52)+vec3(2.13,1.27,.625)*key;
  vec3 wall=paint*mix(illumination,vec3(.05,.076,.126)+key*.009,night)*ao;
  if (kind<0.) return wall;

  vec3 ray=reflect(normalize(world-cameraPosition),outside);
  float front=clamp(dot(ray,outside),0.,1.);
  float rim=pow(1.-front,3.);
  float glow=pow(max(0.,dot(toSun,ray)),6.);
  float skyline=smoothstep(-.04,.18,(world.y-40.)/490.+ray.y+.022*(band-.5));
  vec3 blue=mix(vec3(.61,.703,.82),vec3(.104,.29,.693),smoothstep(-.07,.41,ray.y));
  vec3 view=mix(vec3(.064,.081,.102),blue,skyline)+vec3(1.,.597,.223)*glow;
  vec3 glass=view*(.134+.27*rim);
  if (curtain) {
    vec3 tint=.35+base*2.36;
    glass=tint*view*(.227+.39*rim)*(.87+.19*band+.045*floorNoise);
  }
  float shade=step(.79,n)*(curtain?.17:1.)*variation;
  glass*=.80+.26*n;
  glass+=shade*vec3(.092,.077,.059);
  glass+=vec3(.10,.066,.027)*key*key;
  glass*=mix(1.,.064,night)*ao;
  float unit=hash(vec2(floor(id.x*.5),id.y)+seed);
  float occupied=step(.712,unit*.64+n*.36);
  vec3 tungsten=mix(vec3(1.,.535,.196),vec3(.61,.76,1.),smoothstep(.54,.985,hash(panel+22.1)));
  vec3 bulb=tungsten*(.076+1.27*pow(n,2.75))*occupied;
  bulb=mix(vec3(.067,.045,.025),bulb,variation);
  glass+=night*bulb;
  if (garage) glass=glass*.18+night*bulb*.21;
  glass*=1.-(curtain?.18:.48)*mullion;
  glass*=1.-.21*smoothstep(.05,.38,p.y)*step(.46,hash(panel+4.9))*variation;
  return mix(wall,glass,windows);
}

void main(){
  float kind=facade.x, seed=facade.y;
  float light=cityLight(world);
  vec3 color=kind< -1.5 ? rooftop(seed,light) : frontage(kind,seed,facade.z,light);
  // The endpoint can be at the same altitude as the viewer. Integrate
  // over this short segment, not all the way to the surface.
  vec3 delta=world-cameraPosition;
  float range=length(delta);
  vec3 d=delta/range;
  vec3 sun=solarDirection();
  float height=.5*(world.y+cameraPosition.y);
  vec2 depth=range*densityAt(height)/vec2(8000.,1200.);
  color=color*transmission(depth)+scattered(d,sun.y,dot(d,sun),depth);
  gl_FragColor=vec4(valleyAir(color,d,range),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
