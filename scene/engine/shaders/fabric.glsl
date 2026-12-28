vec3 relief=vec3(0.);
float grit=.9, shine=0.;
vec3 radiant=vec3(0.), eyeLocal=vec3(0.);
vec2 groundSpot=vec2(0.);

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
  float aa=max(.0012,px*.75);
  float joint=max(smoothstep(inner.x-aa,inner.x+aa,q.x),smoothstep(inner.y-aa,inner.y+aa,q.y));
  float value=.74+.5*h.x;
  vec3 fired=tint*value;
  fired=mix(fired,tint*vec3(1.16,.86,.62),smoothstep(.72,.95,h.y)*.62);
  fired=mix(fired,tint*vec3(.5,.45,.43),smoothstep(.93,.98,h.x)*.75);
  fired=mix(fired,vec3(dot(fired,vec3(.4,.45,.15)))*vec3(1.06,.98,.9),.16+.2*h.y);
  fired*=.86+.28*haze2(uv*vec2(95.,130.));
  vec3 mortar=mix(vec3(.46,.42,.36),tint*.92,.42)*(.86+.24*haze2(uv*70.));
  vec3 close=mix(fired,mortar,joint);
  float broad=.93+.15*haze2(cell*vec2(.31,.5));
  vec3 c=mix(mix(tint,vec3(dot(tint,vec3(.4,.45,.15))),.22)*.95*broad,close,near);
  float detail=1.-smoothstep(.003,.012,px);
  vec2 lip=vec2(sign(fract(x)-.5)*smoothstep(inner.x-.006,inner.x,q.x),sign(fract(uv.y/course)-.5)*smoothstep(inner.y-.006,inner.y,q.y));
  relief=vec3(lip*.8+(vec2(haze2(uv*160.),haze2(uv*160.+9.))-.5)*.35,0.)*detail;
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


float strip(float p, float r, float aa){
  float a=clamp((p+r)/aa+.5,0.,1.), b=clamp((p-r)/aa+.5,0.,1.);
  return mix(a-b,2.*r,smoothstep(.55,1.,aa));
}
float bar(vec2 p, vec2 r, vec2 aa){ return strip(p.x,r.x,aa.x)*strip(p.y,r.y,aa.y); }

vec3 rooftop(vec3 p, vec2 room, float seed){
  float n=dice(vec2(seed,1.)), light=n*n;
  vec3 membrane=mix(vec3(.10,.099,.095),vec3(.48,.46,.42),light);
  vec3 aerial=surveyed(groundSpot);
  if(aerial.r>=0.)membrane=mix(membrane,vec3(dot(aerial,vec3(.23,.66,.11)))*vec3(.99,.985,.955),.39);
  vec2 aa=max(vec2(.01),fwidth(room));
  membrane*=1.04-.17*strip(fract(room.x/2.1)-.5,.018,aa.x/2.1)-.108*dice(floor(room*vec2(.48,.081))+seed);
  vec2 pitch=vec2(12.5,9.3), area=room/pitch+seed, tile=fract(area)-.5;
  float unit=dice(floor(area)+seed), bank=smoothstep(.57,.61,unit)*(1.-smoothstep(.09,.86,max(aa.x,aa.y)/pitch.y));
  membrane*=1.-.74*bank*bar(tile-vec2(.056,-.073),vec2(.131,.118),aa/pitch);
  float hood=bar(tile,vec2(.109,.084),aa/pitch);
  membrane=mix(membrane,vec3(.127+.32*hood)*(.86+.3*unit),bank*bar(tile,vec2(.127,.106),aa/pitch));
  return membrane*vec3(1.12,1.18,1.26);
}

vec3 clad(float kind, float seed, float age, float extra, vec3 tint, vec3 p, vec3 n, vec2 uv, float px, bool flat_){
  vec3 albedo=tint;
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
  }else if(kind==10.&&extra>.9){
    albedo=rooftop(p,uv,seed);
    grit=.95;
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
    relief=vec3(a-.5,haze2(uv*34.+8.)-.5,0.)*1.5*(1.-smoothstep(.01,.05,px));
    grit=.98;
  }else if(kind==16.){
    float a=haze2(uv*vec2(82.,64.)), b=clouded(uv*.45+seed), c=clouded(uv*3.1);
    albedo=mix(tint,vec3(.33,.29,.13),smoothstep(.42,.72,b)*mix(.55,.2,smoothstep(.05,.5,px)));
    albedo*=.45+.55*a+.6*c;
    relief=vec3(a-.5,haze2(uv*71.)-.5,0.)*1.7*(1.-smoothstep(.01,.06,px));
    grit=1.;
  }else if(kind==26.){
    albedo=rusted(uv,tint,.04+age*.2,seed);
    vec2 cell=fract(uv/.127)-.5;
    float stud=1.-smoothstep(.09,.17,length(cell));
    float near=1.-smoothstep(.02,.06,px);
    albedo*=mix(1.,.8+.45*stud,near);
    relief=vec3(cell*stud*2.4,0.)*near;
  }else if(kind==9.){
    float look=mod(seed,4.);
    vec3 dim=tint*age*.35;
    albedo=tint*.5;
    float facing=1.;
    if(look==2.){ albedo=vec3(.9)*(.96+.04*tint); facing=.44+.71*abs(dot(n,normalize(p-eyeLocal))); dim=vec3(.109,.085,.055); }
    if(look==3.){ albedo=mix(vec3(.72,.7,.62),tint,.42); dim=vec3(0.); }
    radiant=mix(dim,tint*extra*12.*facing,night);
    grit=.36;
  }else{
    grit=.55+.3*clouded(uv*9.);
    albedo*=.9+.16*clouded(uv*3.+seed);
    float chip=clouded(uv*4.7+seed)*.7+haze2(uv*41.)*.3;
    albedo*=1.-.35*age*smoothstep(.6,.72,chip);
  }
  return albedo;
}
