in vec3 site, face, tint;
in vec3 along;
flat in vec4 trait;
flat in float frame;
layout(location=0) out vec4 color;

uniform sampler2D mirrorMap;
uniform mat4 mirrorView;
uniform vec2 mirrorLevel;
float swell(vec2 p){
  vec2 wind=vec2(p.x*.92+p.y*.39,p.y*.92-p.x*.39);
  float gusts=.35+1.1*clouded(p*.031+clock*vec2(.021,.013));
  float chop=haze2(wind*vec2(.55,1.9)+clock*vec2(.22,.62))*.16+haze2(wind*vec2(1.3,4.1)-clock*vec2(.3,.95))*.06;
  return chop*gusts+clouded(p*.11+clock*vec2(.012,.008))*1.1+clouded(p*.47-clock*vec2(.03,-.02))*.42+haze2(p*vec2(1.6,2.2)+clock*vec2(.5,.31))*.075+haze2(p*4.7-clock*vec2(.6,-.9))*.022;
}

void main(){
  vec3 ray=site-cameraPosition;
  float far=length(ray);
  ray/=far;
  if(trait.x==27.){
    float fall=clouded(vec2((site.x-site.z)*.7,site.y*.16+clock*.55))+.5*haze2(vec2((site.x-site.z)*5.,site.y*.9+clock*4.));
    vec3 foam=mix(vec3(.3,.36,.37),vec3(.86,.89,.9),smoothstep(.35,.95,fall));
    vec3 n=normalize(face+vec3(0.,.4,0.));
    color=vec4(hazed(shade(site,n,n,foam,.6,0.,vec3(0.),.3),site)*exposure,1.);
    return;
  }
  float px=far*.0012/max(.06,-ray.y), e=max(.18,px);
  float h=swell(site.xz);
  vec2 slope=vec2(swell(site.xz+vec2(e,0.))-h,swell(site.xz+vec2(0.,e))-h)/e*.19/(1.+px*.5);
  vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
  vec3 mirror=reflect(ray,n);
  mirror.y=abs(mirror.y)+.004;
  float fresnel=.02+.98*pow(1.-max(0.,dot(-ray,n)),5.);
  fresnel=min(fresnel,.02+.75*pow(1.-max(0.,-ray.y),3.));
  vec3 seen=skyAt(mirror);
  vec4 at=mirrorView*vec4(site,1.);
  float held=mirrorLevel.y*(1.-smoothstep(.4,1.2,abs(site.y-mirrorLevel.x)));
  if(held>0.&&at.w>0.){
    vec2 uv=at.xy/at.w*.5+.5;
    uv+=vec2(slope.x*.35+slope.y*.2,-abs(slope.x+slope.y)*.8-(slope.y-slope.x)*.35)*min(.5,2.5/(1.+far*.06));
    uv=clamp(uv,vec2(.004),vec2(.996));
    vec3 glass=vec3(0.);
    for(int i=-2;i<=2;i++)glass+=textureLod(mirrorMap,uv+vec2(0.,float(i)*.0028),.6).rgb*.2;
    seen=mix(seen,glass,held);
  }
  float turnBy=dice(gl_FragCoord.xy)*6.283;
  float lit=sun.y>0.?shadowed(site,vec3(0.,1.,0.),turnBy):0.;
  float spread=mix(900.,120.,smoothstep(0.,60.,px*20.));
  vec3 glint=sunColor*pow(max(0.,dot(mirror,sun)),spread)*spread*.006*lit;
  vec3 bounced; float wet;
  float open=openSky(site,vec3(0.,1.,0.),bounced,wet);
  vec3 deep=tint*(sunColor/3.14*lit*max(0.,sun.y)+ambient[0]*1.6*open+.004);
  deep+=lampsAt(site,vec3(0.,1.,0.))*tint*.5;
  float shore=smoothstep(.62,.8,clouded(site.xz*.6+clock*.02))*.0;
  color=vec4(hazed(mix(deep,seen,fresnel)+glint*(fresnel+.03)+shore,site)*exposure,1.);
}
