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

uniform sampler2D heights, cloudField;

// The same bank of clouds that lies over the bridge. A rougher lobe picks
// out the long breaks in the cloud rather than individual bright pixels.
vec3 cloudLight(vec3 ray, float forward) {
  float h=clamp(ray.y,.0,1.);
  vec2 uv=vec2(atan(ray.x,-ray.z)/turn+CLOUD_OFFSET,asin(h)*.63662);
  float facing=dot(normalize(ray.xz+vec2(1.e-6)),normalize(toSun.xz));
  uv.y/=1.+CLOUD_STRETCH*(1.-uv.y)*smoothstep(0.,1.,facing);
  vec3 raw=textureLod(cloudField,vec2(uv.x,1.-uv.y),3.5).rgb;
  float value=dot(raw,vec3(.2126,.7152,.0722));
  float blue=smoothstep(-.01,.095,raw.b-raw.r);
  vec3 color=mix(vec3(1.25,.937,.751),vec3(.33,.655,1.21),blue);
  float energy=clamp(pow(max(0.,value-.17)*1.39,3.6)*1.7,.18,3.7);
  return mix(vec3(.57,.688,.826),color*energy,smoothstep(.0,.125,h))+
    vec3(1.,.585,.331)*pow(forward,12.)*.82;
}

vec3 reflectedDistrict(vec3 ray, vec3 sky, float roughness) {
  float slope=ray.y/max(.02,length(ray.xz));
  vec2 direction=normalize(ray.xz+vec2(.00001));
  float ground=max(1.,world.y-11.)/max(.04,-slope);
  vec2 street=world.xz+direction*min(ground,1000.);
  vec2 en=eastNorth(street-column);
  vec2 uv=vec2(.5+atan(en.x+.00001,en.y)/turn,log(max(20.,length(en))/20.)/log(175000.));
  vec3 pavement=surfaceColor(textureLod(meridian,uv,2.55).rgb);
  vec3 city=mix(.8*pavement+vec3(.022,.032,.048),sky,smoothstep(-.12,.04,slope));
  if (world.y>32. && slope<1.4) {
    // Ray intervals grow with distance. The roof atlas is aligned to the
    // survey at two or three metres per texel, Z toward the bottom.
    float reach=4.;
    vec2 start=world.xz+outside.xz*2.2;
    for (int i=0; i<REFLECTION_STEPS; i++) {
      float y=world.y+reach*slope;
      if (y>295. || y<6.) break;
      vec2 p=start+reach*direction;
      vec2 q=(p-vec2(400.,550.))*vec2(1.,-1.)/3072.+.5;
      if (any(greaterThan(abs(q-.5),vec2(.5)))) break;
      vec4 surface=textureLod(heights,q,0.);
      float roof=surface.r*300.;
      if (roof>y) {
        float level=fract(y/3.77);
        float s=.33+.29*step(.68,level)+.07*roughness;
        vec3 wall=surface.gba*surface.gba*s+vec3(.033,.051,.072);
        float mask=smoothstep(.0,.9+.031*reach,roof-y)*smoothstep(32.,45.,world.y);
        city=mix(city,wall,mask*(1.-.48*smoothstep(120.,450.,reach)));
        break;
      }
      reach=reach*REFLECTION_SPACING+FIRST_STEP;
    }
  }
  return city;
}

vec3 frontage(float kind, float seed, float level, float light) {
  vec2 aa=max(vec2(.003),fwidth(room));
  vec2 id=floor(room), p=fract(room)-.5;
  vec2 panel=id+seed;
  float variation=1.-smoothstep(.55,1.95,max(aa.x,aa.y));
  float n=mix(.46,hash(panel),variation);
  float band=mix(.5,hash(vec2(id.x,seed)),1.-smoothstep(.6,1.9,aa.x));
  float floorNoise=hash(vec2(id.y,seed));
  bool curtain=kind==3. || kind==CAPELLA || kind==IDS;
  float key=max(0.,dot(outside,toSun))*light;
  vec3 illumination=vec3(.30,.387,.52)+vec3(2.13,1.27,.625)*key;
  if (kind==METAL || kind==GRILLE || kind==LIT || kind==DOTS) {
    vec3 trim=base*mix(illumination,vec3(.053,.076,.13),night);
    if (kind==LIT) return trim+night*base*4.7;
    if (kind==GRILLE) trim*=.5+.32*strip(p.x,.41,aa.x);
    if (kind==DOTS) {
      float lamp=bar(p,vec2(.107,.156),aa);
      trim+=night*vec3(.83,.858,1.38)*lamp*10.6;
    }
    return trim;
  }
  bool garage=kind==4.;
  vec2 radius=curtain?vec2(.468,.412):(kind==2.?vec2(.344,.322):vec2(.285,.321));
  if (kind==LIMESTONE) radius=vec2(.309,.462);
  if (kind==SLAB) radius=vec2(.438,.29);
  if (kind==CONDO) radius=vec2(.376,.407);
  if (kind==IDS) radius=vec2(.476,.469);
  if (kind==CAPELLA) radius=vec2(.48,.427);
  if (garage) radius=vec2(.462,.284);
  if (kind==1.) radius.x=.384;
  float windows=kind<0.?0.:bar(p,radius,aa);
  float lintel=kind<0.?0.:bar(p-vec2(0.,.019),radius+vec2(.03,.028),aa);
  float mullion=strip(p.x,.011,aa.x);
  float line=strip(.5-abs(p.x),.027,aa.x);
  float ledge=strip(.5-abs(p.y),.048,aa.y);
  float ao=mix(.32,1.,smoothstep(-.05,.52,level));
  vec3 paint=base*(.91+.12*band);
  paint*=(1.-.39*ledge)*(1.-.59*lintel);
  if (curtain) paint*=.32+.09*band+.53*line;
  vec3 wall=paint*mix(illumination,vec3(.05,.076,.126)+key*.009,night)*ao;
  if (kind<0.) return wall;
  if (kind==LIMESTONE) {
    // The floodlights catch the fronts of the gold shafts, then the
    // marble above the broad shoulders, leaving dark gaps between piers.
    float endFace=abs(dot(outside.xz,vec2(.47,.8826)));
    float shoulder=smoothstep(142.,169.,world.y)*endFace;
    float upper=smoothstep(207.,218.,world.y);
    float pool=exp(-level*3.45);
    float accent=clamp(shoulder+.9*upper,0.,1.)*(.91+2.7*pool);
    wall+=night*vec3(2.1,1.04,.257)*accent*(.52+.75*line);
    wall*=.93+.14*band;
    wall+=vec3(.153,.068,.009)*(1.-night)*(.49+.75*line);
  }

  vec3 ray=reflect(normalize(world-cameraPosition),outside);
  float front=clamp(dot(ray,outside),0.,1.);
  float rim=pow(1.-front,3.);
  float glow=pow(max(0.,dot(toSun,ray)),6.);
  float skyline=smoothstep(-.04,.18,(world.y-40.)/490.+ray.y+.022*(band-.5));
  vec3 blue=mix(vec3(.61,.703,.82),vec3(.104,.29,.693),smoothstep(-.07,.41,ray.y));
  vec3 view=mix(vec3(.064,.081,.102),blue,skyline)+vec3(1.,.597,.223)*glow;
  vec3 glass=view*(.134+.27*rim);
  if (curtain && night==0.) {
    vec3 tint=.32+base*2.37;
    float outLight=max(0.,dot(toSun,ray));
    float spread=(band-.5)*.018+(n-.5)*.014;
    vec3 bent=normalize(ray+vec3(.32*spread,spread,0.));
    vec3 recess=cloudLight(bent,outLight);
    vec3 district=reflectedDistrict(bent,recess,band);
    glass=tint*district*(.46+.39*rim)*(.855+.19*band+.08*floorNoise);
    if (kind==CAPELLA) glass*=vec3(.56,.94,1.07);
    if (kind==IDS) glass*=vec3(.92,1.,1.08);
    float separation=length(ray-toSun);
    glass+=vec3(1.,.81,.59)*light*4.7*exp(-21.*separation);
  }
  float shade=step(.79,n)*(curtain?.17:1.)*variation;
  glass*=.80+.26*n;
  glass+=shade*vec3(.092,.077,.059);
  glass+=vec3(.10,.066,.027)*key*key;
  glass*=mix(1.,.064,night)*ao;
  vec3 bulb=vec3(0.);
  if (night>0.) {
    bool office=curtain || kind==SLAB || kind==LIMESTONE || kind==1.;
    float rowNoise=hash(vec2(id.y+.5,floor(seed*.03)+.37));
    float suite=hash(vec2(floor(id.x/(office?5.:2.)),id.y)+seed);
    float occupied=office?step(.665,rowNoise*.62+suite*.29+.09*n):step(.741,.77*suite+.23*n);
    vec3 tungsten=mix(vec3(1.,.505,.157),vec3(.65,.80,1.),smoothstep(.47,.94,suite));
    if (office) tungsten=mix(vec3(1.,.806,.53),vec3(.61,.76,1.),smoothstep(.45,1.,rowNoise));
    float blinds=strip(p.y+.016,.34-.19*step(.59,n),aa.y);
    float lamp=strip(p.y-.217,.051,aa.y);
    bulb=tungsten*(.047+.84*pow(n,2.9))*occupied;
    if (office) {
      float open=mix(.43,.95,suite)*(.41+.59*blinds);
      bulb=tungsten*occupied*(.119+.74*n*n)*open;
      bulb+=tungsten*lamp*occupied*.8*step(.53,n);
      bulb+=tungsten*step(.921,n)*(.1+.16*suite);
    }
    bulb*=.92-.52*strip(p.x+.197,.045,aa.x);
    bulb*=1.-.76*strip(p.x-.079,.019,aa.x);
    bulb=mix(vec3(.057,.039,.024),bulb,variation);
    if (kind==LIMESTONE) bulb*=.25;
    glass+=night*bulb;
  }
  if (garage) glass=glass*.18+night*bulb*.21;
  glass*=1.-(curtain?.18:.48)*mullion;
  glass*=1.-.21*smoothstep(.05,.38,p.y)*step(.46,hash(panel+4.9))*variation;
  vec3 c=mix(wall,glass,windows);
  if (kind==LIMESTONE) c*=1.-.57*mullion;
  if (kind==CAPELLA) {
    float stripe=strip(.5-abs(p.y),.039,aa.y);
    c=mix(c,vec3(.355,.37,.366)*(.065+.92*(1.-night)),.75*stripe);
  }
  return c;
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
