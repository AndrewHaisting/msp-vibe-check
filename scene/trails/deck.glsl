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
  if(section.w>10.5){
    float a=lamps.x*u-.106;
    float center=abs(a);
    float edge=ink(center-9.144,.077,aa.x);
    float lane=repeatLine(a+1.8288,3.6576);
    float dash=ink(lane,.075,aa.x)*ink(repeatLine(s+.59,12.192),1.524,aa.y)*(1.-step(8.156,center));
    float track=ink(abs(repeatLine(a,3.6576))-.856,.269,.238)*(1.-step(9.144,center));
    float joint=ink(repeatLine(s,4.572)+grain.y*.006,.012,aa.y);
    float bridge=smoothstep(-220.,-219.9,s)*(1.-smoothstep(157.4,157.5,s));
    float saw=ink(lane-.091,.012,aa.x);
    float endJoint=ink(min(abs(s+219.425),abs(s-157.42)),.12,aa.y);
    float strip=ink(center-9.562,.19,aa.x)*ink(repeatLine(s,.309),.094,aa.y);
    vec3 deck=mix(vec3(.163,.157,.148),vec3(.296,.282,.264),bridge);
    base=deck*(1.-.131*track-.081*step(9.26,center));
    base*=1.-.478*max(joint,saw)*close-.238*strip*close;
    base=mix(base,mix(pale,yellow,step(a,-9.)),max(edge,dash)*wear*(1.-smoothstep(.123,.488,aa.x)));
    base=mix(base,vec3(.038,.04,.042),endJoint);
    float rim=13.379-d;
    ambient=.553+.447*smoothstep(.031,.715,rim);
    float dx=a+9.534;
    float reach=lamps.y*lamps.y+dx*dx*.82;
    pools=.028+.374*exp(-reach*.00342);
    base=mix(base,base*vec3(.642,.938,1.611),night);
  }else if(section.w>9.5){
    float road=1.-step(4.22,abs(u+2.231));
    float bike=1.-step(1.9819,abs(u-4.581));
    float median=1.-step(.308,abs(u-2.2925));
    vec2 kerbs=abs(vec2(abs(u+2.231)-4.217,abs(u-4.581)-1.982));
    float rim=min(min(kerbs.x,kerbs.y),abs(9.865-d));
    float northSide=abs(u+2.231);
    float edge=ink(northSide-3.353,.083,aa.x);
    float center=ink(northSide-.116,.055,aa.x);
    float stripe=ink(u-4.581,.052,aa.x)*ink(repeatLine(s+1.317,6.096),1.018,aa.y);
    float seamA=ink(repeatLine(s,3.811)+grain.x*.006,.015,aa.y);
    float seamB=ink(repeatLine(u-2.291,3.564),.009,aa.x);
    float salt=fract(sin(dot(floor(vec2(u-2.291,s)/vec2(3.564,3.811)+.5),vec2(.7437,6.327)))*48371.57);
    float tire=ink(abs(northSide-1.676)-.847,.243,.222);
    vec3 mortar=vec3(.389,.349,.302);
    base=mix(mortar,vec3(.228,.212,.203)*(1.-.16*tire+.06*grain.x),road);
    base=mix(base,vec3(.257,.243,.228),bike);
    base*=.987+close*(.067*(salt-.5)-max(seamA,seamB)*.46);
    base*=.964+.282*(aggregateLight-.193)+.083*grain.x;
    base=mix(base,mix(pale,yellow,max(center,stripe)),max(edge,max(center,stripe))*wear*(1.-smoothstep(.081,.376,aa.x)));
    ambient=(.662+.338*smoothstep(.021,.412,rim))*(1.-.273*ink(d-9.834,.198,.261));
    float laneEdge=abs(u-4.581);
    float grime=(1.-smoothstep(.036,.526+.264*dust.y,rim))*step(median,.45);
    base*=mix(vec3(1.),vec3(.65,.576,.51),grime*(.48+.381*grain.y+.359*dust.x));
    float slotU=ink(max(u-6.313,-6.198-u),.188,aa.x);
    float slotV=ink(repeatLine(s+1.613,31.167),.407,aa.y);
    float slot=slotU*slotV;
    float slats=ink(repeatLine(s,.086),.016,aa.y);
    vec3 iron=mix(vec3(.029,.027,.022),vec3(.152,.117,.095),.434+.293*grain.x+slats*.588);
    base=mix(base,iron,slot*(1.-smoothstep(.043,.142,aa.y)));
    float jointY=ink(repeatLine(s+1.698,2.447),.011,aa.y);
    float pinch=ink(abs(laneEdge-1.921),.015,aa.x);
    base*=1.-.281*close*max(jointY*median,pinch);
    float scrape=smoothstep(.036,.345,dust.x+grain.y*.51);
    float repair=ink(repeatLine(s+u*.74+.243*grain.x+.48*dust.y,25.01),.032,aa.y);
    base*=1.-repair*scrape*close*.427;
    if(median>.5)ambient=.98;
    float t=(sign(lamps.y)*10.17-u)/(sign(lamps.y)*max(.001,abs(lamps.y)));
    float height=t*sun.y;
    float along=lamps.w+.301*t*lamps.z;
    float blur=.006+.552*fwidth(along);
    float rail=ink(repeatLine(along,.1),.027,blur);
    rail=mix(rail,.533,smoothstep(.021,.082,blur));
    float solid=max(ink(height,.411,.056),ink(height-1.339,.124,.052));
    float mask=max(solid,max(rail,ink(repeatLine(along-.5,1.),.062,blur)));
    light=min(light,1.-.754*mask*(1.-smoothstep(1.313,1.483,height)));
    float kerbShadow=(1.-smoothstep(.088,.233,rim))*step(median,.5)*max(road,bike);
    light*=(1.-.197*kerbShadow);
    vec2 r=vec2(u+9.43,u-9.43);
    float phase=29.411*repeatLine(lamps.x,1.);
    vec2 strength=1./(1.+.027*(r*r+phase*phase));
    pools=(dot(strength,strength)*.922+.134*(strength.x+strength.y)+.036)*ambient;
  }else if(section.w>8.5){
    float seam=ink(repeatLine(s+.046*dust.x,7.184),.018,aa.y);
    float width=ink(d-1.957,.063,aa.x);
    float stripe=ink(u,.043,aa.x)*ink(repeatLine(s+1.34,5.928),1.044,aa.y);
    float cracks=ink(repeatLine(u+.37*dust.y+.082*grain.x,3.361),.009,aa.x)*smoothstep(-.054,.166,dust.x);
    float wear2=clamp(.684-.83*dust.x-.61*grain.y,0.,1.);
    base=vec3(.269,.246,.218);
    base*=.974+.467*(aggregateLight-.19)+.057*grain.y;
    base*=1.-close*(.521*seam+.581*cracks+.31*ink(u-.07,.012,aa.x));
    base=mix(base,mix(pale,yellow,stripe),max(width,stripe)*wear2*(1.-smoothstep(.054,.364,aa.x)));
    base*=.819+.161*smoothstep(.021,.62,3.78-d);
    float ray=(3.796-u*sign(lamps.y))/max(.001,abs(lamps.y));
    float h=ray*sun.y;
    float p=lamps.w+ray*lamps.z*.417;
    float blur=.009+fwidth(p)*.51;
    float bars=ink(repeatLine(p,.052632),.0075,blur);
    bars=mix(bars,.277,smoothstep(.016,.054,blur));
    float beam=ink(h-1.372,.048,.031)+ink(h-1.173,.065,.026)+ink(h-.305,.047,.02)+ink(h-.157,.047,.02);
    float rail=max(ink(repeatLine(p,1.),.031,blur),bars*smoothstep(.27,.32,h)*(1.-smoothstep(1.17,1.21,h)));
    light=min(light,1.-.79*min(1.,beam+rail)*(1.-smoothstep(1.406,1.47,h)));
    vec2 phase=24.*vec2(repeatLine(lamps.x-1.,2.),repeatLine(lamps.x,2.));
    vec2 delta=vec2(u-2.65,u+2.65);
    vec2 bulb=1./(1.+.051*(delta*delta+phase*phase));
    pools=1.11*dot(bulb,bulb)+.115*(bulb.x+bulb.y);
  }else if(section.w>4.5){
    float side=1.-smoothstep(-.09,.09,u);
    if(section.w<5.5){
      float outside=smoothstep(4.65,4.96,d);
      float rim=min(u-lamps.x,lamps.y-u);
      float width=.5*(lamps.x+4.926);
      float bike=u+4.926-width;
      float cycle=ink(bike,.068,aa.x);
      float shoulder=ink(abs(bike)+width+.587,.067,aa.x);
      float expansion=ink(repeatLine(s+154.51,51.64),.082,aa.y);
      float jointX=abs(repeatLine(u,3.033));
      float jointY=abs(repeatLine(s-52.05,3.038));
      float line=max(ink(jointX,.009,aa.x),ink(jointY,.011,aa.y));
      float grit=.93+.536*(aggregateLight-.21)+.093*grain.y;
      float crack=ink(repeatLine(s+.71*u+grain.y*.41+dust.y*.73,11.72),.013,aa.y)*smoothstep(-.06,.16,grain.x);
      float tile=fract(sin(dot(floor(vec2(u,s-52.05)/3.037+.5),vec2(9.,31.)))*874.42);
      base=mix(vec3(.296,.278,.239),vec3(.432,.407,.362),outside);
      base*=grit*(1.+close*(.089*(tile-.5)-.52*line-.54*crack));
      base*=1.-.61*expansion*close;
      base*=.874+.126*smoothstep(.13,.67,abs(abs(bike)-1.36));
      base=mix(base,mix(pale,yellow,cycle),max(cycle,shoulder)*wear*(1.-smoothstep(.093,.427,aa.x))*side*outside);
      float along=repeatLine(s+153.84,6.0556);
      float column=length(vec2(u,along));
      ambient=(.43+.57*smoothstep(.04,.69,abs(d-4.925)))*(.48+.52*smoothstep(.105,.82,column));
      float felt=abs(repeatLine(s+144.76,24.222));
      float seat=length(max(abs(vec2(u,felt))-vec2(.428,1.066),vec2(0.)));
      ambient*=.38+.62*smoothstep(.018,.636,seat);
      ambient*=.66+.34*smoothstep(.12,.54,rim);
      float sunRay=(u-lamps.x)/.19;
      float rail=1.-.74*ink(sunRay*sun.y,1.31,.068);
      float stripe=ink(repeatLine(s+.881*sunRay+154.51,.1528),.014,.016+1.39*aa.y);
      float crossingBars=1.-.72*stripe*(1.-smoothstep(1.16,1.27,sunRay*sun.y));
      float head=ink(abs(sunRay*sun.y-3.83),.328,.08)*ink(repeatLine(s+.88*sunRay+154.51,7.944),.634,.408);
      float shadow=mix(crossingBars,rail,ink(sunRay*sun.y-1.218,.097,.073));
      light=min(light,min(shadow,1.-.712*head));
      light=min(light,smoothstep(-5.375,-5.13,-u)+smoothstep(7.675,8.017,u));
      float phase=repeatLine(s+154.51,7.9446);
      float distance2=phase*phase+rim*rim;
      float lamp=1./(1.+.063*distance2);
      pools=mix(.222+.353*ink(d-1.58,1.14,1.061)*(.94-.37*ink(along,.89,.8)),.86*lamp*lamp+.065,outside);
      pools*=ambient;
      ambient*=1.04+.48*(1.-outside)+.18*smoothstep(2.6,4.7,d);
    }else if(section.w<6.5){
      float solid=ink(d-5.095,.071,aa.x);
      float edge=ink(d-10.211,.063,aa.x);
      float dash=ink(d-7.63,.061,aa.x)*ink(repeatLine(s,9.12),1.642,aa.y);
      float rail=ink(d-2.55,2.17,aa.x);
      base=mix(vec3(.117,.111,.104),vec3(.246,.227,.206),rail);
      base=mix(base,pale,max(edge,dash)*wear);
      base=mix(base,yellow,solid*wear);
      base*=.68+.26*smoothstep(.05,.61,10.61-d);
      base*=1.-.49*ink(repeatLine(s,3.31),.016,aa.y)*close;
      light=min(light,.04+.32*smoothstep(7.,11.,d));
      pools=.08+.19*ink(d-7.76,1.5,1.21);
    }else{
      float line=max(ink(repeatLine(s,2.16),.012,aa.y),ink(repeatLine(u,2.16),.011,aa.x));
      base=vec3(.402,.343,.267)*(.956+.606*(aggregateLight-.21)-.51*line*close);
      pools=.096;
      if(section.w>7.5){
        base=mix(vec3(.122,.151,.143),vec3(.897,.786,.485),max(ink(u,.051,aa.x)*ink(repeatLine(s,3.642),.74,aa.y),ink(section.z*.5-d-.084,.068,aa.x))*wear);
      }
    }
  }else if(section.w>3.5){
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
