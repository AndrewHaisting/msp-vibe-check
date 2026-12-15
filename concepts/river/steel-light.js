import { finishMaterial } from './finishes.js'
import { bayLighting } from './bay-lighting.js'
import { toSun } from './sky.js'
import { origin, skew } from './alignment.js'
import { waveMap } from './current.js'

export function steelFinish(m, night, time) {
  return finishMaterial(m.girder, 0x7e9eaa, {
    scale: 4.42,
    roughness: 0.53,
    metalness: 0.17,
    strength: 0.18,
    uniforms: {
      isDark: night,
      seconds: time,
      riverWaves: { value: waveMap },
      visibility: { value: bayLighting() },
    },
    coating: `
   vec3 stain=texture2D(map,vMapUv).rgb;
   vec3 streak=texture2D(map,vMapUv*vec2(6.62,.58)).rgb;
   vec3 grit=texture2D(map,vMapUv.yx*3.5).rgb;
   float oxidation=smoothstep(.355,.408,(stain.r-stain.b)*.52+(grit.r-grit.b)*.45);
   vec3 baseCoat=diffuseColor.rgb*(.81+.42*stain.b+.33*streak.g+.24*grit.g);
   diffuseColor.rgb=mix(baseCoat,vec3(.066,.025,.013),oxidation*.94);
   float x=abs(stationP.x), z=stationP.z;
   float depth=12.744-.000131*(z-74.25)*(z-74.25)-stationP.y;
   float outer=smoothstep(20.695,20.801,x);
   // The box faces are cooler and less oxidised than the bracing.
   vec3 paint=mix(vec3(1.),vec3(.383,.772,1.184),outer*(1.-.453*isDark));
   diffuseColor.rgb*=paint;
   float joint=abs(mod(z+9.57+7.62,15.24)-7.62);
   float lap=1.-smoothstep(.005,.087,abs(joint-.307));
   float deposit=exp(-14.*abs(joint-.449))*(.167+.743*streak.g);
   float rust=outer*max(deposit,lap*.42);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.28,.086),rust);
   float seam=min(abs(depth-.35),abs(depth-2.516));
   float lip=1.-smoothstep(.006,.081,seam);
   diffuseColor.rgb*=1.-lip*(.11+.76*streak.b);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.36,.24),lip*streak.b*.9);
  `,
    shading: `
   vec3 n=inverseTransformDirection(normal,viewMatrix);
   float fascia=max(1.-smoothstep(.22,.33,depth),smoothstep(21.70,21.74,x));
   float inward=1.-smoothstep(.51,1.24,x);
   float outside=max(fascia,inward*.37);
   vec3 at=vec3(x,z+21.,depth)+.118*vec3(n.x*sign(stationP.x),n.z,-n.y);
   vec4 exposure=texture(visibility,at/vec3(22.8,7.62,3.));
   float skylight=exposure.r;
   float water=exposure.g;
   float ray=stationP.x>0.?exposure.b:exposure.a;
   float below=max(.0,-n.y);
   float open=.028+.244*skylight+.139*water+.105*below+(.014+.088*skylight+.119*water+.153*below)*isDark;
   open=mix(open*mix(0.600,1.,isDark),1.,outside);
   outgoingLight=reflectedLight.directDiffuse + reflectedLight.directSpecular +
    (reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular)*open;
   // Sample two scales of surface variation at the foot of the reflected
   // solar ray. Movement is carried downstream underneath the span.
   const vec3 sun=vec3(${toSun.x.toFixed(6)},${toSun.y.toFixed(6)},${toSun.z.toFixed(6)});
   vec2 p=stationP.xz+stationP.y*sun.xz/sun.y;
   vec2 drift=vec2(seconds*.041,-seconds*.009);
   float ripple=texture2D(map,p*.062-drift).b;
   float wave=texture2D(map,p.yx*vec2(.138,.077)+drift.yx*.34).b;
   float band=smoothstep(.22,.68,ripple+wave);
   vec3 fill=vec3(0.);
   if(isDark<.5){
     // Penumbra of the west deck at the water, in bridge coordinates.
     float brightWater=1.-smoothstep(-11.8,-5.1,p.x);
     float skyBounce=.039+.961*brightWater;
     float bounce=max(0.,dot(n,sun*vec3(1.,-1.,1.)));
     float sheen=(.74+band*.47)*mix(1.080,0.210,below);
     vec3 reflectedSun=vec3(1.33,1.045,.605)*skyBounce*bounce*sheen*(.011+0.737*pow(ray,2.80));
     vec3 riverFill=vec3(.021,.039,.042)*(.4+.35*wave+.91*band)*water*0.610;
     // Trace the main reflected direction to the river. Use the two
     // broader wind wave bands from water.js, with the same current.
     // Fine waves merge over the ten metres to the girders.
     vec2 foot=p+vec2(${origin},0.)+${skew}*vec2(z,-stationP.x);
     vec2 q=foot-vec2(.45,-.067)*seconds;
     vec2 uv=q*mat2(.94,-.34,.34,.94);
     float footprint=max(0.490,max(length(dFdx(uv)),length(dFdy(uv))));
     float level=log2(footprint*float(textureSize(riverWaves,0).x));
     float a=textureLod(riverWaves,(uv-vec2(1.51*seconds,0.))/31.7,level-log2(31.7)).b;
     float b=textureLod(riverWaves,(vec2(-uv.y,uv.x)-vec2(.82*seconds,0.))/12.3,level-log2(12.3)).b;
     // A trough gathers light. The footprint covers several fine ripples.
     float focus=clamp(1.+1.704*(.502-a+0.480*(.502-b)),0.640,1.720);
     // Approximate the southwest bank between x=31 and x=85.
     float bankLine=166.55-.193*foot.x;
     float reach=1.-0.915*smoothstep(bankLine-17.,bankLine+1.,foot.y);
     reflectedSun*=reach*focus*(0.760+0.240*smoothstep(.23,.96,ray));
     fill=reflectedSun+riverFill+vec3(.23,.36,.41)*skylight;
   }
   // Walkway floods, navigation lenses and amber light through the median.
   float marker=min(abs(z-9.48),abs(z-139.02));
   float green=1./(1.+.67*(z-74.25)*(z-74.25));
   float red=1./(1.+marker*marker);
   vec3 channel=vec3(2.1,.063,.028)*red+vec3(.026,1.31,.79)*green;
   channel*=exp(-1.14*abs(x-21.41)-1.25*abs(depth-2.77));
   float street=abs(mod(z-2.+24.,48.)-24.);
   vec3 amber=vec3(1.54,.604,.139)*exp(-.0094*street*street-.31*x);
   float lens=mod(z+24.81,7.62)-3.81;
   vec3 blue=vec3(.081,.118,.163)*exp(-.26*lens*lens-1.52*depth);
   channel+=outer*(blue+vec3(.011,.021,.023)*(.72*below+.37));
   vec3 deckGlow=vec3(.016,.03,.037)*(.74+band*.68)*water;
   vec3 nightFill=channel+amber*(.068+skylight)+deckGlow;
   float island=exp(-.043*abs(z+21.));
   vec3 bank=vec3(.23,.11,.033)*island*(.21+water);
   nightFill+=bank;
   fill*=.76+.26*smoothstep(61.,128.,z);
   outgoingLight+=diffuseColor.rgb*mix(fill*.697*(1.-fascia),nightFill,isDark);
  `,
  })
}
