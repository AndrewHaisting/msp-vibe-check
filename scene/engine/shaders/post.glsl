in vec2 at;
uniform sampler2D frameMap, smallGlow, mediumGlow, largeGlow;
uniform float dusk;
layout(location=0) out vec4 color;
vec3 film(vec3 light){
  light*=mix(.99,1.3,dusk);
  float l=dot(light,vec3(.24,.67,.09));
  light=mix(light,vec3(l),.017+.17*smoothstep(.75,4.,l));
  vec3 y=(light*(2.21*light+.192))/(light*(2.17*light+.92)+.32);
  y+=vec3(.0014,.0023,.0034)*(1.-smoothstep(.012,.072,l));
  y=mix(pow(max(vec3(0.),y),vec3(1.085,1.067,1.052)),y,dusk);
  return clamp(y,0.,1.);
}
void main(){
  vec2 uv=at*.5+.5;
  vec3 c=texture(frameMap,uv).rgb;
  vec2 a=vec2(mix(.43,.39,dusk))/vec2(textureSize(frameMap,0)), b=vec2(a.x,-a.y);
  vec3 soft=.25*(texture(frameMap,uv+a).rgb+texture(frameMap,uv-a).rgb+texture(frameMap,uv+b).rgb+texture(frameMap,uv-b).rgb);
  float luma=dot(soft,vec3(.24,.67,.09));
  float day=.34*(1.-.64*smoothstep(.05,.52,luma)), hot=.47*smoothstep(.055,.54,max(max(soft.r,soft.g),soft.b));
  c=mix(c,soft,mix(day,hot,dusk));
  if(dusk>0.)c+=.3*dusk*(.52*texture(smallGlow,uv).rgb+.27*texture(mediumGlow,uv).rgb+.22*texture(largeGlow,uv).rgb);
  c*=max(.74,1.-.125*dot(at,at));
  c=film(max(c,vec3(0.)));
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  color=vec4(c+(grain-.5)*.0055,1.);
}
