varying vec3 site;
varying vec4 section;
uniform sampler2D aggregate, grit, trussShade;
uniform float night, presence;

float band(float distanceToLine, float halfWidth, float aa) {
  return 1. - smoothstep(halfWidth-aa, halfWidth+aa, abs(distanceToLine));
}

void main() {
  #include <reveal_test>
  float d = abs(section.x), s = section.y, edge = section.z - d;
  float kind = section.w==12.?8.:section.w==17.?5.:section.w==18.?9.:section.w;
  vec2 aa = max(vec2(.001),fwidth(section.xy)*.68);
  vec2 noise = texture2D(grit, site.xz*.038).ba-.5;
  vec2 dust = texture2D(grit, site.xz*.27).ba-.5;
  float pebble = texture2D(aggregate,site.xz*1.36).r;
  float close = 1.-smoothstep(.015,.21,length(aa));
  float textureGain = .99+.33*noise.x+.35*dust.y+clamp(pebble*2.2-.42,-.28,.43);
  float worn = clamp(.82-.39*dust.x-.69*noise.y+.23*(pebble-.32),.24,1.);
  float seam = abs(fract(s/3.048)-.5)*3.048;
  float paint = 0.;
  vec3 yellow = vec3(.81,.482,.037);
  vec3 pale = vec3(.78,.74,.63);
  vec3 base = vec3(.119,.114,.111);
  vec3 coating = yellow;
  float curb = 0.;
  if (kind>22.5) {
    vec2 p=vec2(section.x,s)+.033*noise+.015*dust;
    float course=floor(p.y/.153);
    float offset=fract(sin(course*47.27)*283.71);
    vec2 size=vec2(.239+.097*offset,.153);
    vec2 tile=p/size+vec2(offset*4.,0.);
    vec2 id=floor(tile);
    vec2 fleck=fract(sin(mat2(43.11,27.42,7.31,11.69)*id)*2317.8);
    vec2 face=(fract(tile)-.5)*size;
    face.y+=face.x*(fleck.x-.5)*.061;
    vec2 q=abs(face)-size*.5+.019;
    float lip=.019-length(max(q,vec2(0.)))-min(max(q.x,q.y),0.)+.012*(pebble-.35)+.004*dust.x;
    float polish=1.-smoothstep(.12,.48,abs(abs(d-1.71)-.78));
    float relief=smoothstep(.001,.014,lip+.004*fleck.y);
    float rake=dot(face/size,vec2(-.42,.72))*(1.-smoothstep(.01,.032,lip));
    vec3 stone=mix(vec3(.145,.139,.132),vec3(.35,.258,.201),fleck.x);
    stone*=.84+.36*fleck.y+.11*polish+rake;
    base=mix(vec3(.213,.179,.155),mix(vec3(.057,.045,.034),stone,relief),close);
    base*=.91+.09*smoothstep(.18,.54,edge);
    float gutter=band(edge-.32,.087,aa.x);
    float border=band(abs(fract(s/.267)-.5)*.267,.009,aa.y);
    base=mix(base,vec3(.167,.139,.114)*(1.-.55*border*close),gutter);
    curb=band(edge,.24,aa.x);
  } else if(kind>21.5) {
    float expansion=abs(fract(s/4.57+.5)-.5)*4.57;
    float joint=max(band(expansion,.013,aa.y),band(d,.011,aa.x));
    float wear=smoothstep(.11,.44,abs(abs(d-1.71)-.78));
    float score=band(abs(fract(s/.021)-.5)*.021,.0024,aa.y);
    base=vec3(.34,.319,.286)*(.89+.11*wear+.12*noise.y);
    base*=1.-close*(.7*joint+.1*score*(1.-smoothstep(.003,.014,aa.y)));
    curb=band(edge,.24,aa.x);
  } else if (kind>20.5) {
    base=vec3(.109,.104,.1);
  } else if (kind>19.5) {
    float full=band(d-.124,.061,aa.x);
    float stripe=band(d-3.59,.074,aa.x)*band(abs(fract(s/10.97)-.5)*10.97,1.65,aa.y);
    coating=mix(yellow,pale,step(.88,d));
    paint=max(max(full,stripe),band(edge-.4,.073,aa.x));
  } else if (kind < 2.5) {
    float shoulder = kind>1.5 ? 1.86 : .44;
    float track = d - (section.z - shoulder)*.5;
    float wear = smoothstep(.17,.52,abs(abs(track)-.81));
    base *= mix(.82,1.02,wear);
    curb = band(edge,.285,aa.x);
    if (kind>.5) {
      paint = band(d-.103,.054,aa.x);
      float white = band(edge-shoulder,.068,aa.x);
      coating = mix(yellow,pale,step(.6,d));
      paint = max(paint,white);
    }
  } else if (kind < 4.5) {
    base = vec3(.094,.091,.09);
    base *= .9+.13*smoothstep(.08,.57,abs(d-section.z*.51));
    base *= .87+.13*smoothstep(.014,.22,edge+.095*dust.x);
    if (kind>3.5) {
      float dash = band(seam,.46,aa.y);
      paint = band(d,.042,aa.x)*dash;
    }
  } else if (kind < 5.5) {
    base = vec3(.386,.348,.28);
    float joint = band(abs(fract(s/1.54)-.5)*1.54,.009,aa.y);
    if(section.w==17.) joint=max(joint,band(abs(fract(d/1.82)-.5)*1.82,.01,aa.x));
    base *= (1.-.51*joint*close)*(.91+.09*smoothstep(.005,.047,edge));
    base *= 1.+.06*sin(floor(s/1.54+.5)*73.17)*close;
  } else if (kind < 6.5) {
    paint = band(abs(fract(s/.89)-.5)*.89,.216,aa.y);
    coating = pale;
  } else if (kind < 7.5) {
    base = vec3(.244,.174,.103)*(.81+pebble);
  } else if(kind>18.5) {
    base=vec3(.089,.09,.091);
    float stripe=band(abs(fract(s/2.15)-.5)*2.15,.616,aa.y);
    float white=band(edge-.093,.091,aa.x);
    base=mix(base,mix(vec3(.043,.315,.142),pale,white),worn*stripe);
  } else if(kind>15.5) {
    base=vec3(.128,.122,.104);
  } else if(kind>14.5) {
    vec2 local=mat2(.99046,-.13781,.13781,.99046)*(site.xz+vec2(135.82,160.44));
    base=naturalTurf(local,noise,dust,pebble);
  } else if(kind>13.5) {
    base=vec3(.352,.294,.23)*(.72+pebble+.55*dust.y);
  } else if(kind>12.5) {
    base=vec3(.342,.311,.267);
    base*=1.-.45*band(seam,.016,aa.y)*close;
    base*=1.-.36*band(d,.022,aa.x)*close;
    base*=.68+.32*smoothstep(.03,.57,edge);
  } else if (kind>10.5) {
    base=vec3(.49,.356,.207)*(.83+pebble*.74);
  } else if (kind>9.5) {
    float aisle = abs(fract(section.x/17.8+.5)-.5)*17.8;
    float stripe = abs(fract(s/2.72)-.5)*2.72;
    paint = max(band(stripe,.047,aa.y)*(1.-smoothstep(5.24,5.33,aisle)),band(aisle,.067,aa.x));
    coating = pale;
    base *= .88;
  } else if (kind > 8.5) {
    vec2 st = vec2(section.x,s)/vec2(.286,.143);
    st.x += mod(floor(st.y),2.)*.5;
    vec2 joint = (.5-abs(fract(st)-.5))*vec2(.286,.143);
    float block = fract(sin(dot(floor(st),vec2(17.91,4.23)))*435.83);
    float bevel = min(joint.x,joint.y)+.007*dust.x;
    float raised = smoothstep(.002,.014,bevel);
    base = mix(vec3(.173,.096,.067),vec3(.273,.192,.132),.53+(block-.5)*close);
    base *= mix(.88,.52+.48*raised,close);
    base *= 1.+.29*noise.y;
    if (section.w==18.) {
      float border=band(edge-.173,.142,aa.x);
      base*=vec3(1.06,.91,.88)*(.93+.27*border);
      base*=1.-.28*band(edge-.35,.022,aa.x)*close;
    } else curb = band(edge,.244,aa.x);
  } else {
    float plank = fract(s/.17);
    base = vec3(.282,.19,.129)*(.86+.17*sin(floor(s/.17)*53.)*close);
    base *= 1.-.72*band(plank-.5,.021,aa.y/.17)*close;
    vec2 wood = texture2D(grit,vec2(section.x*.048,s*1.61)).ba-.5;
    base *= 1.+.67*wood.x+.26*wood.y;
    float screw = length(vec2(abs(d-.17)-1.04,(plank-.5)*.17));
    base *= 1.-.68*band(screw,.012,aa.x)*close;
  }
  if (kind<5.5 && kind>2.5) {
    float scuff = smoothstep(.012,.19,edge+.12*noise.x+.061*dust.x);
    base = mix(vec3(.134,.105,.069),base,scuff);
    float joint = abs(fract((s+.16*noise.x+.048*dust.y)*.152)-.5)*6.58;
    float tar = band(joint,.012+.024*abs(dust.x),aa.y)*smoothstep(-.19,.13,noise.y);
    base *= 1.-tar*.52*close;
  }
  float detail = 1.-smoothstep(.08,.34,aa.x);
  base = mix(base,vec3(.33,.312,.271),curb);
  base = mix(base,coating,worn*paint*detail);
  vec2 shade = visibility(site.xz+noise*2.);
  vec3 light = mix(vec3(.29,.354,.429),vec3(1.47,1.251,1.01),pow(shade.x*shade.y,.65));
  vec3 dusk = vec3(.046,.074,.143)*(.52+.48*shade.x);
  if(section.w>11.5 && section.w<13.5){
    float steel=texture2D(trussShade,vec2(s/80.,(section.w<12.5?.25:.75)+section.x/32.)).r;
    light*=mix(vec3(.24,.32,.43),vec3(1.),smoothstep(.3,.97,steel));
  }
  if(section.w<11.5 || section.w>13.5) light*=mix(vec3(.26,.355,.486),vec3(1.),pathSun(site,vec3(0.,1.,0.)));
  vec3 color = base * textureGain * mix(light,dusk,night);
  vec2 field = pathExposure(site.xz);
  color += night*base*textureGain*vec3(1.65,1.04,.46)*field.y;
  color *= 1.-.59*field.x;
  float dist = distance(cameraPosition, site);
  float fog = 1.-exp(-density*density*dist*dist);
  gl_FragColor = vec4(mix(color, mix(vec3(.476,.621,.712),vec3(.012,.026,.066),night),fog),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
