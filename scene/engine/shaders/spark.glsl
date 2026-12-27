in vec4 lampAt;
in vec3 energy;
uniform mat4 projectionMatrix, viewMatrix;
uniform vec3 cameraPosition;
uniform float night, exposure, lens;
out vec3 glow;
void main(){
  vec4 view=viewMatrix*vec4(lampAt.xyz,1.);
  float far=max(.05,length(view.xyz)), metre=lens/far;
  float wide=clamp(lampAt.w*metre*1.3,2.6,64.);
  float cover=wide*wide*.36/(metre*metre);
  glow=min(vec3(14.),energy/cover)*night*exposure*exp(-far*vec3(2.6e-5,3.5e-5,5.6e-5));
  view.xyz*=1.-min(.3,(lampAt.w*.8+.02)/far);
  gl_Position=projectionMatrix*view;
  gl_PointSize=wide;
}
