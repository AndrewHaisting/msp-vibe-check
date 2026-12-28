in vec3 site, face, tint;
in vec3 along;
flat in vec4 trait;
flat in float frame;
layout(location=0) out vec4 color;

uniform sampler2D mirrorMap;
uniform mat4 mirrorView;
uniform vec2 mirrorLevel;
uniform sampler2D ripples;

vec2 packet(vec2 q, vec2 direction, float span, float speed, float footprint){
  mat2 turn=mat2(direction,vec2(-direction.y,direction.x));
  float phase=.164*clock;
  vec2 ages=fract(vec2(phase,phase+.5)), weights=normalize(.5-.5*cos(ages*6.283185));
  vec2 uv=(q*turn-vec2(speed*clock,0.))/span, drift=(ages.x-.5)*vec2(.9,.12)/span;
  float level=max(0.,log2(174.*footprint/span));
  vec2 one=textureLod(ripples,uv-drift,level).rg, two=textureLod(ripples,uv+drift+vec2(.19,.32),level).rg;
  return turn*((one*255.-128.)*weights.x+(two*255.-128.)*weights.y)/32.;
}

vec2 waves(vec2 p, float footprint, out float rough){
  vec2 field=texture(ripples,p/816.).ba*8.-4., slick=texture(ripples,p/315.+vec2(-.004,.0014)*clock).ba*8.-4.;
  vec2 q=p-clock*vec2(.45,-.067)+.114*field;
  float gust=.5+.5*sin(clock*.23-p.x*.021+field.x*.9);
  float fine=smoothstep(-.44,1.51,slick.x*.45+field.y*.42+gust*.97);
  float wind=.1+1.02*fine, energy=.43+.24*gust+.43*fine;
  vec2 broad=packet(q,vec2(.94,-.34),31.7,1.51,footprint)*.007+packet(q,vec2(-.34,-.94),12.3,.82,footprint)*.009;
  vec2 small=packet(q,vec2(.88,-.475),4.36,.45,footprint)*.022+packet(q,vec2(.969,-.247),1.465,.237,footprint)*.027;
  vec4 unresolved=smoothstep(.078,.46,footprint/vec4(1.58,.615,.218,.073));
  vec4 sigma=vec4(.007*energy,.009*energy,.022*wind,.027*wind);
  rough=sqrt(dot(sigma*sigma,unresolved)+.00014);
  return broad*energy+small*wind;
}

vec2 framed(vec4 clip){ return .5+.5*clip.xy/max(.0001,clip.w); }

vec3 mirrored(vec3 ray, float rough, float sine){
  vec2 here=framed(mirrorView*vec4(site,1.)), away=framed(mirrorView*vec4(ray,0.));
  vec2 at=mix(here,away,.86);
  vec2 smear=vec2(0.,1.2*min(.62*sine,.67*rough));
  float level=clamp(log2(.01+float(textureSize(mirrorMap,0).y)*smear.y*.33),.3,4.6);
  vec3 seen=.3*textureLod(mirrorMap,at,level).rgb;
  seen+=.235*(textureLod(mirrorMap,at+smear*.6,level).rgb+textureLod(mirrorMap,at-smear*.6,level).rgb);
  return seen+.115*(textureLod(mirrorMap,at+smear*1.4,level).rgb+textureLod(mirrorMap,at-smear*1.4,level).rgb);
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
  float sine=max(.02,-ray.y);
  float across=length(dFdx(site)), down=length(dFdy(site));
  float footprint=min(pow(down,.82)*pow(across,.18),.256+far*.00062);
  float rough;
  vec2 slope=waves(site.xz,footprint,rough);
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 mirror=reflect(ray,n);
  mirror.y=abs(mirror.y)+.002;
  float fresnel=.0203+.9797*pow(1.-clamp(dot(-ray,n),0.,1.),5.);
  float held=mirrorLevel.y*(1.-smoothstep(.4,1.2,abs(site.y-mirrorLevel.x)));
  vec3 seen=held<1.?skyAt(mirror):vec3(0.);
  if(held>0.)seen=mix(seen,mirrored(mirror,rough,sine),held);
  seen*=mix(vec3(.73,.88,1.),vec3(.78,.84,.88),night);
  float turnBy=dice(gl_FragCoord.xy)*6.283;
  float lit=sun.y>0.?shadowed(site,vec3(0.,1.,0.),turnBy):0.;
  float spread=mix(900.,120.,smoothstep(.0,.02,rough));
  vec3 glint=sunColor*pow(max(0.,dot(mirror,sun)),spread)*spread*.006*lit;
  vec3 bounced; float wet;
  float open=openSky(site,vec3(0.,1.,0.),bounced,wet);
  float silt=clamp(.35+.12*(texture(ripples,(site.xz-vec2(.45,-.067)*clock)/361.).a*8.-4.),0.,1.);
  vec3 body=tint*mix(vec3(.98,.7,.42),vec3(.62,.41,.29),silt);
  float aloft=smoothstep(98.,215.,max(far*.115,cameraPosition.y));
  body=mix(body,vec3(.036,.052,.06),aloft*.85);
  vec3 deep=body*(sunColor/3.14*lit*max(0.,sun.y)+ambient[0]*1.6*open+.004);
  deep+=lampsAt(site,vec3(0.,1.,0.))*body*.5;
  color=vec4(hazed(mix(deep,seen,fresnel)+glint*(fresnel+.03),site)*exposure,1.);
}
