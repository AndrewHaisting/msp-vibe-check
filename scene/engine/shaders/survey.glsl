uniform sampler2D meridian;
uniform float meridianReady;
uniform sampler2D streetChart;
uniform float streetReady;

vec3 streetGlow(vec2 xz, float steep){
  float ready=night*streetReady;
  if(ready<=0.)return vec3(0.);
  vec2 en=mat2(.5197,-.8543,-.8543,-.5197)*(xz-vec2(13.2,141.));
  float metres=max(20.,length(en)), texels=float(textureSize(streetChart,0).x);
  float footprint=length(vec3(xz.x,0.,xz.y)-cameraPosition)*.0011/max(.12,steep);
  float level=max(0.,log2(max(footprint*texels/(6.2831853*metres),.001)));
  float lamp=textureLod(streetChart,vec2(.5+atan(en.x+.00001,en.y)/6.2831853,log(metres/20.)/log(175000.)),level).r;
  return vec3(.95,.455,.17)*lamp*(.1+lamp*.42)*ready*smoothstep(130.,300.,metres);
}
vec3 surveyed(vec2 xz){
  if(meridianReady<.5)return vec3(-1.);
  vec2 en=mat2(.5197,-.8543,-.8543,-.5197)*(xz-vec2(13.2,141.));
  float footprint=max(length(dFdx(en)),length(dFdy(en)));
  float r=max(max(20.,length(en)),.45*footprint);
  vec2 uv=vec2(.5+atan(en.x+.00001,en.y)/6.2831853,log(r/20.)/log(175000.));
  vec2 dx=dFdx(uv), dy=dFdy(uv);
  dx.x-=round(dx.x);
  dy.x-=round(dy.x);
  vec3 c=max(vec3(0.),(textureGrad(meridian,uv,dx,dy).rgb-.065)*1.08);
  float l=dot(c,vec3(.23,.66,.11));
  return pow(max(vec3(.015),mix(vec3(l),c,1.31)),vec3(2.19));
}
