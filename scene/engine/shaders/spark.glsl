in uvec4 lampAt;
in uvec4 flux;
uniform mat4 projectionMatrix, viewMatrix, modelMatrix;
uniform vec3 cameraPosition;
uniform float night, exposure, lens;
out vec3 glow;
void main(){
  vec4 grid=modelMatrix[0];
  float size=float(lampAt.w)/256.;
  vec3 energy=vec3(flux.rgb)/255.*exp2(float(flux.a)-128.);
  vec4 view=viewMatrix*vec4(vec3(lampAt.xyz)*grid.w+grid.xyz,1.);
  float far=max(.05,length(view.xyz)), metre=lens/far;
  float wide=clamp(size*metre*1.3,2.6,64.);
  float cover=wide*wide*.36/(metre*metre);
  glow=min(vec3(14.),energy/cover)*night*exposure*exp(-far*vec3(2.6e-5,3.5e-5,5.6e-5));
  view.xyz*=1.-min(.3,(size*.8+.02)/far);
  gl_Position=projectionMatrix*view;
  gl_PointSize=wide;
}
