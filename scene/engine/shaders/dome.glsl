in vec2 at;
uniform mat3 lookAlong;
layout(location=0) out vec4 color;

uniform sampler2D cloudField;
uniform vec2 cloudFrame;

vec2 cloudAt(vec3 d){
  float h=max(0.,d.y);
  vec3 dir=normalize(d-vec3(.8,0.,-.56)*(.003*sin(.065*clock)+.0045*sin(.021*clock))*h);
  vec2 uv=vec2(atan(dir.x,-dir.z)/6.283185+cloudFrame.x,asin(max(0.,dir.y))*.63662);
  float facing=dot(normalize(dir.xz+vec2(1e-6)),normalize(sun.xz+vec2(1e-6)));
  uv.y/=1.+cloudFrame.y*(1.-uv.y)*smoothstep(0.,1.,facing);
  return vec2(uv.x,1.-uv.y);
}

vec2 unwrapped(vec2 step){ return vec2(step.x-round(step.x),step.y); }

vec3 photographed(vec2 uv, vec2 dx, vec2 dy){
  vec3 raw=textureGrad(cloudField,uv,dx,dy).rgb;
  float l=dot(raw,vec3(.2126,.7152,.0722));
  vec3 enc=clamp((l-.158)*1.25+(raw-l)/3.,0.,1.);
  return min(vec3(22.),2.*enc*enc/(1.001-enc*enc));
}

vec3 cloudySky(vec3 d, vec3 light){
  float h=max(0.,d.y), glare=pow(max(0.,dot(d,sun)),9.), horizon=exp(-h*11.);
  float blue=smoothstep(.1,.58,light.b-light.r);
  vec3 day=pow(light,vec3(1.31))*mix(vec3(1.18,.88,.69),vec3(.493,.694,1.016),blue)*.557;
  day=mix(day,vec3(1.8,1.17,.75),.31*horizon);
  day=day*mix(mix(skyShift,sunShift,.25+.55*glare),skyShift,blue)+vec3(1.,.54,.19)*glare*.32*sunShift;
  float cloud=dot(light,vec3(.24,.66,.10));
  vec3 dusk=mix(vec3(.064,.095,.155),vec3(.004,.014,.046),1.-exp(-h*6.3));
  dusk+=vec3(.097,.038,.019)*exp(-h*13.);
  dusk*=clamp(.32+.69*pow(cloud,1.65),.46,2.);
  dusk+=vec3(.028,.009,.006)*pow(max(.0,cloud-.98),1.3)*exp(-h*3.5);
  vec3 west=normalize(vec3(-.44534,.43101,.78475));
  dusk+=vec3(.09,.042,.018)*pow(max(0.,dot(d,west)),9.);
  return day+dusk*night;
}

void main(){
  vec3 ray=normalize(lookAlong*vec3(at,1.));
  const float radius=6371008.8;
  float eye=cameraPosition.y;
  float b=(radius+eye)*ray.y, c=eye*(2.*radius+eye);
  float hit=b*b-c;
  vec2 field=cloudAt(ray), dx=unwrapped(dFdx(field)), dy=unwrapped(dFdy(field));
  float r=length(ray-sun), pix=clamp(fwidth(r),.00003,.004);
  vec3 result;
  if(ray.y<0.&&hit>0.){
    float t=c/(-b+sqrt(hit));
    vec3 p=cameraPosition+ray*t;
    float down=t*t*(1.-ray.y*ray.y)/(2.*radius);
    p.y=min(p.y+down,0.);
    vec3 land=surveyed(p.xz);
    if(land.r<0.)land=vec3(.085,.09,.06);
    vec3 light=sunColor/3.14*max(0.,sun.y)+ambient[0]*1.7;
    float town=smoothstep(26000.,3000.,length(p.xz));
    vec3 shine=land*light+night*vec3(1.,.55,.25)*.05*town*smoothstep(.05,.3,dot(land,vec3(.4)))*step(.7,dice(floor(p.xz/45.)));
    result=hazed(shine,p);
    if(eye>20000.)result=mix(result,shine,smoothstep(20000.,200000.,eye));
  }else{
    float high=smoothstep(12000.,90000.,eye);
    result=high<1.?cloudySky(ray,photographed(field,dx,dy)):vec3(0.);
    float belt=(1.-smoothstep(0.,.137,ray.y))*(1.-smoothstep(850.,3750.,eye));
    result=mix(result,airTone(),belt*smoothstep(4.,35.,eye));
    result=mix(result,vec3(.0005),high*smoothstep(-.0,.2,ray.y));
    result+=vec3(1.,.86,.61)*((1.-smoothstep(.00464-pix,.00464+pix,r))*24.+.00018/(.000041+r*r))*sunShift;
  }
  color=vec4(result*exposure,1.);
}
