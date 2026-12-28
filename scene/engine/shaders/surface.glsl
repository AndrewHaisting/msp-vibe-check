in vec3 ahead, face, tint;
vec3 site;
in vec3 along;
flat in vec4 trait;
flat in float frame;
layout(location=0) out vec4 color;

vec3 lookIn(vec3 p, vec3 n, vec3 ray, vec2 uv, float px, float age, float extra, float seed, vec3 tone){
  float burning;
  float mode=floor(age*100.+.5);
  vec3 inside;
  if(mode>3.5&&px<.16)inside=taproomSeen(extra,burning);
  else if(px<.16)inside=interior(p,n,ray,mode,extra,seed,burning);
  else inside=mix(vec3(.05,.052,.05)*(1.-night),vec3(1.,.72,.42)*.3*step(dice(floor(uv/vec2(3.6,3.4))+seed),extra),night);
  return inside;
}

vec3 frontage(float kind, float seed, vec2 room, vec3 base, vec3 n, out vec3 pane, out float clear){
  vec2 aa=max(vec2(.003),fwidth(room));
  vec2 id=floor(room), p=fract(room)-.5;
  float close=1.-smoothstep(.5,1.6,max(aa.x,aa.y));
  bool curtain=kind==3.||kind==7.||kind==8.;
  vec2 radius=curtain?vec2(.468,.412):(kind==2.?vec2(.344,.322):vec2(.285,.321));
  if(kind==6.)radius=vec2(.309,.462);
  if(kind==9.)radius=vec2(.438,.29);
  if(kind==10.)radius=vec2(.376,.407);
  if(kind==4.)radius=vec2(.462,.284);
  if(kind==1.)radius.x=.384;
  vec2 edge=smoothstep(radius+aa*.6,radius-aa*.6,abs(p));
  float area=4.*radius.x*radius.y;
  float window=mix(area,edge.x*edge.y,close);
  float sash=(1.-smoothstep(.012,.012+aa.x,abs(p.x)))*close;
  float ledge=(1.-smoothstep(.03,.03+aa.y,.5-abs(p.y)))*close;
  float band=mix(.5,dice(vec2(id.x,seed)),close);
  vec3 wall=base*(.9+.14*band)*(1.-.3*ledge);
  if(curtain)wall*=.5;
  float n1=mix(.5,dice(id+seed*3.1),close);
  float on=mix(.36,step(n1,kind==4.?.9:.36),close);
  vec3 warm=mix(vec3(1.,.63,.3),vec3(.9,.95,1.),curtain?.55*dice(vec2(id.y,seed)):.1*band);
  pane=warm*on*(.25+.6*fract(n1*7.3))*night+vec3(.018,.02,.022)*(1.-night)*(1.+3.*fract(n1*5.1)*close);
  clear=window*(1.-.8*sash)*(kind==4.?.15:1.);
  if(kind==4.)pane*=1.6;
  return wall;
}

vec4 laneMarks(vec2 at, float half_, float kind, vec3 base, vec2 uv, float px, out float cover){
  float u=at.x*half_, d=half_-abs(u);
  float aa=max(.004,fwidth(u)*.7);
  vec2 gx=dFdx(ahead.xz), gy=dFdy(ahead.xz);
  float ux=dFdx(u), uy=dFdy(u);
  float det=gx.x*gy.y-gx.y*gy.x;
  vec2 slope=abs(det)>1e-9?normalize(vec2(ux*gy.y-uy*gx.y,uy*gx.x-ux*gy.x)/det+1e-6):vec2(1.,0.);
  float s=dot(site.xz,vec2(-slope.y,slope.x));
  vec3 c=base;
  cover=1.;
  float line=0.; vec3 ink=vec3(.62,.6,.55);
  float dash=smoothstep(.0,.05,abs(fract(s/11.)-.5)-.36);
  float faded=1.-smoothstep(.05,.5,aa);
  if(kind>=33.||kind==1.||kind==5.||kind==6.){
    float lanes=kind>=33.?kind-32.:2.;
    float lane=2.*(half_-.4)/lanes;
    float k=(u+half_-.4)/lane, near=abs(k-floor(k+.5))*lane;
    bool middle=abs(k-floor(k+.5)-0.)<.5&&abs(floor(k+.5)-lanes*.5)<.1;
    bool outer=floor(k+.5)<.5||floor(k+.5)>lanes-.5;
    if(half_>2.6&&!outer){
      line=(1.-smoothstep(.06,.06+aa,middle?abs(near-.09):near))*(middle?1.:dash);
      if(middle)ink=vec3(.55,.33,.03);
    }
    c*=1.-.12*smoothstep(.9,.0,d);
  }else if(kind==0.||kind==3.||kind==31.||kind==8.){
    float joint=1.-smoothstep(.006,.006+aa,abs(fract(s/1.52)-.5)*1.52);
    c*=1.-.35*joint*faded;
  }else if(kind==30.){
    line=smoothstep(.0,.04,abs(fract(s/1.2)-.5)-.24);
  }
  float wear=clouded(uv*3.)*.6+haze2(uv*40.)*.4;
  line*=smoothstep(.28,.42,wear)*mix(.4,1.,faded);
  c=mix(c,ink,line);
  return vec4(c,1.);
}

void main(){
  float kind=trait.x, seed=trait.y, age=trait.z/100., extra=trait.w/100.;
  site=ahead+cameraPosition;
  vec3 ray=ahead;
  vec3 facet=cross(dFdx(ahead),dFdy(ahead));
  float breadth=length(facet);
  vec3 flatN=breadth>1e-12?facet/breadth:-normalize(ray);
  if(dot(flatN,ray)>0.)flatN=-flatN;
  vec3 n=dot(face,face)<.8?flatN:normalize(face);
#ifdef CUT
  if(dot(n,ray)>0.&&kind==21.)n=-n;
#else
  if(dot(n,flatN)<0.)n=-n;
#endif
  float c=cos(frame), s=sin(frame);
  vec3 p=vec3(site.x*c-site.z*s,site.y,site.x*s+site.z*c), m=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);
  eyeLocal=vec3(cameraPosition.x*c-cameraPosition.z*s,cameraPosition.y,cameraPosition.x*s+cameraPosition.z*c);
  bool flat_=abs(m.y)>.7;
  vec2 uv=flat_?p.xz:(abs(m.x)>abs(m.z)?p.zy:p.xy);
  if(!flat_&&max(abs(m.x),abs(m.z))<.97*length(m.xz))uv.x=dot(p.xz,normalize(vec2(-m.z,m.x)));
  float px=max(length(dFdx(uv)),length(dFdy(uv)));
  vec3 albedo=tint, look=normalize(ray);
  float through=0., metal=0.;
#ifdef GLASS
  vec3 inside; float clear=1.; vec3 wall=vec3(0.);
  if(kind==23.)wall=frontage(floor(seed/16.),mod(seed,16.),along.xy,tint,n,inside,clear);
  else inside=lookIn(p,m,vec3(look.x*c-look.z*s,look.y,look.x*s+look.z*c),uv,px,age,extra,seed,tint);
  vec2 wave=(vec2(haze2(uv*1.3+seed*5.),haze2(uv*1.3+seed*5.+31.))-.5)*(1.-smoothstep(.1,.6,px));
  vec3 mirror=reflect(look,normalize(n+.018*vec3(wave.x,wave.y,wave.x)));
  float fresnel=.055+.945*pow(1.-clamp(-dot(look,n),0.,1.),5.);
  if(kind==23.)fresnel=fresnel*.45+(floor(seed/16.)==3.||floor(seed/16.)>=7.?.16:.03);
  vec3 bounced; float wet;
  float open=openSky(site,n,bounced,wet);
  vec3 above=skyAt(vec3(mirror.x,max(.01,mirror.y),mirror.z));
  vec3 below=bounced*(sunColor/3.14*max(0.,sun.y)*.6+ambient[0]*1.4);
  vec2 far=site.xz+mirror.xz/max(.05,length(mirror.xz))*26.;
  vec4 across=landAt(far,12.);
  float skyline=smoothstep(-.1,.12,mirror.y-(across.a-site.y)/30.);
  vec3 seen=mix(mix(below,abs(across.rgb)*(sunColor/3.14*.3+ambient[0]),.6),above,skyline);
  float glint=pow(max(0.,dot(mirror,sun)),900.)*step(.0,sun.y);
  seen+=sunColor*glint*4.*shadowed(site,n,0.);
  vec3 result=mix(inside*mix(1.,.55,night),seen,min(1.,fresnel*1.7));
  if(kind==23.)result=mix(shade(site,n,n,wall,.85,0.,vec3(0.),0.),result,clear);
#else
  #ifdef DECAL
  if(kind==25.){
    float cover;
    albedo=laneMarks(vec2(along.x/127.5-1.,0.),along.y/8.,seed,tint,uv,px,cover).rgb;
    float grain=haze2(uv*92.)*.6+clouded(uv*.7)*.6;
    albedo*=.72+.46*mix(.5,grain,1.-smoothstep(.02,.2,px));
  }else if(kind==12.){
    float wear=clouded(uv*7.+seed)*.62+haze2(uv*66.)*.38;
    if(wear<age*(.55+.5*clouded(uv*.6+2.)))discard;
    albedo=tint*(.8+.25*wear);
  }
  #elif defined(CUT)
  vec2 q=vec2(uv.x+uv.y,uv.x-uv.y)/.075;
  vec2 g=abs(fract(q)-.5);
  float wire=.5-max(g.x,g.y);
  float thick=clamp(px/.075*.6,.035,.13);
  float stipple=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));
  if(px>.016?stipple>.36:wire>thick)discard;
  albedo=tint*.8;grit=.6;
  #else
  if(kind==22.){
    float dry=smoothstep(.0,.22,(along.z-127.)/127.), inland=smoothstep(20.,120.,along.x);
    float broad=clouded(site.xz*.021), mid=clouded(site.xz*.13), fine=mix(.5,haze2(site.xz*17.),1.-smoothstep(.01,.12,px));
    vec3 grass=mix(vec3(.052,.072,.021),vec3(.118,.135,.046),mid*.8+broad*.4)*(.7+.6*fine);
    vec3 soil=mix(vec3(.13,.105,.075),vec3(.24,.2,.145),mid)*(.75+.5*fine);
    albedo=mix(soil,grass,smoothstep(.36,.5,broad*.6+mid*.4+inland*.1));
    vec3 rock=mix(vec3(.21,.175,.13),vec3(.36,.31,.235),clouded(vec2(site.x+site.z,site.y*3.)*.3))*(.7+.5*haze2(vec2((site.x+site.z)*.7,site.y*5.)));
    albedo=mix(albedo,rock,smoothstep(.86,.7,n.y+.12*(mid-.5)));
    albedo=mix(albedo,vec3(.44,.36,.25)*(.8+.4*fine),smoothstep(.2,.8,along.y/100.));
    albedo*=mix(.55,1.,dry);
    vec3 aerial=surveyed(site.xz);
    if(aerial.r>=0.)albedo=mix(albedo,aerial*(.8+.4*fine),mix(.3,.92,smoothstep(.02,.5,px))*inland);
    grit=.95;
  }else albedo=clad(kind,seed,age,extra,tint,p,m,uv,px,flat_);
  metal=shine;
  #endif
  vec3 u, v;
  if(flat_){u=vec3(1.,0.,0.);v=vec3(0.,0.,1.);}
  else{u=abs(m.x)>abs(m.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);v=vec3(0.,1.,0.);}
  vec3 lifted=u*relief.x+v*relief.y;
  vec3 bumped=normalize(n+vec3(lifted.x*c+lifted.z*s,lifted.y,lifted.z*c-lifted.x*s));
  vec3 result=shade(site,bumped,n,albedo,grit,metal,radiant,through);
#endif
  color=vec4(hazed(result,site)*exposure,1.);
}
