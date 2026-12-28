in vec3 site, face, tint;
in vec3 along;
flat in vec4 trait;
flat in float frame;
uniform sampler2D sprays, bark;
layout(location=0) out vec4 color;

vec2 leafAt(vec4 t, vec2 w){
  float tile=floor(t.z/4.);
  return (vec2(mod(tile,4.),floor(tile/4.))+w)/4.;
}
in vec2 card;

void main(){
  vec3 n=normalize(face), albedo=tint;
  float through=.0, cover=1.;
  if(trait.x==18.){
    vec2 uv=leafAt(trait,mix(vec2(.02,.98),vec2(.98,.02),card));
    vec4 leaf=texture(sprays,uv,-.42);
    vec3 ahead=site-cameraPosition;
    float edge=abs(dot(normalize(ahead),normalize(cross(dFdx(ahead),dFdy(ahead)))));
    leaf.a*=smoothstep(.02,.34,edge);
    if(leaf.a<.22)discard;
    cover=smoothstep(.22,.67,leaf.a);
    albedo*=mix(vec3(leaf.g*leaf.g),leaf.rgb*leaf.rgb,.24)*vec3(2.05,2.38,2.1)*(.78+.36*smoothstep(.54,.88,leaf.g));
    float deep=along.y/255.;
    vec3 street=streetGlow(site.xz,.7)*albedo*(1.6-1.1*n.y)*(.3+.7*deep);
    color=vec4(hazed(shadeCrown(site,n,albedo,deep*deep)+street*2.2,site)*exposure,cover);
    return;
  }else if(trait.x==20.){
    vec2 uv=vec2((site.x+site.z)*.7,site.y*.42);
    albedo*=.45+1.5*texture(bark,uv).g;
  }else if(trait.x==13.){
    vec2 uv=abs(n.y)>.6?site.xz:vec2(site.x+site.z,site.y);
    albedo*=(.6+.55*clouded(uv*2.3))*(.75+.5*haze2(uv*31.));
  }else{
    if(!gl_FrontFacing&&trait.x==19.)n=normalize(vec3(-n.x,n.y,-n.z));
    through=.45;
    albedo*=.55+.45*along.y/255.;
  }
  color=vec4(hazed(shadeLeaf(site,n,albedo,through),site)*exposure,1.);
}
