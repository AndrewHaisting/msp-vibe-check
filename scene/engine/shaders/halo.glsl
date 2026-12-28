in vec4 lampAt, lampGlow, lampRun;
uniform mat4 projectionMatrix, viewMatrix;
uniform vec3 cameraPosition;
uniform float night, exposure, lens;
out vec3 tone;
void main(){
  float size=lampRun.w;
  vec4 view=viewMatrix*vec4(lampAt.xyz,1.);
  float far=max(.05,length(view.xyz)), angle=2.*size/far;
  float wide=max(size,.006*far);
  tone=lampGlow.rgb*mix(1.,.053,smoothstep(.192,.74,angle))*night*exposure*exp(-far*vec3(2.6e-5,3.5e-5,5.6e-5));
  view.xyz*=1.-min(.75,min(.6,.158*size)/far);
  gl_Position=size>0.?projectionMatrix*view:vec4(2.,2.,2.,1.);
  gl_PointSize=min(256.,wide*lens/far);
}
