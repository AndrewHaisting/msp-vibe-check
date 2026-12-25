// Paint, windshield, brightwork and lamps. Sample the same cloud field
// and roof plan used for the reflective glass on the surrounding blocks.
uniform vec3 toSun;
uniform float night;
uniform sampler2D cloudField, heights;
varying vec3 surfacePoint, face, site, forward;
varying vec4 coat;
varying float fade;

vec3 mirrorLight(vec3 ray, float roughness) {
  float h=clamp(ray.y,0.,1.);
  float sunward=dot(normalize(ray.xz+vec2(1.e-6)),normalize(toSun.xz));
  vec2 uv=vec2(atan(ray.x,-ray.z)*.159155+CLOUD_OFFSET,asin(h)*.63662);
  uv.y/=1.+CLOUD_STRETCH*(1.-uv.y)*smoothstep(0.,1.,sunward);
  vec3 raw=textureLod(cloudField,vec2(uv.x,1.-uv.y),3.+roughness*3.).rgb;
  float value=dot(raw,vec3(.213,.715,.072));
  float blue=smoothstep(-.01,.095,raw.b-raw.r);
  vec3 color=mix(vec3(1.25,.937,.751),vec3(.33,.655,1.21),blue);
  vec3 sky=color*clamp(pow(max(0.,value-.17)*1.39,3.6)*1.7,.18,3.7);
  sky=mix(sky,vec3(.087,.126,.21)*(.6+.45*value),night);
  vec3 street=mix(vec3(.25,.23,.21),vec3(.043,.035,.029),night);
  float edge=smoothstep(-.045,.082,ray.y);
  if (edge>.0 && ray.y<.63) {
    float reach=14.;
    for(int i=0;i<7;i++){
      vec3 p=site+ray*reach;
      vec2 q=(p.xz-vec2(400.,550.))*vec2(1.,-1.)/3072.+.5;
      vec4 roof=textureLod(heights,q,0.);
      if(roof.r*300.>p.y) {
        sky=mix(sky,(.052+roof.gba*roof.gba)*mix(.74,.16,night),.75-roughness*.49);
        break;
      }
      reach*=1.84;
    }
    // The nearest cables slip across the windshield before the horizon.
    if (site.z>-57. && site.z<244.) {
      vec2 wall=vec2(39.45,82.07)+site.z*.00455;
      vec2 t=(wall-site.x)/max(.08,abs(ray.x))*sign(ray.x);
      vec2 z=site.z+ray.z*t;
      vec2 c=15.74+.002564*(z-74.25)*(z-74.25);
      vec2 line=abs(site.y+ray.y*t-c);
      vec2 w=1.-smoothstep(.14,.36+roughness*.6,line);
      float shadow=dot(w,step(vec2(0.),t)*step(t,vec2(40.)));
      sky*=1.-.73*clamp(shadow,0.,1.);
    }
  }
  return mix(street,sky,edge);
}

// Reflections are strongest at the grazing angles. Under them the
// closest row of seats moves past a lighter window on the far side.
vec3 inside(vec3 v, bool bus){
  vec3 x=normalize(vec3(forward.z,0.,-forward.x));
  vec3 eye=vec3(dot(v,x),dot(v,cross(forward,x)),dot(v,forward));
  bool end=abs(dot(normalize(face),forward))>.26 && abs(eye.z)>.26;
  float behind=max(.18,abs(surfacePoint.z-coat.b));
  float reach=end ? min(1.15,behind)/abs(eye.z) : .429/max(.263,abs(eye.x));
  vec3 p=surfacePoint-eye*reach;
  float high=coat.r, belt=coat.g;
  float top=high+(bus?.315:.16);
  float row=coat.b;
  float interval=bus?1.191:1.07;
  float rowNum=end?0.:max(0.,floor(.5+(row-p.z)/interval));
  float depth=p.z-row+rowNum*interval;
  float hash=fract(.537*rowNum+step(0.,p.x)*.37);
  bool driver=rowNum<.5 && p.x>0.;
  float side=end ? abs(p.x)-(bus?.582:.396) : depth;
  float height=p.y-high+.05+hash*.093;
  float head=length(vec2((side-(hash-.62)*.107)*1.24,height));
  float shoulder=length(vec2(side*.862,height+.326));
  float body=min(head-.135,shoulder-.21);
  if(driver || (bus && hash>.49))
    body=min(body,max(abs(side)-.096,abs(height+.145)-.074));
  else body=1.;
  float seat=max(abs(side+.106)-.119,height+.169);
  if(bus && rowNum<.5 && p.x<0.)seat=1.;
  float d=1.-smoothstep(-.016,.039,min(seat,body));
  vec3 far=surfacePoint-eye*(reach*2.4);
  float opposite=smoothstep(belt-.09,belt+.061,far.y)*(1.-smoothstep(top-.089,top+.027,far.y));
  float glow=.58+.42*smoothstep(.03,.95,fract(far.z/interval));
  float lit=smoothstep(belt-.056,belt+.241,p.y);
  float bars=smoothstep(.001,.038,abs(fract(far.z/interval)-.44));
  vec3 window=mix(vec3(.028,.049,.064)*opposite*glow,
    vec3(.061,.048,.036)*glow*(bus?1.:.063),night)*(.36+.64*bars)*lit;
  vec3 figure=mix(vec3(.014,.016,.019),vec3(.028,.019,.016),step(-.19,height));
  vec3 cabin=vec3(.007,.011,.015)+window;
  return mix(cabin,figure*mix(1.,.47,night),.87*d);
}

void main(){
  if(fade<1. && fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>fade)discard;
  vec3 v=cameraPosition-site;
  float range=max(.001,length(v));
  v/=range;
  vec3 n=normalize(face);
  if(dot(v,n)<0.)n=-n;
  float light=min(cityLight(site),getShadowMask());
  float above=.62+.38*n.y;
  vec3 sun=vec3(2.12,1.58,1.04)*max(0.,dot(n,toSun))*light;
  vec3 day=vec3(.34,.41,.51)*above+sun;
  float span=mod(site.z-2.32+24.,48.)-24.;
  float pool=exp(-span*span*.0037);
  vec3 dusk=vec3(.044,.06,.119)*above+vec3(.47,.207,.068)*(.11+.89*pool)*(.37+.48*n.y);
  vec3 base=coat.rgb*mix(day,dusk,night);
  int mode=int(coat.a+.5);
  bool bus=mode==8;
  if(bus)mode=2;
  float lift=surfacePoint.y;
  float close=smoothstep(.0,.32,lift);
  float view=max(0.,dot(v,n));
  vec3 ray=reflect(-v,n);
  float align=max(0.,dot(ray,toSun));
  if(mode>=1 && mode<=3) {
    float roughness=mode==1 ? .68 : mode==2 ? .19 : .4;
    float sheen=pow(1.-view,4.);
    float spec=pow(align,162.+(1.-roughness)*480.)*(1.-night)*light;
    vec3 reflection=mirrorLight(ray,roughness);
    float strength=mode==1 ? .062+.48*sheen : mode==2 ? .182+.71*sheen : .65;
    if(mode==2) {
      base=vec3(.011,.018,.021)*mix(1.,.19,night);
      if(range<146.) base=mix(inside(v,bus),base,smoothstep(90.,146.,range));
    } else if(mode==1){
      float lift=smoothstep(.22,1.37,surfacePoint.y);
      float scoop=.963-.104*smoothstep(-.02,.23,n.y);
      base*=mix(.62,1.,lift)*mix(scoop,1.,smoothstep(.24,.38,n.y));
      strength*=.71+.47*lift;
    }
    if(mode==3)base*=.19;
    base=mix(base,reflection,strength)+vec3(1.,.796,.527)*spec*(mode==3?6.:2.);
    base+=vec3(1.,.51,.13)*night*pool*pow(max(.0,ray.y),28.)*.63;
  }else if(mode==4){
    float facing=pow(max(0.,dot(forward,v)),12.);
    base+=vec3(.93,.94,1.)*(.27+.57*facing+night*(3.76+20.*facing));
  }else if(mode==5){
    base+=vec3(1.,.009,.002)*(.09+night*(2.9+2.*max(0.,-dot(forward,v))));
  }else if(mode==6){
    base+=vec3(1.,.389,.023)*(.44+2.1*night);
  }else if(mode==7){
    base+=vec3(1.,.79,.48)*night*.59;
  }
  base*=.49+.51*close;
  float fog=range*HAZE;
  vec3 air=mix(vec3(.386,.44,.497),vec3(.053,.067,.13),night);
  gl_FragColor=vec4(mix(air,base,exp(-fog*fog)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
