uniform vec3 cameraPosition, sun, sunColor;
uniform vec3 ambient[5];
uniform float night, clock, exposure, murk;
uniform vec3 skyTint, sunShift, skyShift;
float lampShare=1., polish=1.;
uniform sampler2D skyBook;
uniform highp sampler2DShadow sunDepth;
uniform vec4 cascades[CASCADES];
uniform mat3 sunTurn;
uniform float sunSpan;
uniform vec3 anchor;
uniform float spans[CASCADES];
uniform sampler2D nearLand, farLand, farGlow;
uniform vec4 landFrame, farFrame;
uniform highp sampler2D lampBook;
uniform highp usampler2D lampCells;
uniform highp usampler2D closeCells;
uniform vec4 lampFrame, closeFrame;

vec3 skyAt(vec3 ray){
  float up=clamp(ray.y,0.,1.);
  vec2 flatRay=normalize(ray.xz+vec2(1e-5)), to=normalize(sun.xz+vec2(1e-5));
  float angle=acos(clamp(dot(flatRay,to),-1.,1.))/3.14159265;
  vec2 size=vec2(textureSize(skyBook,0));
  vec3 c=textureLod(skyBook,(vec2(angle,sqrt(up))*(size-1.)+.5)/size,0.).rgb*skyTint;
  return c+night*(mix(vec3(.064,.095,.155),vec3(.004,.014,.046),1.-exp(-up*6.3))*.7+vec3(.097,.038,.019)*exp(-up*13.));
}

vec3 ambientAt(vec3 n){
  vec3 w=n*n;
  vec3 c=ambient[0]*(n.y>0.?w.y:0.)+(ambient[n.x>0.?1:2]*w.x+ambient[n.z>0.?3:4]*w.z)*1.05;
  return c+night*(vec3(.036,.052,.088)*(.6+.4*n.y)+vec3(.016,.012,.013));
}

float shadowed(vec3 p, vec3 n, float turnBy){
  vec3 q=sunTurn*(p-anchor);
  for(int i=0;i<CASCADES;i++){
    vec4 box=cascades[i];
    vec2 at=(q.xy-box.xy)/box.z;
    if(max(abs(at.x),abs(at.y))>.96)continue;
    float texel=box.z*2./sunSpan;
    vec3 lifted=sunTurn*(p+n*texel*2.4-anchor);
    at=(lifted.xy-box.xy)/box.z;
    float deep=(lifted.z-box.w)/spans[i]*-1.+.5-texel*.8/spans[i];
    if(deep>1.||deep<0.)continue;
    vec2 cell=vec2(float(i%3),float(i/3));
    vec2 grid=vec2(3.,2.);
    vec2 uv=(cell+at*.5+.5)/grid;
    float soft=clamp(.04/texel,1.15,7.);
    vec2 a=vec2(cos(turnBy),sin(turnBy))*soft/(sunSpan*grid), b=vec2(-a.y*grid.y/grid.x,a.x*grid.x/grid.y);
    float sum=texture(sunDepth,vec3(uv+a,deep))+texture(sunDepth,vec3(uv-a,deep))+texture(sunDepth,vec3(uv+b,deep))+texture(sunDepth,vec3(uv-b,deep));
    if(soft<1.2)return .25*sum;
    vec2 c=(a+b)*.42, d=(a-b)*.42;
    return .125*(sum+texture(sunDepth,vec3(uv+c,deep))+texture(sunDepth,vec3(uv-c,deep))+texture(sunDepth,vec3(uv+d,deep))+texture(sunDepth,vec3(uv-d,deep)));
  }
  return 1.;
}

vec4 landAt(vec2 xz, float radius){
  vec2 near=(xz-landFrame.xy)/landFrame.z+.5, far=(xz-farFrame.xy)/farFrame.z+.5;
  float edge=max(abs(near.x-.5),abs(near.y-.5))*2.;
  vec4 wide=textureLod(farLand,far,max(0.,log2(radius/farFrame.w)));
  if(edge>.98)return wide;
  return mix(textureLod(nearLand,near,max(0.,log2(radius/landFrame.w))),wide,smoothstep(.8,.98,edge));
}

float openSky(vec3 p, vec3 n, out vec3 bounced, out float wet){
  float hidden=0.;
  vec4 beside=landAt(p.xz+n.xz*1.4,1.);
  hidden+=.30*clamp((beside.a-p.y-.15)/2.2,0.,1.);
  vec4 around=landAt(p.xz+n.xz*5.,4.);
  hidden+=.32*clamp((around.a-p.y-.4)/6.,0.,1.);
  vec4 wide=landAt(p.xz+n.xz*18.,15.);
  hidden+=.3*clamp((wide.a-p.y-1.)/18.,0.,1.);
  wet=clamp(-around.r*8.,0.,1.);
  bounced=abs(mix(around.rgb,wide.rgb,.4));
  bounced*=1.-smoothstep(6.,60.,p.y-around.a);
  return 1.-hidden*.88;
}

vec3 lampLight(int i, vec3 p, vec3 n, float close){
  vec4 spot=texelFetch(lampBook,ivec2(0,i),0), glow=texelFetch(lampBook,ivec2(1,i),0), aim=texelFetch(lampBook,ivec2(2,i),0), run=texelFetch(lampBook,ivec2(3,i),0);
  float long2=dot(run.xyz,run.xyz);
  vec3 from=spot.xyz+(long2>1e-6?run.xyz*clamp(dot(p-spot.xyz,run.xyz)/long2,0.,1.):vec3(0.));
  vec3 d=from-p;
  float r2=dot(d,d), reach=spot.w, soft=aim.w>0.?aim.w:min(.6,reach*reach*.004);
  if(r2>reach*reach)return vec3(0.);
  vec3 l=d*inversesqrt(r2+1e-6);
  float cone=glow.w<=-1.?1.:smoothstep(glow.w,min(1.,glow.w+.55),dot(-l,aim.xyz));
  float window=1.-r2/(reach*reach);
  return (aim.w>0.?1.-close:1.)*glow.rgb*cone*window*window/(r2+soft)*max(0.,mix(1.,dot(n,l),aim.w>0.?.45:.88));
}

vec3 lampsAt(vec3 p, vec3 n){
  vec3 sum=vec3(0.);
  if(night<=0.)return sum;
  vec3 within=(p-closeFrame.xyz)/closeFrame.w, margin=min(within,32.-within);
  float close=smoothstep(0.,4.,min(margin.x,min(margin.y,margin.z)));
  vec2 cell=floor((p.xz-lampFrame.xy)/lampFrame.z);
  if(all(greaterThanEqual(cell,vec2(0.)))&&all(lessThan(cell,vec2(lampFrame.w))))
    for(int side=0;side<2;side++){
      uvec4 ids=texelFetch(lampCells,ivec2(int(cell.x)+side*int(lampFrame.w),int(cell.y)),0);
      for(int k=0;k<4;k++){ if(ids[k]==0u)break; sum+=lampLight(int(ids[k])-1,p,n,close); }
    }
  vec3 box=floor(within);
  if(close>0.)
    for(int side=0;side<2;side++){
      uvec4 ids=texelFetch(closeCells,ivec2(int(box.x)+32*int(box.y),int(box.z)+32*side),0);
      for(int k=0;k<4;k++){ if(ids[k]==0u)break; sum+=close*lampLight(int(ids[k])-1,p,n,0.); }
    }
  vec2 far=(p.xz-farFrame.xy)/farFrame.z+.5;
  float away=smoothstep(.36,.48,max(abs(p.x-lampFrame.x-lampFrame.z*lampFrame.w*.5),abs(p.z-lampFrame.y-lampFrame.z*lampFrame.w*.5))/(lampFrame.z*lampFrame.w));
  if(away>0.)sum+=away*textureLod(farGlow,far,0.).rgb*(.35+.65*max(0.,n.y));
  return sum*night;
}

vec3 airTone(){ return vec3(.386,.44,.497)*mix(skyShift,sunShift,.45)+night*vec3(.053,.067,.13); }
vec3 hazed(vec3 color, vec3 p){
  float depth=distance(p,cameraPosition)*murk;
  return mix(airTone(),color,exp(-depth*depth));
}

vec3 shade(vec3 p, vec3 n, vec3 smoothN, vec3 albedo, float rough, float metal, vec3 glow, float through){
  float turnBy=dice(gl_FragCoord.xy)*6.283;
  vec3 bounced; float wet;
  float open=openSky(p,smoothN,bounced,wet);
  float facing=dot(n,sun);
  float lit=sun.y>-.03&&(facing>0.||through>0.)?shadowed(p,smoothN,turnBy):0.;
  vec3 sunE=sunColor/3.14159;
  vec3 diffuse=ambientAt(n)*open+sunE*lit*(max(0.,facing)+through*max(0.,-facing*.7+.3));
  float under=.5-.5*n.y;
  vec3 sunGround=sunE*max(0.,sun.y)*.62+ambient[0]*1.4;
  diffuse+=bounced*sunGround*(under*(.2+.35*open)+(1.-open)*.6)*(1.-wet*.7);
  if(wet>0.&&sun.y>0.){
    vec3 mirrored=vec3(sun.x,-sun.y,sun.z);
    vec2 q=p.xz+sun.xz/max(sun.y,.12)*.0+p.y*vec2(.6,.4);
    float ripple=clouded(q*2.1+clock*vec2(.11,.07))+clouded(q.yx*3.7-clock*.13)-.86;
    float band=smoothstep(-.12,.2,ripple);
    diffuse+=wet*sunE*(.05+.4*pow(1.-sun.y,4.))*(.35+1.5*band)*max(0.,dot(n,-mirrored)*.8+.2)*under*2.;
  }
  if(lampShare>0.)diffuse+=lampShare*lampsAt(p,n);
  vec3 view=normalize(cameraPosition-p);
  vec3 base=mix(vec3(.04*polish),albedo,metal);
  vec3 halfway=normalize(view+sun);
  float a=max(.03,rough*rough), nh=max(0.,dot(n,halfway)), d=nh*nh*(a*a-1.)+1.;
  vec3 fresnel=base+(1.-base)*pow(1.-max(0.,dot(view,halfway)),5.);
  float nv=max(.05,dot(n,view));
  vec3 spec=sunColor*lit*max(0.,facing)*fresnel*a*a/(3.14159*d*d)*.25/max(.1,mix(nv,1.,a*.5));
  vec3 mirror=reflect(-view,n);
  float glance=pow(1.-nv,5.)*(1.-rough)*polish;
  vec3 seen=mix(bounced*sunGround,skyAt(vec3(mirror.x,max(.02,mirror.y),mirror.z)),smoothstep(-.12,.2,mirror.y));
  spec+=.6*seen*(base+(1.-base)*glance)*open*(1.-rough*.75);
  return albedo*(1.-metal)*diffuse+spec+glow;
}

vec3 shadeCrown(vec3 p, vec3 n, vec3 albedo, float openness){
  float turnBy=dice(gl_FragCoord.xy)*6.283;
  vec4 around=landAt(p.xz,4.);
  float open=1.-.34*clamp((around.a-p.y-.4)/6.,0.,1.);
  float lit=sun.y>-.03?shadowed(p,n,turnBy):0.;
  vec3 sunE=sunColor/3.14159;
  vec3 view=normalize(p-cameraPosition);
  float forward=pow(max(0.,dot(view,sun)),5.);
  float direct=clamp(.72+.42*dot(n,sun),.25,1.3)*(1.+forward*1.4);
  vec3 sky=ambientAt(vec3(0.,1.,0.))*clamp(.78+.3*n.y,.4,1.2)*(.15+.85*openness)*open;
  vec3 below=abs(around.rgb)*sunE*max(0.,sun.y)*.4*(.5-.5*n.y)*open;
  return albedo*(sky+below+sunE*direct*lit*(.35+.65*openness)+lampsAt(p,n)*1.2);
}

vec3 shadeLeaf(vec3 p, vec3 n, vec3 albedo, float through){
  float turnBy=dice(gl_FragCoord.xy)*6.283;
  vec4 around=landAt(p.xz+n.xz*4.,4.);
  float open=1.-.34*clamp((around.a-p.y-.4)/6.,0.,1.);
  float lit=sun.y>-.03?shadowed(p,n,turnBy):0.;
  float facing=dot(n,sun);
  vec3 sunE=sunColor/3.14159;
  vec3 diffuse=ambientAt(n)*open+sunE*lit*(max(0.,facing)+through*max(0.,-facing*.7+.3));
  diffuse+=abs(around.rgb)*(sunE*max(0.,sun.y)*.62+ambient[0]*1.4)*((.5-.5*n.y)*(.2+.35*open)+(1.-open)*.6);
  diffuse+=lampsAt(p,n);
  vec3 view=normalize(cameraPosition-p);
  float sheen=pow(1.-max(.05,dot(n,view)),5.);
  return albedo*diffuse+(ambient[0]*(.02+.1*sheen))*open+sunColor*lit*pow(max(0.,dot(n,normalize(view+sun))),12.)*.012;
}
