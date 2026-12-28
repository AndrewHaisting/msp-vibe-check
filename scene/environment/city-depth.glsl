uniform highp sampler2DShadow cityDepth;
uniform mat4 cityMatrix;
float cityLight(vec3 p) {
  vec3 q=(cityMatrix*vec4(p,1.)).xyz;
  float edge=max(abs(q.x),abs(q.y));
  if (edge>=1.) return 1.;
  q=q*.5+.5;
  q.z-=.000062;
  return mix(texture(cityDepth,q),1.,smoothstep(.92,1.,edge));
}
