in vec3 tone;
layout(location=0) out vec4 color;
void main(){
  vec2 offset=gl_PointCoord*2.-1.;
  float r=length(offset), air=pow(max(0.,1.-r),3.);
  float shine=.22*air+1.21*exp(-12.*r);
  float axis=min(abs(offset.x),abs(offset.y));
  shine+=.079*exp(-.12*axis*axis/(.00006+fwidth(r)*.004)-4.*r)*air;
  color=vec4(tone*shine,0.);
}
