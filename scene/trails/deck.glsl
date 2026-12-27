varying vec3 site;
varying vec4 section;
varying vec4 lamps;
uniform sampler2D grit, aggregate, casting;
uniform float night;
uniform vec3 sun;

float ink(float x, float w, float aa) {
  return 1.-smoothstep(w-aa,w+aa,abs(x));
}
float repeatLine(float x, float spacing) {
  return (fract(x/spacing+.5)-.5)*spacing;
}
float imprint(float u) {
  float across=-min(-.001,lamps.y);
  float along=-sqrt(max(.0001,1.-sun.y*sun.y-across*across));
  float d=abs(u);
  float t=(12.17-d)/across;
  float index=lamps.x+lamps.z*t;
  if(section.w>1.5 || index<0.) {
    float v=section.w>1.5 ? lamps.x : 4.48+3.69*lamps.x;
    float where=v+along*t;
    if(where< -4.48 && d<12.17){
      index=(where+4.48)/3.69;
    }else{
      vec2 start=vec2(d-10.78,v*.954);
      vec2 ray=vec2(across,along*.954);
      float a=dot(ray,ray),b=dot(start,ray);
      t=(sqrt(max(0.,b*b-a*(dot(start,start)-20.16)))-b)/a;
      index=2.+(v+along*t)/2.24;
    }
  }
  vec2 uv=vec2(index,t*sun.y/1.6);
  float stamp=texture2D(casting,uv,.68).x;
  return mix(1.,.23,stamp*(1.-smoothstep(.893,.942,uv.y))*smoothstep(.005,.08,uv.y));
}
void main() {
  float u=section.x,s=section.y,d=abs(u);
  vec2 aa=max(vec2(.00043),fwidth(section.xy)*.55);
  float close=1.-smoothstep(.033,.267,length(aa));
  vec2 grain=texture2D(grit,site.xz*.193).ba-.5;
  vec2 dust=texture2D(grit,site.xz*.042).ba-.5;
  float aggregateLight=texture2D(aggregate,site.xz*1.17).r;
  float textureGain=clamp(1.+.256*grain.x+.267*dust.y+clamp(aggregateLight*1.45-.272,-.251,.376),.52,1.5);
  float light=pathSun(site,vec3(0.,1.,0.));
  float ambient=1.;
  vec3 base=vec3(.249,.229,.202);
  float joint=repeatLine(s,3.69);
  float wear=clamp(.873-.34*grain.x-.73*dust.y+.43*(aggregateLight-.22),.14,1.);
  vec3 pale=vec3(.831,.785,.686);
  vec3 yellow=vec3(.919,.418,.027);
  float pools=lamps.w;
  if(section.w>3.5){
    float width=section.z*.5+.16;
    float steel=step(5.,width);
    float rim=width-d;
    float middle=ink(d,.192,aa.x);
    float divider=ink(d-.171,.032,aa.x);
    float stone=ink(d-1.965,.062,aa.x);
    float groove=ink(abs(d-1.965)-.06,.012,aa.x);
    float seam=repeatLine(s+.28*dust.y+.13*grain.x,8.27);
    float tar=ink(seam,.013+.057*abs(grain.x),aa.y)*smoothstep(-.18,.042,dust.x);
    float crack=ink(repeatLine(s+u*.4+.52*dust.y+.23*grain.x,14.83),.017,aa.y)*smoothstep(.05,.17,grain.y);
    float near=1.-smoothstep(.041,.354,aa.x);
    base=mix(vec3(.25,.222,.192),vec3(.316,.297,.258),smoothstep(1.84,2.04,d));
    base*=1.+close*(.8*(aggregateLight-.23)-.5*tar-.46*crack);
    base*=.937+.065*smoothstep(.19,.62,abs(d-1.117));
    base=mix(base,vec3(.082,.084,.097),near*middle);
    base=mix(base,vec3(.47,.391,.251),near*divider*wear);
    base=mix(base,vec3(.419,.41,.37),near*stone);
    base*=1.-.67*groove*near;
    ambient=.49+.51*smoothstep(.27,.954,rim+dust.x*.11);
    float across=max(.001,abs(lamps.y));
    float ray=(width-mix(.237,.137,steel)-u*sign(lamps.y))/across;
    float h=ray*sun.y;
    float p=lamps.w+ray*lamps.z*.488;
    float low=mix(.422,.178,steel);
    float high=mix(1.497,1.43,steel);
    float sectionStart=mix(.474,.274,steel);
    float shadeHeight=h-sectionStart*.53*sun.y/across;
    float footing=1.-smoothstep(low-.034,low+.026,shadeHeight);
    float cap=ink(h-high+.061,.087,.031);
    float support=ink(h-low-.129,.045,.017);
    float bars=ink(repeatLine(p,.071429),.0069,.011+.48*fwidth(p));
    bars=mix(bars,.19,smoothstep(.015,.073,fwidth(p)));
    float bracket=ink(repeatLine(p,1.),.029,.013+.5*fwidth(p));
    float post=max(bars,bracket)*(1.-smoothstep(high,high+.073,h))*smoothstep(low+.027,low+.131,h);
    light=min(light,1.-.819*max(max(cap,support),max(footing,post)));
    vec2 phase=vec2(repeatLine(lamps.x,2.),repeatLine(lamps.x-1.,2.))*13.9;
    vec2 dist=vec2(u-(width-1.761),u+(width-1.761));
    vec2 reach=dist*dist+phase*phase;
    vec2 lamp=vec2(1.)/(1.+reach*.064);
    pools=.88*dot(lamp,lamp)+.073*(lamp.x+lamp.y);
  } else if(section.w<.5){
    float center=ink(d-.113,.055,aa.x);
    float broken=ink(d-3.67,.066,aa.x)*ink(repeatLine(s,11.51),1.559,aa.y);
    float shoulder=ink(d-7.081,.066,aa.x);
    float track=abs(repeatLine(d-1.82,3.66));
    float tyre=ink(track-.824,.27,.22);
    float groove=ink(repeatLine(u,3.66),.012,aa.x);
    base*=1.-.137*tyre-.4*groove*close;
    base*=.62+.38*smoothstep(.12,.64,7.63-d);
    base=mix(base,mix(yellow,pale,step(.64,d)),max(center,max(broken,shoulder))*wear*(1.-smoothstep(.14,.43,aa.x)));
  } else {
    float edge=min(d-7.821,abs(section.z)+7.501-d);
    float strip=d-9.638;
    float marker=ink(strip,.089,aa.x);
    float touched=ink(repeatLine(abs(strip),.048),.009,aa.x);
    float lip=ink(abs(strip)-.101,.011,aa.x);
    float edgeLine=ink(d-8.115,.012,aa.x);
    float seam=ink(joint,.009,aa.y);
    float tile=fract(sin(floor(s/3.69+.5)*3.42)*43.81);
    base=mix(vec3(.41,.391,.352),vec3(.367,.354,.331),smoothstep(-.094,.094,strip));
    base*=1.+(.075*tile-.47*seam-.23*edgeLine)*close;
    base=mix(base,vec3(.241,.215,.179)*(1.-.37*touched*close),marker);
    base*=1.-.65*lip*close;
    base*=.581+.419*smoothstep(.018,.43,edge+grain.y*.044);
    float chip=ink(strip+.151,.021,aa.x)*ink(repeatLine(s,.882),.25,aa.y);
    base=mix(base,vec3(.452,.071,.027),chip*.67*wear*close);
    float crossing=imprint(u);
    float barrier=1.-.731*ink(d-7.74,-1.982*lamps.y,.097);
    if(section.w>2.5)crossing=1.;
    light=min(light,u>0.?barrier:crossing);
    ambient=.86+.14*smoothstep(.04,.32,edge);
  }
  vec3 daylight=vec3(.313,.377,.477)*ambient+vec3(1.098,.831,.571)*light;
  vec3 evening=vec3(.048,.071,.127)+vec3(.932,.56,.255)*pools;
  vec3 color=base*textureGain*mix(daylight,evening,night);
  float dist=distance(cameraPosition,site);
  float f=dist*mist;
  vec3 air=mix(vec3(.386,.44,.497),vec3(.053,.067,.13),night);
  gl_FragColor=vec4(mix(air,color,exp(-f*f)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
