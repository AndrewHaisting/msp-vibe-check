in vec3 ahead, face, tint;
vec3 site;
in vec3 along;
flat in vec4 trait;
flat in float frame;
uniform sampler2DArray photoShelf, weaveShelf;
layout(location=0) out vec4 color;

#define isDark night
#define seconds clock
#define vNormalMapUv vMapUv
const float viewMatrix=0.;
vec3 stationP, vViewPosition, outgoingLight, smoothFace, localFace, axisU, axisV;
vec4 diffuseColor;
vec2 vMapUv, dent;
float roughnessFactor, metalnessFactor;

vec3 inverseTransformDirection(vec3 n, float unused){ return n; }
vec4 photograph(float shelf, vec2 uv){ return texture(photoShelf,vec3(uv,shelf)); }

void lay(float shelf, float weave, float scale, float strength, bool pipe){
  vec3 f=abs(localFace);
  vec2 sheet;
  if(pipe){ sheet=vec2(stationP.z,stationP.x*.72-stationP.y); axisU=vec3(0.,0.,1.); axisV=normalize(cross(axisU,localFace)+vec3(1e-5)); }
  else if(f.x>max(f.y,f.z)){ sheet=stationP.zy; axisU=vec3(0.,0.,1.); axisV=vec3(0.,1.,0.); }
  else if(f.y>f.z){ sheet=stationP.xz; axisU=vec3(1.,0.,0.); axisV=vec3(0.,0.,1.); }
  else{ sheet=stationP.xy; axisU=vec3(1.,0.,0.); axisV=vec3(0.,1.,0.); }
  vMapUv=sheet/scale+along.xy/255.;
  dent=weave<0.?vec2(0.):(texture(weaveShelf,vec3(vMapUv,weave)).xy*2.-1.)*strength;
}
vec3 dented(){ return normalize(smoothFace+TURN*(axisU*dent.x+axisV*dent.y)); }

CRAFTS

void main(){
  site=ahead+cameraPosition;
  vec3 ray=ahead, facet=cross(dFdx(ahead),dFdy(ahead));
  float breadth=length(facet);
  vec3 flatN=breadth>1e-12?facet/breadth:-normalize(ray);
  if(dot(flatN,ray)>0.)flatN=-flatN;
  smoothFace=dot(face,face)<.8?flatN:normalize(face);
  if(dot(smoothFace,flatN)<0.)smoothFace=-smoothFace;
  stationP=(site-ORIGIN)*TURN;
  localFace=smoothFace*TURN;
  vViewPosition=-ahead;
  diffuseColor=vec4(tint,1.);
  outgoingLight=vec3(0.);
  int which=int(trait.y+.5);
  CHOICES
  color=vec4(hazed(max(outgoingLight,vec3(0.)),site)*exposure,1.);
}
