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
vec3 taproomSeen(float lit, out float burning){
  const vec2 south=vec2(.85832,.51311);
  vec2 d=site.xz-vec2(-655.1,-2015.6);
  vec3 ray=normalize(site-cameraPosition);
  return taproom(vec3(dot(d,south),site.y,d.y*south.x-d.x*south.y),vec3(dot(ray.xz,south),ray.y,ray.z*south.x-ray.x*south.y),lit,burning);
}
