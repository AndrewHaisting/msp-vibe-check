in vec2 at;
uniform sampler2D frameMap;
uniform vec2 run;
uniform float first;
layout(location=0) out vec4 color;
void main(){
  vec2 uv=at*.5+.5;
  vec3 c=vec3(0.);
  float w=0.;
  for(int i=-4;i<=4;i++){
    float g=exp(-float(i*i)*.12);
    vec3 s=min(texture(frameMap,uv+run*float(i)).rgb,vec3(24.));
    if(first>.5)s*=smoothstep(.7,2.2,max(s.r,max(s.g,s.b)));
    c+=s*g;
    w+=g;
  }
  color=vec4(c/w,1.);
}
