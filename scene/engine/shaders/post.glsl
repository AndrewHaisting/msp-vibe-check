in vec2 at;
uniform sampler2D frameMap, bloomMap;
uniform float bloomGain;
layout(location=0) out vec4 color;
vec3 mapped(vec3 x){
  const mat3 into=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);
  const mat3 back=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
  x=into*x;
  x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);
  return clamp(back*x,0.,1.);
}
void main(){
  vec2 uv=at*.5+.5;
  vec3 c=texture(frameMap,uv).rgb+texture(bloomMap,uv).rgb*bloomGain;
  c=max(vec3(0.),mix(vec3(dot(c,vec3(.25,.6,.15))),c,1.14));
  c=mapped(c*1.25);
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  color=vec4(c+grain/255.,1.);
}
