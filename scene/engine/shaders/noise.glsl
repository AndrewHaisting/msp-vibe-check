uniform sampler2D noiseBook;
float dice(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
vec2 dicePair(vec2 p){ return vec2(dice(p),dice(p+37.7)); }
float haze2(vec2 p){
  vec2 i=floor(p), f=p-i;
  return texture(noiseBook,(i+f*f*(3.-2.*f)+.5)/512.).r;
}
float clouded(vec2 p){ return texture(noiseBook,p/64.).g; }
float line(float d, float w, float aa){ return 1.-smoothstep(w-aa,w+aa,abs(d)); }

