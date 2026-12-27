in vec3 site, face, tint;
in vec2 along;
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
  float through=.0;
  if(trait.x==18.){
    vec2 uv=leafAt(trait,mix(vec2(.02,.98),vec2(.98,.02),card));
    vec4 leaf=texture(sprays,uv,-.7);
    float level=max(0.,log2(max(length(dFdx(uv)),length(dFdy(uv)))*1280.));
    if(leaf.a*(1.+level*.22)<.42)discard;
    float value=dot(leaf.rgb,vec3(.3,.5,.2));
    albedo*=.22+1.15*value;
    albedo*=.45+.55*along.y/255.;
    through=.4;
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
  color=vec4(hazed(shade(site,n,n,albedo,.8,0.,vec3(0.),through),site)*exposure,1.);
}
