uniform highp sampler2DShadow partDepth;
uniform bool hasProjection;
uniform vec4 emitter;
uniform float halfTube;
varying vec3 vPart, vPartFace, vPartRay, vProjected;
flat varying float vPatina;

float bulbGlint=0.;

float partSun(){
  if(!hasProjection||vProjected.z<0.)return 1.;
  vec3 p=vec3(vProjected.xy,vProjected.z-.00054);
  vec2 stepUV=.8/vec2(textureSize(partDepth,0));
  return .25*(texture(partDepth,p+vec3(stepUV.x,0.,0.))+texture(partDepth,p-vec3(stepUV.x,0.,0.))
    +texture(partDepth,p+vec3(0.,stepUV.y,0.))+texture(partDepth,p-vec3(0.,stepUV.y,0.)));
}

void dressHardware(float kind,vec3 tint,float seed,float age,out vec3 albedo){
  vec3 p=vPart, n=normalize(vPartFace), ray=normalize(vPartRay);
  vec3 reflection=reflect(ray,n);
  vec3 mirror=reflect(normalize(vRay),normalize(vFace));
  vec3 env=skyward(blockTurn*mirror);
  float edge=pow(1.-clamp(-dot(ray,n),0.,1.),3.);
  float grain=haze2((p.xy+p.z*.48)*1150.+seed+vPatina);
  float scale=length(fwidth(p));
  float close=1.-smoothstep(.0007,.003,scale);
  float work=clouded(p.xy*18.+p.z*8.+vPatina);
  float ridge=clamp(length(fwidth(n))*.0005/max(scale,.00002),0.,1.);
  if(kind==26.){
    float thickness=clamp(dot(n,-ray),0.,1.);
    float grooves=.86+.14*abs(dot(n,normalize(vec3(-.5,1.,.3))));
    albedo=tint*grooves*(.55+.37*thickness);
    radiant=tint*(.06+night*mix(.53,1.36,thickness))*grooves;
    radiant+=env*(.042+.46*edge);
    grit=.19;
  }else if(kind==28.){
    float height=p.y-emitter.y;
    vec2 tangent=normalize(vec2(ray.z,-ray.x)+.000001);
    float u=dot(p.xz,tangent);
    float strokes=0.;
    for(int i=0;i<4;i++){
      float a=float(i)*1.570796+.28+height*12.;
      float strip=dot(vec2(cos(a),sin(a)),tangent)*.008;
      strokes+=line(strip-u,.0007,max(.00016,scale*.54))*(1.-smoothstep(.014,.019,abs(height+.001)));
    }
    bulbGlint=pow(max(.0,dot(mirror,localSun)),148.);
    float warm=.85+.23*fract(vPatina*2.9);
    albedo=tint*(.11+.18*edge);
    radiant=env*(.14+.66*edge);
    radiant+=vec3(1.,.43,.11)*warm*(.073+night*(.55+.8*(1.-edge)));
    radiant+=vec3(1.,.56,.13)*min(2.,strokes)*mix(.68,14.,night);
    grit=.14;
  }else{
    float worn=clamp(age*(.48+1.3*ridge)+.45*max(0.,n.y),0.,1.);
    float rough=work*.65+grain*.35;
    float chip=smoothstep(.81,.9,rough+.23*worn)*close;
    float stain=smoothstep(.65,.84,work+.27*age);
    vec3 rust=vec3(.205,.063,.018)*(.62+grain);
    float coated=kind==24.?1.:0.;
    float rubber=kind==27.?1.:0.;
    albedo=tint*mix(.84,1.1,grain)*(.84+.3*work);
    albedo=mix(albedo,rust,stain*.54*(1.-rubber));
    albedo=mix(albedo,mix(rust,vec3(.36,.31,.24),grain),chip*coated);
    float reflectivity=mix(.22,.095,coated)*(1.-rubber)+.018;
    shine=(1.-rubber)*mix(.7,.23,coated)*(1.-stain*.65);
    grit=clamp(.26+.12*grain+.14*coated+.32*stain+rubber*.24,.24,.94);
    radiant=env*reflectivity*(.47+.84*edge);
    vec3 d=emitter.xyz-p;
    d.y+=clamp(-d.y,-halfTube,halfTube);
    float r=max(.0001,length(d)), cover=clamp(emitter.w/r,0.,1.);
    vec3 l=d/r;
    float lit=max(.0,dot(l,n)+.35*cover);
    float highlight=smoothstep(sqrt(max(.0,1.-cover*cover))-.25,1.,dot(l,reflection));
    vec3 borrowed=vec3(1.,.54,.24)*cover*cover*(.17+2.65*night);
    radiant+=borrowed*(albedo*lit*2.+reflectivity*(highlight*4.+lit*.27));
  }
}
