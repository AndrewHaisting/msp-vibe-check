uniform vec3 sun;
uniform sampler2D sky,grain;
uniform float night, presence;
varying vec3 p,n,sheet;
float randomPlate(vec2 cell){
  vec3 v=fract(cell.xyx*vec3(.1173,.1257,.2017));
  v+=dot(v,v.yzx+21.7);
  return fract((v.x+v.z)*v.y);
}
vec3 surroundings(vec3 ray,float blur){
  float up=max(ray.y,0.);
  float v=asin(clamp(up,0.,1.))*.63662;
  float facing=dot(normalize(ray.xz+vec2(1e-7)),normalize(sun.xz));
  v/=1.+CLOUD_STRETCH*(1.-v)*smoothstep(0.,1.,facing)*(1.-night);
  float heading=atan(ray.x,-ray.z)/6.283185;
  vec3 image=textureLod(sky,vec2(heading+CLOUD_OFFSET-.041*night,1.-v),blur).rgb;
  float lum=dot(image,vec3(.2126,.7152,.0722));
  vec3 e=clamp((lum-.158)*1.25+(image-lum)/3.,0.,1.);
  vec3 skyColor=min(vec3(3.3),1.18*e*e/(1.02-e*e))*vec3(.855,.952,1.08)+vec3(.017,.035,.062);
  skyColor=mix(skyColor,vec3(.042,.084,.157)*(.39+lum),night);
  float low=smoothstep(-.56,.115,ray.y);
  float landscape=textureLod(grain,vec2(heading*1.24,.025*ray.y),3.8).r;
  float bank=.26*(landscape-.48)-.0024*(p.y-9.)+.081;
  float horizon=1.-smoothstep(.001,.18,abs(ray.y-bank));
  vec3 land=mix(vec3(.266,.207,.146),vec3(.025,.041,.062),low)*(.69+.62*landscape);
  land+=vec3(.165,.086,.026)*smoothstep(.5,.73,landscape);
  land*=mix(1.,.075,night);
  vec3 edge=mix(vec3(.143,.121,.102),vec3(.097,.055,.034),night);
  return mix(land,skyColor,smoothstep(bank-.068,bank+.074,ray.y))+edge*horizon;
}
void main(){
  #include <reveal_test>
  vec2 uv=sheet.xy/vec2(.645,1.346);
  vec2 seam=fract(uv+.019)-.5;
  vec2 edge=.5-abs(seam);
  vec2 aa=max(vec2(.001),fwidth(uv));
  float close=1.-smoothstep(.17,.91,aa.x+aa.y);
  float id=randomPlate(floor(uv+.019));
  vec3 face=normalize(n)*(gl_FrontFacing?1.:-1.);
  vec2 rolling=texture2D(grain,sheet.xy*vec2(.133,.059)).ba-.5;
  vec2 warp=sin(seam*6.2832+id*2.7)*(.009+.025*id)+seam*(.016+.023*id)+.106*rolling;
  warp.y=.56*warp.y+(id-.49)*.022;
  vec3 tangent=normalize(cross(vec3(.0001,1.,.0001),face));
  vec3 normal=normalize(face+close*(tangent*warp.x+cross(face,tangent)*warp.y));
  vec3 view=normalize(p-cameraPosition);
  vec3 r=reflect(view,normal);
  float exposure=pathSun(p,face);
  float glint=max(0.,dot(r,sun));
  float flash=pow(glint,131.)+2.59*pow(glint,428.);
  float skyLight=smoothstep(-.98,.05,face.y);
  float diffuse=max(0.,dot(normal,sun))*exposure;
  vec3 surf=surroundings(r,4.19+.36*id+1.98*(1.-close));
  vec3 gold=vec3(1.,.757,.491);
  vec3 day=vec3(.029,.042,.061)*skyLight+gold*(.127*diffuse+flash*exposure);
  vec3 eve=vec3(.018,.033,.056)*skyLight+vec3(.095,.053,.027)*exp(-abs(p.y-12.)*.112);
  float reflectance=.72+.28*pow(1.-clamp(abs(dot(normal,view)),0.,1.),3.);
  float lift=smoothstep(-2.,24.,p.y);
  float openAir=.67+.33*lift;
  vec3 color=surf*reflectance*(.23+.77*skyLight)*(.38+.62*exposure)*openAir+mix(day,eve,night);
  vec2 lap=smoothstep(-aa*.49,aa*.52,edge-vec2(.012,.011));
  float grainValue=texture2D(grain,sheet.xy*vec2(2.15,.054)).g;
  float joint=mix(1.,.38+.62*lap.x*lap.y,close);
  color*=joint*sheet.z*(.89+id*.126*close+.128*grainValue);
  float thickness=distance(cameraPosition,p)*haze;
  vec3 fog=mix(vec3(.386,.44,.497),vec3(.053,.067,.13),night);
  gl_FragColor=vec4(mix(fog,color,exp(-thickness*thickness)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
