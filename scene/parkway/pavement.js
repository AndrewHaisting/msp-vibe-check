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

export function paving(map, paint, color = 0xffffff) {
  const mat = surface(color, { map, roughness: 0.9 })
  mat.userData.dappled = true
  const basins = paint === turf ? rootMap() : null
  mat.onBeforeCompile = (shader) => {
    if (basins) {
      shader.uniforms.roots = { value: basins }
      shader.fragmentShader = 'uniform highp sampler2D roots;\n' + shader.fragmentShader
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
  }
  mat.customProgramCacheKey = () => paint
  return mat
}

export const sidewalk = `
  float bay=3.045;
  float joint=seam(p.x/bay)*bay;
  float group=floor(p.x/bay);
  float batchTone=rand2(vec2(group,8.));
  float tooling=groove(joint,.049,aa.x);
  float gap=groove(joint,.005,aa.x);
  vec3 stone=vec3(.414,.381,.335)*(.86+.19*batchTone);
  float rim=abs(p.y-.32);
  stone*=1.+.16*tooling-.66*gap;
  stone*=1.-.37*groove(rim,.004,aa.y);
  if(p.x>200. && vLocal.x>154.35 && vLocal.x<342. && edge>.13){
    float period=6.11;
    float panel=seam((p.x-.17)/period)*period;
    vec2 row=vec2(.208,.104);
    vec2 q=p/row;
    q.x+=.5*mod(floor(q.y),2.);
    float brick=rand2(floor(q));
    vec2 mortar=abs(fract(q+.5)-.5)*row;
    float cut=max(groove(mortar.x,.003,aa.x),groove(mortar.y,.003,aa.y));
    float fade=1.-smoothstep(.034,.14,max(aa.x,aa.y));
    float blend=1.-groove(panel,.086,aa.x);
    vec3 clay=mix(vec3(.151,.084,.064),vec3(.262,.156,.122),mix(.5,brick,fade));
    clay*=mix(.94,1.-.36*cut,fade);
    clay*=mix(vec3(1.29,1.36,1.35),vec3(1.),1.-groove(panel,1.22,aa.x));
    stone=mix(stone,clay,blend);
  }
  float wear=clamp(1.-edge*1.3,0.,1.);
  float contact=1.-.49*exp(-max(edge,0.)*11.);
  float rain=1.-.14*wear*wear*(1.6-relief);
  float sweep=texture2D(map,p*vec2(5.,.54)).b;
  diffuseColor.rgb*=stone*relief*contact*rain*(.927+.36*sweep);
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

export const turf = `
  vec2 xy=vLocal.xz;
  float carpet=texture2D(map,xy*.54).g;
  float moss=texture2D(map,xy*3.82).b;
  float growth=texture2D(map,xy*.112).r;
  float variation=clamp(.6*carpet+1.9*growth+1.6*moss-.65,0.,1.);
  float shade=1.-smoothstep(16.,26.,abs(vLocal.x-61.));
  float dry=smoothstep(0.,.24,edge+.18*variation-.055);
  vec3 grass=mix(vec3(.058,.083,.021),vec3(.192,.203,.059),variation);
  vec3 loam=vec3(.15,.092,.049)*(.44+2.3*moss);
  vec3 lawn=mix(loam,grass,dry*(1.-.94*shade));
  float bed=smoothstep(89.,91.,vLocal.x)*(1.-smoothstep(153.,155.,vLocal.x));
  lawn=mix(lawn,loam,bed*(1.-smoothstep(1.94,2.21,vStreet.z+.26*variation)));
  vec3 root=texelFetch(roots,ivec2(clamp(floor((xy.x+32.)*4.+.5),0.,4095.),0),0).xyz;
  vec2 delta=xy-root.xy;
  float dist=length(delta);
  float contact=1.-.75*(1.-smoothstep(.05,.81,dist/max(.15,root.z)));
  float pit=dist+.38*(carpet-.15)+.31*(moss-.15)+.18*(grit-.15);
  vec3 earth=mix(vec3(.063,.044,.027),vec3(.194,.127,.062),clamp(3.6*moss,0.,1.));
  lawn=mix(lawn,earth*contact,1.-smoothstep(root.z*.68,root.z*1.16+.01,pit));
  diffuseColor.rgb*=lawn*(.4+1.88*carpet+.65*growth+.6*moss);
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
  float dash=step(.46,fract(.29*p.x));
  float line=groove(abs(p.y),.043,aa.y)*dash;
  vec3 tar=vec3(.115,.1,.091);
  diffuseColor.rgb*=mix(tar,vec3(.53,.41,.17),.86*line)*relief;
`
