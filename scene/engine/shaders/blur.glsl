in vec2 at;
uniform sampler2D frameMap;
uniform vec2 texel;
uniform float stage;
layout(location=0) out vec4 color;
vec3 row(vec2 uv, vec2 dx){ return .375*texture(frameMap,uv).rgb+.3125*(texture(frameMap,uv+dx).rgb+texture(frameMap,uv-dx).rgb); }
void main(){
  vec2 uv=at*.5+.5;
  if(stage<.5){
    vec3 c=min(vec3(12.),texture(frameMap,uv).rgb);
    color=vec4(c*smoothstep(.2226,.42,max(max(c.r,c.g),c.b)),1.);
  }else if(stage<1.5){
    vec2 a=texel*(2./3.), b=vec2(a.x,-a.y);
    color=vec4(.25*(texture(frameMap,uv+a).rgb+texture(frameMap,uv-a).rgb+texture(frameMap,uv+b).rgb+texture(frameMap,uv-b).rgb),1.);
  }else{
    vec2 dx=vec2(texel.x*1.2,0.), dy=vec2(0.,texel.y*1.2);
    color=vec4(.375*row(uv,dx)+.3125*(row(uv+dy,dx)+row(uv-dy,dx)),1.);
  }
}
