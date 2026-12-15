import * as T from 'three'
import { surface } from './model.js'

// Use the same metre scale for cast profiles, the small connection plates
// and the long beams. Vary the register of the finish with the fabrication
// seams. Everything here uses bridge coordinates, including the water pass.
export function finishMaterial(base, color, options) {
  const {
    scale,
    roughness,
    metalness = 0,
    strength = 0.35,
    coating = '',
    shading = '',
    uniforms = {},
    pipe = false,
  } = options
  const mat = surface(color, {
    map: base.map,
    normalMap: base.normalMap,
    normalScale: new T.Vector2(strength, strength),
    roughness,
    metalness,
  })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader =
      'varying vec3 stationP;\n' +
      s.vertexShader.replace(
        '#include <uv_vertex>',
        `
  #include <uv_vertex>
  stationP=(instanceMatrix*vec4(position,1.)).xyz;
  vec3 faceN=normalize(mat3(instanceMatrix)*(normal/vec3(
    dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));
  vec3 face=abs(faceN);
  vec2 sheet=face.x>max(face.y,face.z)?stationP.zy:(face.y>face.z?stationP.xz:stationP.xy);
  ${pipe ? 'sheet=vec2(stationP.z,stationP.x*.72-stationP.y);' : ''}
  vMapUv=sheet/${scale.toFixed(4)}+instanceMatrix[3].zx*.143;
  vNormalMapUv=vMapUv;
  `,
      )
    s.fragmentShader =
      'varying vec3 stationP;\n' +
      Object.keys(uniforms)
        .map(
          (name) =>
            'uniform ' +
            (uniforms[name].value.isData3DTexture ? 'highp sampler3D ' : 'float ') +
            name +
            ';\n',
        )
        .join('') +
      s.fragmentShader
        .replace('#include <map_fragment>', coating)
        .replace('#include <opaque_fragment>', shading + '\n#include <opaque_fragment>')
  }
  mat.customProgramCacheKey = () => [scale, pipe, coating, shading].join('|')
  return mat
}

export function concrete(m) {
  return finishMaterial(m.stone, 0xffedcc, {
    scale: 3.8,
    roughness: 0.9,
    strength: 0.56,
    coating: `
   vec3 stone=texture2D(map,vMapUv).rgb;
   vec3 grain=texture2D(map,vMapUv.yx*5.83).rgb;
   vec3 wash=texture2D(map,vMapUv*vec2(5.6,.67)+.31).rgb;
   float above=stationP.y-(12.744-.000131*(stationP.z-74.25)*(stationP.z-74.25));
   // Moisture and rust collect at the seam and run down from the feet.
   float edge=abs(abs(stationP.x)-20.05);
   float under=1.-smoothstep(-.44,-.28,above);
   diffuseColor.rgb*=1.-under*.81;
   float zone=1.-smoothstep(.015,.26,edge);
   float contact=1.-zone*.58*(1.-smoothstep(.001,.155,abs(above)));
   float panel=mod(stationP.z+15.08,8.933)-4.4665;
   float foot=abs(panel-2.09875*round(panel/2.09875));
   float footDist=length(vec2(foot,abs(stationP.x)-20.21));
   float runoff=(1.-smoothstep(.017,.105,abs(foot+wash.r*.27-.07)))*smoothstep(.14,.71,above+grain.r*.46)*step(above,.691);
   float rust=runoff*smoothstep(.32,.90,fract(floor((stationP.z+10.)*.48)*.618));
   float damp=1.-.63*(1.-smoothstep(.047,.19,footDist))*smoothstep(.65,.686,above);
   vec3 tone=mix(stone,vec3(stone.r),.42)*(.31+1.83*grain.r+1.93*wash.r);
   diffuseColor.rgb*=tone*contact*damp*mix(vec3(1.),vec3(.51,.28,.16),rust);
   diffuseColor.rgb*=.69+.31*smoothstep(.0,.095,abs(abs(panel)-4.227));
  `,
  })
}

export function railPaint(m, night) {
  return finishMaterial(m.rail, 0x57929a, {
    scale: 0.54,
    roughness: 0.375,
    metalness: 0.28,
    strength: 0.26,
    pipe: true,
    uniforms: { isDark: night },
    coating: `
   vec3 stain=texture2D(map,vMapUv).rgb;
   vec3 grain=texture2D(map,vMapUv.yx*vec2(3.85,2.27)+.23).rgb;
   vec3 scuff=texture2D(map,vMapUv*vec2(.59,10.)).rgb;
   float h=stationP.y-12.744+.000131*(stationP.z-74.25)*(stationP.z-74.25);
   float joint=min(abs(h-.766),abs(h-1.367));
   float worn=1.-smoothstep(.003,.036,joint);
   float pits=smoothstep(.319,.355,(stain.r-stain.b)*.52+(grain.r-grain.b)*.32+.021*worn);
   float scratch=smoothstep(.29,.34,.52*(scuff.r-scuff.b)+.27*(grain.r-grain.b))*(1.-worn);
   diffuseColor.rgb*=(.58+.77*stain.b+.77*grain.g)*(.98-.37*worn);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.044,.018,.007),vec3(.31,.25,.19),grain.g),pits);
   diffuseColor.rgb+=vec3(.18,.156,.124)*scratch;
  `,
    shading: `
   // Broad reflections of the low sun and the illuminated sign
   // enamel on the glossy shoulder of the rail, fading down the span.
   vec3 n=inverseTransformDirection(normal,viewMatrix);
   float crown=smoothstep(.26,1.,n.y);
   float shine=pow(max(.0,dot(n,normalize(vec3(.39,.92,-.01)))),44.);
   float light=1./(1.+.00074*stationP.z*stationP.z);
   outgoingLight+=vec3(.14,.088,.046)*shine*(.68+.89*grain.g)*(1.-isDark);
   outgoingLight+=isDark*(vec3(.06,.19,.14)*shine*light+vec3(.016,.01,.005)*crown);
  `,
  })
}
