precision highp float;
precision highp int;
in uvec4 words;
uniform mat4 projectionMatrix, viewMatrix;
uniform vec3 cameraPosition;
uniform mat4 modelMatrix;
#ifdef PLANT
in uint slot;
uniform highp sampler2D garden;
uniform highp sampler2D speciesBook;
uniform float season, clock;
#endif
out vec3 site, ahead, face, tint;
#ifdef PLANT
out vec2 card;
#endif
out vec3 along;
flat out vec4 trait;
flat out float frame;

vec3 opened(vec2 e){
  vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));
  float t=max(-n.z,0.);
  n.x+=n.x>=0.?-t:t;
  n.y+=n.y>=0.?-t:t;
  return normalize(n);
}
float byteAt(uint word, int shift){ return float((word>>shift)&255u); }
float signedAt(uint word, int shift){ return float(int(word<<(24-shift))>>24)/127.; }

void main(){
  vec4 grid=modelMatrix[0];
  float pull=modelMatrix[1].x;
  vec3 p=vec3(float(words.x&65535u),float(words.x>>16),float(words.y&65535u))*grid.w+grid.xyz;
  vec2 folded=vec2(signedAt(words.y,16),signedAt(words.y,24));
  vec3 n=folded.x<-1.001?vec3(0.):opened(folded);
  tint=vec3(byteAt(words.z,0),byteAt(words.z,8),byteAt(words.z,16))/255.;
  tint*=tint;
  uint corner=words.z>>24;
  trait=vec4(byteAt(words.w,0),byteAt(words.w,8),byteAt(words.w,16),byteAt(words.w,24));
  frame=float(corner)/255.*1.5707963;
  along=trait.zwy;
  if(trait.x==23.)along.xy+=vec2(float(corner&15u),float(corner>>4))*256.;
#ifdef PLANT
  ivec2 at=ivec2(int(slot&1023u)*2,int(slot>>10));
  vec4 root=texelFetch(garden,at,0), way=texelFetch(garden,at+ivec2(1,0),0);
  float c=cos(way.x), s=sin(way.x);
  vec3 q=p*root.w*vec3(way.y,1.,way.y);
  float hue=way.w;
  int kin=int(way.z);
  vec4 leaf=texelFetch(speciesBook,ivec2(0,kin),0), turned=texelFetch(speciesBook,ivec2(1,kin),0), wood=texelFetch(speciesBook,ivec2(2,kin),0), bloom=texelFetch(speciesBook,ivec2(3,kin),0), days=texelFetch(speciesBook,ivec2(4,kin),0);
  float bend=trait.w/255.;
  int which=int(trait.z)&3;
  card=vec2(which==1||which==2?1.:0.,which>1?1.:0.);
  if(trait.x!=20.&&trait.x!=13.){
    float gust=sin(clock*1.3+root.x*.21+root.z*.17)+.5*sin(clock*3.1+q.x*2.+q.y*3.+root.x);
    q.xz+=gust*.012*p.y*p.y*min(root.w,9.)*bend;
  }
  if(trait.x==18.){
    vec3 offset=(vec3(byteAt(words.z,0),byteAt(words.z,8),byteAt(words.z,16))-127.5)/127.*float(corner)/255.;
    q+=offset*root.w*pow(way.y,.45);
  }
  p=root.xyz+vec3(q.x*c+q.z*s,q.y,q.z*c-q.x*s);
  n=normalize(vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s));
  frame=0.;
  float fall=smoothstep(262.+hue*18.,284.+hue*14.,season), bare=smoothstep(298.+hue*10.,318.+hue*10.,season)+1.-smoothstep(112.+hue*10.,134.+hue*8.,season);
  float open=smoothstep(days.x+hue*4.,days.x+8.+hue*4.,season)*(1.-smoothstep(days.y-12.+hue*4.,days.y+hue*4.,season));
  float vary=.78+.44*hue;
  if(trait.x==20.)tint=wood.rgb*(.8+.4*hue);
  else if(trait.x==13.)tint=leaf.rgb*(.42+1.1*hue)*(.8+.4*fract(trait.y*.37));
  else if(trait.x==28.){
    tint=trait.z==1.?vec3(leaf.a,turned.a,wood.a):bloom.rgb*(.9+.2*fract(trait.y*.37));
    if(open<.02)p=root.xyz;
  }else{
    float each=fract(trait.y*.618);
    tint=mix(leaf.rgb,turned.rgb*mix(vec3(1.),vec3(1.15,.8,.7),each),fall)*vary*(.62+.76*each*each+.12*each);
    if(trait.x==18.){
      float flower=open*step(each,bloom.a);
      tint=mix(tint,bloom.rgb*(.92+.16*each),flower);
      if(each<bare*.97&&flower<.5&&days.z<.5)p=root.xyz;
#ifndef COVER
      vec3 toward=root.xyz-cameraPosition;
      float heights=length(toward)/max(root.w,1.);
      if(dot(n,normalize(toward))>mix(1.1,.15+.3*fract(each*7.3),smoothstep(2.5,5.,heights)))p=root.xyz;
#endif
    }
  }
  tint*=tint.r>=0.?1.:0.;
#endif
  site=p;
  ahead=p-cameraPosition;
  face=n;
  vec4 view=viewMatrix*vec4(p,1.);
  float reach=length(view.xyz);
  float rank=trait.x!=25.?1.:trait.y>=33.?1.35:trait.y==30.?1.7:1.;
  view.xyz*=1.-min(.5,pull*rank/max(reach,.01));
  gl_Position=projectionMatrix*view;
}
