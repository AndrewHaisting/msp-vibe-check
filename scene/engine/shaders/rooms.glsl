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

