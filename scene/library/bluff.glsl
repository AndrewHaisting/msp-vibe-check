varying vec3 p;
varying vec3 site;
uniform sampler2D grit,aggregate;
uniform float night;

float line(float x,float w,float aa){
 return 1.-smoothstep(w-aa,w+aa,abs(x));
}
float cycle(float x,float spacing){
 return (fract(x/spacing+.5)-.5)*spacing;
}
uniform float presence;
void main(){
 #include <reveal_test>
 float s=p.x,z=p.y,h=p.z;
 float where=min(s,80.718-s);
 float lip=clamp(where,0.,12.);
 float edge=2.931-abs(z);
 vec3 aa=max(.51*fwidth(p),vec3(.0005));
 vec2 uv=vec2(s,h+min(.0,abs(z)-2.68));
 if(h<.002 || h>3.391)uv=vec2(s,z);
 vec2 grain=texture2D(grit,uv*.131).ag-.5;
 vec2 wash=texture2D(grit,uv*vec2(.051,.024)).ba-.5;
 float aggregateLight=texture2D(aggregate,uv*1.173).r;
 float joint=cycle(s,2.52244);
 float seam=line(joint,.013,aa.x);
 float form=fract(sin(floor(s/2.52244+.5)*5.948)*3928.44);
 float stripes=texture2D(grit,uv*vec2(.19,.014)).r;
 vec3 base=vec3(.386,.352,.309);
 float concrete=clamp(.874+.15*form+.131*grain.x+.068*wash.y+.171*stripes+.28*(aggregateLight-.235),.448,1.328);
 base*=concrete;
 float shadow=.71+.29*smoothstep(.03,.56,h);
 shadow*=.72+.28*smoothstep(.03,.763,edge);
 if(h<.002){
    float inside=smoothstep(.27,5.39,where);
    float dash=line(cycle(s+.6,3.66),.572,aa.x)*line(z+.879*inside,.046,aa.y);
    float margin=line(z-1.089,.057,aa.y)*smoothstep(.036,.462,where);
    float path=smoothstep(1.071,1.097,z)*smoothstep(.072,.224,where);
    vec3 pavement=mix(vec3(.132,.119,.108),base,path);
    base=pavement*(.935+grain.x*.25+.35*(aggregateLight-.197));
    base=mix(base,vec3(.877,.481,.043),dash*clamp(.897-.21*wash.x+.58*grain.y,.54,1.));
    base=mix(base,vec3(.796,.771,.732),.934*margin);
    base*=1.-.347*seam*max(path,.112);
    shadow=(.544+.456*smoothstep(.01,1.026,edge));
 }else{
    float tie=line(abs(joint)-.814,.023,.002+aa.x)*line(abs(h-1.667)-.954,.024,.002+aa.z);
    float run=smoothstep(.318,.812,stripes+wash.x*.09);
    base*=1.-.404*seam-.625*tie;
    base*=mix(vec3(.61,.537,.468),vec3(1.048),smoothstep(.017,.629+.266*run,h));
    base*=1.-.261*run*(1.-smoothstep(.038,.638,abs(joint)))*(.5+.376*grain.x);
 }
 float endLight=clamp(.967*exp(-.216*lip)+.391*exp(-.055*lip),0.,1.);
 vec3 natural=mix(vec3(.648,.699,.777),vec3(.057,.095,.148),night);
 vec3 l=vec3(cycle(s-3.32,8.23),z-2.673,h-3.09);
 float d=dot(l,l);
 float spot=1./(1.+.085*d);
 float bounce=1./(1.+.041*d);
 vec3 light=natural*(endLight+.027)+vec3(1.189,.709,.364)*(1.109*spot*spot+.297*bounce+.023);
 vec3 coat=base*light*shadow;
 float farSide=1.-smoothstep(71.,146.,distance(cameraPosition,site));
 gl_FragColor=vec4(mix(natural*.095,coat,farSide),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
