float haze2(vec2 p){
  vec2 i=floor(p), f=p-i;
  return texture2D(noiseBook,(i+f*f*(3.-2.*f)+.5)/512.).r;
}
float clouded(vec2 p){ return texture2D(noiseBook,p/64.).g; }

uniform vec3 skySun;
vec3 skyward(vec3 r){
  float h=clamp(r.y,0.,1.);
  vec3 day=mix(vec3(.78,.83,.86),vec3(.17,.36,.72),pow(h,.52));
  float c=clouded(r.xz/(h+.22)*1.7);
  day=mix(day,vec3(1.02,.95,.87),smoothstep(.44,.66,c)*.72);
  float towardSun=max(0.,dot(normalize(r.xz+1e-4),normalize(skySun.xz+1e-4)));
  day+=vec3(.5,.33,.16)*pow(towardSun,5.)*(1.-h);
  float skyline=smoothstep(.0,.13,r.y+.03*haze2(vec2(atan(r.x,r.z)*22.,2.)));
  day=mix(vec3(.24,.22,.19),day,skyline);
  vec3 dark=mix(vec3(.055,.06,.085),vec3(.012,.018,.04),h);
  return mix(day,dark*skyline,night);
}
