import { rootMap } from './basins.js'
import { surface } from '../model.js'

// Anti-aliased tooling and mortar in real units. Preserve a trace of fine
// joins past a pixel, then fade out the underlying paving pattern too.
const grain = `
  varying vec4 vStreet;
  varying vec3 vLocal;
  float groove(float d,float span,float aa){
    float inv=1./max(aa,.00001);
    return clamp(.5+(span-d)*inv,0.,1.)-clamp(.5-(span+d)*inv,0.,1.);
  }
  float rand2(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float seam(float u){
    return abs(fract(u+.5)-.5);
  }
`

export function paving(map, paint, color = 0xffffff, maps = {}) {
  const mat = surface(color, { map, roughness: 0.9 })
  mat.userData.dappled = true
  mat.onBeforeCompile = (shader) => {
    for (const [name, texture] of Object.entries(maps)) {
      shader.uniforms[name] = { value: texture }
      shader.fragmentShader = 'uniform highp sampler2D ' + name + ';\n' + shader.fragmentShader
    }
    shader.vertexShader = 'attribute vec2 margin; varying vec4 vStreet; varying vec3 vLocal;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', `
        #include <uv_vertex>
        vLocal=position;
        vStreet=vec4(uv,margin);
      `)
    shader.fragmentShader = grain + shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 p=vStreet.xy;
      vec2 aa=max(fwidth(p),vec2(.0001));
      float edge=min(vStreet.z,vStreet.w);
      float grit=texture2D(map,p*.74).g;
      float tone=texture2D(map,mat2(.14,.07,-.07,.14)*p).r;
      float relief=clamp(.42+1.39*grit+.67*tone,.45,1.58);
      ${paint}
    `)
    if (maps.impressions) shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        reflectedLight.directDiffuse*=1.-printOnSeat.r;
        reflectedLight.directSpecular*=1.-printOnSeat.r;
      `)
    // Work in screen derivatives of the actual sloped surface. A
    // fraction of a millimetre catches the light on the combed finish.
    if (maps.aggregate) shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec3 sx=-dFdx(vViewPosition), sy=-dFdy(vViewPosition);
        vec3 rx=cross(sy,normal), ry=cross(normal,sx);
        float denom=dot(sx,rx);
        vec3 surfaceSlope=dFdx(brushHeight)*rx+dFdy(brushHeight)*ry;
        normal=normalize(normal-sign(denom)*surfaceSlope/max(.000001,abs(denom)));
      `)
  }
  mat.customProgramCacheKey = () => paint
  return mat
}

// The walk, the wall cap and the pavers share one near-field sample.
// Its long lines cross the slabs. The highest frequencies disappear
// in the mip chain before the pattern reaches the vanishing point.
const finish = `
  vec3 sampleBed=texture2D(aggregate,p*vec2(.54,.47)).rgb;
  float chip=sampleBed.g;
  float grain=texture2D(aggregate,p*vec2(1.33,.31)).g;
  float speckle=clamp((chip-.198)*2.77+(grain-.198)*1.47,-.68,.97);
  float brushHeight=(chip+.26*grain)*.0025;
`

// Both branches use the same aggregate in plan at the fork, where
// paving coordinates along the two paths no longer line up.
const macadam = `
  vec3 tar=vec3(.112,.104,.097)*(.58+1.67*texture2D(map,vLocal.xz*1.8).g
    +.67*texture2D(map,vLocal.xz*.32).g);
`

export const sidewalk = `
  ${finish}
  float bay=3.045;
  float joint=seam(p.x/bay)*bay;
  float group=floor(p.x/bay);
  float batchTone=rand2(vec2(group,8.));
  float nick=.006*smoothstep(.23,.4,chip)+.004*grit;
  float tooling=groove(joint,.052,aa.x);
  float gap=groove(joint,.004+nick,aa.x);
  vec3 stone=vec3(.42,.382,.332)*(.86+.19*batchTone);
  float rim=abs(p.y-.32);
  float rut=groove(rim,.004,aa.y);
  float bevel=groove(joint,.013,aa.x);
  float lip=groove(abs(joint-.05),.002,aa.x);
  float discolor=1.-smoothstep(.009,.087+.19*(tone-.15),joint);
  stone*=1.+.227*tooling+.14*bevel-.75*gap-.104*lip;
  stone*=1.-.57*rut-.164*discolor*(.43+grit);
  float textureAmount=.68-.31*tooling;
  float depression=.00084*gap+.00043*bevel+.00051*rut;
  brushHeight-=depression*(1.-smoothstep(.011,.032,aa.x));
  if(p.x>200. && vLocal.x>154.35 && vLocal.x<466.84 && edge>.13){
    float period=6.11;
    float panel=seam((p.x-.17)/period)*period;
    vec2 row=vec2(.208,.104);
    vec2 q=(p+.0017*(grit-.168))/row;
    q.x+=.5*mod(floor(q.y),2.);
    float brick=rand2(floor(q));
    vec2 mortar=abs(fract(q+.5)-.5)*row;
    float cut=max(groove(mortar.x,.003,aa.x),groove(mortar.y,.003,aa.y));
    float fade=1.-smoothstep(.034,.14,max(aa.x,aa.y));
    float blend=1.-groove(panel,.086,aa.x);
    vec3 clay=mix(vec3(.151,.084,.064),vec3(.262,.156,.122),mix(.5,brick,fade));
    float roundEdge=max(groove(mortar.x,.009,aa.x),groove(mortar.y,.009,aa.y));
    clay*=mix(.945,1.+.11*roundEdge-.55*cut,fade);
    brushHeight+=blend*fade*(depression-.00033*cut-.00025*roundEdge);
    textureAmount=mix(textureAmount,.56,blend);
    clay*=mix(vec3(1.29,1.36,1.35),vec3(1.),1.-groove(panel,1.22,aa.x));
    stone=mix(stone,clay,blend);
  }
  float wear=clamp(1.-edge*1.3,0.,1.);
  float contact=1.-.49*exp(-max(edge,0.)*11.);
  float rain=1.-.14*wear*wear*(1.6-relief);
  float grime=1.-.39*exp(-max(.0,edge)*4.41)*clamp(.41+grit+1.6*grain,.2,1.);
  vec3 contribution=vec3(sampleBed.r-.279,chip-.2,sampleBed.b-.146);
  // At the return in the wall, the promenade becomes a narrow asphalt
  // footpath. The dashed centre line starts again after the two paths join.
  ${macadam}
  if(vLocal.x>=466.84){
    float shared=smoothstep(525.,527.,vLocal.x);
    float line=groove(abs(vStreet.z-vStreet.w)*.5,.043,aa.y);
    float dash=step(.46,fract(.29*p.x));
    float lip=1.-.24*exp(-max(edge,0.)*13.)*(1.-smoothstep(513.,515.,vLocal.x)* (1.-shared));
    diffuseColor.rgb*=mix(tar,vec3(.53,.41,.17),line*shared*dash)*lip;
  }else{
    diffuseColor.rgb*=stone*relief*contact*rain*grime*(1.+(speckle+.26*contribution)*textureAmount);
  }
`

export const seatFinish = `
  ${finish}
  float shift=(grit-.19)*.006+sampleBed.g*.002;
  float joint=seam((p.x+shift)/1.53)*1.53;
  float notch=smoothstep(.22,.44,chip)*.006;
  float cut=groove(joint,.004+notch,aa.x);
  float variant=rand2(vec2(floor(p.x/1.53),11.));
  float side=1.-smoothstep(.451,.474,vStreet.z);
  float base=exp(-max(.0,vStreet.z)*11.);
  float stain=1.-smoothstep(0.,.051+grit*.106,joint);
  float wash=texture2D(map,p*vec2(2.6,.31)).g;
  float rim=groove(min(abs(vStreet.w),abs(vStreet.w-.507)),.014,aa.y);
  float erosion=smoothstep(.166,.328,grit+chip*.17);
  vec3 rock=vec3(.443,.402,.349)*(.862+.23*variant);
  rock*=1.-.56*cut-.184*stain*(.67+chip)-.57*base;
  rock*=1.+.18*rim-.36*rim*erosion+.73*side*(wash-.207);
  brushHeight-=.00094*cut+.00044*rim*erosion;
  float slice=(vLocal.x-89.)/16.5;
  vec2 cell=vec2(fract(slice),(.064+vStreet.w)/.64);
  vec3 printOnSeat=texture2D(impressions,vec2(cell.x,(floor(slice)+cell.y)*.25)).rgb;
  printOnSeat*=1.-side;
  brushHeight-=printOnSeat.b*.0024;
  rock*=1.-printOnSeat.g*.78-printOnSeat.b*.44;
  diffuseColor.rgb*=rock*relief*(1.+.81*speckle);
`

export const stone = `
  float joint=seam(p.x/1.53)*1.53;
  float dark=groove(joint,.0048,aa.x);
  float batchTone=rand2(vec2(floor(p.x/1.53),11.));
  float stain=exp(-max(vStreet.z,0.)*9.);
  diffuseColor.rgb*=relief*(.89+.17*batchTone-.53*dark)*(1.-.51*stain);
`

export const revetment = `
  float course=.51;
  vec2 q=p/vec2(1.37,course);
  q.x+=floor(q.y)*.61;
  float stone=rand2(floor(q));
  float gap=max(groove(seam(q.x)*1.37,.009,aa.x),groove(seam(q.y)*course,.01,aa.y));
  vec3 limestone=mix(vec3(.136,.119,.082),vec3(.28,.246,.192),stone);
  float damp=smoothstep(.05,.93,p.y+.21*grit);
  diffuseColor.rgb*=limestone*relief*(1.-.6*gap)*(.32+.68*damp);
`

export function lawn(map, sward, chips, gravelMap) {
  return paving(map, turf, 0xffffff, { sward, chips, gravelMap, roots: rootMap() })
}

const turf = `
  vec2 xy=vLocal.xz;
  vec2 field=mat2(.47,.18,-.18,.47)*xy;
  vec3 growth=texture2D(sward,field).rgb;
  vec3 broad=texture2D(sward,mat2(.083,.026,-.026,.083)*xy).rgb;
  vec3 splinter=texture2D(chips,xy*.48).rgb;
  float variation=clamp(.6+2.95*broad.g-2.2*broad.r+1.69*(grit-.19),0.,1.);
  float clover=clamp(.46+4.8*(growth.g-.236)+.32*variation,0.,1.);
  vec3 grass=mix(vec3(.031,.061,.014),vec3(.132,.179,.033),clover);
  grass+=vec3(.084,.039,.016)*smoothstep(.094,.31,growth.r-growth.g);
  grass*=.67+.61*variation;
  vec3 earth=splinter*vec3(.69,.77,.74);
  vec3 wood=splinter*vec3(.98,1.21,1.47);
  float moisture=2.81*broad.g+1.32*grit;
  float wear=edge+.082*(clover-.45)+.067*(variation-.4);
  float dry=smoothstep(.017,.166,wear);
  float shade=1.-smoothstep(16.,26.,abs(vLocal.x-61.)-1.76*variation);
  float bed=smoothstep(89.,91.,vLocal.x)*(1.-smoothstep(153.,155.,vLocal.x));
  float strip=bed*(1.-smoothstep(1.82,2.17,vStreet.z+.32*clover-.16));
  vec3 lawn=mix(earth,grass,dry*(1.-.98*shade));
  float curb=1.-smoothstep(.38,.74,vStreet.z);
  lawn=mix(lawn,wood*(1.-.53*curb),strip);
  float apron=1.-smoothstep(17.5,23.7,abs(xy.x-61.)+1.7*variation);
  float gravel=texture2D(gravelMap,xy*1.11).g;
  float quartz=clamp(.36+7.9*gravel+.57*growth.r+.43*grit,.38,2.41);
  vec3 sand=vec3(.326,.257,.173)*quartz;
  float slope=1.-smoothstep(1.82,2.67,vStreet.w-.22*variation);
  sand=mix(sand,mix(earth,vec3(.32,.213,.14),.57)*quartz,slope);
  lawn=mix(lawn,sand,apron*(1.-.09*clover));
  vec3 root=texelFetch(roots,ivec2(clamp(floor((xy.x+32.)*4.+.5),0.,4095.),0),0).xyz;
  float dist=length(xy-root.xy);
  float contact=1.-.77*(1.-smoothstep(.06,.94,dist/max(.15,root.z)));
  float pit=dist+.39*(growth.r-.32)+.28*(splinter.g-.11)+.29*(grit-.16);
  float bare=1.-smoothstep(root.z*.60,root.z*1.13+.01,pit);
  lawn=mix(lawn,mix(earth,wood,strip)*contact,bare);
  diffuseColor.rgb*=lawn*clamp(.6+.47*moisture+.31*(clover-.5),.42,1.47);
`

export const asphalt = `
  float d=abs(p.y);
  float speck=texture2D(map,p*3.54).r;
  vec3 tar=vec3(.069,.067,.063)*(.71+.82*speck+.41*tone);
  float line=groove(abs(d-.09),.045,aa.y);
  float shoulder=groove(abs(edge-.29),.042,aa.y);
  float wear=smoothstep(.08,.24,grit);
  vec3 paint=vec3(.74,.49,.117);
  vec3 mixLine=mix(tar,paint,.73*line*wear);
  diffuseColor.rgb*=mix(mixLine,vec3(.51,.48,.43),.63*shoulder*wear)*relief;
`

export const trail = `
  float dash=step(.46,fract(.29*p.x))*smoothstep(1.8,2.8,vStreet.z+vStreet.w)
    *(1.-smoothstep(512.,517.,vLocal.x));
  float line=groove(abs(p.y),.043,aa.y)*dash;
  ${macadam}
  diffuseColor.rgb*=mix(tar,vec3(.53,.41,.17),.86*line);
`
