uniform highp sampler2DArray probes, floorShade;
uniform int firstRoom, roomCount;

float occlusionAt(vec3 p){
  int columns=textureSize(lampBook,0).x/4;
  for(int i=0;i<roomCount;i++){
    int key=firstRoom+i;
    ivec2 address=ivec2(4*(key%columns),key/columns);
    vec3 low=texelFetch(lampBook,address,0).xyz;
    if(abs(p.y-low.y)>.027)continue;
    vec3 high=texelFetch(lampBook,address+ivec2(1,0),0).xyz;
    vec2 uv=(p.xz-low.xz)/(high.xz-low.xz);
    if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.))))
      return texture(floorShade,vec3(uv,float(i))).r;
  }
  return 1.;
}

vec3 reflectionAt(vec3 p,vec3 ray){
  int columns=textureSize(lampBook,0).x/4;
  for(int i=0;i<roomCount;i++){
    int key=firstRoom+i;
    ivec2 address=ivec2(4*(key%columns),key/columns);
    vec3 low=texelFetch(lampBook,address,0).xyz;
    vec3 high=texelFetch(lampBook,address+ivec2(1,0),0).xyz;
    if(any(lessThan(p,low))||any(greaterThan(p,high)))continue;
    vec3 toward=step(vec3(0.),ray);
    vec3 t=mix(p-low,high-p,toward)/max(abs(ray),vec3(.00001));
    float next=min(min(t.x,t.y),t.z);
    vec3 q=clamp((p+ray*next-low)/(high-low),0.,1.);
    vec2 uv=t.x==next?q.zy:t.y==next?q.xz:q.xy;
    float face=t.x==next?toward.x:t.y==next?2.+toward.y:4.+toward.z;
    vec2 size=vec2(textureSize(probes,0).xy)*vec2(1.,1./6.);
    uv=(uv*(size-1.)+.5)/size;
    vec4 sampleColor=texture(probes,vec3(uv.x,(uv.y+face)/6.,float(i)));
    vec3 wall=sampleColor.rgb*sampleColor.rgb;
    vec3 ambient=mix(vec3(.22,.29,.43),vec3(.146,.125,.108),night);
    vec3 opening=mix(vec3(1.12,1.24,1.46),vec3(.009,.018,.047),night);
    float horizon=smoothstep(-.3,.25,ray.y);
    return mix(wall*ambient,opening*(.63+.36*horizon),sampleColor.a);
  }
  return skyward(ray);
}

vec3 stainless(vec3 p,vec3 n,vec3 tint,float seed){
  vec3 v=normalize(vRay);
  vec3 r=reflect(v,n);
  float streak=haze2(vec2(p.y*63.,dot(p.xz,vec2(.19,.28))+seed));
  float finish=clouded(p.xy*2.2+seed);
  r.y*=.62;
  r.xz+=vec2(.009,.015)*(finish-.5);
  vec3 reflected=reflectionAt(p,r);
  float edge=1.-abs(dot(n,v));
  radiant=reflected*(.63+.25*edge)*(.93+.14*streak)*mix(tint,vec3(1.),.68);
  shine=.85;
  grit=.31+.13*streak;
  return tint*.78;
}
