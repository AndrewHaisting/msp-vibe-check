in vec2 at;
uniform mat3 lookAlong;
layout(location=0) out vec4 color;

float cover(vec2 q){
  float bank=clouded(q*.7);
  return bank*.42+clouded(q*2.1+vec2(3.,9.))*.26+clouded(q*5.6)*.17+haze2(q*17.)*.09+haze2(q*37.)*.06;
}

void main(){
  vec3 ray=normalize(lookAlong*vec3(at,1.));
  const float radius=6371008.8;
  float eye=cameraPosition.y;
  float b=(radius+eye)*ray.y, c=eye*(2.*radius+eye);
  float hit=b*b-c;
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
    result=skyAt(vec3(ray.x,max(ray.y,0.),ray.z));
    float high=smoothstep(12000.,90000.,eye);
    float disk=smoothstep(.99996,.99999,dot(ray,sun));
    float veil=0.;
    if(ray.y>.015){
      vec2 q=ray.xz/(ray.y+.09);
      vec2 drift=q+vec2(clock*.0007,0.);
      float puff=cover(drift), toward=cover(drift+normalize(sun.xz+1e-4)*.09);
      veil=smoothstep(.5,.66,puff)*smoothstep(.015,.12,ray.y)*(1.-high);
      float edge=clamp(.62+(puff-toward)*5.5,.12,1.35);
      vec3 lit=sunColor*(.085*edge+.12*pow(max(0.,dot(ray,sun)),6.))+ambient[0]*(.75+.45*edge)+night*vec3(.022,.02,.024);
      result=mix(result,lit,veil*.86);
      vec2 grain=floor(ray.xz/(ray.y+.35)*210.);
      float star=step(.9985,dice(grain))*dice(grain+7.);
      result+=star*.03*smoothstep(-.06,-.2,sun.y)*(1.-veil);
    }
    result=mix(result,vec3(.0005),high*smoothstep(-.0,.2,ray.y));
    result+=sunColor*disk*60.*(1.-veil);
  }
  color=vec4(result*exposure,1.);
}
