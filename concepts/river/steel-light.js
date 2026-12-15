import { finishMaterial } from './finishes.js'
import { bayLighting } from './bay-lighting.js'
import { toSun } from './sky.js'

export function steelFinish(m, night, time) {
  return finishMaterial(m.girder, 0x7e9eaa, {
    scale: 4.42,
    roughness: 0.53,
    metalness: 0.17,
    strength: 0.18,
    uniforms: { isDark: night, seconds: time, visibility: { value: bayLighting() } },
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
   open=mix(open,1.,outside);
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
   float brightWater=1.-smoothstep(-7.,3.,p.x);
   float skyBounce=.084+.916*brightWater;
   float bounce=max(0.,dot(n,sun*vec3(1.,-1.,1.)));
   float sheen=(.74+band*.47)*(.32+.68*below);
   vec3 reflectedSun=vec3(1.21,.895,.442)*skyBounce*bounce*sheen*(.025+.63*ray);
   vec3 riverFill=vec3(.021,.039,.042)*(.4+.35*wave+.91*band)*water;
   vec3 fill=reflectedSun+riverFill+vec3(.23,.36,.41)*skylight;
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
   fill*=.74+.4*smoothstep(61.,128.,z);
   outgoingLight+=diffuseColor.rgb*mix(fill*.697*(1.-fascia),nightFill,isDark);
  `,
  })
}
