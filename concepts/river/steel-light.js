import { finishMaterial } from './finishes.js'

// Approximate the sky visible from each bay using deck-space distances.
// The thin slots above the two box girders let in cool daylight even when
// the low sun misses the web. The lower flanges also see the moving river.
export function steelFinish(m, night, time) {
  return finishMaterial(m.girder, 0x6997a4, {
    scale: 3.44,
    roughness: 0.55,
    metalness: 0.21,
    strength: 0.22,
    uniforms: { isDark: night, seconds: time },
    coating: `
   vec3 stain=texture2D(map,vMapUv).rgb;
   vec3 streak=texture2D(map,vMapUv*vec2(6.62,.58)).rgb;
   vec3 grit=texture2D(map,vMapUv.yx*3.5).rgb;
   float oxidation=smoothstep(.37,.41,(stain.r-stain.b)*.52+(grit.r-grit.b)*.45);
   vec3 baseCoat=diffuseColor.rgb*(.746+.44*stain.b+.31*streak.g+.34*grit.g);
   diffuseColor.rgb=mix(baseCoat,vec3(.068,.033,.013),oxidation*.94);
   float x=abs(stationP.x);
   float z=stationP.z;
   float depth=12.744-.000131*(z-74.25)*(z-74.25)-stationP.y;
   float atFloor=abs(mod(z+24.81,7.62)-3.81);
   float atEdge=min(abs(x-1.53),abs(x-20.85));
   float slots=min(abs(x-1.79),abs(x-20.63));
   float atBeam=abs(mod(x-3.506+1.5875,3.175)-1.5875);
   float corner=min(min(atFloor,atEdge),mix(atBeam,2.,smoothstep(1.,1.56,depth)));
   float seam=min(abs(depth-.35),abs(depth-2.516));
   float lip=1.-smoothstep(.006,.11,seam);
   float web=1.-smoothstep(.05,.35,atFloor);
   float grime=lip*(.16+.9*streak.b);
   diffuseColor.rgb*=1.-grime;
   diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.36,.24),lip*streak.b*.92);
  `,
    shading: `
   vec3 n=inverseTransformDirection(normal,viewMatrix);
   float fascia=max(1.-smoothstep(.22,.33,depth),smoothstep(21.70,21.74,x));
   float slot=exp(-slots*1.45);
   float low=smoothstep(1.88,2.67,depth);
   float below=max(.0,-n.y);
   float rib=1.-smoothstep(.17,.45,atFloor);
   float ao=mix(.42,1.,smoothstep(.005,.28,corner))*(.82+.18*low);
   float foot=mix(.24,1.,smoothstep(1.78,2.61,depth));
   float beamEdge=smoothstep(.016,.055,atFloor);
   float open=.15+.46*slot+.36*low+.28*below;
   open*=mix(ao,1.,max(below,1.-beamEdge));
   float inward=1.-smoothstep(.51,1.24,x);
   open=mix(open,1.,max(fascia,.79*inward));
   outgoingLight=reflectedLight.directDiffuse + reflectedLight.directSpecular +
    (reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular)*open;
   // Sample the river along the reflected solar ray. The light patch
   // advances downstream, becoming diffuse near the top of a deep web.
   vec2 p=stationP.xz+stationP.y*vec2(-3.27,2.84);
   vec2 drift=vec2(seconds*.061,-seconds*.017);
   float ripple=texture2D(map,p*.066-drift).b;
   float wave=texture2D(map,p.yx*vec2(.148,.07)+drift.yx*.47).b;
   float band=smoothstep(.14,.52,ripple+wave);
   float brightWater=1.-smoothstep(7.,14.,p.x);
   float skyBounce=.16+.84*brightWater;
   float bounce=max(0.,dot(n,vec3(-.72,-.33,.62)));
   float sheen=(.58+band*.81)*(.44+.56*below);
   vec3 reflectedSun=vec3(.64,.54,.33)*skyBounce*bounce*sheen;
   vec3 riverFill=vec3(.09,.19,.185)*(.65+.35*wave+.45*band);
   float pool=foot*(.32+.68*beamEdge)*(.44+.56*ao);
   vec3 fill=(reflectedSun+riverFill)*pool;
   fill+=vec3(.29,.44,.49)*slot*ao;
   // Walkway floods, navigation lenses and amber light through the median.
   float marker=min(abs(z-9.48),abs(z-139.02));
   float green=1./(1.+.67*(z-74.25)*(z-74.25));
   float red=1./(1.+marker*marker);
   vec3 channel=vec3(2.1,.063,.028)*red+vec3(.026,1.31,.79)*green;
   channel*=exp(-1.14*abs(x-21.41)-1.25*abs(depth-2.77));
   float street=abs(mod(z-2.+24.,48.)-24.);
   vec3 amber=vec3(.35,.137,.029)*exp(-.079*street-.37*x);
   vec3 deckGlow=vec3(.02,.032,.043)*(.27+.63*low+slot)*(.75+.44*band);
   vec3 nightFill=channel+amber*(.18+slot)+deckGlow*ao;
   outgoingLight+=diffuseColor.rgb*mix(fill*(1.-fascia),nightFill,isDark);
  `,
  })
}
