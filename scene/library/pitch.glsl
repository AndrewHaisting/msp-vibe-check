float lineWidth(float d, float aa) {
  float narrow=min(aa,.052);
  return (1.-smoothstep(.052-narrow,.052+aa,abs(d)))*narrow/aa;
}
vec3 naturalTurf(vec2 p, vec2 noise, vec2 dust, float pebble) {
  vec2 q=abs(p);
  vec2 pixel=fwidth(p);
  float aa=max(.001,.52*max(pixel.x,pixel.y));
  float line=abs(max(q.x-52.,q.y-25.6));
  if (q.y<25.6 && q.x<52.){
    line=min(line,q.x);
    line=min(line,abs(length(q)-9.15));
    line=min(line,abs(max(35.5-q.x,q.y-20.16)));
    line=min(line,abs(max(46.5-q.x,q.y-9.16)));
    float radius=length(q-vec2(41.,0.));
    if(q.x<35.5)line=min(line,abs(radius-9.15));
    line=min(line,max(0.,min(radius,length(q))-.115));
    line=min(line,abs(length(q-vec2(52.,25.6))-1.));
  }
  float stripe=smoothstep(-.32,.32,cos(p.x*.664));
  vec3 sod=mix(vec3(.081,.146,.025),vec3(.104,.177,.031),stripe);
  float crease=length((q-vec2(51.,.12))*vec2(.75,.328));
  float wear=1.-smoothstep(.14,1.87,crease+.39*noise.x);
  sod=mix(sod,vec3(.232,.183,.081),.54*wear);
  return mix(sod,vec3(.718,.734,.628),lineWidth(line,aa)*clamp(.85+.32*dust.y+.24*pebble,.56,1.));
}
