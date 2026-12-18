import * as T from 'three'
import { deckGLSL } from './alignment.js'
import { surface } from './model.js'

export function finishMaterial(base, color, options) {
  const {
    scale,
    roughness,
    metalness = 0,
    strength = 0.35,
    vertex = '',
    coating = '',
    shading = '',
    uniforms = {},
    pipe = false,
  } = options
  const extra = vertex ? 'varying float finishMask;\n' : ''
  const mat = surface(color, {
    map: base.map,
    normalMap: base.normalMap,
    normalScale: new T.Vector2(strength, strength),
    roughness,
    metalness,
  })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = extra +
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
  ${vertex}
  `,
      )
    s.fragmentShader = deckGLSL + extra +
      'varying vec3 stationP;\n' +
      Object.keys(uniforms)
        .map(
          (name) =>
            'uniform ' +
            (uniforms[name].value.isData3DTexture
              ? 'highp sampler3D '
              : uniforms[name].value.isTexture
                ? 'sampler2D '
                : 'float ') +
            name +
            ';\n',
        )
        .join('') +
      s.fragmentShader
        .replace('#include <map_fragment>', coating)
        .replace('#include <opaque_fragment>', shading + '\n#include <opaque_fragment>')
  }
  mat.customProgramCacheKey = () => [scale, pipe, vertex, coating, shading].join('|')
  return mat
}

const street = `
   float roadX=abs(deckX(stationP));
   float across=sign(stationP.x);
   float z=stationP.z;
   float offset=mod(z-2.32+24.,48.)-24.;
   vec3 sodium=vec3(1.,.42,.138);
   vec3 toward=vec3(across*(3.47-roadX),10.03,-offset);
   float spot=max(.0,dot(n,normalize(toward)));
   float local=exp(-.00405*offset*offset-.0062*(roadX-6.)*(roadX-6.));
   float streetlight=(.044+.416*local)*(.39+.738*spot);
   float endGlow=exp(-.215*abs(abs(z-74.25)-95.25));
   float towerFoot=min(abs(roadX-21.48),roadX);
   vec3 arch=vec3(.89,.75,.536)*endGlow*exp(-.26*towerFoot);
`
const pavingLight = `
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  ${street}
  vec3 incident=sodium*streetlight+arch*.98;
  float setback=19.939-roadX;
  float side=abs(mod(z+15.08+4.4665,8.933)-4.4665);
  float span=step(-15.81,z)*step(z,164.31);
  float run=max(0.,setback);
  float width=.225+.52*run;
  float aim=(run-.601)*1.564/(.53+.779*run);
  float scallop=exp(-aim*aim-1.79*side*side/(width*width))*smoothstep(.005,.198,run);
  scallop*=max(.0,n.y)*exp(-.445*run)*step(above,.11);
  float spill=exp(-3.9*length(vec3(side,above-.224,setback-.18)));
  float fixture=exp(-12.*length(vec3(side,above-.39,setback)));
  incident+=vec3(1.,.9,.814)*(3.17*scallop+.364*spill+.421*fixture)*span;
  vec3 reflected=diffuseColor.rgb*incident;
  outgoingLight+=isDark*reflected*smoothstep(-.44,-.31,above);
`

export function roadPaint(m, night) {
  return finishMaterial(m.stone, 0xddcda9, {
    scale: 1.19,
    roughness: 0.71,
    strength: 0.41,
    uniforms: { isDark: night },
    coating: `
   float above=-.232;
   vec3 aggregate=texture2D(map,vMapUv*3.18).rgb;
   diffuseColor.rgb*=.46+1.143*aggregate.r;
  `,
    shading: pavingLight,
  })
}

export function concrete(m, night) {
  return finishMaterial(m.stone, 0xffedcc, {
    scale: 3.8,
    roughness: 0.9,
    strength: 0.56,
    uniforms: { isDark: night },
    shading: pavingLight,
    coating: `
   vec3 stone=texture2D(map,vMapUv).rgb;
   vec3 grain=texture2D(map,vMapUv.yx*5.83).rgb;
   vec3 wash=texture2D(map,vMapUv*vec2(5.6,.67)+.31).rgb;
   float above=stationP.y-deckHeight(stationP.z);
   float edge=abs(abs(deckX(stationP))-20.05);
   float under=1.-smoothstep(-.44,-.28,above);
   diffuseColor.rgb*=1.-under*.81;
   // Wheel paths, transverse pours and the aggregate exposed in the
   // gutter. Leave the vertical edge of the deck in its original finish.
   float roadway=abs(deckX(stationP));
   if (above>-.253 && above<-.221 && roadway>2.61 && roadway<15.9) {
     float x=roadway-4.69;
     x+=.12*sin(stationP.z*.078)+.11*(wash.r-.38);
     float track=abs(abs(x-3.70*round(x/3.70))-.792);
     float wear=1.-smoothstep(.05,.57,track+.105*(stone.r-.38));
     float seam=abs(mod(stationP.z+21.+1.905,3.81)-1.905);
     float joint=1.-smoothstep(.006,.033,seam+.016*(grain.g-.41));
     float gutter=1.-smoothstep(0.,.44,min(roadway-2.53,15.85-roadway));
     vec3 cement=mix(vec3(.87,.881,.926),vec3(.59,.572,.572),.41*wear+.51*gutter);
     diffuseColor.rgb*=cement*(.379+.58*stone.r+.49*grain.r-.16*joint);
   } else {
   float zone=1.-smoothstep(.015,.26,edge);
   float contact=1.-zone*.58*(1.-smoothstep(.001,.155,abs(above)));
   float panel=mod(stationP.z+15.08,8.933)-4.4665;
   float foot=abs(panel-2.09875*round(panel/2.09875));
   float footDist=length(vec2(foot,abs(deckX(stationP))-20.21));
   float runoff=(1.-smoothstep(.017,.105,abs(foot+wash.r*.27-.07)))*smoothstep(.14,.71,above+grain.r*.46)*step(above,.691);
   float rust=runoff*smoothstep(.32,.90,fract(floor((stationP.z+10.)*.48)*.618));
   float damp=1.-.63*(1.-smoothstep(.047,.19,footDist))*smoothstep(.65,.686,above);
   vec3 tone=mix(stone,vec3(stone.r),.42)*(.31+1.83*grain.r+1.93*wash.r);
   diffuseColor.rgb*=tone*contact*damp*mix(vec3(1.),vec3(.51,.28,.16),rust);
   diffuseColor.rgb*=.69+.31*smoothstep(.0,.095,abs(abs(panel)-4.227));
   }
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
   float h=stationP.y-deckHeight(stationP.z);
   float joint=min(abs(h-.766),abs(h-1.367));
   float worn=1.-smoothstep(.003,.036,joint);
   float pits=smoothstep(.319,.355,(stain.r-stain.b)*.52+(grain.r-grain.b)*.32+.021*worn);
   float scratch=smoothstep(.29,.34,.52*(scuff.r-scuff.b)+.27*(grain.r-grain.b))*(1.-worn);
   diffuseColor.rgb*=(.58+.77*stain.b+.77*grain.g)*(.98-.37*worn);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.044,.018,.007),vec3(.31,.25,.19),grain.g),pits);
   diffuseColor.rgb+=vec3(.18,.156,.124)*scratch;
  `,
    shading: `
   vec3 n=inverseTransformDirection(normal,viewMatrix);
   ${street}
   vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
   vec3 direct=normalize(toward);
   vec3 halfAngle=normalize(direct+eye);
   float mirror=pow(max(.0,dot(n,halfAngle)),97.);
   float highlight=mirror*smoothstep(-.05,.23,spot)*(.14+.72*local)*(1.-smoothstep(19.,24.,abs(offset)));
   float c=z-74.38;
   float point=15.74+.002564*c*c-.643;
   vec3 source=vec3(1.55*across,point-12.72,3.81-mod(z+24.81,7.62));
   vec3 bright=normalize(source);
   float atten=smoothstep(.0,2.16,3.81-abs(source.z))/(4.5+dot(source,source));
   float rim=pow(max(.0,dot(n,normalize(eye+bright))),98.);
   float lit=max(.0,dot(n,bright));
   vec3 nightLight=diffuseColor.rgb*(sodium*streetlight*.621+.49*arch+.009);
   nightLight+=sodium*highlight;
   nightLight+=vec3(.74,.96,1.19)*(diffuseColor.rgb*lit*1.21+rim*4.96)*atten;
   outgoingLight+=isDark*nightLight;
   float crown=smoothstep(.26,1.,n.y);
   float shine=pow(max(.0,dot(n,normalize(vec3(.39,.92,-.01)))),44.);
   float light=1./(1.+.00074*stationP.z*stationP.z);
   outgoingLight+=vec3(.14,.088,.046)*shine*(.68+.89*grain.g)*(1.-isDark);
   outgoingLight+=isDark*(vec3(.06,.19,.14)*shine*light+vec3(.016,.01,.005)*crown);
  `,
  })
}
