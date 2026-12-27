uniform float night, localFloor;
uniform vec3 localSun;
uniform sampler2D noiseBook;
uniform highp sampler2DShadow blockDepth;
uniform mat4 blockSun;
uniform highp sampler2DShadow focusDepth;
uniform float focusMix;
varying vec3 vFocus;
uniform sampler2D blockSky;
uniform vec4 skyExtent;
uniform mat3 blockTurn;
uniform sampler2D lampBook;
uniform highp sampler2D lampCells, contactMap;
uniform vec4 contactCorner;
varying vec3 vBlock, vFace, vRay, vPaint;
flat varying vec4 vTrait;

vec3 relief=vec3(0.);
float grit=.9, shine=0.;
vec3 radiant=vec3(0.);
float bounce=1.;

float dice(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
vec2 dicePair(vec2 p){ return vec2(dice(p),dice(p+37.7)); }
float haze2(vec2 p){
  vec2 i=floor(p), f=p-i;
  return texture2D(noiseBook,(i+f*f*(3.-2.*f)+.5)/512.).r;
}
float clouded(vec2 p){ return texture2D(noiseBook,p/64.).g; }
float line(float d, float w, float aa){ return 1.-smoothstep(w-aa,w+aa,abs(d)); }

float shadowAt(highp sampler2DShadow source,vec3 q){
  vec2 s=1.1/vec2(textureSize(source,0));
  float turnBy=dice(gl_FragCoord.xy)*6.283;
  vec2 a=vec2(cos(turnBy),sin(turnBy))*s, b=vec2(-a.y,a.x);
  return .25*(texture(source,vec3(q.xy+a,q.z))+texture(source,vec3(q.xy-a,q.z))+
    texture(source,vec3(q.xy+b,q.z))+texture(source,vec3(q.xy-b,q.z)));
}

float sunThrough(vec3 p, vec3 n){
  float weight=focusMix*(1.-smoothstep(.62,.98,max(abs(vFocus.x),abs(vFocus.y))));
  float nearLight=1.;
  if(weight>0.){
    vec3 q=vFocus*.5+.5;
    q.z-=(.018+165./float(textureSize(focusDepth,0).x))/512.;
    nearLight=shadowAt(focusDepth,q);
    if(weight>=1.)return nearLight;
  }
  vec3 q=(blockSun*vec4(p+n*.05,1.)).xyz*.5+.5;
  q.z-=.00022+max(n.y,0.)*1.2/float(textureSize(blockDepth,0).y);
  bool outside=any(lessThan(q.xy,vec2(0.)))||any(greaterThan(q.xy,vec2(1.)));
  return mix(outside?1.:shadowAt(blockDepth,q),nearLight,weight);
}

float skyOpen(vec3 p, vec3 n){
  vec3 q=p+n*1.05;
  vec2 spot=(q.xz-skyExtent.xy)/skyExtent.zw;
  if(any(lessThan(spot,vec2(0.)))||any(greaterThan(spot,vec2(1.))))return .85;
  vec4 layers=texture2D(blockSky,spot);
  float y=q.y-localFloor+14.;
  float a=mix(layers.r,layers.g,clamp((y-15.)/3.,0.,1.));
  a=mix(a,layers.b,clamp((y-18.)/4.,0.,1.));
  return mix(a,layers.a,clamp((y-22.)/6.,0.,1.));
}

vec3 lampsAt(vec3 p, vec3 n){
  vec3 sum=vec3(0.);
  vec2 cell=(p.xz-skyExtent.xy)/4.;
  if(any(lessThan(cell,vec2(0.)))||any(greaterThanEqual(cell,skyExtent.zw/4.)))return sum;
  for(int side=0;side<2;side++){
    vec4 near=texelFetch(lampCells,ivec2(2*int(cell.x)+side,int(cell.y)),0);
    for(int k=0;k<4;k++){
      int i=int(near[k])-1;
      if(i<0)return sum;
      int columns=textureSize(lampBook,0).x/4;
      ivec2 address=ivec2(4*(i%columns),i/columns);
      vec4 spot=texelFetch(lampBook,address,0), tint=texelFetch(lampBook,address+ivec2(1,0),0), aim=texelFetch(lampBook,address+ivec2(2,0),0);
      vec3 d=spot.xyz-p;
      float r2=dot(d,d), reach=spot.w;
      if(r2>reach*reach)continue;
      vec3 l=d*inversesqrt(r2+.0001);
      float cone=aim.w< -1.?1.:smoothstep(aim.w,min(1.,aim.w+.55),dot(-l,aim.xyz));
      float window=1.-r2/(reach*reach);
      sum+=tint.rgb*cone*window*window/(r2+tint.w)*max(0.,dot(n,l)*.88+.12);
    }
  }
  return sum;
}

#ifndef LEAVES
float fittingShadow(vec3 p,vec3 n,inout vec3 color){
  float fade=1.-smoothstep(1.4,2.45,length(vRay));
  if(fade<=0.||contactCorner.w==0.)return 1.;
  int side=textureSize(contactMap,0).x;
  ivec3 cell=ivec3(floor((p-contactCorner.xyz)*contactCorner.w));
  if(any(lessThan(cell,ivec3(0)))||any(greaterThanEqual(cell,ivec3(side))))return 1.;
  vec4 near=texelFetch(contactMap,ivec2(cell.x,cell.y+side*cell.z),0);
  float occlusion=0., shade=0.;
  int columns=textureSize(lampBook,0).x/4;
  for(int k=0;k<4;k++){
    int i=int(near[k])-1;
    if(i<0)break;
    ivec2 addr=ivec2(4*(i%columns),i/columns);
    vec3 face=texelFetch(lampBook,addr+ivec2(2,0),0).xyz;
    if(dot(face,n)<.94)continue;
    vec4 mount=texelFetch(lampBook,addr+ivec2(3,0),0);
    vec3 delta=p-texelFetch(lampBook,addr,0).xyz+face*mount.x;
    float behind=-dot(delta,face);
    if(abs(behind)>.065)continue;
    vec3 tangent=vec3(face.z,0.,-face.x);
    vec2 d=vec2(dot(delta,tangent),delta.y);
    vec2 fromRim=d-vec2(0.,clamp(d.y,-mount.z,mount.z));
    float gap=length(fromRim)-mount.y;
    float lug=length(max(abs(d)-vec2(.018,mount.z+mount.y+.015),vec2(0.)));
    float weight=1.-smoothstep(.36,.46,length(d));
    float contact=.74*exp(-max(gap,0.)*34.)+.4*exp(-lug*96.);
    occlusion=max(occlusion,min(.82,contact)*weight);
    float along=dot(localSun,face);
    if(along<=0.)continue;
    vec2 ray=vec2(dot(localSun,tangent),localSun.y)/along;
    float h=clamp(-dot(fromRim,ray)/max(.0001,dot(ray,ray)),0.,mount.w);
    vec2 q=d+ray*h;
    q.y-=clamp(q.y,-mount.z,mount.z);
    float penumbra=.0025+.037*h;
    float mask=1.-smoothstep(mount.y-penumbra,mount.y+penumbra,length(q));
    shade=max(shade,weight*mask);
  }
  color*=1.-occlusion*fade;
  return 1.-shade*fade;
}

vec3 skyward(vec3 r){
  float h=clamp(r.y,0.,1.);
  vec3 day=mix(vec3(.78,.83,.86),vec3(.17,.36,.72),pow(h,.52));
  float c=clouded(r.xz/(h+.22)*1.7);
  day=mix(day,vec3(1.02,.95,.87),smoothstep(.44,.66,c)*.72);
  float west=max(0.,dot(normalize(r.xz+1e-4),vec2(0.,1.)));
  day+=vec3(.5,.33,.16)*pow(west,5.)*(1.-h);
  float skyline=smoothstep(.0,.13,r.y+.03*haze2(vec2(atan(r.x,r.z)*22.,2.)));
  day=mix(vec3(.24,.22,.19),day,skyline);
  vec3 dark=mix(vec3(.055,.06,.085),vec3(.012,.018,.04),h);
  return mix(day,dark*skyline,night);
}

#endif
vec3 brickwork(vec2 uv, float px, vec3 tint, float seed, float age){
  float course=.0677;
  float row=floor(uv.y/course);
  float header=step(5.5,mod(row,6.));
  float span=mix(.203,.1015,header);
  float x=uv.x/span+.5*mod(row,2.)+.13*mod(row,3.);
  vec2 cell=vec2(floor(x),row);
  vec2 h=dicePair(cell+seed*7.);
  float near=1.-smoothstep(.022,.085,px);
  vec2 q=vec2(abs(fract(x)-.5)*span,abs(fract(uv.y/course)-.5)*course);
  vec2 inner=vec2(span,course)*.5-vec2(.0048,.0052);
  float tooling=1.-smoothstep(.001,.004,px);
  float chips=haze2(uv*310.)*.63+haze2(uv*57.)*.37;
  q+=tooling*vec2(.0034*(chips-.49),.0037*(chips-.53)+.0013*sin(uv.x*85.));
  float aa=max(.00037,px*.75);
  float joint=max(smoothstep(inner.x-aa,inner.x+aa,q.x),smoothstep(inner.y-aa,inner.y+aa,q.y));
  float value=.74+.5*h.x;
  vec3 fired=tint*value;
  fired=mix(fired,tint*vec3(1.16,.86,.62),smoothstep(.72,.95,h.y)*.62);
  fired=mix(fired,tint*vec3(.5,.45,.43),smoothstep(.93,.98,h.x)*.75);
  fired=mix(fired,vec3(dot(fired,vec3(.4,.45,.15)))*vec3(1.06,.98,.9),.16+.2*h.y);
  fired*=.86+.28*haze2(uv*vec2(95.,130.));
  vec3 mortar=mix(vec3(.46,.42,.36),tint*.92,.42)*(.86+.24*haze2(uv*70.));
  float sand=haze2(uv*1050.);
  float pores=smoothstep(.65,.89,sand*.73+chips*.41);
  fired*=1.+tooling*((sand-.5)*.38-pores*.57);
  float edge=min(inner.x-q.x,inner.y-q.y);
  mortar*=1.+tooling*(.83*(sand-.72)+.32*(chips-.68));
  vec3 close=mix(fired,mortar,joint);
  close*=1.-tooling*.35*(1.-smoothstep(.0,.0015,abs(edge+.0002)));
  float broad=.93+.15*haze2(cell*vec2(.31,.5));
  vec3 c=mix(mix(tint,vec3(dot(tint,vec3(.4,.45,.15))),.22)*.95*broad,close,near);
  float detail=1.-smoothstep(.003,.012,px);
  vec2 lip=vec2(sign(fract(x)-.5)*smoothstep(inner.x-.006,inner.x,q.x),sign(fract(uv.y/course)-.5)*smoothstep(inner.y-.006,inner.y,q.y));
  relief=vec3(lip*.8+(vec2(haze2(uv*160.),haze2(uv*160.+9.))-.5)*.35,0.)*detail;
  relief.xy+=tooling*vec2(sand-.5,pores-.16)*.48;
  float streak=haze2(vec2(uv.x*2.6+seed,uv.y*.16))*.62+haze2(vec2(uv.x*9.,uv.y*.42))*.38;
  float grime=smoothstep(.48,.86,streak)*(.16+.5*age);
  c*=1.-grime*.55;
  c=mix(c,vec3(.62,.59,.53),smoothstep(.71,.9,clouded(uv*.55+seed))*.32*age);
  return c;
}

vec3 rusted(vec2 uv, vec3 tint, float age, float seed){
  float n=clouded(uv*2.1+seed*3.1), fine=clouded(uv*13.+seed);
  float bite=smoothstep(.62-.42*age,.78-.34*age,n*.72+fine*.33);
  vec3 rust=mix(vec3(.19,.085,.045),vec3(.42,.19,.075),fine*1.25);
  grit=mix(.62,.95,bite);
  shine=.18*(1.-bite);
  return mix(tint*(.82+.3*fine),rust,bite*min(1.,age*1.5));
}

#ifndef LEAVES
void nearestBox(vec3 o, vec3 inv, vec3 low, vec3 high, vec3 tint, inout float hit, inout vec3 tone, inout vec3 facing){
  vec3 a=(low-o)*inv, b=(high-o)*inv, enter=min(a,b), leave=max(a,b);
  float near=max(enter.x,max(enter.y,enter.z)), far=min(leave.x,min(leave.y,leave.z));
  if(near<0.||near>far||near>hit)return;
  hit=near; tone=tint;
  facing=near==enter.x?vec3(1.,0.,0.):near==enter.y?vec3(0.,1.,0.):vec3(0.,0.,1.);
}
void nearestTank(vec3 o, vec3 d, vec2 center, float radius, float low, float high, inout float hit, inout vec3 tone, inout vec3 facing){
  vec2 away=o.xz-center;
  float a=dot(d.xz,d.xz), b=dot(away,d.xz), c=dot(away,away)-radius*radius, root=b*b-a*c;
  if(root<0.)return;
  float near=(-b-sqrt(root))/a, y=o.y+d.y*near;
  if(near<0.||near>hit||y<low||y>high)return;
  hit=near;
  facing=vec3((away+d.xz*near)/radius,0.).xzy;
  float sheen=pow(abs(facing.x*.8+facing.z*.6),6.)+.6*pow(abs(facing.x*.5-facing.z*.86),12.);
  tone=vec3(.075,.08,.085)+vec3(.62)*sheen;
  tone*=1.-.6*line(fract((y-low)/1.7)-.5,.012,.01);
}
float facingLeg(float from, float step1, float turn){
  float cell=(from+46.-.62)/3.4, ahead=step1>0.?ceil(cell)+turn:floor(cell)-turn;
  return (ahead-cell)*3.4/step1;
}
vec3 taproom(vec3 p, vec3 ray, float lit, out float burning){
  const vec3 low=vec3(-46.7,15.25,-102.9), high=vec3(6.2,24.2,-88.3);
  vec3 d=vec3(abs(ray.x)<1e-4?1e-4:ray.x,abs(ray.y)<1e-4?1e-4:ray.y,abs(ray.z)<1e-4?1e-4:ray.z);
  vec3 inv=1./d, bound=max((low-p)*inv,(high-p)*inv);
  float hit=min(bound.x,min(bound.y,bound.z));
  vec3 q=p+d*hit, facing=vec3(0.,1.,0.), tone;
  burning=step(.5,lit);
  float day=0.;
  if(hit==bound.y)tone=d.y>0.?vec3(.045,.045,.048)+.05*line(fract(q.x/2.65)-.5,.03,.02):vec3(.12,.112,.105)*(.75+.5*haze2(q.xz*.9));
  if(hit==bound.y&&d.y<0.&&q.x<-29.){
    vec2 cell=vec2(fract((q.x+46.)/3.4)*3.4,fract((q.z+102.4)/3.3)*3.3);
    tone*=1.-.7*smoothstep(.3,.6,cell.x)*(1.-smoothstep(2.8,3.1,cell.x))*smoothstep(.35,.8,cell.y)*(1.-smoothstep(2.3,2.7,cell.y));
  }

  if(hit!=bound.y){
    bool side=hit==bound.z;
    float u=side?q.x:q.z;
    tone=mix(vec3(.13,.125,.12),vec3(.25,.18,.11),step(19.8,q.y))*(.8+.4*haze2(vec2(u,q.y)*1.4));
    facing=side?vec3(0.,0.,1.):vec3(1.,0.,0.);
    if(side){
      vec2 cell=vec2(fract((u+46.8)/5.3)*5.3,q.y);
      float pane=step(1.4,cell.x)*step(cell.x,3.9)*step(16.2,cell.y)*step(cell.y,19.);
      float bars=line(fract((cell.x-1.4)/.625)-.5,.44,.02)*line(fract((cell.y-16.2)/.7)-.5,.45,.02);
      day=pane*bars;
      tone=mix(tone,vec3(.03),pane);
    }
  }
  const vec3 yellow=vec3(.72,.42,.03), red=vec3(.45,.05,.035), oak=vec3(.23,.115,.055);
  nearestBox(p,inv,vec3(-37.6,20.7,-102.6),vec3(-36.9,21.8,-88.6),yellow,hit,tone,facing);
  nearestBox(p,inv,vec3(-35.7,20.7,-102.6),vec3(-35.,21.8,-88.6),yellow,hit,tone,facing);
  nearestBox(p,inv,vec3(-46.6,20.1,-102.7),vec3(6.,20.65,-102.3),red,hit,tone,facing);
  nearestBox(p,inv,vec3(-46.6,20.1,-88.9),vec3(6.,20.65,-88.5),red,hit,tone,facing);
  nearestBox(p,inv,vec3(-25.4,15.25,-101.5),vec3(-24.6,18.1,-93.6),oak,hit,tone,facing);
  nearestBox(p,inv,vec3(-27.8,15.25,-101.5),vec3(-27.,16.35,-92.4),oak*.7,hit,tone,facing);
  nearestBox(p,inv,vec3(-25.6,18.3,-99.6),vec3(-25.4,20.,-95.6),vec3(.24,.25,.25),hit,tone,facing);
  nearestBox(p,inv,vec3(-24.,15.25,-92.6),vec3(-20.4,17.6,-89.4),vec3(.03),hit,tone,facing);
  nearestBox(p,inv,vec3(-23.8,17.6,-92.4),vec3(-20.6,20.,-89.6),vec3(.3,.48,.03),hit,tone,facing);
  for(int i=0;i<6;i++){
    float x=-19.+float(i)*4.1;
    nearestTank(p,d,vec2(x,-98.6),1.25,16.1,20.9,hit,tone,facing);
  }
  q=p+d*hit;
  if(q.x<-25.38&&q.x>-25.45&&q.y<18.1){
    float taps=step(16.5,q.y)*step(q.y,17.4)*step(-99.,q.z)*step(q.z,-95.8);
    tone=mix(oak*(.55+.8*dice(vec2(floor(q.y*6.),floor(q.z*.8+floor(q.y*6.)*.37)))),vec3(.8,.5,.06),taps);
  }
  if(q.x<-25.55&&q.x>-25.65&&q.y>18.3){
    float row=floor((q.y-18.45)/.27), across=(q.z+99.4)/3.6;
    float label=step(.06,across)*step(across,.24)*step(.3,fract((q.y-18.45)/.27))*step(row,4.);
    vec3 beer=row<1.?vec3(.05,.45,.3):row<2.?vec3(.6,.04,.3):row<3.?vec3(.07,.35,.6):row<4.?vec3(.65,.07,.06):vec3(.8,.5,.06);
    tone=mix(tone,beer,label);
  }
  if(tone.g>.4&&tone.b<.1&&tone.r<.4){
    float along=facing.x>.5?q.z:q.x;
    tone*=.5+.5*step(.18,fract(along*5.))*step(.18,fract(q.y*5.));
  }
  float tableAt=(16.-p.y)*inv.y;
  if(tableAt>0.&&tableAt<hit){
    vec3 k=p+d*tableAt;
    vec2 cell=vec2(fract((k.x+46.)/3.4)*3.4,fract((k.z+102.4)/3.3)*3.3);
    if(k.x<-29.&&cell.x>.5&&cell.x<2.9&&cell.y>1.1&&cell.y<1.95){hit=tableAt;tone=oak*1.35*(.75+.5*step(.12,fract(cell.y*7.)));facing=vec3(0.,1.,0.);}
  }
  for(int i=0;i<2;i++){
    float along=facingLeg(p.x,d.x,float(i));
    if(along>0.&&along<hit){
      vec3 k=p+d*along;
      float across=fract((k.z+102.4)/3.3)*3.3;
      if(k.x<-29.&&k.y<16.&&k.y>15.25&&min(abs(across-1.2),abs(across-1.85))<.035){hit=along;tone=vec3(.02);facing=vec3(1.,0.,0.);}
    }
  }
  float seatAt=(15.72-p.y)*inv.y;
  if(seatAt>0.&&seatAt<hit){
    vec3 k=p+d*seatAt;
    vec2 cell=vec2(fract((k.x+46.)/3.4)*3.4,fract((k.z+102.4)/3.3)*3.3);
    if(k.x<-29.&&cell.x>.5&&cell.x<2.9&&(abs(cell.y-.62)<.15||abs(cell.y-2.43)<.15)){hit=seatAt;tone=oak;facing=vec3(0.,1.,0.);}
  }
  q=p+d*hit;
  vec2 shadeCell=vec2(fract((q.x+46.)/3.4)-.5,fract((q.z+102.4)/3.3)-.5);
  float pool=exp(-5.*dot(shadeCell,shadeCell))*smoothstep(19.4,18.6,q.y);
  float shaped=.62+.38*abs(facing.y)+.2*abs(facing.z);
  vec3 light=vec3(1.,.83,.6)*burning*(.16+.95*pool)*mix(.32,1.,night)+vec3(.8,.9,1.)*(1.-night)*(.12+.2*smoothstep(-88.,-102.,q.z)*step(q.y,18.));
  vec3 seen=tone*shaped*light*1.5+day*mix(vec3(.75,.8,.85),vec3(.012,.018,.04),night);
  float lampAt=(19.1-p.y)*inv.y;
  if(lampAt>0.&&lampAt<hit&&q.x<2.){
    vec3 k=p+d*lampAt;
    vec2 cell=vec2(fract((k.x+46.)/3.4)-.5,fract((k.z+102.4)/3.3)-.5)*3.35;
    float r=length(cell);
    if(r<.34)seen=mix(vec3(.3,.31,.3),vec3(3.2,2.5,1.6)*burning,step(r,.25));
  }
  return seen*exp(-hit*.012);
}
vec3 interior(vec3 p, vec3 n, vec3 ray, float mode, float lit, float seed, out float burning){
  bool alongX=abs(n.z)>.5;
  float u=alongX?p.x:p.z, du=alongX?ray.x:ray.z, dd=alongX?-ray.z*n.z:-ray.x*n.x;
  float bay=mode>2.5?3.6:mode>1.5?9.:5.4;
  float storey=mode>1.5&&mode<2.5?8.4:mode>2.5?2.95:4.05;
  float ground=mode>2.5?13.6:mode>1.5?13.3:14.25;
  float y=p.y-ground;
  vec2 cell=vec2(floor(u/bay),floor(y/storey));
  vec3 o=vec3(u-cell.x*bay,y-cell.y*storey,0.);
  float deep=mode>1.5&&mode<2.5?11.:6.2;
  vec3 d=vec3(du,ray.y,max(dd,.02));
  vec3 t=vec3((d.x>0.?bay-o.x:-o.x)/(abs(d.x)<1e-4?(d.x>0.?1e-4:-1e-4):d.x),(d.y>0.?storey-o.y:-o.y)/(abs(d.y)<1e-4?(d.y>0.?1e-4:-1e-4):d.y),deep/d.z);
  float hit=min(t.x,min(t.y,t.z));
  vec3 q=o+d*hit;
  float h=dice(cell+seed);
  burning=step(h,lit);
  vec3 wallTone=mode<.5?mix(vec3(.55,.53,.49),vec3(.38,.42,.44),h):mode<1.5?mix(vec3(.68,.67,.63),vec3(.035,.06,.21),step(.52,h)):mode<2.5?vec3(.36,.26,.16):mix(vec3(.62,.58,.5),vec3(.42,.47,.5),h);
  vec3 c;
  if(hit==t.y){
    if(d.y>0.){
      c=vec3(.62,.61,.58);
      float strip=line(fract(q.x/1.8)-.5,.055,.02)*step(.8,q.z)*step(q.z,deep-.6);
      if(mode>.5&&mode<1.5&&dice(cell+13.)>.4){
        float beam=max(line(fract(q.x/1.35)-.5,.055,.012),line(fract(q.z/1.35)-.5,.055,.012));
        c=mix(vec3(.74,.73,.7),vec3(.47,.3,.16),beam);
      }else c+=strip*(mode<2.5?2.6:.6)*burning*mix(.35,1.,night);
    }else c=mode<1.5?vec3(.42,.39,.35)*(.8+.4*haze2(q.xz*2.)):vec3(.22,.17,.12);
  }else if(hit==t.z){
    c=wallTone;
    if(mode>.5&&mode<1.5){
      float slats=smoothstep(.35,.5,abs(fract(q.x*7.)-.5)+.12);
      c=mix(c,mix(vec3(.2,.115,.05),vec3(.7,.48,.26),slats),step(dice(cell+2.),.6)*step(.8,q.x)*step(q.x,3.1));
    }
    float art=step(1.1,q.x)*step(q.x,2.7)*step(1.2,q.y)*step(q.y,2.3);
    c=mix(c,vec3(dice(cell+4.),dice(cell+5.),dice(cell+6.))*.55,art*step(.45,h)*(mode<.5||mode>2.5?1.:0.));
  }else c=mode>.5&&mode<1.5?vec3(.5,.36,.2)*(.8+.3*haze2(q.yz*4.)):wallTone*.8;
  float furnish=step(q.y,.78)*step(1.2,hit*d.z)*step(.35,haze2(vec2(u*1.7+cell.x*9.,seed)));
  if(hit==t.z)c=mix(c,vec3(.12,.1,.085),furnish*.75);
  float deskAt=(1.5+1.7*dice(cell+21.))/d.z;
  vec3 k=o+d*deskAt;
  if(deskAt<hit&&k.x>.2&&k.x<bay-.2&&mode<2.5){
    float unit=fract(k.x/1.75), top=step(abs(k.y-.75),.022), leg=step(k.y,.75)*step(min(unit,1.-unit),.018);
    float screen=step(.24,unit)*step(unit,.62)*step(.92,k.y)*step(k.y,1.27);
    float stand=step(abs(unit-.43),.02)*step(.75,k.y)*step(k.y,.92);
    float chair=step(.36,unit)*step(unit,.56)*step(.42,k.y)*step(k.y,.9);
    float leafy=mode>.5&&mode<1.5?step(.74,k.y)*step(k.y,.94+.3*haze2(vec2(k.x*13.,seed)))*step(haze2(k.xy*24.),.72)*step(.5,dice(cell+31.)):step(length(vec2((unit-.86)*1.75,k.y-1.02)),.17*(.6+.6*haze2(k.xy*21.)));
    if(mode>1.5){screen=0.;stand=0.;chair=step(.3,unit)*step(unit,.34)*step(k.y,1.02);leafy=0.;}
    c=mix(c,vec3(.33,.24,.15),max(top,leg));
    c=mix(c,vec3(.045,.05,.055),max(chair,stand));
    c=mix(c,mix(vec3(.05,.07,.09),vec3(.3,.42,.55),night*step(.6,dice(vec2(floor(k.x/1.75),seed)))),screen);
    c=mix(c,vec3(.07,.13,.035),leafy);
  }
  if(mode>.5&&mode<1.5){
    float planeAt=2.6/d.z;
    vec3 g=o+d*planeAt;
    vec2 orb=vec2(fract(g.x/1.8)-.5,(g.y-2.75)/1.8);
    float globe=1.-smoothstep(.10,.125,length(orb));
    float cord=line(orb.x,.006,.006)*step(.1,orb.y);
    if(planeAt<hit){ c=mix(c,vec3(.03),cord*.8); c=mix(c,vec3(1.,.86,.66)*mix(.95,4.6,night),globe); }
  }
  float fall=exp(-hit*d.z*.13);
  float daylight=(1.-night)*(.15+.5*exp(-hit*d.z*.45));
  vec3 lamp=(mode<.5?vec3(1.,.93,.8):mode<1.5?vec3(1.,.83,.6):mode<2.5?vec3(1.,.72,.4):vec3(1.,.74,.47));
  vec3 lightIn=vec3(daylight)+burning*lamp*mix(.11,.95,night)*fall;
  vec3 glass=c*lightIn+vec3(.004,.006,.01)*night;
  if(mode>2.5||mode<.5){
    float drop=dice(cell+11.);
    float shade=step(1.-drop*.62,o.y/storey)*step(.42,drop);
    vec3 blind=vec3(.66,.63,.56)*(.72+.28*step(.5,fract(o.y*16.)))*(vec3(.42)*(1.-night)+burning*lamp*.42*night);
    glass=mix(glass,blind,shade*step(.5,dice(cell+17.)));
  }
  return glass;
}

#endif
vec3 groundCover(vec2 uv, float px, vec3 tint, float seed, float age, float extra){
  float fineFade=1.-smoothstep(.004,.022,px);
  float broad=clouded(uv*.13+seed), mid=clouded(uv*.9+seed);
  float specks=haze2(uv*210.)*.55+haze2(uv*92.)*.45;
  vec3 c=tint*(.74+.34*broad+.2*mid);
  c*=mix(1.,.62+.76*specks,fineFade);
  float pebble=smoothstep(.78,.92,haze2(uv*130.+3.));
  c=mix(c,vec3(.44,.42,.38),pebble*fineFade*.5);
  vec2 cell=uv*mix(.28,.5,age);
  vec2 warp=vec2(clouded(cell*3.),clouded(cell*3.+8.))*.55;
  vec2 g=floor(cell+warp), f=fract(cell+warp);
  float d1=8., d2=8.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 o=vec2(float(i),float(j));
    vec2 r=o+dicePair(g+o+seed)-f;
    float d=dot(r,r);
    if(d<d1){d2=d1;d1=d;}else d2=min(d2,d);
  }
  float seam=sqrt(d2)-sqrt(d1);
  float aa=max(.004,px*.6);
  float cracked=(1.-smoothstep(.004*age,.004*age+aa,seam))*smoothstep(.5,.78,clouded(uv*.21+4.)+age*.3);
  c*=1.-cracked*.6*(1.-smoothstep(.02,.09,px));
  if(extra>.03){
    float worn=smoothstep(.03,.5,extra);
    float scab=clouded(uv*vec2(.34,.5)+seed*2.7)+.16*(haze2(uv*3.7)-.5)+.05*(haze2(uv*19.)-.5);
    float bare=smoothstep(.5,.525,scab), rim=smoothstep(.47,.5,scab)-bare;
    vec3 gravelly=vec3(.37,.335,.285)*(.62+.72*specks);
    c=mix(c*mix(1.,.72,worn),gravelly,bare*worn*(.55+.35*mid));
    c*=1.-.4*rim*worn;
  }
  c=mix(c,vec3(dot(c,vec3(.33,.45,.22)))*vec3(1.,.985,.95),.5);
  float oil=smoothstep(.72,.86,clouded(uv*.62+19.));
  c*=1.-.3*oil;
  relief=vec3((haze2(uv*170.)-.5),(haze2(uv*170.+5.)-.5),0.)*.8*fineFade;
  grit=.93-.14*oil;
  return c;
}

#ifdef HARDWARE
#include <hardware>
#endif

void signPaint(float kind,vec2 uv,vec3 tint,float seed,float age,float extra,out vec3 albedo){
  if(kind==9.){
    albedo=tint*.5;
    radiant=tint*mix(age*.35,extra*12.,night);
    grit=.4;
  }else{
    grit=.55+.3*clouded(uv*9.);
    albedo=tint*(.9+.16*clouded(uv*3.+seed));
  }
}

void botanical(float kind,vec3 tint,float seed,float age,vec3 p,float px,out vec3 albedo){
  albedo=tint;
#ifdef LEAVES
  if(kind==18.){
    vec3 q=p/.105, cell=floor(q);
    float keep=9., pick=0.;
    for(int i=0;i<2;i++){
      vec3 c=cell+(i==0?vec3(0.):sign(fract(q)-.5));
      float r=dice(c.xz+c.y*17.3), s=dice(c.zy+c.x*11.7);
      vec3 d=q-c-vec3(.25+.5*r,.25+.5*s,.25+.5*fract(r*7.));
      vec3 axis=normalize(vec3(cos(r*6.28),s*1.2-.6,sin(r*6.28)));
      float along=dot(d,axis);
      float size=length(d-axis*along)*1.75+abs(along)*.62;
      if(size<keep){keep=size;pick=r;}
    }
    if(keep>mix(.5,.9,smoothstep(.02,.09,px)))discard;
    albedo=tint*(.62+.75*pick)*(.8+.4*haze2(p.xz*.7+seed));
    grit=.72; bounce=1.;
  }
  else
#endif
  if(kind==19.){
    albedo=tint*(.6+.6*dice(vec2(age,seed)));
    grit=.85;
  }
  else if(kind==22.||kind==23.){
    float freckles=haze2((p.xz+p.y*.3)*850.+seed);
    albedo=tint*(.8+.42*freckles);
    grit=.76;
    radiant=albedo*(kind==22.?.27:.06)*(1.-night);
  }
  else if(kind==20.){
    float ridge=haze2(vec2((p.x+p.z)*34.,p.y*5.)), plate=clouded(vec2((p.x-p.z)*9.,p.y*3.));
    albedo=tint*(.5+.55*ridge+.35*plate);
    relief=vec3(ridge-.5,0.,0.)*1.4*(1.-smoothstep(.01,.05,px));
    grit=.97;
  }
}

void dress(out vec3 albedo){
  float kind=floor(vTrait.x+.5), seed=vTrait.y, age=vTrait.z/100., extra=vTrait.w/100.;
  vec3 n=normalize(vFace), p=vBlock;
  if(!gl_FrontFacing&&(kind<18.||kind>19.))n=-n;
  bool flat_=abs(n.y)>.7;
  vec2 uv=flat_?p.xz:(abs(n.x)>abs(n.z)?p.zy:p.xy);
  float px=max(length(dFdx(uv)),length(dFdy(uv)));
  vec3 tint=vPaint*vPaint;
  albedo=tint;
#ifdef HARDWARE
  dressHardware(kind,tint,seed,age,albedo);
#elif defined(PLANT)
  botanical(kind,tint,seed,age,p,px,albedo);
#elif defined(USE_MAP)
  signPaint(kind,uv,tint,seed,age,extra,albedo);
#else
  if(kind==1.){
    albedo=brickwork(uv,px,tint,seed,age); grit=.93;
  }else if(kind==2.||kind==13.){
    float fine=1.-smoothstep(.004,.02,px);
    float stain=clouded(uv*.7+seed), pores=haze2(uv*120.);
    albedo=tint*(.78+.36*stain)*mix(1.,.86+.26*pores,fine);
    if(flat_){
      float tread=clouded(uv*1.1+seed), spill=smoothstep(.6,.82,clouded(uv*.55+seed+9.));
      albedo*=1.-.3*age*smoothstep(.42,.8,tread)-.16*age*spill;
      float hair=abs(clouded(uv*.62+seed)-.5);
      albedo*=1.-.5*age*(1.-smoothstep(.0012,.0012+max(.0015,px*.35),hair))*(1.-smoothstep(.01,.05,px));
    }else albedo*=1.-.4*age*smoothstep(.5,.78,haze2(vec2(uv.x*2.3+seed,uv.y*.2)));
    relief=vec3(haze2(uv*140.)-.5,haze2(uv*140.+7.)-.5,0.)*.35*fine;
    if(extra>0.){
      float aa=max(.003,px*.7);
      vec2 grid=abs(fract(uv/extra+.5)-.5)*extra;
      albedo*=1.-.42*max(line(grid.x,.006,aa),line(grid.y,.006,aa))*(1.-smoothstep(.03,.12,px));
      albedo*=.94+.12*dice(floor(uv/extra+.5)+seed);
    }
    grit=.9;
  }else if(kind==3.){
    float pitch=extra>0.?extra:.076;
    float along=flat_?p.z:uv.x;
    float ribs=6.2832*along/pitch;
    float show=1.-smoothstep(pitch*.22,pitch*.7,px);
    relief=vec3(cos(ribs)*.72*show,0.,0.);
    if(flat_)relief=vec3(0.,cos(ribs)*.72*show,0.);
    albedo=tint*(.9+.17*sin(ribs)*show);
    float sheet=dice(vec2(floor(along/.82),floor((flat_?p.x:uv.y)/2.9)+seed));
    albedo*=.86+.24*sheet;
    float run=haze2(vec2(uv.x*3.1+seed,uv.y*.23))*.6+clouded(uv*1.7)*.4;
    float rust=smoothstep(.72-.42*age,.94-.36*age,run);
    albedo=mix(albedo,vec3(.26,.13,.07)*(.6+.8*haze2(uv*31.)),rust*min(1.,age*1.4));
    grit=mix(.52,.92,rust); shine=.35*(1.-rust);
  }else if(kind==4.){
    albedo=rusted(uv+p.xz*.31,tint,age,seed);
  }else if(kind==7.){
    float a=clouded(uv*1.5+seed), b=clouded(vec2(uv.x*3.6,uv.y*1.1)+seed*3.);
    albedo=mix(vec3(.36,.145,.045),vec3(.16,.075,.05),smoothstep(.35,.7,a));
    albedo=mix(albedo,vec3(.52,.24,.075),smoothstep(.5,.75,b)*.7);
    albedo=mix(albedo,vec3(.115,.115,.17),smoothstep(.56,.76,clouded(uv*.95+7.+seed))*.62);
    albedo*=.82+.36*haze2(uv*48.);
    grit=.82; shine=.12;
  }else if(kind==8.){
    float board=floor(uv.y/.14), grain=haze2(vec2(uv.x*2.2+board*9.,uv.y*78.));
    albedo=tint*(.7+.42*grain)*(.84+.3*dice(vec2(board,seed)));
    albedo*=1.-.5*line(fract(uv.y/.14)-.5,.0,.03)*0.;
    grit=.8;
  }else if(kind==6.){
    albedo=groundCover(uv,px,tint,seed,age,extra);
  }else if(kind==10.){
    float seams=line(fract(uv.x/1.95)-.5,.012,max(.004,px*.4));
    albedo=tint*(.76+.4*clouded(uv*.33+seed))*(1.-.2*seams);
    albedo*=1.-.24*smoothstep(.56,.72,clouded(uv*.17+3.));
    grit=.95;
  }else if(kind==11.){
    float flecks=haze2(uv*vec2(150.,170.))*.6+haze2(uv*63.)*.4;
    albedo=tint*(.62+.72*flecks)*(.88+.24*clouded(vec2(uv.x*1.2+uv.y*.9,uv.y*.5)));
    vec2 q=abs(fract(uv/vec2(1.5,.82))-.5)*vec2(1.5,.82);
    albedo*=1.-.5*max(step(.745,q.x),step(.405,q.y))*(1.-smoothstep(.004,.03,px));
    grit=.32; shine=.05;
  }else if(kind==12.){
    float wear=clouded(uv*7.+seed)*.62+haze2(uv*66.)*.38;
    if(wear<age*(.55+.5*clouded(uv*.6+2.)))discard;
    albedo=tint*(.8+.25*wear);
    grit=.85;
  }else if(kind==14.){
    vec2 cell=vec2(uv.x/.406+.5*mod(floor(uv.y/.203),2.),uv.y/.203);
    vec2 q=abs(fract(cell)-.5)*vec2(.406,.203);
    float aa=max(.002,px*.7);
    float joint=max(smoothstep(.198-aa,.198+aa,q.x),smoothstep(.0965-aa,.0965+aa,q.y));
    albedo=tint*(.86+.2*dice(floor(cell)+seed))*(.9+.18*haze2(uv*90.));
    albedo=mix(albedo,tint*.72,joint*(1.-smoothstep(.03,.12,px)));
    albedo*=1.-.35*age*smoothstep(.5,.8,haze2(vec2(uv.x*2.1,uv.y*.2)));
  }else if(kind==15.||kind==17.){
    float a=haze2(uv*34.), b=haze2(uv*15.+4.), c=clouded(uv*1.3);
    albedo=tint*(.42+.72*a*b+.55*c);
    if(kind==15.){
      vec2 sliver=uv*vec2(160.,260.);
      float scale=1.-smoothstep(.002,.01,px);
      float grit=haze2(sliver)+.54*haze2(sliver.yx*.52);
      albedo*=.82+scale*(grit-.84);
      albedo+=tint*vec3(.64,.51,.4)*smoothstep(.91,1.16,grit)*scale;
    }
    relief=vec3(a-.5,haze2(uv*34.+8.)-.5,0.)*1.5*(1.-smoothstep(.01,.05,px));
    grit=.98;
  }else if(kind==16.){
    float a=haze2(uv*vec2(82.,64.)), b=clouded(uv*.45+seed), c=clouded(uv*3.1);
    albedo=mix(tint,vec3(.33,.29,.13),smoothstep(.42,.72,b)*.55);
    albedo*=.45+.55*a+.6*c;
    relief=vec3(a-.5,haze2(uv*71.)-.5,0.)*1.7*(1.-smoothstep(.01,.06,px));
    grit=1.;
  }
  else if(kind>=18.&&kind<=23.&&kind!=21.){
    botanical(kind,tint,seed,age,p,px,albedo);
  }else if(kind==21.){
    vec2 q=vec2(uv.x+uv.y,uv.x-uv.y)/.075;
    vec2 g=abs(fract(q)-.5);
    float wire=.5-max(g.x,g.y);
    float thick=clamp(px/.075*.6,.035,.13);
    float stipple=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));
    if(px>.016?stipple>.36:wire>thick)discard;
    albedo=tint*.8;grit=.6;
  }
#ifndef LEAVES
  else if(kind==5.){
    vec3 ray=normalize(vRay);
    float burning;
    float mode=floor(age*100.+.5);
    vec3 inside=mode>3.5?taproom(p,ray,extra,burning):interior(p,n,ray,mode,extra,seed,burning);
    vec2 wave=vec2(haze2(uv*1.3+seed*5.),haze2(uv*1.3+seed*5.+31.))-.5;
    vec3 mirror=reflect(ray,normalize(n+.018*vec3(wave.x,wave.y,wave.x)));
    float fresnel=.055+.945*pow(1.-clamp(-dot(ray,n),0.,1.),5.);
    vec3 seen=skyward(mirror)*mix(.75,.5,night);
    float dust=smoothstep(.45,.8,clouded(uv*2.4+seed))*.05;
    bool ajar=mode>4.5;
    radiant=ajar?inside:mix(inside*mix(vec3(.82,.92,.9),vec3(1.),night),seen,min(1.,fresnel*2.1))+dust*(1.-night)*.5;
    albedo=vec3(ajar?0.:.012); grit=ajar?1.:.09;
  }
#endif
  else signPaint(kind,uv,tint,seed,age,extra,albedo);
#endif
}

vec3 raise(vec3 n){
  vec3 f=normalize(vFace);
  float kind=floor(vTrait.x+.5);
  if(kind==18.||kind==19.)return normalize(mat3(viewMatrix)*(blockTurn*f));
  if(!gl_FrontFacing)f=-f;
  vec3 u, v;
  if(abs(f.y)>.7){u=vec3(1.,0.,0.);v=vec3(0.,0.,1.);}
  else{u=abs(f.x)>abs(f.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);v=vec3(0.,1.,0.);}
  vec3 lifted=u*relief.x+v*relief.y;
  return normalize(n+mat3(viewMatrix)*(blockTurn*lifted));
}
